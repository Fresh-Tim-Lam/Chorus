/** UI-65 decisions IPC：主进程把 listAll/resolve/update 暴露给 preload，renderer 不直接 fs/JSONL。 */
import type { IpcMain } from 'electron';
import type { AmendResult, DecisionsAggregator, DecisionsSnapshot, ResolveResult, UpdateResult } from './decisions-aggregate.js';
import type { ReviewAckResult } from './decisions-review.js';
import { DECISIONS_AMEND_CHANNEL, DECISIONS_LIST_ALL_CHANNEL, DECISIONS_RESOLVE_CHANNEL, DECISIONS_REVIEW_ACK_CHANNEL, DECISIONS_UPDATE_CHANNEL } from './decisions-channels.js';

export interface DecisionsIpcMainLike {
  handle(channel: string, listener: (event: unknown, payload?: unknown) => unknown): void;
}

export interface RegisterDecisionsIpcOptions {
  ipcMain: Pick<IpcMain, 'handle'> & DecisionsIpcMainLike;
  aggregator: Pick<DecisionsAggregator, 'listAll' | 'resolve' | 'update' | 'amend' | 'ackEvidenceReview'>;
}

export function registerDecisionsIpc(options: RegisterDecisionsIpcOptions): void {
  options.ipcMain.handle(DECISIONS_LIST_ALL_CHANNEL, async (): Promise<DecisionsSnapshot> => options.aggregator.listAll());
  options.ipcMain.handle(DECISIONS_RESOLVE_CHANNEL, async (_event, payload): Promise<ResolveResult> => options.aggregator.resolve(payload));
  options.ipcMain.handle(DECISIONS_UPDATE_CHANNEL, async (_event, payload): Promise<UpdateResult> => options.aggregator.update(payload));
  options.ipcMain.handle(DECISIONS_AMEND_CHANNEL, async (_event, payload): Promise<AmendResult> => options.aggregator.amend(payload));
  options.ipcMain.handle(DECISIONS_REVIEW_ACK_CHANNEL, async (_event, payload): Promise<ReviewAckResult> => options.aggregator.ackEvidenceReview(payload));
}
