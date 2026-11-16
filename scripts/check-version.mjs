#!/usr/bin/env node
/**
 * 校验 src/version.ts 与 package.json 的版本一致。
 * 用法：node scripts/check-version.mjs
 * 退出码：0 一致 / 1 不一致或解析失败。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'src', 'version.ts'), 'utf8');
const match = source.match(/export const VERSION = ['"]([^'"]+)['"]/);
if (!match) {
  console.error('check-version: 无法从 src/version.ts 解析 VERSION');
  process.exit(1);
}
const sourceVersion = match[1];
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

if (pkg.version !== sourceVersion) {
  console.error(`check-version: 版本不一致：src/version.ts=${sourceVersion}，package.json=${pkg.version}`);
  console.error('修复：改 src/version.ts 后运行 node scripts/sync-version.mjs（不要手改 package.json）');
  process.exit(1);
}
console.log(`version OK: ${sourceVersion}`);
