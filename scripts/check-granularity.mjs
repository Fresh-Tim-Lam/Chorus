/**
 * 文件粒度守卫（L12）：单文件只承载一个可命名职责，文件夹 README 承载模块语义。
 *
 * 规则（与 AGENTS.md L12 对齐）：
 * - `src` 下的 .ts/.js ≤ 300 行（新增/存量一视同仁；超过必须拆分到子文件夹或换职责）；
 * - `tests` 下的 .ts ≤ 400 行；
 * - `src/*` 直接子目录必须有 README.md（模块语义锚点）；
 * - 不检查“文件夹内文件数”，因为职责是否最小由 README 与评审判断，行数只是机器可证的上界。
 *
 * 这是 `pnpm check` 的一部分；只读、无依赖、失败即非零退出。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIMITS = new Map([
  ['src', 300],
  ['tests', 400],
]);
const SOURCE_EXTS = new Set(['.ts', '.js']);
// 第三方原字节资产（MathJax/Mermaid/marked）不是 Chorus 源文件，不参与 L12 行数守卫。
const VENDOR_EXEMPT = path.join(ROOT, 'src', 'desktop', 'assets', 'reading', 'vendor');
const GENERATED_RENDERER_CONTRACTS = path.join(ROOT, 'src', 'desktop', 'renderer', 'contracts');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function lineCount(file) {
  const text = readFileSync(file, 'utf8');
  if (text === '') return 0;
  return text.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

const findings = [];
for (const [dir, max] of LIMITS) {
  const abs = path.join(ROOT, dir);
  if (!existsSync(abs)) continue;
  for (const file of walk(abs)) {
    if (file.startsWith(VENDOR_EXEMPT + path.sep) || file.startsWith(GENERATED_RENDERER_CONTRACTS + path.sep)) continue;
    const lines = lineCount(file);
    if (lines > max) {
      findings.push(`${path.relative(ROOT, file)}: ${lines} 行 > ${max} 行（拆分职责/迁移到子文件夹）`);
    }
  }
}

// 模块 README：src 的直接子目录 = 模块；renderer 等更深层由所属模块 README 覆盖。
const srcRoot = path.join(ROOT, 'src');
if (existsSync(srcRoot)) {
  for (const entry of readdirSync(srcRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const readme = path.join(srcRoot, entry.name, 'README.md');
    if (!existsSync(readme)) {
      findings.push(`src/${entry.name}/ 缺少 README.md（文件夹必须承载模块语义）`);
    }
  }
}

if (findings.length > 0) {
  console.error('granularity check failed:');
  for (const finding of findings) console.error(`  - ${finding}`);
  process.exit(1);
}
console.log('granularity OK: src ≤300 行、tests ≤400 行、src/* 均有 README');
