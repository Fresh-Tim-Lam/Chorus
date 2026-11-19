import { describe, expect, it } from 'vitest';
import { renderDecisionDetail, renderDecisionsScreen } from '../../src/desktop/renderer/decisions-view';

const pending = {
  schema: 'chorus/decision/v1',
  id: 'D-0001',
  idempotencyKey: 'k1',
  title: '是否发布 v1',
  summary: '发布前需要用户拍板',
  kind: 'choose',
  blocking: true,
  revision: 1,
  status: 'pending',
  createdAt: 1000,
  updatedAt: 1000,
  options: [{ id: 'a', label: '发布' }, { id: 'b', label: '等待' }],
  recommendation: { optionId: 'a', why: '测试通过' },
  risk: { level: 'high', reversible: false, impact: '不可逆发布' },
  evidence: [{ label: '测试报告', path: 'artifacts/test.txt', excerpt: '174 tests' }],
};

const resolved = {
  ...pending,
  id: 'D-0000',
  title: '旧决策',
  status: 'resolved',
  revision: 2,
  resolution: { action: 'approve', actor: 'user', note: '同意', at: 1100, revision: 2 },
};

describe('Decisions screen rendering', () => {
  it('renders independent screen list/detail/history and pending actions', () => {
    const html = renderDecisionsScreen({ decisions: [pending, resolved], pending: 1 });
    expect(html).toContain('data-screen="decisions"');
    expect(html).toContain('data-testid="decisions-panel"');
    expect(html).toContain('data-testid="decision-detail"');
    expect(html).toContain('data-testid="decision-history"');
    expect(html).toContain('data-decision-select');
    expect(html).toContain('data-decision-action="choose"');
    expect(html).toContain('data-decision-option');
    expect(html).toContain('data-irreversible="true"');
    expect(html).toContain('data-decision-note');
    expect(html).toContain('不可逆');
    expect(html).toContain('推荐');
    expect(html).toContain('测试报告');
    expect(html).toContain('旧决策');
    expect(html).toContain('备注：同意');
    expect(html).not.toContain('data-decision-action="cancel"');
  });

  it('renders selected detail and resolution/cancelled/expired states read-only', () => {
    expect(renderDecisionDetail(pending)).toContain('不可逆发布');
    expect(renderDecisionDetail({ ...pending, kind: 'approve' })).toContain('data-decision-action="approve"');
    expect(renderDecisionDetail(resolved)).toContain('用户已批准');
    expect(renderDecisionDetail({ ...resolved, status: 'cancelled', cancellation: { reason: '撤回', actor: 'agent', at: 1100, revision: 2 } })).toContain('agent 取消：撤回');
    expect(renderDecisionDetail({ ...resolved, status: 'expired' })).toContain('已过期');
    expect(renderDecisionDetail(undefined)).toContain('选择一个决策');
  });

  it('renders empty state when there are no decisions', () => {
    const html = renderDecisionsScreen({ decisions: [], pending: 0 });
    expect(html).toContain('data-testid="decisions-empty"');
    expect(html).toContain('data-decisions-panel');
    expect(html).toContain('/assets/ui/empty-decisions.svg');
    expect(html).toContain('暂无待决决策');
    expect(html).toContain('/assets/ui/empty-history.svg');
  });
});
