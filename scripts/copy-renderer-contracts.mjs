import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'dist', 'contracts');
const target = path.join(root, 'src', 'desktop', 'renderer', 'contracts');
if (!existsSync(source)) throw new Error('build first: dist/contracts missing');
rmSync(target, { recursive: true, force: true });
mkdirSync(path.dirname(target), { recursive: true });
cpSync(source, target, { recursive: true });
console.log(`renderer contracts: ${source} -> ${target}`);
