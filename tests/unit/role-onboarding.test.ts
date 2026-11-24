import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildOnboardingPacket } from '../../scripts/role-onboarding.mjs';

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

  it('rejects unknown roles', () => {
    expect(() => buildOnboardingPacket({ rootDir, roleId: 'ghost' })).toThrow('unknown role');
  });
});
