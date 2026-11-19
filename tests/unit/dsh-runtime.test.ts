import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readLeadSession, writeLeadSession } from '../../src/runtime/session/lead-session';
import {
  DSH_ELECTRON_RUN_AS_NODE_ENV,
  DSH_LEAD_DEFAULTS,
  DSH_PERMISSION_MODE_ENV,
  DSH_READ_ONLY_MODE,
  DshRuntime,
  DshRuntimeError,
  classifyRuntimeError,
  redactSecrets,
  resolveDshApiKey,
  sanitizeLeadRuntimeEnv,
  type HarnessLike,
} from '../../src/runtime/session/dsh-runtime';

const roots: string[] = [];

function newRepo(envContent?: string): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-runtime-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  if (envContent !== undefined) writeFileSync(path.join(root, '.env'), envContent);
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('runtime helpers', () => {
  it('classifies SDK/runtime errors into stable categories', () => {
    expect(classifyRuntimeError({ name: 'TransportClosedError', message: 'gone' })).toBe('runtime-exit');
    expect(classifyRuntimeError({ name: 'RequestTimeoutError', message: 'slow' })).toBe('timeout');
    expect(classifyRuntimeError({ name: 'JsonRpcResponseError', message: 'bad' })).toBe('protocol');
    expect(classifyRuntimeError(new Error('spawn ENOENT'))).toBe('dependency');
    expect(classifyRuntimeError(new Error('401 unauthorized: invalid api key'))).toBe('auth');
    expect(classifyRuntimeError(new Error('something odd'))).toBe('unknown');
  });

  it('forces read-only permission mode and sanitizes dangerous host env', () => {
    expect(DSH_READ_ONLY_MODE).toBe('read-only');
    const cleanHost = sanitizeLeadRuntimeEnv({ PATH: 'x' });
    expect(cleanHost.env[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect(cleanHost.hostPermissionMode).toBeNull();
    expect(cleanHost.overridden).toBe(false);

    for (const dangerous of ['danger-full-access', 'workspace-write']) {
      const sanitized = sanitizeLeadRuntimeEnv({ [DSH_PERMISSION_MODE_ENV]: dangerous, PATH: 'x' });
      expect(sanitized.env[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
      expect(sanitized.env.PATH).toBe('x');
      expect(sanitized.hostPermissionMode).toBe(dangerous);
      expect(sanitized.overridden).toBe(true);
    }

    const alreadyReadOnly = sanitizeLeadRuntimeEnv({ [DSH_PERMISSION_MODE_ENV]: 'read-only' });
    expect(alreadyReadOnly.env[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect(alreadyReadOnly.overridden).toBe(false);
  });

  it('adds ELECTRON_RUN_AS_NODE only for Electron hosts while keeping read-only', () => {
    const nodeHost = sanitizeLeadRuntimeEnv({ PATH: 'x' }, { electronHost: false });
    expect(nodeHost.electronHost).toBe(false);
    expect(nodeHost.env[DSH_ELECTRON_RUN_AS_NODE_ENV]).toBeUndefined();
    expect(nodeHost.env[DSH_PERMISSION_MODE_ENV]).toBe('read-only');

    const electronHost = sanitizeLeadRuntimeEnv(
      { PATH: 'x', [DSH_PERMISSION_MODE_ENV]: 'danger-full-access' },
      { electronHost: true },
    );
    expect(electronHost.electronHost).toBe(true);
    expect(electronHost.electronRunAsNode).toBe(true);
    expect(electronHost.env[DSH_ELECTRON_RUN_AS_NODE_ENV]).toBe('1');
    expect(electronHost.env[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect(electronHost.env.PATH).toBe('x');
    expect(electronHost.overridden).toBe(true);
  });

  it('redacts long secrets from text', () => {
    const secret = 'sk-test-secret-value-1234567890';
    const text = `failed with key ${secret} in message`;
    expect(redactSecrets(text, [secret])).toBe('failed with key [REDACTED] in message');
    expect(redactSecrets(text, ['short'])).toBe(text);
  });

  it('resolves the api key from env first, then repo .env, and never exposes it in errors', () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-from-dotenv-abcdef\nOTHER=1\n');
    expect(resolveDshApiKey({ repoRoot: root, env: {} })).toMatchObject({ key: 'sk-from-dotenv-abcdef', source: '.env' });
    expect(resolveDshApiKey({ repoRoot: root, env: { DEEPSEEK_API_KEY: 'sk-from-env' } })).toMatchObject({ key: 'sk-from-env', source: 'env' });
    expect(resolveDshApiKey({ repoRoot: newRepo(), env: {} })).toEqual({ source: 'missing' });
  });
});

describe('DshRuntime with injected fake harness', () => {
  function captureFactory(harness: HarnessLike, captures: Array<Record<string, unknown>>) {
    return async (launch: Record<string, unknown>): Promise<HarnessLike> => {
      captures.push(launch);
      return harness;
    };
  }

  it('runs one turn using the documented lead defaults and closes', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const captures: Array<Record<string, unknown>> = [];
    let closed = 0;
    const harness: HarnessLike = {
      async run(prompt: string) {
        expect(prompt).toBe('只回复 CHORUS_LEAD_OK，不要修改任何文件');
        return { finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake', events: [{}], notifications: [{}, {}] };
      },
      async close() {
        closed += 1;
      },
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: captureFactory(harness, captures) as never });
    const result = await runtime.runLeadTurn('只回复 CHORUS_LEAD_OK，不要修改任何文件');
    expect(result).toMatchObject({ finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake', events: 1, notifications: 2 });
    expect(DSH_LEAD_DEFAULTS.maxTokens).toBe(4096);
    expect(captures[0]).toMatchObject({
      profile: DSH_LEAD_DEFAULTS.profile,
      provider: DSH_LEAD_DEFAULTS.provider,
      model: DSH_LEAD_DEFAULTS.model,
      maxTokens: 4096,
    });
    expect(String(captures[0]?.dshHome)).toBe(path.join(root, '.chorus', 'runtime', 'dsh-home'));
    expect((captures[0]?.env as Record<string, string>)?.DEEPSEEK_API_KEY).toBe('sk-dotenv-placeholder-123');
    expect((captures[0]?.env as Record<string, string>)?.[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect(runtime.getInfo()).toMatchObject({ permissionMode: 'read-only', hostPermissionMode: null, permissionOverridden: false });
    await runtime.close();
    expect(closed).toBe(1);
    await runtime.close();
    expect(closed).toBe(1);
    await expect(runtime.runLeadTurn('after close')).rejects.toMatchObject({ category: 'runtime-closed' });
  });

  it('overrides dangerous inherited env in the actual harness launch', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const captures: Array<Record<string, unknown>> = [];
    const harness: HarnessLike = {
      run: async () => ({ finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake' }),
      close: async () => undefined,
    };
    const runtime = new DshRuntime({
      repoRoot: root,
      env: { [DSH_PERMISSION_MODE_ENV]: 'danger-full-access', PATH: 'x' },
      harnessFactory: captureFactory(harness, captures) as never,
    });
    await runtime.runLeadTurn('hello');
    expect((captures[0]?.env as Record<string, string>)?.[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect((captures[0]?.env as Record<string, string>)?.PATH).toBe('x');
    expect(runtime.getInfo()).toMatchObject({ permissionMode: 'read-only', hostPermissionMode: 'danger-full-access', permissionOverridden: true });
    await runtime.close();
  });

  it('injects ELECTRON_RUN_AS_NODE in the harness launch for Electron hosts only', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const run = async ({ electronHost }: { electronHost: boolean }) => {
      const captures: Array<Record<string, unknown>> = [];
      const harness: HarnessLike = {
        run: async () => ({ finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake' }),
        close: async () => undefined,
      };
      const runtime = new DshRuntime({ repoRoot: root, env: { PATH: 'x' }, electronHost, harnessFactory: captureFactory(harness, captures) as never });
      await runtime.runLeadTurn('hello');
      await runtime.close();
      return { captured: captures[0]?.env as Record<string, string>, info: runtime.getInfo() };
    };
    const electron = await run({ electronHost: true });
    expect(electron.captured[DSH_ELECTRON_RUN_AS_NODE_ENV]).toBe('1');
    expect(electron.captured[DSH_PERMISSION_MODE_ENV]).toBe('read-only');
    expect(electron.info).toMatchObject({ electronHost: true, electronRunAsNode: true, permissionMode: 'read-only' });

    const node = await run({ electronHost: false });
    expect(node.captured[DSH_ELECTRON_RUN_AS_NODE_ENV]).toBeUndefined();
    expect(node.info).toMatchObject({ electronHost: false, electronRunAsNode: false });
  });

  it('enforces turn timeout and reaps the runtime', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    let closed = 0;
    const never: HarnessLike = {
      run: () => new Promise(() => undefined),
      async close() {
        closed += 1;
      },
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, timeoutMs: 30, harnessFactory: (async () => never) as never });
    await expect(runtime.runLeadTurn('slow')).rejects.toBeInstanceOf(DshRuntimeError);
    await expect(runtime.runLeadTurn('slow')).rejects.toMatchObject({ category: 'runtime-closed' });
    expect(closed).toBe(1);
  });

  it('fails with auth category when no key is configured', async () => {
    const root = newRepo();
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: (async () => ({ run: async () => ({}), close: async () => undefined })) as never });
    await expect(runtime.runLeadTurn('hello')).rejects.toMatchObject({ category: 'auth' });
  });

  it('redacts the api key if a harness factory error contains it', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const leaky = async (): Promise<HarnessLike> => {
      throw new Error('spawn failed with env sk-dotenv-placeholder-123');
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: leaky as never });
    const error = await runtime.runLeadTurn('hello').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DshRuntimeError);
    expect((error as DshRuntimeError).message).not.toContain('sk-dotenv-placeholder-123');
    expect((error as DshRuntimeError).message).toContain('[REDACTED]');
  });

  it('persists the lead session id after a successful first turn', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const prompts: string[] = [];
    const harness: HarnessLike = {
      run: async (prompt) => {
        prompts.push(prompt);
        return { finalResponse: 'STORED', finishReason: 'completed', sessionId: 'session-first' };
      },
      close: async () => undefined,
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: (async () => harness) as never });
    const result = await runtime.runLeadTurn('记住数字 42，只回复 STORED');
    await runtime.close();
    expect(result).toMatchObject({ finalResponse: 'STORED', resumed: false, resumeReason: 'no-saved-session', sessionId: 'session-first' });
    expect(prompts).toEqual(['记住数字 42，只回复 STORED']);
    expect(readLeadSession(root)).toMatchObject({ sessionId: 'session-first' });
  });

  it('resumes the saved session and reports resumed=true', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    writeLeadSession(root, { sessionId: 'session-saved', dshHome: 'home' });
    const calls: string[] = [];
    const harness: HarnessLike = {
      run: async () => {
        calls.push('run');
        return {};
      },
      resumeSession: async (sessionId) => {
        calls.push(`resume:${sessionId}`);
        return {
          run: async (prompt) => {
            calls.push(`session.run:${prompt}`);
            return { finalResponse: '42', finishReason: 'completed', sessionId };
          },
        };
      },
      close: async () => undefined,
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: (async () => harness) as never });
    const result = await runtime.runLeadTurn('我让你记住的数字是多少？只回复数字');
    await runtime.close();
    expect(result).toMatchObject({ finalResponse: '42', resumed: true, resumeReason: null, sessionId: 'session-saved' });
    expect(calls).toEqual(['resume:session-saved', 'session.run:我让你记住的数字是多少？只回复数字']);
  });

  it('falls back to a new session when resume fails, recording resumed=false/reason', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    writeLeadSession(root, { sessionId: 'session-gone', dshHome: 'home' });
    const calls: string[] = [];
    const harness: HarnessLike = {
      run: async () => {
        calls.push('run');
        return { finalResponse: 'NEW', finishReason: 'completed', sessionId: 'session-fallback' };
      },
      resumeSession: async () => {
        calls.push('resume');
        throw new Error('session not found in persistence store');
      },
      close: async () => undefined,
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: (async () => harness) as never });
    const result = await runtime.runLeadTurn('hello');
    await runtime.close();
    expect(result).toMatchObject({ finalResponse: 'NEW', resumed: false, sessionId: 'session-fallback' });
    expect(result.resumeReason).toContain('resume-failed');
    expect(result.resumeReason).toContain('session not found');
    expect(calls).toEqual(['resume', 'run']);
    expect(readLeadSession(root)).toMatchObject({ sessionId: 'session-fallback' });
  });

  it('falls back with harness-no-resume-support when the harness cannot resume', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    writeLeadSession(root, { sessionId: 'session-old', dshHome: 'home' });
    const harness: HarnessLike = {
      run: async () => ({ finalResponse: 'NEW2', finishReason: 'completed', sessionId: 'session-new2' }),
      close: async () => undefined,
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, harnessFactory: (async () => harness) as never });
    const result = await runtime.runLeadTurn('hello');
    await runtime.close();
    expect(result).toMatchObject({ finalResponse: 'NEW2', resumed: false, resumeReason: 'harness-no-resume-support' });
    expect(readLeadSession(root)).toMatchObject({ sessionId: 'session-new2' });
  });

  it('supports a custom worker sessionFile without touching lead-session.json', async () => {
    const root = newRepo('DEEPSEEK_API_KEY=sk-dotenv-placeholder-123\n');
    const customFile = path.join(root, '.chorus', 'runtime', 'worker-session.json');
    const harness: HarnessLike = {
      run: async () => ({ finalResponse: 'WORKER_OK', finishReason: 'completed', sessionId: 'session-worker' }),
      close: async () => undefined,
    };
    const runtime = new DshRuntime({ repoRoot: root, env: {}, sessionFile: customFile, maxTokens: 8192, harnessFactory: (async () => harness) as never });
    expect(runtime.getInfo().sessionFile).toBe(customFile);
    expect(runtime.getInfo().maxTokens).toBe(8192);
    const result = await runtime.runLeadTurn('worker task');
    await runtime.close();
    expect(result).toMatchObject({ finalResponse: 'WORKER_OK', sessionId: 'session-worker' });
    expect(existsSync(path.join(root, '.chorus', 'runtime', 'lead-session.json'))).toBe(false);
    expect(JSON.parse(readFileSync(customFile, 'utf8'))).toMatchObject({ schema: 'chorus/lead-session/v1', sessionId: 'session-worker' });
  });
});
