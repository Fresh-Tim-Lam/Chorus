/**
 * `chorus pre-read summary ...`：Pre-Read 摘要 owner 流程最小 CLI（A3）。
 *
 * 用法：
 *   chorus pre-read summary submit --protocol <id|path> --file <summary-file> --clause-ref <ref>... [--protocol-file <p>] [--protocol-id <id>] [--protocol-hash <sha256>] [--by <owner>]
 *   chorus pre-read summary approve --protocol <id> --version <n> --by <owner> [--note <text>]
 *   chorus pre-read summary deprecate --protocol <id> --version <n> [--by <owner>]
 *   chorus pre-read summary list [--protocol <id>] [--json]
 *
 * 只做参数/输出；校验、hash、append-only 在 contracts/pre-read 与 daemon/pre-read。
 * S1–S5 未拍板，MVP 默认在输出中标注“待拍板可回退”；P0 无认证。
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { PreReadSummaryStore, sha256Bytes } from '../../daemon/pre-read/summary-store.js';

export interface PreReadCliOptions {
  rootDir?: string;
  now?: () => number;
}

export interface PreReadCliResult {
  exitCode: number;
  stdout: string[];
  stderr: string[];
}

interface Parsed {
  positionals: string[];
  values: Map<string, string[]>;
  booleans: Set<string>;
}

const PENDING_NOTE = 'S1–S5 pending: MVP defaults (owner self-approval, fail-closed, append-only, no full-text fallback/UI) — 待拍板可回退';
const USAGE = [
  'usage: chorus pre-read summary <command>',
  '',
  '  submit --protocol <id|path> --file <summary-file> --clause-ref <ref>... [--protocol-file <p>] [--protocol-id <id>] [--protocol-hash <hash>] [--by <owner>]',
  '  approve --protocol <id> --version <n> --by <owner> [--note <text>]',
  '  deprecate --protocol <id> --version <n> [--by <owner>]',
  '  list [--protocol <id>] [--json]',
  '',
  `note: ${PENDING_NOTE}`,
  'exit code: 0 success / 1 business rejection / 2 usage or IO error',
].join('\n');

class UsageError extends Error {}

function parse(argv: string[], valueFlags: string[], booleanFlags: string[], repeatFlags: string[] = []): Parsed {
  const values = new Map<string, string[]>();
  const booleans = new Set<string>();
  const positionals: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index] ?? '';
    if (!token.startsWith('--')) { positionals.push(token); continue; }
    if (booleanFlags.includes(token)) { booleans.add(token); continue; }
    if (!valueFlags.includes(token) && !repeatFlags.includes(token)) throw new UsageError(`unknown flag: ${token}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new UsageError(`${token} requires a value`);
    const bucket = values.get(token) ?? [];
    if (!repeatFlags.includes(token) && bucket.length > 0) throw new UsageError(`${token} may only be supplied once`);
    bucket.push(value);
    values.set(token, bucket);
    index += 1;
  }
  return { positionals, values, booleans };
}

function last(parsed: Parsed, flag: string): string | undefined {
  const bucket = parsed.values.get(flag);
  return bucket?.[bucket.length - 1];
}

function requirePositionals(parsed: Parsed, count: number, command: string): void {
  if (parsed.positionals.length !== count) throw new UsageError(`${command} expects ${count === 0 ? 'no positional arguments' : `${count} positional argument(s)`}`);
}

function parseVersion(parsed: Parsed): number {
  const raw = last(parsed, '--version');
  if (!raw) throw new UsageError('--version is required');
  const version = Number(raw);
  if (!Number.isInteger(version) || version < 1) throw new UsageError('--version must be an integer >= 1');
  return version;
}

function resolveProtocol(parsed: Parsed): { protocolId: string; protocolHash: string } {
  const value = last(parsed, '--protocol');
  if (!value) throw new UsageError('--protocol is required (id or existing protocol path)');
  const explicitFile = last(parsed, '--protocol-file');
  const protocolPath = explicitFile ?? (existsSync(value) && statSync(value).isFile() ? value : undefined);
  if (protocolPath) {
    const text = readFileSync(protocolPath, 'utf8');
    const protocolId = last(parsed, '--protocol-id') ?? path.basename(protocolPath).replace(/\.[^.]+$/, '');
    const explicitHash = last(parsed, '--protocol-hash');
    return { protocolId, protocolHash: explicitHash ?? sha256Bytes(text) };
  }
  const hash = last(parsed, '--protocol-hash');
  if (!hash) throw new UsageError('--protocol-hash is required when --protocol is an id, not a file');
  return { protocolId: value, protocolHash: hash };
}

function formatArtifact(artifact: { summary_version: number; summary_status: string; summary_hash: string; summary_ref: string; protocol_id: string }): string {
  return `v${artifact.summary_version}  ${artifact.summary_status.padEnd(10)}  ${artifact.summary_hash.slice(0, 12)}  ${artifact.summary_ref}`;
}

export function runPreReadCommand(argv: string[], options: PreReadCliOptions = {}): PreReadCliResult {
  const stdout: string[] = [];
  const stderr: string[] = [];
  try {
    const [subcommand, ...rest] = argv;
    if (!subcommand || subcommand === 'help' || subcommand === '--help') {
      stdout.push(USAGE);
      return { exitCode: subcommand ? 0 : 2, stdout, stderr };
    }
    if (subcommand !== 'summary') throw new UsageError(`unknown pre-read command: ${subcommand}`);
    const [action, ...args] = rest;
    if (!action || action === 'help' || action === '--help') { stdout.push(USAGE); return { exitCode: action ? 0 : 2, stdout, stderr }; }
    const store = new PreReadSummaryStore({ rootDir: options.rootDir ?? process.cwd(), now: options.now });
    if (action === 'submit') {
      const parsed = parse(args, ['--protocol', '--protocol-file', '--protocol-id', '--protocol-hash', '--file', '--by'], [], ['--clause-ref']);
      requirePositionals(parsed, 0, 'summary submit');
      const protocol = resolveProtocol(parsed);
      const summaryFile = last(parsed, '--file');
      if (!summaryFile) throw new UsageError('--file is required');
      const summaryText = readFileSync(summaryFile, 'utf8').trim();
      if (!summaryText) throw new UsageError('summary file is empty');
      const clauseRefs = parsed.values.get('--clause-ref') ?? [];
      if (clauseRefs.length === 0) throw new UsageError('at least one --clause-ref is required');
      const result = store.submit({ ...protocol, summaryText, clauseRefs, by: last(parsed, '--by') ?? 'owner' });
      if (!result.ok) { stderr.push(`submit rejected: ${result.code}: ${result.detail}`); return { exitCode: 1, stdout, stderr }; }
      stdout.push(`submitted ${result.value.protocol_id} v${result.value.summary_version} (${result.value.summary_status}) ${result.value.summary_ref}`);
      stdout.push(`summary_hash=${result.value.summary_hash} protocol_hash=${result.value.protocol_hash}`);
      stdout.push(`note: ${PENDING_NOTE}`);
      return { exitCode: 0, stdout, stderr };
    }
    if (action === 'approve') {
      const parsed = parse(args, ['--protocol', '--version', '--by', '--note'], []);
      requirePositionals(parsed, 0, 'summary approve');
      const protocolId = last(parsed, '--protocol');
      const by = last(parsed, '--by');
      if (!protocolId) throw new UsageError('--protocol is required');
      if (!by) throw new UsageError('--by is required');
      const result = store.approve(protocolId, parseVersion(parsed), by, last(parsed, '--note'));
      if (!result.ok) { stderr.push(`approve rejected: ${result.code}: ${result.detail}`); return { exitCode: 1, stdout, stderr }; }
      stdout.push(`approved ${protocolId} v${result.value.summary_version} by ${result.value.approved_by}`);
      stdout.push(`note: ${PENDING_NOTE}`);
      return { exitCode: 0, stdout, stderr };
    }
    if (action === 'deprecate') {
      const parsed = parse(args, ['--protocol', '--version', '--by'], []);
      requirePositionals(parsed, 0, 'summary deprecate');
      const protocolId = last(parsed, '--protocol');
      if (!protocolId) throw new UsageError('--protocol is required');
      const result = store.deprecate(protocolId, parseVersion(parsed), last(parsed, '--by'));
      if (!result.ok) { stderr.push(`deprecate rejected: ${result.code}: ${result.detail}`); return { exitCode: 1, stdout, stderr }; }
      stdout.push(`deprecated ${protocolId} v${result.value.summary_version}`);
      stdout.push(`note: ${PENDING_NOTE}`);
      return { exitCode: 0, stdout, stderr };
    }
    if (action === 'list') {
      const parsed = parse(args, ['--protocol'], ['--json']);
      requirePositionals(parsed, 0, 'summary list');
      const protocolId = last(parsed, '--protocol');
      if (protocolId) {
        const listed = store.listVersions(protocolId);
        if (listed.corrupt.length > 0) { stderr.push(`corrupt versions: ${listed.corrupt.join(',')}`); return { exitCode: 1, stdout, stderr }; }
        if (parsed.booleans.has('--json')) { stdout.push(JSON.stringify(listed.versions, null, 2)); return { exitCode: 0, stdout, stderr }; }
        if (listed.versions.length === 0) stdout.push(`no summaries for ${protocolId}`);
        else for (const artifact of listed.versions) stdout.push(formatArtifact(artifact));
        stdout.push(`note: ${PENDING_NOTE}`);
        return { exitCode: 0, stdout, stderr };
      }
      const protocols = store.listProtocols();
      if (protocols.length === 0) { stdout.push('no summaries'); return { exitCode: 0, stdout, stderr }; }
      const all = protocols.flatMap((id) => store.listVersions(id).versions);
      if (parsed.booleans.has('--json')) { stdout.push(JSON.stringify(all, null, 2)); return { exitCode: 0, stdout, stderr }; }
      for (const artifact of all) stdout.push(formatArtifact(artifact));
      stdout.push(`note: ${PENDING_NOTE}`);
      return { exitCode: 0, stdout, stderr };
    }
    throw new UsageError(`unknown summary command: ${action}`);
  } catch (error) {
    if (error instanceof UsageError) { stderr.push(`chorus pre-read: ${error.message}`); stderr.push(USAGE); return { exitCode: 2, stdout, stderr }; }
    stderr.push(`chorus pre-read: ${error instanceof Error ? error.message : String(error)}`);
    return { exitCode: 2, stdout, stderr };
  }
}
