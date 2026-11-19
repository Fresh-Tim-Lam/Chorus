/** G9 自检：临时 fixture 注入超文件数/缺 README/缺五段/环/shim/行数增长/索引缺失，并读取生产债务验证 batch/expired。 */
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeLayout } from './src-layout-core.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BATCH_ORDER = new Map([['B0', 0], ['B1', 1], ['B2', 2], ['B3', 3], ['B4', 4], ['B5', 5], ['P1', 6]]);

const README = [
  '# fixture',
  '',
  '## 职责',
  '- fixture',
  '',
  '## 边界',
  '- fixture',
  '',
  '## 依赖',
  '- fixture',
  '',
  '## 设计取舍',
  '- fixture',
  '',
  '## 约束',
  '- fixture',
  '',
].join('\n');

function writeFile(root, relative, content) {
  const file = path.join(root, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function createFixture(root) {
  writeFile(root, 'package.json', JSON.stringify({ main: 'dist/desktop/main.js', bin: { chorus: './dist/cli/main.js' } }));
  for (const entry of ['src/index.ts', 'src/version.ts', 'src/daemon/main.ts', 'src/desktop/main.ts', 'src/desktop/preload.ts', 'src/cli/main.ts']) writeFile(root, entry, `export const id = '${entry}';\n`);
  for (const moduleName of ['daemon', 'desktop', 'cli', 'foo', 'too-many', 'line', 'legacy', 'cycle-a', 'cycle-b', 'parent', 'parent/child']) {
    writeFile(root, `src/${moduleName}/README.md`, README);
  }
  writeFile(root, 'src/README.md', `${README}\n## 模块\n${['daemon', 'desktop', 'cli', 'foo', 'too-many', 'line', 'legacy', 'cycle-a', 'cycle-b', 'parent'].map((name) => `- [${name}/](src/${name}/README.md)`).join('\n')}\n`);
  writeFile(root, 'src/foo/a.ts', "export const a = 1;\n");
  writeFile(root, 'src/no-readme/a.ts', "export const a = 1;\n");
  writeFile(root, 'src/no-sections/README.md', '# 只有标题\n');
  writeFile(root, 'src/no-sections/a.ts', "export const a = 1;\n");
  for (let index = 1; index <= 11; index += 1) writeFile(root, `src/too-many/file-${index}.ts`, `export const value = ${index};\n`);
  writeFile(root, 'src/line/a.ts', 'export const x = 1;\nexport const y = 2;\n');
  writeFile(root, 'src/legacy/old.legacy.ts', "export * from '../foo/a.js';\n");
  writeFile(root, 'src/cycle-a/a.ts', "import { b } from '../cycle-b/a.js';\nexport const a = b;\n");
  writeFile(root, 'src/cycle-b/a.ts', "import { a } from '../cycle-a/a.js';\nexport const b = a;\n");
}

/** 返回缺失的预期规则；空数组 = 自检通过。 */
export function runSelftest() {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-src-layout-selftest-'));
  try {
    createFixture(root);
    const { findings } = analyzeLayout({
      repoRoot: root,
      baseline: { files: { 'src/line/a.ts': 1 } },
      debt: { items: [] },
      shims: { shims: [] },
    });
    const rules = new Set(findings.filter((finding) => finding.level === 'error').map((finding) => finding.rule));
    const expected = ['G1', 'G2', 'G3', 'G4', 'G6', 'G7', 'G8'];
    const newSccDetected = findings.some((finding) => finding.rule === 'G7' && finding.message.includes('未登记 SCC 债务'));
    const productionDebt = JSON.parse(readFileSync(path.join(repoRoot, 'scripts', 'layout-debt.json'), 'utf8'));
    const currentOrder = BATCH_ORDER.get(productionDebt.batch);
    const expiredItems = productionDebt.items.filter((item) => BATCH_ORDER.get(item.expiresBatch) <= currentOrder);
    const batchOk = productionDebt.batch === 'B5';
    const noExpired = expiredItems.length === 0;
    const expiredDebt = JSON.parse(JSON.stringify(productionDebt));
    expiredDebt.items.push({
      rule: 'G2',
      key: 'src/README.md',
      owner: 'selftest',
      expiresBatch: productionDebt.batch,
      reason: 'production-debt-copy expired injection',
    });
    const expiredRun = analyzeLayout({
      repoRoot: root,
      baseline: { files: { 'src/line/a.ts': 1 } },
      debt: expiredDebt,
      shims: { shims: [] },
    });
    const expiryDetected = expiredRun.findings.some((finding) => finding.rule === 'meta' && finding.message.includes('G2:src/README.md 已到期'));
    const baselineRun = analyzeLayout({
      repoRoot: root,
      baseline: { files: { 'src/line/a.ts': 1 } },
      debt: { items: [
        { rule: 'G1', key: 'src/no-readme', owner: 'selftest', expiresBatch: 'B1' },
        { rule: 'G3', key: 'src/too-many', owner: 'selftest', expiresBatch: 'B1', directFiles: 3 },
      ] },
      shims: { shims: [] },
    });
    const g1Warn = baselineRun.findings.some((finding) => finding.rule === 'G1' && finding.key === 'src/no-readme' && finding.level === 'warn');
    const g3Growth = baselineRun.findings.some((finding) => finding.rule === 'G3' && finding.key === 'src/too-many' && finding.level === 'error' && finding.message.includes('增长'));
    const dedupeRun = analyzeLayout({
      repoRoot: root,
      baseline: { files: { 'src/line/a.ts': 1 } },
      debt: { batch: 'B5', items: [{ rule: 'G7', key: 'cycle:cycle-a,cycle-b', owner: 'selftest', expiresBatch: 'P1', edges: ['cycle-a->cycle-b', 'cycle-b->cycle-a'] }] },
      shims: { shims: [] },
    });
    const g7Findings = dedupeRun.findings.filter((finding) => finding.rule === 'G7');
    const dedupeOk = g7Findings.length === 1 && g7Findings[0].level === 'warn' && g7Findings[0].key === 'cycle:cycle-a,cycle-b';
    const newEdgeRun = analyzeLayout({
      repoRoot: root,
      baseline: { files: { 'src/line/a.ts': 1 } },
      debt: { batch: 'B5', items: [{ rule: 'G7', key: 'cycle:cycle-a,cycle-b', owner: 'selftest', expiresBatch: 'P1', edges: ['cycle-a->cycle-b'] }] },
      shims: { shims: [] },
    });
    const newEdgeDetected = newEdgeRun.findings.some((finding) => finding.rule === 'G7' && finding.level === 'error' && finding.message.includes('新边'));
    return {
      ok: expected.every((rule) => rules.has(rule)) && newSccDetected && batchOk && noExpired && expiryDetected && g1Warn && g3Growth && dedupeOk && newEdgeDetected,
      expected,
      detected: [...rules].sort(),
      batch: productionDebt.batch,
      expired: expiredItems.map((item) => `${item.rule}:${item.key}`),
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
