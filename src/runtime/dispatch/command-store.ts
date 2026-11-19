/**
 * Chorus 命令存储（S2-1）：append-only `.chorus/commands.jsonl`。
 *
 * 命令 = 用户对 Lead 的自然语言指令：id `C-0001` 递增、`status: "pending"`、真实时间戳。
 * 跨进程追加复用 B0-1 的 advisory lock（`.chorus/commands.lock`）串行化，避免并发生成重复 id。
 * 读取容错：坏行 / 非命令行跳过并计数，不崩溃。
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';
import { readJsonlTolerant } from './jsonl.js';
import type { CommandRecord } from '../../contracts/daemon-api.js';

export const COMMAND_ID_PATTERN = /^C-(\d+)$/;
export const MAX_COMMAND_TEXT_LENGTH = 4000;
export const DEFAULT_COMMAND_ACTOR = 'user';

export type CommandChannel = 'legacy' | 'runtime';

export interface CommandWriteOptions {
  /** S3-3c：runtime 命令进入自动队列；省略/legacy 保持旧手工路径。 */
  channel?: CommandChannel;
}

/** runtime channel 才进自动队列；无 channel 视为 legacy。 */
export function isRuntimeCommand(command: Pick<CommandRecord, 'channel'>): boolean {
  return command.channel === 'runtime';
}

/** 命令校验失败（API 映射为 400，而不是 500）。 */
export class CommandValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CommandValidationError';
  }
}

export interface CommandStoreOptions {
  rootDir: string;
  /** 时间来源（测试注入），默认 Date.now。 */
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface CommandReadResult {
  commands: CommandRecord[];
  skippedLines: number;
  missing: boolean;
}

function isValidCommand(value: unknown): value is CommandRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const channelOk = record.channel === undefined || record.channel === 'legacy' || record.channel === 'runtime';
  return typeof record.id === 'string'
    && COMMAND_ID_PATTERN.test(record.id)
    && typeof record.text === 'string'
    && typeof record.actor === 'string'
    && typeof record.ts === 'number'
    && record.status === 'pending'
    && channelOk;
}

function commandNumber(id: string): number {
  const match = COMMAND_ID_PATTERN.exec(id);
  const digits = match?.[1];
  return digits === undefined ? 0 : Number.parseInt(digits, 10);
}

export class CommandStore {
  readonly rootDir: string;
  readonly commandsFile: string;
  readonly lockFile: string;

  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;

  constructor(options: CommandStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.commandsFile = path.join(this.rootDir, '.chorus', 'commands.jsonl');
    this.lockFile = path.join(this.rootDir, '.chorus', 'commands.lock');
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
  }

  /** 容错读取全部命令，按 id 数字升序（同 id 再按 ts）。 */
  read(): CommandReadResult {
    const result = readJsonlTolerant<CommandRecord>(this.commandsFile);
    const commands: CommandRecord[] = [];
    let skippedLines = result.skippedLines;
    for (const record of result.records) {
      if (isValidCommand(record)) commands.push(record);
      else skippedLines += 1;
    }
    commands.sort((left, right) => commandNumber(left.id) - commandNumber(right.id) || left.ts - right.ts);
    return { commands, skippedLines, missing: result.missing };
  }

  listCommands(): CommandRecord[] {
    return this.read().commands;
  }

  /**
   * 追加一条 pending 命令；校验失败抛 CommandValidationError（API 映射 400）。
   * 锁内先重读命令日志再分配 id，避免并发追加产生重复 C-xxxx。
   */
  appendCommand(text: string, actor: string = DEFAULT_COMMAND_ACTOR, options: CommandWriteOptions = {}): CommandRecord {
    const normalizedText = typeof text === 'string' ? text.trim() : '';
    if (normalizedText.length === 0) throw new CommandValidationError('command text must be non-empty');
    if (normalizedText.length > MAX_COMMAND_TEXT_LENGTH) {
      throw new CommandValidationError(`command text too long (max ${MAX_COMMAND_TEXT_LENGTH} chars)`);
    }
    const normalizedActor = typeof actor === 'string' && actor.trim().length > 0 ? actor.trim() : DEFAULT_COMMAND_ACTOR;
    const channel = options.channel === 'runtime' ? 'runtime' : undefined;
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const existing = this.read().commands;
      const command: CommandRecord = {
        id: `C-${String(this.nextNumber(existing)).padStart(4, '0')}`,
        text: normalizedText,
        actor: normalizedActor,
        status: 'pending',
        ts: this.now(),
        ...(channel === undefined ? {} : { channel }),
      };
      mkdirSync(path.dirname(this.commandsFile), { recursive: true });
      appendFileSync(this.commandsFile, `${JSON.stringify(command)}\n`);
      return command;
    });
  }

  private nextNumber(commands: CommandRecord[]): number {
    let max = 0;
    for (const command of commands) max = Math.max(max, commandNumber(command.id));
    return max + 1;
  }
}
