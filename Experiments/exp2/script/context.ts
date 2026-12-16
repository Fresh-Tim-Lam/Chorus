import type { Message, ToolCall } from './types.ts';

/**
 * 上下文管理器：核心之外的支撑角色，只被调用，不改变状态。
 * 维护完整 messages：REQUEST 组装前注入全量，PROCESS 完成后写回。
 * requestStart 是「当前请求记录」的回滚点：打断重发时 rollback() 丢弃旧记录，避免双份 assistant。
 */
export class ContextManager {
  messages: Message[] = [];
  requestStart = 0;

  seed(system: string, user: string): void {
    this.messages = [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ];
    this.requestStart = this.messages.length;
  }

  /** 注入全量 messages（浅拷贝），并记录本次请求的回滚点。 */
  inject(): Message[] {
    this.requestStart = this.messages.length;
    return this.messages.map((m) => ({ ...m }));
  }

  /** 写回助手消息：带 tool_calls 时保留结构，否则为纯文本。 */
  commitAssistant(content: string | null, toolCalls?: ToolCall[]): void {
    if (toolCalls && toolCalls.length > 0) {
      this.messages.push({ role: 'assistant', content: content ?? null, tool_calls: toolCalls });
    } else {
      this.messages.push({ role: 'assistant', content: content ?? '' });
    }
  }

  commitTool(tool_call_id: string, content: string): void {
    this.messages.push({ role: 'tool', tool_call_id, content });
  }

  /** 注入一条 harness 通告（user 角色）：用于迟到结果等跨调用信息，不改写历史。 */
  commitUser(content: string): void {
    this.messages.push({ role: 'user', content });
  }

  /** 就地改写某次调用的 tool 结果（refresh 语义：记忆焕新，不新增消息）。 */
  replaceToolResult(tool_call_id: string, content: string): boolean {
    for (let i = this.messages.length - 1; i >= 0; i -= 1) {
      const message = this.messages[i];
      if (message.role === 'tool' && message.tool_call_id === tool_call_id) {
        message.content = content;
        return true;
      }
    }
    return false;
  }

  /** 丢弃旧 request 记录：回滚到最近一次 inject 的记录点（幂等重发的核心）。 */
  rollback(): void {
    this.messages.length = this.requestStart;
  }

  /** 面向人的可读转录。 */
  transcript(): string {
    return this.messages
      .map((m) => {
        if (m.role === 'tool') return `[tool ${m.tool_call_id}] ${m.content}`;
        if (m.role === 'assistant') {
          const calls = m.tool_calls?.map((c) => `${c.id}:${c.function.name}(${c.function.arguments})`).join(' ; ');
          return `[assistant] ${m.content ?? ''}${calls ? ` <<calls ${calls}>>` : ''}`;
        }
        return `[${m.role}] ${m.content}`;
      })
      .join('\n');
  }
}
