/** D-193：原样复制 DSH 上下文到 Chorus 导入区，附 sha256 清单；不改写源文件。 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGET = path.join(ROOT, '.chorus', 'context', 'imports', 'dsh-2026-11-24');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const files = [];

function add(file) {
  const absolute = path.join(ROOT, file);
  if (statSync(absolute, { throwIfNoEntry: false })?.isFile()) files.push(file);
}
function addDir(dir, suffix) {
  const absolute = path.join(ROOT, dir);
  if (!statSync(absolute, { throwIfNoEntry: false })?.isDirectory()) return;
  for (const name of readdirSync(absolute)) if (name.endsWith(suffix)) add(path.join(dir, name));
}

addDir('team/memory', '.md');
addDir('.chorus/runtime', '.json');
addDir('team/roles', '.md');
add('team/roles/manifest.json');
for (const file of ['AGENTS.md', 'team/dispatch-log.jsonl', 'todo/decisions.md', 'todo/plan.md', 'todo/requests.md']) add(file);

rmSync(TARGET, { recursive: true, force: true });
mkdirSync(TARGET, { recursive: true });
const entries = [];
for (const file of [...new Set(files)].sort()) {
  const bytes = readFileSync(path.join(ROOT, file));
  const destination = path.join(TARGET, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  copyFileSync(path.join(ROOT, file), destination);
  entries.push({ path: file.split(path.sep).join('/'), sha256: sha256(bytes), bytes: bytes.length });
}
writeFileSync(path.join(TARGET, 'manifest.json'), `${JSON.stringify({ schema: 'chorus/context-import/v1', id: 'dsh-2026-11-24', importedAt: new Date().toISOString(), sourceRoot: '.', files: entries }, null, 2)}\n`);
console.log(JSON.stringify({ target: '.chorus/context/imports/dsh-2026-11-24', files: entries.length, bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0) }, null, 2));
