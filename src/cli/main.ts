#!/usr/bin/env node
/**
 * Chorus CLI（N1 骨架）。
 *
 * 当前命令：
 *   chorus bench --profile orchestration [--runs 3] [--out DIR] [--tasks FILE] [--config FILE]
 */
import { runBenchmark } from '../benchmarks/runner.js';

interface Args {
  profile: string;
  runs?: number;
  out?: string;
  tasks?: string;
  config?: string;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { profile: 'orchestration' };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = argv[i + 1];
    if (token === '--profile' && next) { args.profile = next; i += 1; }
    else if (token === '--runs' && next) { args.runs = Number(next); i += 1; }
    else if (token === '--out' && next) { args.out = next; i += 1; }
    else if (token === '--tasks' && next) { args.tasks = next; i += 1; }
    else if (token === '--config' && next) { args.config = next; i += 1; }
  }
  return args;
}

function main(): void {
  const [command, ...rest] = process.argv.slice(2);
  if (command !== 'bench') {
    console.error('usage: chorus bench --profile orchestration [--runs N] [--out DIR] [--tasks FILE] [--config FILE]');
    process.exitCode = 2;
    return;
  }
  const args = parseArgs(rest);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = args.out ?? `benchmarks/n1/results/${stamp}`;
  const summary = runBenchmark({
    profile: args.profile,
    outDir: out,
    runs: args.runs,
    tasksPath: args.tasks,
    configPath: args.config,
  });
  console.log(JSON.stringify(summary, null, 2));
  if (!Object.values(summary.acceptance).every(Boolean)) process.exitCode = 1;
}

main();
