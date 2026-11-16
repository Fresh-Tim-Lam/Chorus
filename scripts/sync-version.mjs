#!/usr/bin/env node
/**
 * 把 src/version.ts 的 VERSION 同步到 package.json。
 * 用法：node scripts/sync-version.mjs
 * 规则见 docs/conventions/version.md：版本唯一事实源是 src/version.ts。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const versionFile = path.join(root, 'src', 'version.ts');
const pkgFile = path.join(root, 'package.json');

const source = readFileSync(versionFile, 'utf8');
const match = source.match(/export const VERSION = ['"]([^'"]+)['"]/);
if (!match) {
  console.error(`sync-version: 无法从 ${versionFile} 解析 VERSION`);
  process.exit(1);
}
const version = match[1];

const raw = readFileSync(pkgFile, 'utf8');
const pkg = JSON.parse(raw);
if (pkg.version === version) {
  console.log(`sync-version: package.json 已是 ${version}，无需修改`);
  process.exit(0);
}

const updated = raw.replace(/("version"\s*:\s*")[^"]*(")/, (_whole, prefix, suffix) => `${prefix}${version}${suffix}`);
if (updated === raw) {
  console.error('sync-version: package.json 中找不到 version 字段');
  process.exit(1);
}
writeFileSync(pkgFile, updated, 'utf8');
console.log(`sync-version: package.json ${pkg.version} -> ${version}`);
