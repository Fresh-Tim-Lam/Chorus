/**
 * Chorus desktop dev server（S1-1 静态壳 + S2-1 daemon API）：loopback HTTP。
 *
 * 路由：
 * - `GET /health`             → 200 `chorus-desktop-ok`（壳与验收探针用）
 * - `GET /api/state`          → 只读壳状态 JSON（app 身份 / 工作区 / 端口 / 平台）
 * - `/api/*`（其余）          → 交给 `src/daemon/api.ts`：workspace/tasks/team/timeline/commands
 * - `GET /` `GET /index.html` → 渲染 `renderer/index.html`，注入 `__CHORUS_STATE_JSON__`
 *                               与 `__CHORUS_PORT__` 后返回
 * - `GET /assets/*`           → `src/desktop/assets/` 下的品牌资产（只读）
 * - `GET /document/*.js`      → 构建产物 `dist/document/`（只读浏览器 ESM；task-62）
 * - 其余（`/styles.css` `/app.js` 等）→ `renderer/` 下的静态文件
 *
 * 端口从 5178 起，被占用时自动递增（最多 20 次）；只绑定回环地址，不对外监听。
 */
import { readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { createDaemonApi, type DaemonApi } from '../daemon/api.js';
import type { LeadRuntime } from '../runtime/dsh-runtime.js';

export const DEFAULT_DEV_PORT = 5178;
export const MAX_PORT_ATTEMPTS = 20;
export const HEALTH_BODY = 'chorus-desktop-ok';
export const DEFAULT_HOST = '127.0.0.1';

/** 壳状态：注入 landing 页与 `/api/state`，全部只读。 */
export interface DesktopState {
  appName: string;
  appId: string;
  version: string;
  workspaceId: string;
  workspaceRoot: string;
  platform: string;
  port: number;
}

export interface DevServerOptions {
  /** `src/desktop/renderer/` 绝对路径。 */
  rendererDir: string;
  /** `src/desktop/assets/` 绝对路径。 */
  assetsDir: string;
  /** 注入 landing 的壳状态（port 由 server 实际绑定端口覆盖）。 */
  state: Omit<DesktopState, 'port'>;
  /** 起始端口，默认 5178。 */
  port?: number;
  /** 绑定地址，默认 127.0.0.1。 */
  host?: string;
  /** 工作区根目录（`.chorus/` 所在）；省略时由 rendererDir 上溯三级推断（仓库根）。 */
  workspaceRoot?: string;
  /** S3-3e：构建产物 `dist/document/`（只读浏览器 ESM）；省略时由 rendererDir 上溯推断。 */
  documentDir?: string;
  /** S3-3a：Lead runtime 工厂（测试注入 fake；默认 daemon 内建真实 DshRuntime）。 */
  leadRuntimeFactory?: () => LeadRuntime;
}

export interface DevServerHandle {
  port: number;
  url: string;
  server: Server;
  close: () => Promise<void>;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function contentType(filePath: string): string {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}

function send(response: ServerResponse, status: number, body: string | Buffer, type: string): void {
  response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  response.end(body);
}

function readIfFile(filePath: string): Buffer | undefined {
  try {
    if (!statSync(filePath).isFile()) return undefined;
    return readFileSync(filePath);
  } catch {
    return undefined;
  }
}

/**
 * 把 URL 相对路径安全地解析到 rootDir 内：拒绝 `..`、空段、点文件与越界路径。
 * 返回 undefined 表示应回 404，不做文件访问。
 */
export function resolveInsideRoot(rootDir: string, urlPath: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return undefined;
  }
  if (decoded.includes('\0')) return undefined;
  const relative = decoded.replace(/\\/g, '/').replace(/^\/+/, '');
  if (relative === '') return undefined;
  const segments = relative.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..' || segment.startsWith('.'))) {
    return undefined;
  }
  const resolved = path.resolve(rootDir, ...segments);
  const rootWithSeparator = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;
  return resolved.startsWith(rootWithSeparator) ? resolved : undefined;
}

function renderLanding(html: string, state: DesktopState): string {
  return html
    .replaceAll('__CHORUS_STATE_JSON__', JSON.stringify(state))
    .replaceAll('__CHORUS_PORT__', String(state.port));
}

function createRequestHandler(
  options: DevServerOptions,
  indexHtml: Buffer,
  portRef: { current: number },
  daemonApi: DaemonApi,
): (request: IncomingMessage, response: ServerResponse) => void {
  const stateFor = (): DesktopState => ({ ...options.state, port: portRef.current });
  return (request, response) => {
    let pathname: string;
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    } catch {
      send(response, 400, 'bad request', 'text/plain; charset=utf-8');
      return;
    }
    // S2-1：/api/* 交给 daemon API；/api/state 是壳状态，仍由这里处理（S1 兼容）。
    if ((pathname === '/api' || pathname.startsWith('/api/')) && pathname !== '/api/state') {
      void daemonApi.handle(request, response);
      return;
    }
    const method = request.method ?? 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      send(response, 405, 'method not allowed', 'text/plain; charset=utf-8');
      return;
    }
    const reply = (status: number, body: string | Buffer, type: string): void => {
      const finalBody = method === 'HEAD' ? '' : body;
      send(response, status, finalBody, type);
    };
    if (pathname === '/health') {
      reply(200, HEALTH_BODY, 'text/plain; charset=utf-8');
      return;
    }
    if (pathname === '/api/state') {
      reply(200, JSON.stringify(stateFor()), 'application/json; charset=utf-8');
      return;
    }
    if (pathname === '/' || pathname === '/index.html') {
      reply(200, renderLanding(indexHtml.toString('utf8'), stateFor()), 'text/html; charset=utf-8');
      return;
    }
    if (pathname.startsWith('/assets/')) {
      const file = resolveInsideRoot(options.assetsDir, pathname.slice('/assets/'.length));
      const body = file ? readIfFile(file) : undefined;
      if (!file || !body) {
        reply(404, 'not found', 'text/plain; charset=utf-8');
        return;
      }
      reply(200, body, contentType(file));
      return;
    }
    // S3-3e：只服务构建后的 dist/document/*.js（浏览器 ESM），不服务 src/*.ts、不动态编译。
    if (pathname.startsWith('/document/')) {
      const relative = pathname.slice('/document/'.length);
      const documentDir = options.documentDir ?? path.resolve(options.rendererDir, '..', '..', '..', 'dist', 'document');
      const file = relative.endsWith('.js') ? resolveInsideRoot(documentDir, relative) : undefined;
      const body = file ? readIfFile(file) : undefined;
      if (!file || !body) {
        reply(404, 'not found', 'text/plain; charset=utf-8');
        return;
      }
      reply(200, body, 'text/javascript; charset=utf-8');
      return;
    }
    const file = resolveInsideRoot(options.rendererDir, pathname.slice(1));
    const body = file ? readIfFile(file) : undefined;
    if (!file || !body) {
      reply(404, 'not found', 'text/plain; charset=utf-8');
      return;
    }
    reply(200, body, contentType(file));
  };
}

function listen(server: Server, port: number, host: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const onError = (error: NodeJS.ErrnoException): void => {
      server.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = (): void => {
      server.removeListener('error', onError);
      const address = server.address();
      resolve(typeof address === 'object' && address !== null ? (address as AddressInfo).port : port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

function isAddressInUse(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'EADDRINUSE';
}

/** 启动 dev server；端口冲突时自动递增，返回实际监听端口与 URL。 */
export async function startDevServer(options: DevServerOptions): Promise<DevServerHandle> {
  const host = options.host ?? DEFAULT_HOST;
  const requestedPort = options.port ?? DEFAULT_DEV_PORT;
  const indexHtml = readIfFile(path.join(options.rendererDir, 'index.html'));
  if (!indexHtml) throw new Error(`desktop dev server: missing renderer/index.html under ${options.rendererDir}`);
  const workspaceRoot = options.workspaceRoot ?? path.resolve(options.rendererDir, '..', '..', '..');
  const daemonApi = createDaemonApi({ rootDir: workspaceRoot, leadRuntimeFactory: options.leadRuntimeFactory });
  const portRef = { current: requestedPort };

  for (let attempt = 0; attempt < MAX_PORT_ATTEMPTS; attempt += 1) {
    const port = requestedPort + attempt;
    const handler = createRequestHandler(options, indexHtml, portRef, daemonApi);
    const server = createServer((request, response) => {
      try {
        handler(request, response);
      } catch {
        if (!response.headersSent) send(response, 500, 'internal error', 'text/plain; charset=utf-8');
        else response.destroy();
      }
    });
    try {
      const actualPort = await listen(server, port, host);
      portRef.current = actualPort;
      return {
        port: actualPort,
        url: `http://localhost:${actualPort}`,
        server,
        close: () =>
          new Promise<void>((resolve) => {
            server.close(() => resolve());
            server.closeAllConnections?.();
          }),
      };
    } catch (error) {
      server.close(() => undefined);
      if (!isAddressInUse(error)) throw error;
    }
  }
  throw new Error(`desktop dev server: no free port in ${requestedPort}..${requestedPort + MAX_PORT_ATTEMPTS - 1}`);
}
