/**
 * Markdown 适配器入口（S3-3e）：格式元数据 + 解析适配。
 *
 * 未来新增语言解析器时放 `src/code-intel/languages/<lang>/`，不要按语言建顶层目录。
 */
import type { DocumentFormat } from '../../types.js';
import { parseMarkdown, type ParsedMarkdown } from './parser.js';

export const MARKDOWN_FORMAT: DocumentFormat = 'markdown';
export const MARKDOWN_EXTENSIONS = ['.md', '.markdown'] as const;

export interface MarkdownSyntaxSupport {
  supported: string[];
  unsupported: string[];
}

/** 当前 MVP 子集，供 UI 提示和测试断言；新增语法必须同步 README/测试。 */
export const MARKDOWN_SYNTAX: MarkdownSyntaxSupport = {
  supported: [
    'ATX headings (#..######)',
    'paragraphs / soft line breaks',
    'bold (** / __)',
    'italic (* / _)',
    'strikethrough (~~)',
    'inline code (`...`)',
    'links ([text](url), http(s)/relative/fragment only)',
    'fenced code blocks (``` / ~~~)',
    'blockquotes (>) one level',
    'unordered / ordered lists (flat)',
    'thematic breaks (--- / *** / ___)',
  ],
  unsupported: [
    'raw HTML blocks/inline HTML',
    'images (![alt](url))',
    'tables',
    'nested lists / task lists',
    'indented code blocks',
    'setext headings',
    'reference links / autolinks',
    'math ($...$ / $$...$$)',
    'Mermaid/graphs/FSRS/edit write-back',
  ],
};

export function parseMarkdownDocument(source: string): ParsedMarkdown {
  return parseMarkdown(source);
}
