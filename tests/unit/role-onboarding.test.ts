import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDispatchEntry, buildOnboardingPacket } from '../../scripts/role-onboarding.mjs';

const rootDir = path.join(process.cwd());

describe('D-175 role onboarding packet', () => {
  it('includes shared contract, role spec and memory disclaimer', () => {
    const packet = buildOnboardingPacket({ rootDir, roleId: 'dev-implementer' });
    expect(packet).toContain('派发接入包：dev-implementer');
    expect(packet).toContain('AGENTS.md');
    expect(packet).toContain('team/roles/dev-implementer.md');
    expect(packet).toContain('src/, tests/');
    expect(packet).toContain('先验证再采信');
  });

  it('builds an auditable dispatch entry with packet hash but does not claim spawn', () => {
    const entry = buildDispatchEntry({ rootDir, roleId: 'dev-reviewer', taskId: 'T-1', now: () => '2026-11-24T00:00:00.000Z' });
    expect(entry).toMatchObject({
      actor: 'lead', phase: 'lead-onboarding', target: 'dev-reviewer', task: 'T-1',
      proposedMode: 'standard', writeScopes: ['.chorus/reviews/'],
    });
    expect(entry.onboardingSha256).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(entry.desc).toContain('not an actual spawn');
  });

  it('rejects unknown roles', () => {
    expect(() => buildOnboardingPacket({ rootDir, roleId: 'ghost' })).toThrow('unknown role');
    expect(() => buildDispatchEntry({ rootDir, roleId: 'ghost' })).toThrow('unknown role');
  });
});
