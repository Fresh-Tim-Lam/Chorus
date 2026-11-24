/**
 * src 目录结构守卫核心（task-95 / D-103 G1–G8）：纯扫描 + 债务匹配，不做 CLI。
 * 旧违规由 layout-debt.json 登记为 WARN；未登记/增长/新违规为 ERROR。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { collectModuleGraph, findModuleCycles, listSourceFiles, toPosix } from './src-layout-graph.mjs';

export const README_SECTIONS = ['职责', '边界', '依赖', '设计取舍', '约束'];
export const SOURCE_EXTS = new Set(['.ts', '.js']);
export const DIRECT_SOFT_LIMIT = 6;
export const DIRECT_HARD_LIMIT = 10;
export const MODULE_ROOT_LIMIT = 2;
export const SRC_ROOT_LIMIT = 2;
export const ENTRY_FILES = [
  'src/daemon/main.ts',
  'src/desktop/main.ts',
  'src/desktop/preload.ts',
  'src/cli/main.ts',
  'src/index.ts',
  'src/version.ts',
];
export const PROHIBITED_EDGES = [
  { from: 'runtime', to: 'daemon' },
  { from: 'daemon', to: 'desktop' },
  { from: 'report', to: 'benchmarks' },
  { from: 'benchmarks', to: 'report' },
];
const VALID_BATCH = /^(B[1-5]|P1)$/;
const BATCH_ORDER = new Map([['B0', 0], ['B1', 1], ['B2', 2], ['B3', 3], ['B4', 4], ['B5', 5], ['P1', 6]]);

function lineCount(file) {
  const text = readFileSync(file, 'utf8');
  return text === '' ? 0 : text.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

function listDirs(root) {
  const dirs = [root];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const full = path.join(dir, entry.name);
      if (toPosix(full).endsWith('src/desktop/renderer/contracts')) continue;
      dirs.push(full);
      walk(full);
    }
  };
  walk(root);
  return dirs;
}

function directSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name)));
}

function hasFiveSections(text) {
  const missing = README_SECTIONS.filter((section) => !new RegExp(`^#{1,3}\\s*${section}`, 'm').test(text));
  return { ok: missing.length === 0, missing };
}

function normalizeDebt(debt) {
  const items = Array.isArray(debt?.items) ? debt.items : [];
  const map = new Map();
  const errors = [];
  const currentBatch = typeof debt?.batch === 'string' && BATCH_ORDER.has(debt.batch) ? debt.batch : 'B0';
  const currentOrder = BATCH_ORDER.get(currentBatch);
  for (const [index, item] of items.entries()) {
    const rule = typeof item?.rule === 'string' ? item.rule : '';
    const key = typeof item?.key === 'string' ? item.key : '';
    if (!/^G[1-8]$/.test(rule) || key === '') errors.push(`layout-debt item ${index} 缺 rule/key`);
    if (typeof item?.owner !== 'string' || item.owner.trim() === '') errors.push(`layout-debt ${rule}:${key} 缺 owner`);
    if (typeof item?.expiresBatch !== 'string' || !VALID_BATCH.test(item.expiresBatch)) errors.push(`layout-debt ${rule}:${key} expiresBatch 必须是 B1–B5/P1`);
    else if (BATCH_ORDER.get(item.expiresBatch) <= currentOrder) errors.push(`layout-debt ${rule}:${key} 已到期（${item.expiresBatch}，当前 ${currentBatch}），必须先清债或延期`);
    if (map.has(`${rule}:${key}`)) errors.push(`layout-debt 重复：${rule}:${key}`);
    map.set(`${rule}:${key}`, item);
  }
  return { map, errors };
}

export function analyzeLayout(options) {
  const repoRoot = path.resolve(options.repoRoot);
  const srcRoot = path.join(repoRoot, 'src');
  const findings = [];
  const usedDebt = new Set();
  const debt = normalizeDebt(options.debt);
  for (const message of debt.errors) findings.push({ rule: 'meta', key: '', level: 'error', message });

  const report = (rule, key, baseLevel, message, extra = {}) => {
    const id = `${rule}:${key}`;
    const entry = debt.map.get(id);
    let level = baseLevel;
    let text = message;
    if (entry) {
      usedDebt.add(id);
      if (typeof extra.count === 'number' && typeof entry.directFiles === 'number' && extra.count > entry.directFiles) {
        level = 'error';
        text += `（债务基线 ${entry.directFiles}→${extra.count}，增长 FAIL）`;
      } else {
        level = 'warn';
      }
    }
    findings.push({ rule, key, level, message: text });
  };

  const dirs = listDirs(srcRoot);
  const rel = (abs) => toPosix(path.relative(repoRoot, abs));
  const readme = (abs) => readFileSync(path.join(abs, 'README.md'), 'utf8');

  // G1 嵌套 README
  for (const dir of dirs) {
    const entries = readdirSync(dir, { withFileTypes: true });
    const hasSources = entries.some((entry) => entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name)));
    const hasDirs = entries.some((entry) => entry.isDirectory());
    if ((hasSources || hasDirs) && !existsSync(path.join(dir, 'README.md'))) {
      report('G1', rel(dir), 'error', `${rel(dir)} 缺 README.md（含源码或子目录的文件夹必须有 README）`);
    }
  }

  // G2 README 五段
  const readmes = listDirs(srcRoot).map((dir) => path.join(dir, 'README.md')).filter((file) => existsSync(file));
  for (const file of readmes) {
    const result = hasFiveSections(readFileSync(file, 'utf8'));
    if (!result.ok) report('G2', rel(file), 'error', `${rel(file)} 缺 README 段落：${result.missing.join('/')}`);
  }

  // G3 每目录直接源码上限
  for (const dir of dirs) {
    const count = directSourceFiles(dir).length;
    if (count === 0) continue;
    const parent = path.dirname(dir);
    const isSrcRoot = dir === srcRoot;
    const isModuleRoot = parent === srcRoot;
    if (isSrcRoot) {
      if (count > SRC_ROOT_LIMIT) report('G3', rel(dir), 'error', `src/ 根直接源码 ${count} > ${SRC_ROOT_LIMIT}`, { count });
      continue;
    }
    if (isModuleRoot && count > MODULE_ROOT_LIMIT) {
      report('G3', rel(dir), 'error', `${rel(dir)} 模块根直接源码 ${count} > ${MODULE_ROOT_LIMIT}`, { count });
    } else if (!isModuleRoot && count > DIRECT_HARD_LIMIT) {
      report('G3', rel(dir), 'error', `${rel(dir)} 直接源码 ${count} > 硬上限 ${DIRECT_HARD_LIMIT}`, { count });
    } else if (!isModuleRoot && count > DIRECT_SOFT_LIMIT) {
      report('G3', rel(dir), 'warn', `${rel(dir)} 直接源码 ${count} > 软上限 ${DIRECT_SOFT_LIMIT}`, { count });
    }
  }

  // G4 行数棘轮（src 新文件 ≤300，tests 新文件 ≤400；存量 ≤ baseline）
  const baseline = options.baseline?.files ?? {};
  for (const [dirName, limit] of [['src', 300], ['tests', 400]]) {
    const root = path.join(repoRoot, dirName);
    if (!existsSync(root)) continue;
    for (const file of listSourceFiles(root)) {
      const relative = rel(file);
      if (relative.startsWith('src/desktop/assets/reading/vendor/')) continue;
      const lines = lineCount(file);
      if (Object.hasOwn(baseline, relative)) {
        if (lines > baseline[relative]) findings.push({ rule: 'G4', key: relative, level: 'error', message: `${relative}: ${lines} 行 > 基线 ${baseline[relative]} 行（存量只许减）` });
      } else if (lines > limit) {
        findings.push({ rule: 'G4', key: relative, level: 'error', message: `${relative}: 新文件 ${lines} 行 > ${limit} 行上限` });
      }
    }
  }

  // G5 入口稳定
  for (const entry of ENTRY_FILES) {
    if (!existsSync(path.join(repoRoot, entry))) findings.push({ rule: 'G5', key: entry, level: 'error', message: `入口缺失：${entry}` });
  }
  try {
    const packageJson = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
    if (packageJson.main !== 'dist/desktop/main.js') findings.push({ rule: 'G5', key: 'package.main', level: 'error', message: 'package.json main 必须指向 dist/desktop/main.js' });
    if (packageJson.bin?.chorus !== './dist/cli/main.js' && packageJson.bin?.chorus !== 'dist/cli/main.js') findings.push({ rule: 'G5', key: 'package.bin.chorus', level: 'error', message: 'package.json bin.chorus 必须指向 dist/cli/main.js' });
  } catch {
    findings.push({ rule: 'G5', key: 'package.json', level: 'error', message: 'package.json 缺失或不可读' });
  }

  // G6 旧路径 shim
  const shims = Array.isArray(options.shims?.shims) ? options.shims.shims : [];
  const shimPaths = new Set();
  if (shims.length > 10) findings.push({ rule: 'G6', key: 'registry', level: 'error', message: `legacy-shims 登记 ${shims.length} > 10` });
  for (const shim of shims) {
    const relative = typeof shim?.path === 'string' ? toPosix(path.normalize(shim.path)) : '';
    const file = path.join(repoRoot, relative);
    shimPaths.add(relative);
    if (!existsSync(file)) { findings.push({ rule: 'G6', key: relative, level: 'error', message: `登记 shim 不存在：${relative}` }); continue; }
    const text = readFileSync(file, 'utf8');
    if (lineCount(file) > 10) findings.push({ rule: 'G6', key: relative, level: 'error', message: `${relative} shim > 10 行` });
    const codeLines = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!/@deprecated/.test(text) || codeLines.length === 0 || !codeLines.every((line) => /^export\s+.*from\s+['"]|^export\s*\*\s*from\s+['"]/.test(line))) findings.push({ rule: 'G6', key: relative, level: 'error', message: `${relative} shim 必须 @deprecated 且仅 re-export` });
    if (typeof shim?.owner !== 'string' || shim.owner.trim() === '') findings.push({ rule: 'G6', key: relative, level: 'error', message: `${relative} shim 缺 owner` });
    if (typeof shim?.expiry !== 'string' || shim.expiry.trim() === '') findings.push({ rule: 'G6', key: relative, level: 'error', message: `${relative} shim 缺 expiry` });
    else if (/^\d{4}-\d{2}-\d{2}$/.test(shim.expiry) && shim.expiry < new Date().toISOString().slice(0, 10)) findings.push({ rule: 'G6', key: relative, level: 'error', message: `${relative} shim 已过期：${shim.expiry}` });
  }
  for (const file of listSourceFiles(srcRoot)) {
    const relative = rel(file);
    if (shimPaths.has(relative)) continue;
    const base = path.basename(file);
    const text = readFileSync(file, 'utf8');
    const codeLines = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const reexportOnly = !/^index\./.test(base) && codeLines.length > 0 && codeLines.length <= 10 && codeLines.every((line) => /^export\s+.*from\s+['"]|^export\s*\*\s*from\s+['"]/.test(line));
    if (/\.legacy\.[cm]?[jt]s$/.test(base) || /@deprecated/.test(text) || reexportOnly) {
      report('G6', relative, 'error', `${relative} 是未登记 shim（只允许 legacy-shims.json 登记）`);
    }
  }

  // G7 import 图/循环/禁止边：每个 SCC 只报一条 canonical 债务；SCC 边集变化可判新边。
  const graph = collectModuleGraph(srcRoot);
  const cycles = findModuleCycles(graph);
  const cycleModules = new Set(cycles.flat());
  const sccEdges = (cycle) => {
    const members = new Set(cycle);
    const edges = [];
    for (const from of cycle) for (const to of graph.edges.get(from) ?? []) if (members.has(to)) edges.push(`${from}->${to}`);
    return edges.sort();
  };
  for (const cycle of cycles) {
    const key = `cycle:${cycle.join(',')}`;
    const currentEdges = sccEdges(cycle);
    const entry = debt.map.get(`G7:${key}`);
    if (!entry) {
      findings.push({ rule: 'G7', key, level: 'error', message: `模块循环：${cycle.join(' ↔ ')}（未登记 SCC 债务）` });
      continue;
    }
    usedDebt.add(`G7:${key}`);
    const baselineEdges = Array.isArray(entry.edges) ? entry.edges.map(String).sort() : null;
    if (baselineEdges === null) {
      findings.push({ rule: 'G7', key, level: 'error', message: `模块循环 ${cycle.join(' ↔ ')} 的债务缺 edges 快照，无法证明没有新边` });
      continue;
    }
    const newEdges = currentEdges.filter((edge) => !baselineEdges.includes(edge));
    if (newEdges.length > 0) {
      findings.push({ rule: 'G7', key, level: 'error', message: `已知环出现新边：${newEdges.join('、')}（SCC ${cycle.join(' ↔ ')}）` });
    } else {
      findings.push({ rule: 'G7', key, level: 'warn', message: `模块循环（canonical）：${cycle.join(' ↔ ')}` });
    }
  }
  for (const edge of PROHIBITED_EDGES) {
    if (!graph.edges.get(edge.from)?.has(edge.to)) continue;
    if (cycleModules.has(edge.from) && cycleModules.has(edge.to)) continue;
    findings.push({ rule: 'G7', key: `edge:${edge.from}->${edge.to}`, level: 'error', message: `禁止依赖：${edge.from} → ${edge.to}` });
  }

  // G8 README 索引完整
  const srcIndexFile = path.join(srcRoot, 'README.md');
  const srcIndex = existsSync(srcIndexFile) ? readFileSync(srcIndexFile, 'utf8') : '';
  for (const entry of readdirSync(srcRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || !existsSync(path.join(srcRoot, entry.name, 'README.md'))) continue;
    if (!srcIndex.includes(`${entry.name}/README.md`)) findings.push({ rule: 'G8', key: `src/README.md:${entry.name}`, level: 'error', message: `src/README.md 未索引模块：${entry.name}/README.md` });
  }
  for (const dir of dirs) {
    const readmeFile = path.join(dir, 'README.md');
    if (!existsSync(readmeFile)) continue;
    const text = readFileSync(readmeFile, 'utf8');
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || !existsSync(path.join(dir, entry.name, 'README.md'))) continue;
      if (!text.includes(`${entry.name}/README.md`) && !text.includes(`${entry.name}/`)) {
        findings.push({ rule: 'G8', key: `${rel(readmeFile)}:${entry.name}`, level: 'error', message: `${rel(readmeFile)} 未索引子目录：${entry.name}/README.md` });
      }
    }
  }

  return { findings, usedDebt, debt: debt.map };
}
