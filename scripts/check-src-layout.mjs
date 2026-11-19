#!/usr/bin/env node
/**
 * src 目录结构守卫（task-95 / D-103 G1–G9）。
 * 用法：node scripts/check-src-layout.mjs [--selftest]
 * 旧违规从 scripts/layout-debt.json 登记为 WARN；新违规/债务增长 FAIL。
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeLayout } from './src-layout-core.mjs';
import { runSelftest } from './src-layout-selftest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative, fallback) => {
  const file = path.join(root, relative);
  if (!existsSync(file)) throw new Error(`missing required baseline: ${relative}`);
  return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
};

try {
  if (process.argv.includes('--selftest')) {
    const result = runSelftest();
    if (!result.ok) {
      console.error(`src-layout selftest FAILED: 未捕获规则 ${result.expected.filter((rule) => !result.detected.includes(rule)).join(', ')}；production batch=${result.batch}；expired=${result.expired.length}`);
      process.exit(1);
    }
    console.log(`src-layout selftest OK: detected ${result.detected.join(', ')}；production batch=${result.batch}；expired=${result.expired.length}`);
    process.exit(0);
  }

  const { findings, usedDebt, debt } = analyzeLayout({
    repoRoot: root,
    baseline: readJson('scripts/granularity-baseline.json'),
    debt: readJson('scripts/layout-debt.json'),
    shims: readJson('scripts/legacy-shims.json'),
  });
  const errors = findings.filter((finding) => finding.level === 'error');
  const warnings = findings.filter((finding) => finding.level === 'warn');
  for (const finding of warnings) console.warn(`WARN [${finding.rule}] ${finding.message}`);
  for (const finding of errors) console.error(`ERROR [${finding.rule}] ${finding.message}`);

  if (errors.length > 0) {
    console.error(`src-layout FAILED: ${errors.length} error / ${warnings.length} debt WARN（修复债务或更新登记；新违规必须清零）`);
    process.exit(1);
  }
  const byRule = new Map();
  for (const id of usedDebt) {
    const rule = id.split(':')[0];
    byRule.set(rule, (byRule.get(rule) ?? 0) + 1);
  }
  const debtSummary = byRule.size === 0 ? '0' : [...byRule].map(([rule, count]) => `${rule}:${count}`).join(' ');
  console.log(`src-layout OK: ${warnings.length} debt WARN（${debtSummary}；登记 ${debt.size} 项，G1–G9）`);
} catch (error) {
  console.error(`src-layout FAILED: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
