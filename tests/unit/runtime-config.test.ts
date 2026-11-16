import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseRuntimeConfig, resolveProfile } from '../../src/config/runtime';

const raw = JSON.parse(readFileSync('.chorus/runtime.json', 'utf8'));

describe('runtime config', () => {
  it('loads the committed budget and exposes profiles', () => {
    const config = parseRuntimeConfig(raw);
    expect(config.defaults.reasoning_effort).toBe('off');
    expect(config.defaults.max_output_tokens).toBeGreaterThan(0);
    expect(config.profiles.orchestration.worker).toBe('fake');
    expect(config.profiles.integration_baseline.worker).toBe('dsh');
  });

  it('merges profile over defaults', () => {
    const config = parseRuntimeConfig(raw);
    const smoke = resolveProfile(config, 'integration_smoke');
    expect(smoke.reasoning_effort).toBe('off');
    expect(smoke.max_output_tokens).toBe(512);
    expect(smoke.agents).toBe(3);
  });

  it('rejects an invalid reasoning effort instead of defaulting', () => {
    const bad = JSON.parse(JSON.stringify(raw));
    bad.defaults.reasoning_effort = 'medium';
    expect(() => parseRuntimeConfig(bad)).toThrow(/reasoning_effort/);
  });
});
