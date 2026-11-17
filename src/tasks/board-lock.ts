/**
 * 任务板跨进程互斥锁（B0-1 F1 修复）：`.chorus/tasks/board.lock`。
 *
 * 协议：
 * - `openSync(path, 'wx')` 原子创建锁文件；EEXIST 时每 10ms 重试，超过 timeoutMs
 *   （默认 2s）抛错，错误信息含锁路径与残留清理提示；
 * - 锁内容为 JSON `{pid, ts, token}`；释放前比对 token，避免误删他人在接管后的锁；
 * - 崩溃残留锁的 mtime 超过 staleMs（默认 10s）时，由下一个等待者用 rename 抢占并删除，
 *   避免永久死锁（advisory lock，不保证跨机器的强一致，B0-1 只要求单机多进程）。
 *
 * 注意：本锁只提供「单写者 + 锁内重读」语义；事件与 board 两文件原子性（F7）、
 * 租约/心跳（B0-3）不在此模块范围内。
 */
import { closeSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeSync } from 'node:fs';
import path from 'node:path';

const LOCK_RETRY_MS = 10;
const DEFAULT_TIMEOUT_MS = 2000;
const DEFAULT_STALE_MS = 10_000;
const sleepCell = new Int32Array(new SharedArrayBuffer(4));

export interface BoardLockOptions {
  /** 锁文件绝对路径（由 TaskStore 按 workspace root 解析）。 */
  path: string;
  /** 获取超时，默认 2000ms。 */
  timeoutMs?: number;
  /** 残留锁判定阈值，默认 10000ms。 */
  staleMs?: number;
}

export interface BoardLockHandle {
  path: string;
  token: string;
}

function sleepSync(ms: number): void {
  Atomics.wait(sleepCell, 0, 0, ms);
}

function isFileExistsError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'EEXIST';
}

/**
 * 尝试清理残留锁：mtime 超过 staleMs 才清；用 rename 抢占（rename 原子，
 * 多个等待者只有一个能成功），成功后删除 tombstone。返回 true 表示可以重试获取。
 */
function removeStaleLock(lockPath: string, staleMs: number): boolean {
  let mtimeMs: number;
  try {
    mtimeMs = statSync(lockPath).mtimeMs;
  } catch {
    return true; // 已被其他进程释放，直接重试
  }
  if (Date.now() - mtimeMs < staleMs) return false;
  const tombstone = `${lockPath}.stale.${process.pid}.${Date.now()}`;
  try {
    renameSync(lockPath, tombstone);
  } catch {
    return true; // 抢占失败：锁已变化，回到重试循环由 'wx' 决定归属
  }
  rmSync(tombstone, { force: true });
  return true;
}

export function acquireBoardLock(options: BoardLockOptions): BoardLockHandle {
  const lockPath = path.resolve(options.path);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const staleMs = options.staleMs ?? DEFAULT_STALE_MS;
  mkdirSync(path.dirname(lockPath), { recursive: true });
  const deadline = Date.now() + timeoutMs;
  const token = `${process.pid}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  for (;;) {
    try {
      const handle = openSync(lockPath, 'wx');
      try {
        writeSync(handle, JSON.stringify({ pid: process.pid, ts: Date.now(), token }));
      } catch (error) {
        rmSync(lockPath, { force: true });
        throw error;
      } finally {
        closeSync(handle);
      }
      return { path: lockPath, token };
    } catch (error) {
      if (!isFileExistsError(error)) throw error;
      if (removeStaleLock(lockPath, staleMs)) continue;
      if (Date.now() >= deadline) {
        throw new Error(
          `task board locked: ${lockPath}（另一进程持有；崩溃残留超过 ${staleMs}ms 会自动清理）`,
        );
      }
      sleepSync(LOCK_RETRY_MS);
    }
  }
}

export function releaseBoardLock(handle: BoardLockHandle): void {
  try {
    const content = readFileSync(handle.path, 'utf8');
    if (!content.includes(handle.token)) return; // 锁已被接管，不能误删
  } catch {
    return; // 锁已不存在
  }
  rmSync(handle.path, { force: true });
}

/** 获取锁 → 执行 operation → finally 释放；operation 抛错也会释放。 */
export function withBoardLock<T>(options: BoardLockOptions, operation: () => T): T {
  const handle = acquireBoardLock(options);
  try {
    return operation();
  } finally {
    releaseBoardLock(handle);
  }
}
