/**
 * worker prompt（S3-3c 单 worker 垂直切片）：worker 只执行快 leader 委派的单个任务，
 * 不直接对用户说话；返回简洁、可被快 leader/系统转述的结果。
 *
 * S3-3c 慢 leader：可选附上一段「非审批意见」（反题/风险/替代/证据/建议），worker 自行判断；
 * 慢 leader 失败时如实说明失败，worker 仍继续执行（不阻断），不伪造已审查。
 */
export interface WorkerSlowLeaderContext {
  status: 'completed' | 'failed';
  /** completed 时的慢 leader 意见文本（已脱敏/截断）。 */
  text?: string;
  dissent?: boolean;
  /** failed 时的脱敏错误类别/消息。 */
  errorCategory?: string;
  errorMessage?: string;
}

function slowLeaderSection(slowReview: WorkerSlowLeaderContext): string {
  if (slowReview.status === 'failed') {
    return `\n\n[慢 leader 审查未完成/失败 | 非审批，已默认继续执行]\n${slowReview.errorCategory ?? 'error'} · ${slowReview.errorMessage ?? 'unknown error'}\n请独立判断；不要把未完成的审查当作已批准，也不要假设其意见。`;
  }
  const text = (slowReview.text ?? '').trim();
  if (text === '') return '';
  return `\n\n[慢 leader 非审批意见 | 仅供参考，不是审批门，不阻断执行]\n异议标记：${slowReview.dissent === true ? '有实质异议/风险' : '暂未发现实质异议'}\n${text}\n\n请自行判断；快 leader 负责整合任务，你只执行整合后的任务。`;
}

export function buildWorkerPrompt(task: string, slowReview?: WorkerSlowLeaderContext): string {
  const trimmed = task.trim();
  const slowSection = slowReview === undefined ? '' : slowLeaderSection(slowReview);
  return `你是 Chorus worker（单 worker 垂直切片，只执行一个任务）。

[任务]
${trimmed === '' ? '（任务为空：如实说明无法执行，不要编造。）' : trimmed}${slowSection}

[约束]
1. 只读单轮：不得修改文件、不得执行 shell 写操作；工具权限在 sandbox 层已限制为 read-only。
2. 不直接对用户说话，不输出寒暄/角色说明；只给简洁、可验证的执行结果。
3. 如果任务信息不足，列出缺少什么并如实说明，不要编造。
4. 输出用中文，结构清晰；必要时用短列表，不要贴大段原始日志。`;
}
