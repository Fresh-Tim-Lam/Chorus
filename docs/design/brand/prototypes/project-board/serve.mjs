#!/usr/bin/env node
/*
 * 项目看板原型 · 本地静态服务器
 * 仅托管本目录的静态文件到 127.0.0.1，不提供数据 API、不写磁盘、不读取目录外文件。
 * 用法：node serve.mjs [端口]   默认 4173；端口被占用时自动尝试后续 10 个端口。
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const HOST = '127.0.0.1';
const startPort = Number(process.argv[2]) || 4173;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

async function resolveFile(urlPath) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(urlPath, 'http://localhost').pathname); }
  catch { return null; }
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const candidate = resolve(ROOT, '.' + normalize(pathname));
  if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
  try {
    const info = await stat(candidate);
    return info.isFile() ? candidate : null;
  } catch { return null; }
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }
  const file = await resolveFile(req.url || '/');
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('500 ' + error.message);
  }
});

let port = startPort;
let tries = 0;
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE' && tries < 10) {
    tries += 1;
    port += 1;
    server.listen(port, HOST);
  } else {
    console.error('无法启动本地静态服务：' + error.message);
    process.exitCode = 1;
  }
});
server.on('listening', () => {
  console.log('Chorus 项目看板原型已启动（纯静态，无后端 API）');
  console.log('  http://' + HOST + ':' + port + '/');
  console.log('  Ctrl+C 停止');
});
server.listen(port, HOST);
