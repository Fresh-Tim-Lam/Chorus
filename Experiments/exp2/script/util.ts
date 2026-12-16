/** 通用小工具：事件 id、延时、JSON 安全解析。 */
let seq = 0;

/** 生成进程内唯一 id：前缀 + 时间基 36 + 单调序号。 */
export function nid(prefix = 'e'): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

/** 异步延时，用于 watcher 竞速与脚本化模型。 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 不阻塞事件循环的延时：定时器 unref，进程可先退出（用于「永不返回」的故障工具）。 */
export function sleepUnref(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    (timer as { unref?: () => void }).unref?.();
  });
}

/** 安全解析 JSON 对象：失败或非对象返回 null，用于残缺工具参数校验。 */
export function safeJson(raw: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(raw || '{}');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** tool_call 参数是否为合法 JSON 对象（length 截断时可能残缺）。 */
export function isObjectArgs(raw: string): boolean {
  return safeJson(raw) !== null;
}
