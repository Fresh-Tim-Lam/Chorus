/**
 * 快 leader 路由（S3-3c 单 worker 垂直切片）。
 *
 * 快 leader（现有 Lead session）只做一次轻量决策：
 * - `answer`：直接回答用户（reply）；
 * - `delegate`：把任务交给单 worker（task），并给用户一句人话 reply。
 * 模型被要求只输出严格 JSON；解析器容忍 code fence/前后噪声，无法可靠解析时
 * **fallback=delegate**（task=用户原文）并标记 `fallback:true`，不把解析失败当成功 answer。
 */
export type FastLeaderRoute = 'answer' | 'delegate';

export interface FastLeaderDecision {
  route: FastLeaderRoute;
  /** delegate 时交给 worker 的明确任务；answer 时为空串。 */
  task: string;
  /** 给用户看的人话（answer 为答案；delegate 为一句说明）。 */
  reply: string;
  /** 是否因无法解析而 fallback 到 delegate。 */
  fallback: boolean;
  /** 是否请求一次慢 leader 非审批审查（默认 false；answer 恒 false）。 */
  slowReview: boolean;
  /** 请求慢 leader 重点审查的问题（slowReview=true 时尽量非空）。 */
  slowQuestion: string;
}

export interface FastLeaderParseOptions {
  /** 解析失败时用作用户原文/worker task 的兜底文本（默认空串）。 */
  commandText?: string;
}

/** 快 leader prompt：只读简报 + 用户消息 + 严格 JSON 输出契约。 */
export function buildFastLeaderPrompt(commandText: string, briefText = ''): string {
  const brief = briefText.trim();
  const command = commandText.trim();
  return `你是 Chorus 快 leader（单 worker 垂直切片，只读单轮）。

[只读工作区简报 | 派发时快照，可能不是最新]
${brief === '' ? '（简报缺失：不要编造工作区事实。）' : brief}

[用户消息]
${command}

[输出契约]
只输出一个严格 JSON 对象（不要 markdown、不要 code fence、不要额外解释），二选一：
1) 无需执行、可直接回答：
{"route":"answer","task":"","reply":"给人看的完整回答"}
2) 需要交给 worker 执行：
{"route":"delegate","task":"给 worker 的明确任务（可执行、自包含）","reply":"给用户的一句人话说明（表示已转交/正在处理）","slowReview":false,"slowQuestion":""}

规则：
- 只读：不得修改文件、不得执行写操作；
- reply 必须是中文人话，不要输出内部编号/JSON/过程细节；
- delegate 的 task 要具体，worker 不需要看原始对话也能执行；
- 信息不足时在 reply 中如实说明，不要编造。

[慢 leader 按需审查规则 | 只在 delegate 时考虑]
- 只有以下情况才把 "slowReview" 设为 true，并在 "slowQuestion" 写一句具体审查问题：
  高影响/大范围改动、信息明显不足、方案存在冲突、不可逆操作、安全/权限风险、架构决策、涉及多角色协作；
- 普通回答、简单执行、低风险小任务必须 slowReview=false（slowQuestion 留空）；
- 慢 leader 只做一次非审批审查（反题/风险/替代/需补证据/建议），不是审批门；worker 仍由你调用，slowReview 不改变路由；
- 不确定是否高影响时倾向 false，不要请求审批。`;
}

function stripNoise(text: string): string {
  return text
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();
}

/** 从文本中提取所有平衡的 `{...}` 候选（字符串/转义感知）；解析失败返回空数组。 */
function extractJsonCandidates(text: string): string[] {
  const candidates: string[] = [];
  for (let start = 0; start < text.length; start += 1) {
    if (text[start] !== '{') continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < text.length; index += 1) {
      const char = text[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') inString = true;
      else if (char === '{') depth += 1;
      else if (char === '}') {
        depth -= 1;
        if (depth === 0) {
          candidates.push(text.slice(start, index + 1));
          start = index;
          break;
        }
      }
    }
  }
  return candidates;
}

function asDecision(value: unknown): FastLeaderDecision | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const route = record.route;
  if (route !== 'answer' && route !== 'delegate') return null;
  const task = typeof record.task === 'string' ? record.task.trim() : '';
  const reply = typeof record.reply === 'string' ? record.reply.trim() : '';
  if (route === 'answer') {
    if (reply === '') return null; // answer 无内容 = 不可靠，走 fallback
    return { route, task: '', reply, fallback: false, slowReview: false, slowQuestion: '' };
  }
  const slowReview = record.slowReview === true;
  const slowQuestion = slowReview && typeof record.slowQuestion === 'string' ? record.slowQuestion.trim().slice(0, 1000) : '';
  return { route, task, reply, fallback: false, slowReview, slowQuestion };
}

/**
 * 容错解析快 leader 决策：去 code fence/前后噪声 → 找严格 JSON；
 * 无法解析或字段不可靠时 fallback=delegate（task=用户原文），绝不伪造 answer 成功。
 */
export function parseFastLeaderDecision(text: string, options: FastLeaderParseOptions = {}): FastLeaderDecision {
  const commandText = (options.commandText ?? '').trim();
  const cleaned = stripNoise(String(text ?? ''));
  for (const candidate of extractJsonCandidates(cleaned)) {
    let value: unknown;
    try {
      value = JSON.parse(candidate);
    } catch {
      continue;
    }
    const decision = asDecision(value);
    if (!decision) continue;
    if (decision.route === 'delegate' && decision.task === '') {
      // 合法 delegate 但 task 为空：用用户原文兜底，仍标记 fallback（不能让 worker 空跑）。
      return {
        route: 'delegate',
        task: commandText,
        reply: decision.reply || '收到，我先交给 worker 处理。',
        fallback: true,
        slowReview: decision.slowReview,
        slowQuestion: decision.slowQuestion,
      };
    }
    if (decision.route === 'delegate' && decision.reply === '') {
      return { ...decision, reply: '收到，我先交给 worker 处理。' };
    }
    return decision;
  }
  return {
    route: 'delegate',
    task: commandText,
    reply: '这条消息我无法可靠解析路由，先交给 worker 处理，结果会如实回报。',
    fallback: true,
    slowReview: false,
    slowQuestion: '',
  };
}
