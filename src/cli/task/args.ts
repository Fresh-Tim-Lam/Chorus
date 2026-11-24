/** D-157：task CLI 的共享参数解析，避免 create/run/schedule 各写一套。 */
export class UsageError extends Error {}

export interface ParsedArgs {
  positionals: string[];
  values: Map<string, string[]>;
  booleans: Set<string>;
}

export function parseArgs(argv: string[], valueFlags: string[], booleanFlags: string[] = []): ParsedArgs {
  const values = new Map<string, string[]>();
  const booleans = new Set<string>();
  const positionals: string[] = [];
  let index = 0;
  while (index < argv.length) {
    const token = argv[index] ?? '';
    if (token.startsWith('--')) {
      if (booleanFlags.includes(token)) { booleans.add(token); index += 1; continue; }
      if (!valueFlags.includes(token)) throw new UsageError(`unknown flag: ${token}`);
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('--')) throw new UsageError(`${token} requires a value`);
      const bucket = values.get(token) ?? [];
      bucket.push(value);
      values.set(token, bucket);
      index += 2;
      continue;
    }
    positionals.push(token);
    index += 1;
  }
  return { positionals, values, booleans };
}

export function lastValue(parsed: ParsedArgs, flag: string): string | undefined {
  return parsed.values.get(flag)?.slice(-1)[0];
}
