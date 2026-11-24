/** src import 图与模块级强连通分量（task-95 G7）；只读、无依赖。 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const SOURCE_EXTS = new Set(['.ts', '.js', '.mjs']);
const IMPORT_PATTERNS = [
  /\bfrom\s+['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bimport\s+['"]([^'"]+)['"]/g,
];

export function toPosix(value) {
  return value.split(path.sep).join('/');
}

export function listSourceFiles(root) {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (toPosix(full).endsWith('src/desktop/renderer/contracts')) continue;
        walk(full);
      }
      else if (entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name))) files.push(full);
    }
  };
  walk(root);
  return files;
}

function moduleOf(root, file) {
  const parts = path.relative(root, file).split(path.sep);
  return parts.length < 2 ? null : parts[0];
}

/** 相对 import 解析到 src/<module>；跨模块边去重；根文件（src/index.ts）不参与模块图。 */
export function collectModuleGraph(srcRoot) {
  const modules = new Set(readdirSync(srcRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name));
  const edges = new Map();
  for (const file of listSourceFiles(srcRoot)) {
    const from = moduleOf(srcRoot, file);
    if (from === null) continue;
    const text = readFileSync(file, 'utf8');
    for (const pattern of IMPORT_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const specifier = match[1];
        if (!specifier.startsWith('.')) continue;
        const target = path.resolve(path.dirname(file), specifier);
        const relative = path.relative(srcRoot, target);
        if (relative.startsWith('..') || path.isAbsolute(relative)) continue;
        const to = relative.split(path.sep)[0];
        if (to === from || !modules.has(to)) continue;
        if (!edges.has(from)) edges.set(from, new Set());
        edges.get(from).add(to);
      }
    }
  }
  return { modules: [...modules].sort(), edges };
}

/** Tarjan SCC；返回排序后的多节点环列表（每个环内模块字典序）。 */
export function findModuleCycles(graph) {
  const index = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const cycles = [];
  let counter = 0;
  const visit = (node) => {
    index.set(node, counter);
    low.set(node, counter);
    counter += 1;
    stack.push(node);
    onStack.add(node);
    for (const next of graph.edges.get(node) ?? []) {
      if (!index.has(next)) {
        visit(next);
        low.set(node, Math.min(low.get(node), low.get(next)));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node), index.get(next)));
      }
    }
    if (low.get(node) === index.get(node)) {
      const component = [];
      let current;
      do {
        current = stack.pop();
        onStack.delete(current);
        component.push(current);
      } while (current !== node);
      if (component.length > 1) cycles.push(component.sort());
    }
  };
  for (const moduleName of graph.modules) {
    if (!index.has(moduleName)) visit(moduleName);
  }
  return cycles;
}
