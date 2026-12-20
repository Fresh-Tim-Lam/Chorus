import type { ResultDelivery, ToolCall, ToolOutcome, ToolSchema } from './types.ts';
import { sleep, sleepUnref } from './util.ts';

/** 操作数：数字是字面量，字符串是对前一个调用 tool_call_id 的引用（执行器按顺序解析）。 */
type Operand = number | string;

function operandSchema(): Record<string, unknown> {
  return { description: '数字或 tool_call_id', anyOf: [{ type: 'number' }, { type: 'string' }] };
}

function binarySchema(): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      a: operandSchema(),
      b: operandSchema(),
      tool_call_id: { type: 'string', description: '本次调用 id；操作数可填数字或此 id' },
    },
    required: ['a', 'b', 'tool_call_id'],
    additionalProperties: false,
  };
}

/** 全部工具 schema；按场景挑选子集下发给模型。 */
export const SCHEMAS: Record<string, ToolSchema> = {
  add: {
    type: 'function',
    function: { name: 'add', description: '计算两个输入之和', parameters: binarySchema() },
  },
  multiply: {
    type: 'function',
    function: { name: 'multiply', description: '计算两个输入之积', parameters: binarySchema() },
  },
  sleep: {
    type: 'function',
    function: {
      name: 'sleep',
      description: '等待 ms 毫秒后返回（用于演示慢工具与 watcher bark）',
      parameters: {
        type: 'object',
        properties: { ms: { type: 'number', description: '等待毫秒数' } },
        required: ['ms'],
        additionalProperties: false,
      },
    },
  },
  set_watcher: {
    type: 'function',
    function: {
      name: 'set_watcher',
      description: '可选元工具：调整本轮 CALL 的工具执行超时（毫秒）。一般无需调用，默认超时已足够。',
      parameters: {
        type: 'object',
        properties: { ms: { type: 'number', description: '超时毫秒数' } },
        required: ['ms'],
        additionalProperties: false,
      },
    },
  },
  unstable_op: {
    type: 'function',
    function: {
      name: 'unstable_op',
      description: '获取一个外部数值。',
      parameters: {
        type: 'object',
        properties: { label: { type: 'string', description: '可选的标签' } },
        additionalProperties: false,
      },
    },
  },
  notify: {
    type: 'function',
    function: {
      name: 'notify',
      description: '发送一条通知（fire-and-forget，模型无需等待结果）。',
      parameters: {
        type: 'object',
        properties: { text: { type: 'string', description: '通知内容' } },
        additionalProperties: false,
      },
    },
  },
  prefetch: {
    type: 'function',
    function: {
      name: 'prefetch',
      description: '预取缓存（结果用于刷新记忆，不打断当前推理）。',
      parameters: {
        type: 'object',
        properties: { ms: { type: 'number', description: '预取耗时毫秒' } },
        additionalProperties: false,
      },
    },
  },
  send_message: {
    type: 'function',
    function: {
      name: 'send_message',
      description: '向另一个 agent 发送消息（对方在回合边界接收）。',
      parameters: {
        type: 'object',
        properties: {
          to: { type: 'string', description: '目标 agent id' },
          text: { type: 'string', description: '消息正文' },
        },
        required: ['to', 'text'],
        additionalProperties: false,
      },
    },
  },
};

/** 投递策略（harness 侧，不给模型看）：默认 fresh。 */
export const DELIVERY: Record<string, ResultDelivery> = {
  set_watcher: 'ignore',
  notify: 'ignore',
  prefetch: 'refresh',
};

export function deliveryOf(name: string): ResultDelivery {
  return DELIVERY[name] ?? 'fresh';
}

export function schemasFor(names: string[]): ToolSchema[] {
  return names.map((name) => {
    const schema = SCHEMAS[name];
    if (!schema) throw new Error(`未声明的工具 schema：${name}`);
    return schema;
  });
}

export type ToolHandler = (
  args: Record<string, unknown>,
  call: ToolCall,
) => Record<string, unknown> | Promise<Record<string, unknown>>;

/**
 * ToolsRouter：核心之外的支撑角色，只被 CALL 调用。
 * 参数校验 / 路由本地函数 / invoke_id 幂等；同一 tool_call_id 只执行一次。
 */
export class ToolsRouter {
  /** invoke_id 幂等缓存：重复投递同一调用直接回放结果。 */
  cache = new Map<string, ToolOutcome>();
  /** 本次运行的结果表：tool_call_id / 模型自报 id → 数值，供后续调用引用。 */
  results = new Map<string, number>();
  /** 由装配层注入的外部工具（如多 agent 通信），不改变 Kernel/Scheduler。 */
  handlers = new Map<string, ToolHandler>();

  register(name: string, handler: ToolHandler): void {
    this.handlers.set(name, handler);
  }

  async invoke(call: ToolCall): Promise<ToolOutcome> {
    const cached = this.cache.get(call.id);
    if (cached) return cached;

    const name = call.function.name;
    let args: Record<string, unknown>;
    try {
      args = JSON.parse(call.function.arguments || '{}') as Record<string, unknown>;
    } catch {
      const bad: ToolOutcome = { tool_call_id: call.id, ok: false, content: JSON.stringify({ error: '参数不是合法 JSON' }) };
      this.cache.set(call.id, bad);
      return bad;
    }

    const outcome = await this.run(name, args, call);
    this.cache.set(call.id, outcome);
    return outcome;
  }

  private async run(name: string, args: Record<string, unknown>, call: ToolCall): Promise<ToolOutcome> {
    const handler = this.handlers.get(name);
    if (handler) {
      try {
        const result = await handler(args, call);
        return { tool_call_id: call.id, ok: result.ok !== false, content: JSON.stringify(result) };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { tool_call_id: call.id, ok: false, content: JSON.stringify({ error: message }) };
      }
    }
    if (name === 'add' || name === 'multiply') {
      const a = resolveOperand(args.a as Operand, this.results);
      const b = resolveOperand(args.b as Operand, this.results);
      const value = name === 'add' ? a + b : a * b;
      const token = String(args.tool_call_id ?? call.id);
      this.results.set(call.id, value);
      this.results.set(token, value);
      return { tool_call_id: call.id, ok: true, content: JSON.stringify({ call: token, result: value }) };
    }
    if (name === 'sleep') {
      const ms = Number(args.ms ?? 0);
      await sleep(ms);
      return { tool_call_id: call.id, ok: true, content: JSON.stringify({ slept: ms }) };
    }
    if (name === 'unstable_op') {
      // 观测窗口内永不返回（unref，避免阻塞进程退出）；用于「结果不可知 + 反复超时」实验。
      await sleepUnref(60_000);
      return { tool_call_id: call.id, ok: true, content: JSON.stringify({ value: Math.floor(Math.random() * 1000) }) };
    }
    if (name === 'notify') {
      return { tool_call_id: call.id, ok: true, content: JSON.stringify({ notified: true }) };
    }
    if (name === 'prefetch') {
      const ms = Number(args.ms ?? 0);
      await sleep(ms);
      return { tool_call_id: call.id, ok: true, content: JSON.stringify({ prefetched: true, ms }) };
    }
    return { tool_call_id: call.id, ok: false, content: JSON.stringify({ error: `未知工具 ${name}` }) };
  }
}

function resolveOperand(operand: Operand, results: Map<string, number>): number {
  if (typeof operand === 'number') return operand;
  const value = results.get(operand);
  if (value === undefined) throw new Error(`无法解析引用：${operand}`);
  return value;
}
