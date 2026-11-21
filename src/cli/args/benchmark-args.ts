/** `chorus bench/report` 的参数解析（从 main.ts 拆出以保持 CLI 根文件行数棘轮）。 */
export interface BenchmarkArgs {
  profile: string;
  runs?: number;
  out?: string;
  tasks?: string;
  config?: string;
  run?: string;
}

export function parseBenchmarkArgs(argv: string[]): BenchmarkArgs {
  const args: BenchmarkArgs = { profile: 'orchestration' };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const next = argv[index + 1];
    if (token === '--profile' && next) { args.profile = next; index += 1; }
    else if (token === '--runs' && next) { args.runs = Number(next); index += 1; }
    else if (token === '--out' && next) { args.out = next; index += 1; }
    else if (token === '--tasks' && next) { args.tasks = next; index += 1; }
    else if (token === '--config' && next) { args.config = next; index += 1; }
    else if (token === '--run' && next) { args.run = next; index += 1; }
  }
  return args;
}
