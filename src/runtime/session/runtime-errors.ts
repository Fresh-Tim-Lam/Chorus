/**
 * Lead runtime 错误分类与密钥脱敏（S3-3a 从 dsh-runtime 拆出，保持对外 re-export 兼容）。
 *
 * 独立成文件的原因：dsh-runtime 需要同时容纳 Electron env 修复、session 持久恢复与
 * 单轮执行逻辑（源码 ≤300 行约束），错误/脱敏是纯函数，可单测且不依赖 SDK。
 */
export type RuntimeErrorCategory = 'timeout' | 'auth' | 'protocol' | 'runtime-exit' | 'dependency' | 'runtime-closed' | 'unknown';

export class DshRuntimeError extends Error {
  readonly category: RuntimeErrorCategory;
  readonly detail: string;

  constructor(category: RuntimeErrorCategory, message: string, detail?: string) {
    super(message);
    this.name = 'DshRuntimeError';
    this.category = category;
    this.detail = detail ?? '';
  }
}

const SECRET_PLACEHOLDER = '[REDACTED]';

/** 把已知密钥从任意文本里替换掉；只替换长度 ≥8 的密钥，避免误伤短字符串。 */
export function redactSecrets(text: string, secrets: string[]): string {
  let output = text;
  for (const secret of secrets) {
    if (secret.length >= 8) output = output.split(secret).join(SECRET_PLACEHOLDER);
  }
  return output;
}

export function classifyRuntimeError(error: unknown): RuntimeErrorCategory {
  const name = typeof (error as { name?: unknown })?.name === 'string' ? String((error as { name?: unknown }).name) : 'Error';
  const message = typeof (error as { message?: unknown })?.message === 'string' ? String((error as { message?: unknown }).message) : '';
  if (name === 'TransportClosedError') return 'runtime-exit';
  if (name === 'RequestTimeoutError') return 'timeout';
  if (name === 'JsonRpcResponseError' || name === 'SdkProtocolError') return 'protocol';
  if (/timeout/i.test(message)) return 'timeout';
  if (/ENOENT|ERR_MODULE_NOT_FOUND|Cannot find package|Cannot find module/i.test(message)) return 'dependency';
  if (/401|403|unauthorized|forbidden|api key|authentication/i.test(message)) return 'auth';
  return 'unknown';
}
