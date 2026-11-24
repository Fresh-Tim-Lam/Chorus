/** worker prompt：单任务、只读、不直接对用户；慢 leader 为非审批意见，pre-read 为强制必读包。 */
export interface WorkerSlowLeaderContext {
  status: 'completed' | 'failed'; text?: string; dissent?: boolean; errorCategory?: string; errorMessage?: string;
}
export type WorkerPrereadContext = { text: string; summary?: { sources: number; bytes: number; injected_bytes: number; truncated: boolean; configRevision: number } };
function slowLeaderSection(slowReview: WorkerSlowLeaderContext): string {
  if (slowReview.status === 'failed') return `\n\n[慢 leader 审查未完成/失败 | 非审批，已默认继续执行]\n${slowReview.errorCategory ?? 'error'} · ${slowReview.errorMessage ?? 'unknown error'}\n请独立判断；不要把未完成的审查当作已批准，也不要假设其意见。`;
  const text = (slowReview.text ?? '').trim();
  if (text === '') return '';
  return `\n\n[慢 leader 非审批意见 | 仅供参考，不是审批门，不阻断执行]\n异议标记：${slowReview.dissent === true ? '有实质异议/风险' : '暂未发现实质异议'}\n${text}\n\n请自行判断；快 leader 负责整合任务，你只执行整合后的任务。`;
}
function prereadSection(preread?: WorkerPrereadContext): string {
  if (!preread) return '';
  const s = preread.summary;
  const meta = s ? `\n[摘要] sources=${s.sources} bytes=${s.bytes} injected=${s.injected_bytes} truncated=${s.truncated} revision=${s.configRevision}` : '';
  return `\n\n[强制必读 | 先读后答，不足则如实说明]\n${preread.text}${meta}`;
}
export function buildWorkerPrompt(task: string, slowReview?: WorkerSlowLeaderContext, preread?: WorkerPrereadContext): string {
  const trimmed = task.trim();
  const slowSection = slowReview === undefined ? '' : slowLeaderSection(slowReview);
  return `你是 Chorus worker（单 worker 垂直切片，只执行一个任务）。${prereadSection(preread)}

[任务]
${trimmed === '' ? '（任务为空：如实说明无法执行，不要编造。）' : trimmed}${slowSection}

[约束]
1. 只读单轮：不得修改文件、不得执行 shell 写操作；工具权限在 sandbox 层已限制为 read-only。
2. 不直接对用户说话，不输出寒暄/角色说明；只给简洁、可验证的执行结果。
3. 如果任务信息不足，列出缺少什么并如实说明，不要编造。
4. 输出用中文，结构清晰；必要时用短列表，不要贴大段原始日志。`;
}
