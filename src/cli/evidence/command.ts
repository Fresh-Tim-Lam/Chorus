/** D-138：chorus evidence rebind --path <workspace-relative-path> [--root DIR] [--workspace-id ID] */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { rebindEvidenceRefsForFile } from '../../daemon/decisions/evidence-rebind.js';
import { workspaceIdForRoot } from '../../daemon/decisions/evidence-binding-overlay.js';

export interface EvidenceCommandResult {
  stdout: string[];
  stderr: string[];
  exitCode: number;
}

function parse(args: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i] ?? '';
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = args[i + 1];
    if (next && !next.startsWith('--')) {
      out[key] = next;
      i += 1;
    } else {
      out[key] = 'true';
    }
  }
  return out;
}

export function runEvidenceCommand(args: string[]): EvidenceCommandResult {
  const [subcommand, ...rest] = args;
  if (subcommand !== 'rebind') {
    return { stdout: [], stderr: ['usage: chorus evidence rebind --path <workspace-relative-path> [--root DIR] [--workspace-id ID]'], exitCode: 2 };
  }
  const opts = parse(rest);
  const relative = typeof opts.path === 'string' ? opts.path : '';
  if (relative === '') {
    return { stdout: [], stderr: ['missing --path'], exitCode: 2 };
  }
  const root = path.resolve(typeof opts.root === 'string' ? opts.root : process.cwd());
  const resolved = path.resolve(root, relative);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    return { stdout: [], stderr: ['--path must stay inside the workspace'], exitCode: 2 };
  }
  let content: string;
  try {
    content = readFileSync(resolved, 'utf8');
  } catch {
    return { stdout: [], stderr: [`cannot read evidence file: ${relative}`], exitCode: 2 };
  }
  const summary = rebindEvidenceRefsForFile({
    rootDir: root,
    workspaceId: opts['workspace-id'] ?? workspaceIdForRoot(root),
    path: relative.replace(/\\/g, '/'),
    newContent: content,
    source: 'cli',
  });
  return { stdout: [JSON.stringify(summary, null, 2)], stderr: [], exitCode: 0 };
}
