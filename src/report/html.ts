/**
 * 静态 HTML 报告：任务板、协作时间线、产出预览、指标与验收。
 * 单文件、无外部资源、无网络；数据全部内联/服务端转义。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildReportData, type ReportData, type ReportEvent } from './data.js';
import { renderDevSection } from './dev/dev-view.js';

const METRIC_LABELS: Record<string, string> = {
  G02: '返工率',
  G03: '证据覆盖率',
  G05: '写域冲突',
  G08: '周期 p50',
  G28: '唤醒延迟 p50',
  G29: '认领时延 p50',
  G30: '事件完整率',
  G31: '任务板一致性',
};

function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function eventDetail(event: ReportEvent): string {
  const keys = ['evidence', 'reason', 'tool', 'conflictWith', 'attempt', 'revision'];
  const parts = keys
    .filter((key) => event[key] !== undefined)
    .map((key) => `${key}=${JSON.stringify(event[key])}`);
  return parts.join(' ');
}

function duration(task: ReportData['tasks'][number]): string {
  if (task.readyAt === null || task.completedAt === null) return '—';
  return `${task.completedAt - task.readyAt} ms`;
}

function renderTasks(data: ReportData): string {
  const rows = data.tasks.map((task) => `
    <tr class="status-${escapeHtml(task.status)}">
      <td><code>${escapeHtml(task.id)}</code></td>
      <td>${escapeHtml(task.class)}</td>
      <td>${escapeHtml(task.title)}</td>
      <td><span class="badge">${escapeHtml(task.status)}</span></td>
      <td>${escapeHtml(task.owner || '—')}</td>
      <td>${task.attempts}</td>
      <td>${duration(task)}</td>
      <td>${task.evidence.map((file) => `<code>${escapeHtml(file)}</code>`).join('<br>') || '—'}</td>
    </tr>`).join('');
  return `<table class="task-table">
    <thead><tr><th>ID</th><th>类</th><th>标题</th><th>状态</th><th>Owner</th><th>尝试</th><th>耗时</th><th>证据</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderTimeline(data: ReportData): string {
  const rows = data.events.map((event) => `
    <tr data-agent="${escapeHtml(event.agent ?? '')}" data-task="${escapeHtml(event.task ?? '')}" data-kind="${escapeHtml(event.kind)}">
      <td class="num">${event.ts}</td>
      <td>${escapeHtml(event.agent ?? '—')}</td>
      <td>${escapeHtml(event.task ?? '—')}</td>
      <td><span class="kind">${escapeHtml(event.kind)}</span></td>
      <td class="detail">${escapeHtml(eventDetail(event))}</td>
    </tr>`).join('');
  return `<input id="timeline-filter" placeholder="过滤：agent / 任务 / 事件，如 DOC-01 或 claim" />
    <table class="timeline-table">
      <thead><tr><th>虚拟时间</th><th>Agent</th><th>任务</th><th>事件</th><th>细节</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function renderOutputs(data: ReportData): string {
  const groups = new Map<string, ReportData['outputs']>();
  for (const output of data.outputs) {
    const list = groups.get(output.agent) ?? [];
    list.push(output);
    groups.set(output.agent, list);
  }
  if (groups.size === 0) return '<p class="muted">本次运行没有落盘产出。</p>';
  return [...groups.entries()].map(([agent, files]) => `
    <section class="agent-output">
      <h3>${escapeHtml(agent)} — ${files.length} 个文件</h3>
      ${files.map((file) => `
        <details>
          <summary><a href="${escapeHtml(file.file)}">${escapeHtml(file.file)}</a> <span class="muted">(${file.bytes} B)</span></summary>
          <pre>${escapeHtml(file.preview ?? '（二进制或过大，未预览）')}</pre>
        </details>`).join('')}
    </section>`).join('');
}

function renderMetrics(data: ReportData): string {
  const cards = Object.entries(METRIC_LABELS).map(([id, label]) => {
    const value = data.metrics[id];
    return `<div class="metric"><div class="metric-label">${escapeHtml(label)} <code>${id}</code></div>
      <div class="metric-value">${value === null || value === undefined ? '—' : escapeHtml(Number(value).toFixed(4))}</div></div>`;
  }).join('');
  const acceptance = Object.entries(data.acceptance).map(([key, value]) => {
    const ok = value === true || (typeof value === 'number' && value > 0);
    return `<li class="${ok ? 'ok' : 'fail'}">${ok ? '✅' : '❌'} ${escapeHtml(key)} = ${escapeHtml(value)}</li>`;
  }).join('');
  const details = Object.entries(data.details).map(([key, value]) => `<li>${escapeHtml(key)} = ${escapeHtml(JSON.stringify(value))}</li>`).join('');
  return `<div class="metrics">${cards}</div>
    <h3>验收</h3><ul class="acceptance">${acceptance}</ul>
    <h3>明细</h3><ul class="details">${details}</ul>`;
}

function renderHtml(data: ReportData, runDir: string): string {
  const generated = new Date().toISOString();
  const rawLinks = `
      <li><a href="events.jsonl">events.jsonl</a></li>
      <li><a href="run.json">run.json</a></li>
      <li><a href="workspaces/">workspaces/</a>（证据文件目录）</li>`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chorus 运行报告 — ${escapeHtml(data.runId)}</title>
<style>
  :root { color-scheme: light; --bg:#f6f7f9; --card:#fff; --line:#dfe3e8; --ink:#1f2328; --muted:#667085; --accent:#2563eb; }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.5 -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif; color:var(--ink); background:var(--bg); }
  header { background:#111827; color:#f9fafb; padding:20px 28px; }
  header h1 { margin:0 0 6px; font-size:20px; }
  header .meta { color:#cbd5e1; font-size:13px; }
  nav { position:sticky; top:0; z-index:2; background:#fff; border-bottom:1px solid var(--line); padding:10px 28px; display:flex; gap:18px; }
  nav a { color:var(--accent); text-decoration:none; font-weight:600; }
  main { max-width:1280px; margin:0 auto; padding:18px 28px 60px; }
  section.card { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:18px 20px; margin:16px 0; }
  h2 { margin:0 0 12px; font-size:17px; }
  h3 { margin:16px 0 8px; font-size:15px; }
  table { width:100%; border-collapse:collapse; }
  th, td { border-bottom:1px solid var(--line); padding:7px 8px; text-align:left; vertical-align:top; font-size:13px; }
  th { background:#fafbfc; color:var(--muted); font-weight:600; position:sticky; top:44px; }
  code { background:#f1f3f5; padding:1px 4px; border-radius:4px; font-size:12px; }
  .badge { display:inline-block; padding:1px 8px; border-radius:999px; background:#eef2ff; color:#3730a3; font-size:12px; }
  .status-completed .badge { background:#dcfce7; color:#166534; }
  .status-in_progress .badge { background:#fef9c3; color:#854d0e; }
  .status-skipped .badge { background:#fee2e2; color:#991b1b; }
  .num { color:var(--muted); font-variant-numeric:tabular-nums; white-space:nowrap; }
  .detail { color:var(--muted); font-size:12px; }
  .kind { font-family:ui-monospace, monospace; font-size:12px; }
  #timeline-filter { width:100%; padding:9px 11px; margin:0 0 10px; border:1px solid var(--line); border-radius:8px; }
  .metrics { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:10px; }
  .metric { border:1px solid var(--line); border-radius:9px; padding:12px; }
  .metric-label { color:var(--muted); font-size:12px; }
  .metric-value { font-size:22px; font-weight:700; margin-top:4px; }
  .acceptance li, .details li { margin:2px 0; }
  .acceptance .ok { color:#166534; } .acceptance .fail { color:#991b1b; }
  .muted { color:var(--muted); }
  details { margin:6px 0; } summary { cursor:pointer; }
  pre { background:#0f172a; color:#e2e8f0; padding:12px; border-radius:8px; overflow:auto; max-height:320px; font-size:12px; }
  .agent-output { margin-bottom:14px; }
  @media (max-width:760px){ th:nth-child(7), td:nth-child(7) { display:none; } }
</style>
</head>
<body>
<header>
  <h1>Chorus 运行报告</h1>
  <div class="meta">run: ${escapeHtml(data.runId)} · profile: ${escapeHtml(data.profile)} · worker: ${escapeHtml(data.worker)} · seed: ${data.seed} · completed: ${data.completed}/${data.tasks.length} · generated: ${escapeHtml(generated)}</div>
</header>
<nav>
  <a href="#tasks">① 任务</a>
  <a href="#timeline">② 协作过程</a>
  <a href="#dev">③ 开发过程</a> <a href="#outputs">④ 产出</a>
  <a href="#metrics">⑤ 指标与验收</a> <a href="#raw">原始数据</a>
</nav>
<main>
  <section class="card" id="tasks"><h2>① 任务板</h2>${renderTasks(data)}</section>
  <section class="card" id="timeline"><h2>② 协作过程</h2>${renderTimeline(data)}</section>${renderDevSection(runDir)}
  <section class="card" id="outputs"><h2>④ 产出</h2>${renderOutputs(data)}</section>
  <section class="card" id="metrics"><h2>⑤ 指标与验收</h2>${renderMetrics(data)}</section>
  <section class="card" id="raw"><h2>原始数据</h2>
    <ul>${rawLinks}</ul>
  </section>
</main>
<script>
  const filter = document.getElementById('timeline-filter');
  filter.addEventListener('input', () => {
    const q = filter.value.trim().toLowerCase();
    for (const row of document.querySelectorAll('.timeline-table tbody tr')) {
      const hay = [row.dataset.agent, row.dataset.task, row.dataset.kind, row.textContent].join(' ').toLowerCase();
      row.hidden = q.length > 0 && !hay.includes(q);
    }
  });
</script>
</body>
</html>`;
}

/** 生成 report.html；返回文件路径。 */
export function writeReport(runDir: string, outFile = path.join(runDir, 'report.html'), tasksPath?: string): string {
  const data = buildReportData(runDir, tasksPath);
  mkdirSync(path.dirname(outFile), { recursive: true });
  writeFileSync(outFile, renderHtml(data, runDir));
  return outFile;
}
