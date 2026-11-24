#!/usr/bin/env node
/**
 * Chorus CLIï¼ˆN1 éª¨æž¶ï¼‰ã€‚
 *
 * å½“å‰å‘½ä»¤ï¼š
 *   chorus bench --profile orchestration [--runs 3] [--out DIR] [--tasks FILE] [--config FILE]
 *   chorus pre-read summary submit|approve|deprecate|list ...
 *   chorus task create|list|show|claim|complete ...ï¼ˆæŒä¹…ä»»åŠ¡æ¿ï¼Œè§ `task-command.ts`ï¼‰
 */
import { runBenchmark } from '../benchmarks/runner.js';
import { writeReport } from '../report/html.js';
import { runTaskCommand } from './task-command.js';
import { runTaskCliCommand } from './task/run.js';
import { runPreReadCommand } from './pre-read/command.js';
import { runEvidenceCommand } from './evidence/command.js'; import { runDecisionCommand } from './decision/command.js';
import { parseBenchmarkArgs } from './args/benchmark-args.js';

function main(): void {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'task' && (rest[0] === 'run' || rest[0] === 'schedule')) { void runTaskCliCommand(rest); return; }
  if (command === 'task') {
    runTaskCommand(rest);
    return;
  }
  if (command === 'decision') { void runDecisionCommand(rest); return; }
  if (command === 'evidence') {
    const result = runEvidenceCommand(rest);
    for (const line of result.stdout) console.log(line);
    for (const line of result.stderr) console.error(line);
    if (result.exitCode !== 0) process.exitCode = result.exitCode;
    return;
  }
  if (command === 'pre-read') {
    const result = runPreReadCommand(rest);
    for (const line of result.stdout) console.log(line);
    for (const line of result.stderr) console.error(line);
    if (result.exitCode !== 0) process.exitCode = result.exitCode;
    return;
  }
  if (command === 'report') {
    const args = parseBenchmarkArgs(rest);
    if (!args.run) {
      console.error('usage: chorus report --run <run-dir> [--tasks FILE]');
      process.exitCode = 2;
      return;
    }
    const file = writeReport(args.run, undefined, args.tasks);
    console.log(file);
    return;
  }
  if (command !== 'bench') {
    console.error('usage: chorus bench --profile orchestration [--runs N] [--out DIR] [--tasks FILE] [--config FILE]');
    console.error('       chorus report --run <run-dir> [--tasks FILE]');
    console.error('       chorus task create --title <t> [--acceptance <a>] [--write-scope <p>]...');
    console.error('       chorus pre-read summary submit|approve|deprecate|list ...');
    console.error('       chorus decision create --file <decision.json> [--base-url URL]');
    console.error('       chorus evidence rebind --path <workspace-relative-path> [--root DIR]');
    console.error('       chorus task list [--json] | show <id> | claim <id> --agent <n> | complete <id> --agent <n> --evidence <p>...');
    process.exitCode = 2;
    return;
  }
  const args = parseBenchmarkArgs(rest);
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
