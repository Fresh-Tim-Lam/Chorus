/** task-256：amend 路由分派 + metrics 事件注入（从 decision-routes.ts 拆出，保持行数棘轮）。 */
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import type { DecisionStore } from '../../decisions/decision-store.js';
import { EventLog } from '../../../metrics/event-log.js';
import { handleDecisionAmend, type AmendRouteResult } from '../decision-amend-route.js';

export interface AmendDispatchContext {
  repoRoot: string;
  request: IncomingMessage;
  draining: boolean;
  drainReason?: string | null;
  now?: () => number;
}

export async function dispatchDecisionAmend(context: AmendDispatchContext, decisionId: string, store: DecisionStore): Promise<AmendRouteResult> {
  const events = new EventLog(path.join(context.repoRoot, '.chorus', 'metrics', 'events.jsonl'));
  return await handleDecisionAmend('POST', {
    store,
    request: context.request,
    draining: context.draining,
    drainReason: context.drainReason,
    decisionId,
    emitMetric: (event) => { const { kind, ts, ...data } = event; events.append(kind, data, ts); },
    now: context.now,
  }) ?? { status: 405, body: { error: 'method-not-allowed' } };
}
