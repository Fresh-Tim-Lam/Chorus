/** append-only handoff journal：只追加 packet，读取最新一行并严格校验。 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateHandoffPacket } from './packet.js';
import { ContextHandoffError, HANDOFF_RELATIVE_FILE, type HandoffPacket } from './types.js';

export interface ContextHandoffStoreOptions {
  rootDir: string;
  /** 测试可覆盖；生产走 rootDir/.chorus/context/handoffs.jsonl。 */
  handoffsFile?: string;
}

export class ContextHandoffStore {
  readonly file: string;

  constructor(options: ContextHandoffStoreOptions) {
    this.file = options.handoffsFile
      ? path.resolve(options.handoffsFile)
      : path.resolve(options.rootDir, HANDOFF_RELATIVE_FILE);
  }

  append(packet: HandoffPacket): void {
    const validated = validateHandoffPacket(packet);
    try {
      mkdirSync(path.dirname(this.file), { recursive: true });
      appendFileSync(this.file, `${JSON.stringify(validated)}\n`, 'utf8');
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new ContextHandoffError('storage-error', `append failed: ${detail.slice(0, 300)}`);
    }
  }

  readLatest(): HandoffPacket {
    let text: string;
    try {
      text = readFileSync(this.file, 'utf8');
    } catch (error) {
      if ((error as { code?: unknown }).code === 'ENOENT') {
        throw new ContextHandoffError('missing-packet', 'no handoff journal');
      }
      const detail = error instanceof Error ? error.message : String(error);
      throw new ContextHandoffError('storage-error', `read failed: ${detail.slice(0, 300)}`);
    }
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
    if (lines.length === 0) throw new ContextHandoffError('missing-packet', 'journal has no packet');
    const line = lines[lines.length - 1];
    if (line === undefined) throw new ContextHandoffError('missing-packet', 'journal has no packet');
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      throw new ContextHandoffError('invalid-json', 'latest handoff line is not valid JSON');
    }
    return validateHandoffPacket(parsed);
  }
}
