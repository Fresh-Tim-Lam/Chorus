/** chorusd CLI 配置解析（task-83）：显式分离 app root（代码/资源）与 workspace root（数据）。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { resolveAppPaths } from './app-paths.js';
import { DEFAULT_DAEMON_HOST, DEFAULT_DAEMON_PORT } from './daemon-control.js';
import { readWorkspaceIdentity, type WorkspaceIdentity } from '../workspace/workspace-identity.js';

export interface CliConfig {
  appRoot: string;
  workspaceRoot: string;
  workspaceName: string;
  workspaceKind: WorkspaceIdentity['kind'];
  rendererDir: string;
  assetsDir: string;
  version: string;
  appName: string;
  appId: string;
  workspaceId: string;
  host: string;
  port: number;
  /** SIGTERM/SIGINT 后等待 running command 完成的毫秒上限（--drain-timeout 秒，默认 30s）。 */
  drainTimeoutMs: number;
}

export interface ParsedArgv {
  flags: Set<string>;
  values: Map<string, string>;
}

export function parseArgv(argv: string[]): ParsedArgv {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (!argument.startsWith('--')) continue;
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith('--')) {
      values.set(argument.slice(2), next);
      index += 1;
    } else {
      flags.add(argument.slice(2));
    }
  }
  return { flags, values };
}

function readVersion(appRoot: string): string {
  try {
    const packageJson = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf8')) as { version?: unknown };
    return typeof packageJson.version === 'string' ? packageJson.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

export function resolveConfig(values: Map<string, string>, options: { moduleDir: string; cwd: string; env?: NodeJS.ProcessEnv }): CliConfig {
  const workspaceRoot = path.resolve(values.get('workspace-root') ?? options.cwd);
  const appPaths = resolveAppPaths({
    moduleDir: options.moduleDir,
    appRoot: values.get('app-root'),
    rendererDir: values.get('renderer-dir'),
    assetsDir: values.get('assets-dir'),
  });
  const identity = readWorkspaceIdentity(workspaceRoot);
  return {
    ...appPaths,
    workspaceRoot,
    workspaceName: values.get('workspace-name') ?? identity.name,
    workspaceKind: identity.kind,
    version: values.get('version') ?? readVersion(appPaths.appRoot),
    appName: values.get('app-name') ?? 'Chorus',
    appId: values.get('app-id') ?? 'ai.chorus.desktop',
    workspaceId: values.get('workspace-id') ?? identity.id,
    host: values.get('host') ?? DEFAULT_DAEMON_HOST,
    port: Number(values.get('port') ?? DEFAULT_DAEMON_PORT) || DEFAULT_DAEMON_PORT,
    drainTimeoutMs: Math.max(0, Number(values.get('drain-timeout') ?? 30) * 1000) || 0,
  };
}
