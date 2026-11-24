/**
 * 静态报告的“开发过程”视图（D-148）：读取可选 dev-events.jsonl，
 * 渲染可过滤时间线；不改 run 数据、不发网络、不记正文/密钥。
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { DevEvent } from '../../contracts/dev-events/protocol.js';
import { parseDevEvent, redactDevEventText } from '../../contracts/dev-events/validation.js';

const MAX_DEV_EVENTS_BYTES = 5_000_000;

export interface DevViewData {
  file: string | null;
  events: DevEvent[];
  unknown: number;
  invalid: number;
  errors: string[];
}

export function escapeDevHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readLines(text: string): { events: DevEvent[]; unknown: number; invalid: number; errors: string[] } {
  const events: DevEvent[] = [];
  const errors: string[] = [];
  let unknown = 0;
  let invalid = 0;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    const result = parseDevEvent(line);
    if (result.status === 'valid' && result.event) {
      events.push(result.event);
    } else if (result.status === 'unknown') {
      unknown += 1;
    } else {
      invalid += 1;
      if (errors.length < 5) errors.push(result.errors.join('; '));
    }
  }
  events.sort((a, b) => a.ts - b.ts);
  return { events, unknown, invalid, errors };
}

/** 读取可选 dev-events.jsonl；缺文件返回空态，坏行 fail closed 并计数。 */
export function loadDevView(runDir: string, devEventsFile = path.join(runDir, 'dev-events.jsonl')): DevViewData {
  if (!existsSync(devEventsFile)) return { file: null, events: [], unknown: 0, invalid: 0, errors: [] };
  try {
    if (statSync(devEventsFile).size > MAX_DEV_EVENTS_BYTES) {
      return { file: devEventsFile, events: [], unknown: 0, invalid: 1, errors: [`file exceeds ${MAX_DEV_EVENTS_BYTES} bytes`] };
    }
    const parsed = readLines(readFileSync(devEventsFile, 'utf8'));
    return { file: devEventsFile, ...parsed };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { file: devEventsFile, events: [], unknown: 0, invalid: 1, errors: [redactDevEventText(message).slice(0, 500)] };
  }
}

function eventDetail(event: DevEvent): string {
  const parts: string[] = [];
  if (event.id) parts.push(`id=${event.id}`);
  if (event.ref) parts.push(`ref=${event.ref}`);
  if (event.reason) parts.push(`reason=${event.reason}`);
  if (event.evidence?.length) parts.push(`evidence=${event.evidence.join(' | ')}`);
  return escapeDevHtml(redactDevEventText(parts.join(' ')));
}

/** 报告内联的开发过程过滤器脚本（无外部资源）。 */
export function devFilterScript(): string {
  return `const devFilter=document.getElementById('dev-filter');if(devFilter)devFilter.addEventListener('input',()=>{const q=devFilter.value.trim().toLowerCase();for(const row of document.querySelectorAll('.dev-timeline-table tbody tr')){const hay=[row.dataset.actor,row.dataset.task,row.dataset.kind,row.dataset.id,row.textContent].join(' ').toLowerCase();row.hidden=q.length>0&&!hay.includes(q);}});`;
}

/** 直接生成可拼接到报告 main 的 section，避免 html.ts 行数增长。 */
export function renderDevSection(runDir: string, devEventsFile?: string): string {
  return `<section class="card" id="dev"><h2>③ 开发过程（可核对事件；非验收结论）</h2>${renderDevView(loadDevView(runDir, devEventsFile))}</section><script>${devFilterScript()}</script>`;
}

/** 渲染开发过程时间线 + 过滤器；所有文本转义且不输出原始正文。 */
export function renderDevView(data: DevViewData): string {
  if (data.events.length === 0 && data.unknown === 0 && data.invalid === 0) {
    return '<p class="muted">没有 dev-events.jsonl 或文件为空；开发过程视图为空态。</p>';
  }
  const rows = data.events.map((event) => `
    <tr data-actor="${escapeDevHtml(event.actor)}" data-task="${escapeDevHtml(event.task ?? '')}" data-kind="${escapeDevHtml(event.kind)}" data-id="${escapeDevHtml(event.id ?? '')}">
      <td class="num">${escapeDevHtml(event.ts)}</td>
      <td><span class="kind">${escapeDevHtml(event.kind)}</span></td>
      <td>${escapeDevHtml(event.actor)}</td>
      <td>${escapeDevHtml(event.task ?? '—')}</td>
      <td class="detail">${eventDetail(event)}</td>
    </tr>`).join('');
  const warnings = [
    data.unknown > 0 ? `<p style="color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:8px 10px">跳过 ${data.unknown} 条未知 kind 事件（不视为合法）。</p>` : '',
    data.invalid > 0 ? `<p style="color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:8px 10px">跳过 ${data.invalid} 条非法事件：${escapeDevHtml(data.errors.join(' / '))}</p>` : '',
  ].join('');
  return `${warnings}
    <input id="dev-filter" style="width:100%;padding:9px 11px;margin:0 0 10px;border:1px solid #dfe3e8;border-radius:8px" placeholder="过滤：actor / task / kind / id" />
    <table class="dev-timeline-table">
      <thead><tr><th>时间</th><th>事件</th><th>Actor</th><th>任务</th><th>细节</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}
