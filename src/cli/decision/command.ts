/** D-114/D-140：chorus decision create --file <json> [--base-url URL]，走 contracts 的唯一校验口径。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { validateDecisionInput } from '../../contracts/decision/validation.js';
import { DecisionClient, DecisionClientError } from '../../runtime/decision/decision-client.js';

function parse(args: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i] ?? '';
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = args[i + 1];
    if (next && !next.startsWith('--')) { out[key] = next; i += 1; }
    else out[key] = 'true';
  }
  return out;
}

export async function runDecisionCommand(args: string[]): Promise<void> {
  const [subcommand, ...rest] = args;
  if (subcommand !== 'create') {
    console.error('usage: chorus decision create --file <decision.json> [--base-url URL]');
    process.exitCode = 2;
    return;
  }
  const opts = parse(rest);
  const file = typeof opts.file === 'string' ? opts.file : '';
  if (file === '') {
    console.error('missing --file');
    process.exitCode = 2;
    return;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path.resolve(process.cwd(), file), 'utf8'));
  } catch (error) {
    console.error(`invalid-decision-json: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
    return;
  }
  const validated = validateDecisionInput(raw, Date.now());
  if (!validated.ok) {
    console.error(`invalid-decision: ${validated.detail}`);
    process.exitCode = 2;
    return;
  }
  const client = new DecisionClient({ baseUrl: opts['base-url'] ?? 'http://127.0.0.1:5178' });
  try {
    const result = await client.create(validated.value);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    if (error instanceof DecisionClientError) console.error(`decision-create-failed: ${error.code}: ${error.message}`);
    else console.error(`decision-create-failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
