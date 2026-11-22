#!/usr/bin/env node
/** task-230 R1 v0.7 方言/复合公式真机矩阵；写 artifacts，不写正式 evidence。 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const electronPath = require('electron');
const root = process.cwd();
const outDir = path.resolve(root, 'artifacts/experiments/EXP-002/work/task230');
const profileDir = path.join(outDir, 'profile-r1');
const screenshotDir = path.join(outDir, 'screenshots');
mkdirSync(screenshotDir, { recursive: true });
rmSync(profileDir, { recursive: true, force: true });
const fixture = 'artifacts/experiments/EXP-002/work/task230/fixtures/r1-cases-compact.md';
const windowedFixture = 'artifacts/experiments/EXP-002/work/task230/fixtures/r1-windowed.md';
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const port = await new Promise((resolve, reject) => { const server = createServer(); server.once('error', reject); server.listen(0, '127.0.0.1', () => { const value = server.address().port; server.close(() => resolve(value)); }); });
const env = { ...process.env, CHORUS_DISABLE_SINGLE_INSTANCE: '1', CHORUS_APP_DATA: path.join(outDir, 'appdata-r1') };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electronPath, ['.', '--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
let socket;
const report = { schema: 'exp-002-r1-v07/v1', protocol: 'v0.6 + amendment v0.7', dialectVersion: 'v0.7', fixture: { path: fixture, sha256: sha256(readFileSync(fixture)), windowedFixture: { path: windowedFixture, sha256: sha256(readFileSync(windowedFixture)) } }, gitHead: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(), cases: [], r1Full: null, r1Windowed: null, capturedAt: new Date().toISOString() };
try {
  let target = null;
  for (let attempt = 0; attempt < 120 && !target; attempt += 1) {
    try { const response = await fetch(`http://127.0.0.1:${port}/json/list`); const targets = await response.json(); target = targets.find((item) => item.type === 'page' && /https?:\/\/(?:localhost|127\.0\.0\.1):5178/.test(item.url)); } catch { /* retry */ }
    if (!target) await delay(300);
  }
  if (!target) throw new Error('CDP target not found');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  let nextId = 1;
  const pending = new Map();
  socket.addEventListener('message', (event) => { const message = JSON.parse(event.data); const entry = pending.get(message.id); if (!entry) return; pending.delete(message.id); clearTimeout(entry.timer); if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result); });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = nextId++; const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 30000); pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text ?? 'evaluate failed'); return result.result?.value; };
  const screenshot = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); writeFileSync(path.join(screenshotDir, `${name}.png`), Buffer.from(shot.data, 'base64')); };
  await send('Page.enable');
  await send('Runtime.enable');
  for (let attempt = 0; attempt < 100; attempt += 1) { if (await evaluate('Boolean(window.__CHORUS_RENDERER_READY__)')) break; await delay(200); }
  await evaluate("localStorage.setItem('chorus.reading.engine', 'memoria-vendor')");
  const openFile = async (filePath) => {
    await evaluate(`window.__CHORUS_SHELL__.open({ kind: 'file', workspaceId: 'chorus', path: ${JSON.stringify(filePath)}, title: ${JSON.stringify(path.basename(filePath))} })`);
    for (let attempt = 0; attempt < 160; attempt += 1) {
      const value = await evaluate(`(() => { const content = [...document.querySelectorAll('[data-testid="file-content"]')].find((node) => node.offsetParent !== null); const article = content?.querySelector('[data-testid="file-markdown"]'); return { path: content?.dataset.path ?? null, rendered: content?.dataset.rendered ?? null, engine: article?.dataset.previewEngine ?? null, b3: content?.dataset.b3Ready ?? null, math: article?.querySelectorAll('mjx-container').length ?? 0, pending: article?.querySelectorAll('[data-b4-pending]').length ?? 0 }; })()`);
      if (value.path === filePath && value.rendered === 'markdown' && value.engine === 'memoria-vendor' && value.b3 === 'true' && value.pending === 0) return value;
      await delay(200);
    }
    throw new Error(`file not ready: ${filePath}`);
  };
  await openFile(fixture);
  await delay(800);
  const meta = await evaluate(`(() => ({ version: window.__CHORUS_MATHJAX_META__?.version ?? null, configSha: window.__CHORUS_MATHJAX_META__?.configSha ?? null, dialectVersion: window.__CHORUS_MATHJAX_META__?.dialectVersion ?? null, windowing: document.querySelector('[data-testid="file-content"]')?.dataset.previewWindowing ?? null }))()`);
  report.mathJaxVersion = meta.version;
  report.mathJaxConfigSha = meta.configSha;
  report.dialectVersion = meta.dialectVersion ?? report.dialectVersion;
  report.windowingEffective = meta.windowing === 'on';
  const cases = await evaluate(`(() => {
    const article = document.querySelector('[data-testid="file-markdown"]');
    const caseEl = (id) => [...article.querySelectorAll('p,li,pre,blockquote,td')].find((node) => (node.innerText ?? '').trim().startsWith(id + ':')) ?? [...article.querySelectorAll('p,li,pre,blockquote,td')].find((node) => (node.textContent ?? '').includes(id + ':'));
    const positive = ['CASE-inline','CASE-display','CASE-frac','CASE-sqrt','CASE-sum','CASE-int','CASE-cases','CASE-aligned','CASE-matrix','CASE-leftright','CASE-tag','CASE-two','CASE-escaped-inline','CASE-backslash-even'];
    const negative = ['CASE-price','CASE-money-code','CASE-partial','CASE-escaped','CASE-escaped-code','CASE-backslash-odd','CASE-fence','CASE-indented'];
    const inspect = (id) => {
      const node = caseEl(id);
      if (!node) return { id, found: false };
      const ownerMath = node.querySelectorAll('mjx-container, .math').length;
      const siblingMath = [node.nextElementSibling, node.previousElementSibling].reduce((sum, sibling) => sum + (sibling?.matches?.('mjx-container, .math') ? 1 : sibling?.querySelectorAll?.('mjx-container, .math').length ?? 0), 0);
      const math = ownerMath + siblingMath;
      const svg = node.querySelectorAll('mjx-container svg').length + [node.nextElementSibling, node.previousElementSibling].reduce((sum, sibling) => sum + (sibling?.querySelectorAll?.('mjx-container svg').length ?? 0), 0);
      const code = node.querySelector('code')?.textContent ?? null;
      const text = (node.innerText ?? node.textContent ?? '').replace(/\\s+/g, ' ').trim();
      return { id, found: true, math, ownerMath, siblingMath, svg, code, text: text.slice(0, 240), display: Boolean(node.querySelector('mjx-container[display="true"], .math-display') || node.nextElementSibling?.matches?.('.math-display, mjx-container')) };
    };
    const positives = positive.map(inspect);
    const negatives = negative.map(inspect);
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    const leaked = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('code,pre,mjx-container,.math')) continue;
      const value = node.textContent ?? '';
      if (/\\\\(frac|sqrt|begin\\{|tag\\{|left|right|sum|int)|\\$[^$]+\\$/.test(value)) leaked.push(value.slice(0, 120));
    }
    return { positives, negatives, leaked, mjxCount: article.querySelectorAll('mjx-container').length, allCaseLabels: [...article.querySelectorAll('p,li,pre,blockquote,td')].map((node) => (node.innerText ?? '').replace(/\\s+/g, ' ').trim()).filter((line) => line.startsWith('CASE-')), articleText: (article.innerText ?? '').replace(/\\s+/g, ' ').slice(0, 2000) };
  })()`);
  report.r1Debug = { mjxCount: cases.mjxCount, labels: cases.allCaseLabels };
  const positiveIds = new Set(['CASE-inline','CASE-display','CASE-frac','CASE-sqrt','CASE-sum','CASE-int','CASE-cases','CASE-aligned','CASE-matrix','CASE-leftright','CASE-tag','CASE-two','CASE-escaped-inline','CASE-backslash-even']);
  for (const sample of [...cases.positives, ...cases.negatives]) {
    const positive = positiveIds.has(sample.id);
    const minMath = sample.id === 'CASE-two' ? 2 : 1;
    const pass = sample.found && (positive ? sample.math >= minMath && sample.svg >= minMath : (sample.ownerMath ?? sample.math) === 0);
    report.cases.push({ id: sample.id, positive, pass, math: sample.math, ownerMath: sample.ownerMath ?? null, siblingMath: sample.siblingMath ?? null, svg: sample.svg, display: sample.display ?? false, code: sample.code, text: sample.text, failure: !pass ? (sample.found ? 'wrong-math-count' : 'case-not-found') : null });
  }
  const fullSilentWrong = report.cases.filter((sample) => !sample.pass).length;
  report.r1Full = { r1Mode: 'full', windowingEffective: report.windowingEffective, cases: report.cases.length, positive: report.cases.filter((c) => c.positive).length, negative: report.cases.filter((c) => !c.positive).length, failed: fullSilentWrong, silentWrong: fullSilentWrong, texLeaks: cases.leaked, pass: fullSilentWrong === 0 && cases.leaked.length === 0 };
  await screenshot('r1-v07-dialect-cases');

  await openFile(windowedFixture);
  await delay(500);
  const windowed = await evaluate(`(async () => {
    const article = document.querySelector('[data-testid="file-markdown"]');
    const content = document.querySelector('[data-testid="file-content"]');
    const total = Number(article?.dataset.windowTotal || article?.children.length || 0);
    let touched = 0; let materialized = 0; let unmaterialized = 0; let positiveBlocks = 0; let positiveRendered = 0; let negativeBlocks = 0; const failures = [];
    for (let index = 0; index < Math.min(total, 120); index += 1) {
      const block = article?.children[index];
      if (!block) continue;
      block.scrollIntoView({ block: 'center' });
      await new Promise((resolve) => setTimeout(resolve, 160));
      const placeholder = block.dataset.windowPlaceholder !== undefined || block.matches?.('[data-window-placeholder]');
      touched += 1;
      if (placeholder) { unmaterialized += 1; continue; }
      materialized += 1;
      const text = (block.innerText ?? block.textContent ?? '').replace(/\\s+/g, ' ').trim();
      if (!text) continue;
      if (text.includes('CASE-window-fence')) { negativeBlocks += 1; if (block.querySelector('mjx-container,.math')) failures.push({ index, reason: 'fence-misconverted' }); continue; }
      if (/CASE-window(-frac)?-\\d+/.test(text)) {
        positiveBlocks += 1;
        const hasMath = block.querySelector('mjx-container svg,.math') || [block.nextElementSibling, block.previousElementSibling].some((sibling) => sibling?.querySelector?.('mjx-container svg,.math'));
        if (hasMath) positiveRendered += 1; else failures.push({ index, reason: 'formula-not-rendered', text: text.slice(0, 100) });
      }
    }
    return { r1Mode: 'windowed', windowing: content?.dataset.previewWindowing ?? null, total, touched, materialized, unmaterialized, positiveBlocks, positiveRendered, negativeBlocks, failures, coverage: { total, touched, materialized, unmaterialized }, pass: failures.length === 0 && touched === total && unmaterialized === 0 };
  })()`);
  report.r1Windowed = { ...windowed, silentWrong: windowed.failures.length, pass: windowed.failures.length === 0 && windowed.touched === windowed.total && windowed.unmaterialized === 0 };
  await screenshot('r1-v07-windowed');
} catch (error) {
  report.error = String(error?.stack ?? error);
  process.exitCode = 1;
} finally {
  writeFileSync(path.join(outDir, 'r1-v07.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ out: path.join(outDir, 'r1-v07.json'), r1Full: report.r1Full, r1Windowed: report.r1Windowed, mathJaxVersion: report.mathJaxVersion, mathJaxConfigSha: report.mathJaxConfigSha }, null, 2));
  if (socket) { try { socket.close(); } catch { /* ignore */ } }
  spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore' });
  await delay(300);
  rmSync(profileDir, { recursive: true, force: true });
}
