/**
 * Markdown 适配器入口（兼容 facade）：格式元数据 + 解析适配。
 *
 * 实现按职责在子文件夹：`capabilities/`（三档能力矩阵）、`lexer/`、`parser/`、`source-gen/`。
 * 本文件只保留旧导出名（L12 棘轮：只减不增）。
 */
import type { DocumentFormat } from '../../contract/formats.js';
import { parseMarkdown, type ParsedMarkdown } from './parser.js';
import {
  LEGACY_MARKDOWN_SYNTAX,
  MARKDOWN_CAPABILITIES,
  capabilitiesOf,
  type CapabilityTier,
  type MarkdownCapabilities,
  type MarkdownSyntaxSupport,
  type SyntaxCapability,
} from './capabilities/index.js';

export const MARKDOWN_FORMAT: DocumentFormat = 'markdown';
export const MARKDOWN_EXTENSIONS = ['.md', '.markdown'] as const;

/** 旧 API 兼容视图（UI 提示用）；新代码请用 `MARKDOWN_CAPABILITIES`。 */
export const MARKDOWN_SYNTAX: MarkdownSyntaxSupport = LEGACY_MARKDOWN_SYNTAX;
export const MARKDOWN_CAPABILITIES_MATRIX: MarkdownCapabilities = MARKDOWN_CAPABILITIES;

export { capabilitiesOf, MARKDOWN_CAPABILITIES, LEGACY_MARKDOWN_SYNTAX };
export type { CapabilityTier, MarkdownCapabilities, MarkdownSyntaxSupport, ParsedMarkdown, SyntaxCapability };

export function parseMarkdownDocument(source: string): ParsedMarkdown {
  return parseMarkdown(source);
}
