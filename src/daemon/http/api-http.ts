/**
 * daemon API 的 HTTP 小工具（S3-3c）：JSON 响应、错误体、受限 JSON 请求体读取。
 * 从 `api.ts` 抽出，避免 api.ts 因新增 runtime 路由继续膨胀（L12 棘轮）。
 */
import type { IncomingMessage, ServerResponse } from 'node:http';

export const MAX_BODY_BYTES = 64 * 1024;
export const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

export function sendJson(response: ServerResponse, status: number, value: unknown): void {
  response.writeHead(status, { 'content-type': JSON_CONTENT_TYPE, 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
}

export function sendError(response: ServerResponse, status: number, error: string, detail?: string): void {
  sendJson(response, status, detail === undefined ? { error } : { error, detail });
}

/** 读取 JSON body；空 body/非法 JSON/超限都 reject（调用方映射 400）。 */
export function readJsonBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let oversized = false;
    request.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        oversized = true;
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (oversized) {
        reject(new Error('body-too-large'));
        return;
      }
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text === '') {
        reject(new Error('empty-body'));
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('invalid-json'));
      }
    });
    request.on('error', () => reject(new Error('invalid-body')));
  });
}
