#!/usr/bin/env node
/**
 * 布局 / 索引自检：根目录白名单、目录 README、docs 索引登记。
 * 用法：node scripts/check-layout.mjs
 * 退出码：0 通过 / 1 有 findings。
 * 规则见 docs/conventions/directory-organization.md 与 docs-management.md。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const findings = [];

const join = (p) => path.join(root, p);
const read = (p) => readFileSync(join(p), 'utf8');
const isDir = (p) => {
  try {
    return statSync(join(p)).isDirectory();
  } catch {
    return false;
  }
};

// 1. 根目录白名单
const rootWhitelist = new Set([
  '.git',
  '.github',
  '.chorus',
  '.refs',
  '.pnpm-store',
  'arch',
  'artifacts',
  'benchmarks',
  'config',
  'coverage',
  'dist',
  'docs',
  'evidence',
  'logs',
  'node_modules',
  'packaging',
  'research',
  'resources',
  'scripts',
  'src',
  'team',
  'tests',
  'todo',
  'tool',
  'AGENT.md',
  'AGENTS.md',
  'README.md',
  'README.en.md',
  'CHANGELOG.md',
  'LICENSE',
  'LICENSE.md',
  '.env',
  '.env.example',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'vitest.config.ts',
  'tsconfig.json',
  '.editorconfig',
  '.gitattributes',
  '.gitignore',
]);
for (const entry of readdirSync(root)) {
  if (!rootWhitelist.has(entry)) {
    findings.push(`根目录越权条目：${entry}（应归位到对应子目录或更新白名单并说明理由）`);
  }
}

// 2. 必需根文件
const requiredFiles = [
  'README.md',
  'README.en.md',
  'AGENT.md',
  'AGENTS.md',
  'package.json',
  'tsconfig.json',
  '.gitignore',
  '.gitattributes',
  '.editorconfig',
  'src/version.ts',
  'src/index.ts',
  '.chorus/metrics.yaml',
  '.chorus/runtime.json',
  '.chorus/metrics/events.jsonl',
  '.chorus/metrics/README.md',
  '.chorus/traces/trace-entry.schema.json',
  '.chorus/traces/README.md',
  '.chorus/reviews/README.md',
  'docs/experiments/experiment-log.md',
  'docs/conventions/review-protocol.md',
  'team/dispatch-log.jsonl',
];
for (const f of requiredFiles) {
  if (!existsSync(join(f))) findings.push(`缺少必需文件：${f}`);
}

// 3. 一级目录 README
const requiredDirs = [
  'src',
  'tests',
  'docs',
  'evidence',
  'team',
  'team/memory',
  'todo',
  '.chorus',
  'arch',
  'scripts',
  'resources',
  'config',
  'packaging',
  'artifacts',
  'logs',
  'benchmarks',
  'research',
  'tool',
];
for (const d of requiredDirs) {
  if (!isDir(d)) {
    findings.push(`缺少目录：${d}`);
  } else if (!existsSync(join(d, 'README.md'))) {
    findings.push(`${d}/ 缺少 README.md（目录职责语料）`);
  }
}

// 4. src 模块 README
const srcModules = ['benchmarks', 'config', 'daemon', 'desktop', 'runtime', 'team', 'tasks', 'mechanisms', 'metrics', 'traces', 'review', 'policy', 'report', 'cli'];
for (const m of srcModules) {
  if (!existsSync(join(`src/${m}/README.md`))) findings.push(`src/${m}/ 缺少 README.md`);
}
const srcIndex = existsSync(join('src/README.md')) ? read('src/README.md') : '';
for (const m of srcModules) {
  if (!srcIndex.includes(`${m}/README.md`)) {
    findings.push(`src/README.md 未登记模块：${m}/README.md`);
  }
}

// 5. docs 结构
const docsSubdirs = ['conventions', 'guides', 'reference', 'design', 'experiments', 'sessions', 'prompts', 'refs', 'working'];
const docsIndex = existsSync(join('docs/README.md')) ? read('docs/README.md') : '';
for (const entry of readdirSync(join('docs'))) {
  if (entry === 'README.md') continue;
  if (!isDir(`docs/${entry}`)) findings.push(`docs 根不允许非目录文件：${entry}`);
}
for (const sub of docsSubdirs) {
  if (!isDir(`docs/${sub}`)) {
    findings.push(`缺少 docs 子目录：docs/${sub}/`);
    continue;
  }
  const readmePath = `docs/${sub}/README.md`;
  if (!existsSync(join(readmePath))) {
    findings.push(`缺少 ${readmePath}`);
    continue;
  }
  if (!docsIndex.includes(`${sub}/README.md`)) findings.push(`docs/README.md 未登记子目录入口：docs/${sub}/README.md`);
  const readme = read(readmePath);
  for (const file of readdirSync(join(`docs/${sub}`))) {
    if (!file.endsWith('.md') || file === 'README.md') continue;
    if (!readme.includes(file)) findings.push(`${readmePath} 未登记文档：${sub}/${file}`);
  }
}

// 6. 任务类与机制开关口径存在（文本级，防止文件空壳）
const metricsYaml = existsSync(join('.chorus/metrics.yaml')) ? read('.chorus/metrics.yaml') : '';
for (const token of ['project: "Chorus"', 'mechanisms:', 'metrics:', 'task_classes:']) {
  if (!metricsYaml.includes(token)) findings.push(`.chorus/metrics.yaml 缺少关键段：${token}`);
}

if (findings.length > 0) {
  console.error(`layout check FAILED（${findings.length} 项）：`);
  for (const f of findings) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('layout OK: 根白名单、目录 README、docs 索引、关键文件均通过');
