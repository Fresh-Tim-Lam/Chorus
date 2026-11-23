/**
 * 决策证据 → FilePage 打开意图：path 安全 + legacy anchor 解析 + 在线 / 当前工作区判定。
 * 纯函数（无 DOM）；定位原语已收敛到 contracts/decision，保留导出名兼容。
 */
import { normalizeEvidencePath } from './evidence-path.js';
import { splitLegacyAnchor, normalizeEvidenceLocation } from './evidence-location.js';
import { sectionFromLabel } from '../../../../contracts/decision/evidence-locate/evidence-primitives.ts';

export {
  normalizeExcerptText,
  excerptNeedle,
  findExcerptMatches,
  excerptLocateMessage,
  sectionFromLabel,
  findSectionHeading,
  sectionLocateMessage,
  evidenceTokens,
  findTokenLine,
  tokenLocateMessage,
  findHeadingLine,
  headingLocateMessage,
  sha256HexSync,
} from '../../../../contracts/decision/evidence-locate/evidence-primitives.ts';

const basename = (filePath) => filePath.split('/').pop() || filePath;

/** 从 evidence 记录或 DOM dataset 得到 {path, location, invalidAnchor}；anchor 永不塞进 path。 */
export function evidenceAnchor(rawPath, rawLocation) {
  const legacy = splitLegacyAnchor(rawPath);
  const fromLegacy = legacy.location && !legacy.location.invalid ? legacy.location : null;
  const invalidLegacyAnchor = Boolean(legacy.location?.invalid);
  const fromField = normalizeEvidenceLocation(rawLocation);
  return {
    path: legacy.path,
    location: fromField ?? fromLegacy,
    invalidAnchor: invalidLegacyAnchor || (rawLocation !== undefined && rawLocation !== null && !fromField),
  };
}

/** 决策证据记录的打开决策；定位目标由 resolver 在 FilePage 内决定。 */
export function evidenceOpenIntent({ artifactPath = '', artifactWorkspace = '', tabWorkspaceId = '', activeWorkspaceId = '', online = false, artifactLocation = null, excerpt = '', label = '', section = '', artifactBinding = null } = {}) {
  const anchor = evidenceAnchor(artifactPath, artifactLocation);
  const path = normalizeEvidencePath(anchor.path);
  const resolvedSection = (typeof section === 'string' && section.trim()) || sectionFromLabel(label);
  if (!path) return { action: null, message: '该证据路径不可打开。', tone: 'error' };
  const workspaceId = artifactWorkspace || tabWorkspaceId || '';
  if (!online) return { action: null, message: '该工作区文件暂不可打开：daemon 离线。', tone: 'warn' };
  if (activeWorkspaceId && workspaceId !== activeWorkspaceId) return { action: null, message: '该工作区文件暂不可打开（P0 仅当前工作区可读）。', tone: 'warn' };
  const file = {
    kind: 'file',
    workspaceId,
    path,
    title: basename(path),
    ...(anchor.location === null ? {} : { locate: anchor.location }),
    ...(typeof excerpt === 'string' && excerpt.trim() !== '' ? { excerpt: excerpt.trim() } : {}),
    ...(typeof label === 'string' && label.trim() !== '' ? { label: label.trim() } : {}),
    ...(resolvedSection ? { section: resolvedSection } : {}),
    ...(artifactBinding && typeof artifactBinding === 'object' ? { binding: { ...artifactBinding, section: artifactBinding.section ?? resolvedSection ?? '' } } : {}),
  };
  const notice = anchor.invalidAnchor ? { tone: 'warn', message: '该证据的行号锚点无效，已打开文件但未定位；请人工核对。' } : null;
  return { action: 'open', file, ...(notice === null ? {} : { notice }) };
}
