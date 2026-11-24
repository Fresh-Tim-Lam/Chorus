#!/usr/bin/env node
/** D-154：文件打开与定位必须走共享封装；禁止业务代码散落实现。 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RENDERER = path.join(ROOT, 'src', 'desktop', 'renderer');
const FILE_REFERENCE = 'src/desktop/renderer/shell/content/file-reference.js';
const FILE_LOCATE = 'src/desktop/renderer/shell/content/file-locate.js';
const RULES = [
  { id: 'NAV1', re: /onOpenFile\(\s*\{\s*kind:\s*['"]file['"]/, allow: FILE_REFERENCE, detail: 'direct file open; use openFileReference()' },
  { id: 'NAV2', re: /\.locateEvidence\s*\(/, allow: FILE_LOCATE, detail: 'direct locate call; use locateByReference()' },
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}
function checkFile(relative, content) {
  const findings = [];
  for (const rule of RULES) {
    if (relative === rule.allow) continue;
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (rule.re.test(line)) findings.push(`${relative}:${index + 1}: ${rule.id} ${rule.detail}`);
    });
  }
  return findings;
}
function selftest() {
  const caught = checkFile('src/desktop/renderer/demo.js', "onOpenFile({ kind: 'file' });\nview.locateEvidence({});");
  const expected = ['NAV1', 'NAV2'];
  const missing = expected.filter((id) => !caught.some((finding) => finding.includes(id)));
  if (missing.length) {
    console.error(`shared navigation selftest FAILED: ${missing.join(', ')}`);
    process.exit(1);
  }
  console.log('shared navigation selftest OK: NAV1/NAV2 detected');
  process.exit(0);
}

if (process.argv.includes('--selftest')) selftest();
const findings = walk(RENDERER).flatMap((file) => checkFile(path.relative(ROOT, file).split(path.sep).join('/'), readFileSync(file, 'utf8')));
if (findings.length) {
  console.error('shared navigation check failed:');
  for (const finding of findings) console.error(`  - ${finding}`);
  process.exit(1);
}
console.log('shared navigation OK: NAV1/NAV2 clean');
