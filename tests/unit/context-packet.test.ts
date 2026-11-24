import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRoleContextPacket, inferMemoryCard } from '../../src/runtime/session/context-packet.js';

const repoRoot = path.join(process.cwd());

describe('D-179 role context packet', () => {
  it('injects the DSH memory card with verify-first disclaimer', () => {
    const memoryCardPath = inferMemoryCard(repoRoot, 'dev-reviewer');
    expect(memoryCardPath).toBe('team/memory/dev-reviewer.md');
    const packet = buildRoleContextPacket({ repoRoot, memoryCardPath, taskId: 'T-MEM-1' });
    expect(packet.text).toContain('记忆卡：dev-reviewer');
    expect(packet.text).toContain('先验证再采信');
    expect(packet.text).toContain('task-89');
    expect(packet.text).toContain('T-MEM-1');
    expect(packet.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
