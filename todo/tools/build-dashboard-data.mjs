#!/usr/bin/env node
/**
 * 从 todo/todo-map.md 与 todo/cognition-gaps.md 生成 todo/dashboard-data.json。
 * 用法：node todo/tools/build-dashboard-data.mjs
 * 零依赖、只读源文件；除 lastUpdated.generatedAt 外重复运行输出一致。
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCES = { map: 'todo/todo-map.md', gaps: 'todo/cognition-gaps.md' };
const OUT = path.join(ROOT, 'todo', 'dashboard-data.json');
const SCHEMA_VERSION = '1.0.0';
const BLOCK_TYPES = ['等决策', '等证据', '等依赖', '等权限'];

// 固定顺序的已知团队角色；出现在 owner/建议归属 文本中的 id 会被归到对应 agent。
const AGENT_ROLES = [
  ['lead', '团队助理'],
  ['team-architect', '团队架构师 / 执行 owner'],
  ['product-architect', '产品架构师'],
  ['dev-implementer', '实现工程师'],
  ['dev-reviewer', '代码评审官'],
  ['docs-curator', '文档管理员'],
  ['todo-curator', '需求管理员'],
  ['design-lead', '设计负责人'],
  ['visual-designer', '视觉设计师'],
  ['slow-leader', '慢思考顾问'],
  ['markdown-porter', 'Markdown 内核工程师'],
  ['open-source-researcher', '开源调研员'],
  ['agent-framework-mentor', 'Agent 框架导师（D-276 授权）'],
  ['research-lead', '研究负责人（研究团队尚未 spawn）'],
];
const AGENT_IDS = AGENT_ROLES.map(([id]) => id);

function fail(message) {
  console.error(`dashboard-data: ${message}`);
  process.exit(1);
}
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
function isoLocal(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}
function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  const cells = [];
  let current = '';
  let inCode = false;
  for (const ch of s) {
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
    } else current += ch;
  }
  cells.push(current.trim());
  return cells;
}
function parseTables(lines) {
  const tables = [];
  let i = 0;
  while (i < lines.length) {
    if (!lines[i].trim().startsWith('|')) {
      i += 1;
      continue;
    }
    const block = [];
    while (i < lines.length && lines[i].trim().startsWith('|')) block.push(lines[i++]);
    if (block.length < 2) continue;
    const header = splitTableRow(block[0]);
    const separator = splitTableRow(block[1]);
    if (!separator.every((c) => /^:?-+:?$/.test(c))) continue;
    const rows = [];
    for (let r = 2; r < block.length; r += 1) {
      const cells = splitTableRow(block[r]);
      if (cells.every((c) => c === '')) continue;
      const row = {};
      header.forEach((h, idx) => { row[h] = cells[idx] ?? ''; });
      rows.push(row);
    }
    tables.push({ header, rows });
  }
  return tables;
}
function splitSections(text) {
  const sections = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const numbered = line.match(/^#{2,3}\s+(\d+(?:\.\d+)?)[.\s]/);
    if (numbered) {
      current = numbered[1];
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) current = null;
    if (current) sections.get(current).push(line);
  }
  return sections;
}
function tableRows(sections, key, warnings, label) {
  const tables = parseTables(sections.get(key) ?? []);
  if (tables.length === 0) {
    warnings.push(`${label} §${key}: 未找到可解析的 markdown 表格`);
    return [];
  }
  return tables[0].rows;
}
function normalizeBlockType(raw, id, warnings) {
  for (const type of BLOCK_TYPES) if (raw.startsWith(type)) return type;
  warnings.push(`${id}: 未知阻塞类型「${raw}」，归入「其他」`);
  return '其他';
}
function extractAgents(...texts) {
  const haystack = texts.filter(Boolean).join(' ').toLowerCase();
  if (!haystack) return [];
  const found = [];
  for (const id of AGENT_IDS) {
    const edgeOk = (idx) => idx < 0 || idx >= haystack.length || !/[a-z0-9-]/.test(haystack[idx]);
    let from = 0;
    while (from <= haystack.length - id.length) {
      const idx = haystack.indexOf(id, from);
      if (idx === -1) break;
      if (edgeOk(idx - 1) && edgeOk(idx + id.length)) {
        found.push(id);
        break;
      }
      from = idx + 1;
    }
  }
  return found;
}
function collectDates(...values) {
  const out = [];
  for (const value of values) {
    if (!value) continue;
    for (const match of String(value).matchAll(/(\d{4}-\d{2}-\d{2})/g)) out.push(match[1]);
  }
  return out;
}
function build() {
  const warnings = [];
  const texts = {};
  const sourceMeta = [];
  for (const [key, relPath] of Object.entries(SOURCES)) {
    try {
      texts[key] = readFileSync(path.join(ROOT, relPath), 'utf8');
    } catch {
      fail(`无法读取源文件 ${relPath}`);
    }
    sourceMeta.push({ path: relPath, sha256: sha256(texts[key]), bytes: Buffer.byteLength(texts[key], 'utf8') });
  }
  const mapSections = splitSections(texts.map);
  const gapSections = splitSections(texts.gaps);
  const inProgress = tableRows(mapSections, '1', warnings, 'todo-map').map((row) => ({
    id: row['ID'], title: row['一句话'], owner: row['owner'], nextAction: row['下一步动作'],
    dependency: row['依赖'], source: row['来源'], date: row['日期'],
  }));

  const blockedItems = tableRows(mapSections, '2', warnings, 'todo-map').map((row) => {
    const blockTypeRaw = row['阻塞类型'];
    return {
      id: row['ID'], title: row['一句话'],
      blockType: normalizeBlockType(blockTypeRaw, row['ID'], warnings), blockTypeRaw,
      reason: row['阻塞原因'], owner: row['责任人'], releaseCondition: row['解除条件'],
      escalateTo: row['升级对象'], nextReview: row['下次复核日期'], source: row['来源'],
    };
  });
  const byType = Object.fromEntries(BLOCK_TYPES.map((type) => [type, []]));
  for (const item of blockedItems) {
    if (!byType[item.blockType]) byType[item.blockType] = [];
    byType[item.blockType].push(item);
  }
  const unclaimed = tableRows(mapSections, '3', warnings, 'todo-map').map((row) => ({
    id: row['ID'], title: row['一句话'], suggestedOwner: row['建议归属'],
    status: row['状态 / 说明'], source: row['来源'], date: row['日期'],
  }));

  const cognitionGapEntries = tableRows(mapSections, '3.1', warnings, 'todo-map').map((row) => ({
    id: row['ID'], title: row['一句话'], suggestedOwner: row['建议归属'],
    status: row['状态 / 说明'], source: row['来源'], date: row['日期'],
  }));

  const recentlyCompleted = tableRows(mapSections, '4', warnings, 'todo-map').map((row) => ({
    id: row['ID'], title: row['完成项'], date: row['日期'], evidence: row['证据位置'], source: row['来源'],
  }));

  const cognitionGaps = tableRows(gapSections, '4', warnings, 'cognition-gaps').map((row) => ({
    id: row['条目 ID'], title: row['一句话判断（日常话）'], direction: row['方向'], status: row['状态'],
    basis: row['依据'], impact: row['判断错了会影响什么'], needsUser: row['需要用户做什么'],
    owner: row['负责人'], date: row['日期'], reviewDate: row['复核日期'],
  }));

  const userConfirmations = tableRows(gapSections, '5', warnings, 'cognition-gaps').map((row) => ({
    date: row['日期'], items: [...row['涉及条目'].matchAll(/CG-\d+/g)].map((m) => m[0]),
    quote: row['用户原话（逐字）'], recorder: row['记录人'],
  }));
  const gapById = new Map(cognitionGaps.map((gap) => [gap.id, gap]));

  const confirmedDecisions = tableRows(mapSections, '2.1', warnings, 'todo-map').map((row) => {
    const gapId = (row['条目'].match(/CG-\d+/) ?? [null])[0];
    const gap = gapId ? gapById.get(gapId) : undefined;
    return {
      id: row['ID'], gapId, title: row['条目'], status: row['状态'], quote: row['用户原话（逐字）'],
      date: row['日期'], owner: gap?.owner ?? null, direction: gap?.direction ?? null,
      needsUser: gap?.needsUser ?? null, reviewDate: gap?.reviewDate ?? null, source: row['来源'],
    };
  });
  // 台账中已确认但地图 §2.1 尚未登记的条目也补齐，避免源文件暂不同步时丢项。
  const coveredGapIds = new Set(confirmedDecisions.map((d) => d.gapId).filter(Boolean));
  for (const gap of cognitionGaps) {
    if (!['已确认', '已决策'].includes(gap.status) || coveredGapIds.has(gap.id)) continue;
    const confirmation = [...userConfirmations].reverse().find((c) => c.items.includes(gap.id));
    confirmedDecisions.push({
      id: gap.id, gapId: gap.id, title: gap.title, status: gap.status,
      quote: confirmation?.quote ?? '', date: confirmation?.date ?? gap.date,
      owner: gap.owner, direction: gap.direction, needsUser: gap.needsUser,
      reviewDate: gap.reviewDate, source: `todo/cognition-gaps.md ${gap.id}`,
    });
  }

  const collections = {
    inProgress: { items: inProgress, ownerFields: ['owner'] },
    blocked: { items: blockedItems, ownerFields: ['owner'] },
    unclaimed: { items: unclaimed, ownerFields: ['suggestedOwner'] },
    cognitionGapEntries: { items: cognitionGapEntries, ownerFields: ['suggestedOwner'] },
    confirmedDecisions: { items: confirmedDecisions, ownerFields: ['owner'] },
  };
  const agents = AGENT_ROLES.map(([id, role]) => {
    const items = {};
    const counts = {};
    for (const [name, { items: list, ownerFields }] of Object.entries(collections)) {
      const ids = list
        .filter((item) => ownerFields.some((field) => extractAgents(item[field]).includes(id)))
        .map((item) => item.id);
      items[name] = ids;
      counts[name] = ids.length;
    }
    return { id, role, referenced: Object.values(counts).some((n) => n > 0), counts, items };
  });

  const allDates = [
    ...inProgress.flatMap((i) => collectDates(i.date)),
    ...blockedItems.flatMap((i) => collectDates(i.nextReview)),
    ...unclaimed.flatMap((i) => collectDates(i.date)),
    ...cognitionGapEntries.flatMap((i) => collectDates(i.date)),
    ...recentlyCompleted.flatMap((i) => collectDates(i.date)),
    ...confirmedDecisions.flatMap((i) => collectDates(i.date)),
    ...cognitionGaps.flatMap((i) => collectDates(i.date)),
    ...userConfirmations.flatMap((i) => collectDates(i.date)),
  ].filter(Boolean).sort();
  const dataAsOf = allDates.at(-1) ?? null;

  const data = {
    schemaVersion: SCHEMA_VERSION,
    lastUpdated: { generatedAt: isoLocal(), dataAsOf, sources: sourceMeta },
    summary: {
      inProgress: inProgress.length,
      blocked: blockedItems.length,
      blockedByType: Object.fromEntries(Object.entries(byType).map(([type, list]) => [type, list.length])),
      unclaimed: unclaimed.length,
      recentlyCompleted: recentlyCompleted.length,
      confirmedDecisions: confirmedDecisions.length,
      cognitionGaps: cognitionGaps.length,
      cognitionGapEntries: cognitionGapEntries.length,
      agents: agents.length,
      agentsReferenced: agents.filter((a) => a.referenced).length,
    },
    inProgress,
    blocked: { total: blockedItems.length, byType },
    unclaimed,
    recentlyCompleted,
    confirmedDecisions,
    cognitionGaps,
    cognitionGapEntries,
    userConfirmations,
    agents,
    warnings,
  };

  writeFileSync(OUT, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`wrote ${path.relative(ROOT, OUT)}`);
  console.log(
    `summary: inProgress=${data.summary.inProgress} blocked=${data.summary.blocked} ` +
      `unclaimed=${data.summary.unclaimed} completed=${data.summary.recentlyCompleted} ` +
      `confirmed=${data.summary.confirmedDecisions} agents=${data.summary.agents} dataAsOf=${dataAsOf}`,
  );
  if (warnings.length > 0) {
    console.warn(`warnings (${warnings.length}):`);
    for (const w of warnings) console.warn(`  - ${w}`);
  }
}

build();
