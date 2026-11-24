import { describe, expect, it } from 'vitest';
import { loadRuntimeConfig } from '../../src/config/runtime.js';
import { createDefaultSliceFactories } from '../../src/daemon/commands/slice-factories.js';

const fakeHarness = async () => ({
  run: async () => ({ finalResponse: 'ok', finishReason: 'stop', sessionId: 'fake', events: [], notifications: [] }),
  close: async () => undefined,
});

describe('D28 slice factory wiring', () => {
  it('maps fast/worker/slow roles to pooled runtimes using runtime.json provider/model', async () => {
    const root = process.cwd();
    const config = loadRuntimeConfig(`${root}/.chorus/runtime.json`);
    const factories = createDefaultSliceFactories(root, fakeHarness);
    expect(factories.fastRuntimeFactory).toBeTypeOf('function');
    expect(factories.workerRuntimeFactory).toBeTypeOf('function');
    expect(factories.slowRuntimeFactory).toBeTypeOf('function');
    expect(factories.prereadBuilder).toBeTypeOf('function');

    const fast = factories.fastRuntimeFactory!();
    const sameFast = factories.fastRuntimeFactory!();
    const worker = factories.workerRuntimeFactory!();
    expect(sameFast).not.toBe(fast); expect(sameFast.getInfo()).toMatchObject(fast.getInfo());
    expect(worker).not.toBe(fast);
    expect(fast.getInfo()).toMatchObject({ provider: config.defaults.provider, model: config.defaults.model });
    await factories.close?.();
  });
});
