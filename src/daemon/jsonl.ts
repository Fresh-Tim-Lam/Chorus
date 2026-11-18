/**
 * 容错 JSON / JSONL 读取（S2-1）。
 *
 * daemon 读取的是运行时数据：坏行、半写行、被手工改坏的文件都可能出现。
 * 读取层策略：缺失文件返回 missing，坏行跳过并计数，绝不把解析异常抛给 API。
 */
import { readFileSync } from 'node:fs';

export interface JsonlReadResult<T> {
  records: T[];
  skippedLines: number;
  missing: boolean;
}

/** 按行解析 JSONL；空行忽略，非法行 / 非对象行计入 skippedLines。 */
export function readJsonlTolerant<T>(filePath: string): JsonlReadResult<T> {
  let content: string;
  try {
    content = readFileSync(filePath, 'utf8');
  } catch {
    return { records: [], skippedLines: 0, missing: true };
  }
  const records: T[] = [];
  let skippedLines = 0;
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '') continue;
    try {
      const value: unknown = JSON.parse(trimmed);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        records.push(value as T);
      } else {
        skippedLines += 1;
      }
    } catch {
      skippedLines += 1;
    }
  }
  return { records, skippedLines, missing: false };
}

export interface JsonObjectReadResult {
  value: Record<string, unknown> | undefined;
  invalid: boolean;
  missing: boolean;
}

/** 读取单个 JSON 对象文件；缺失/非法/非对象都不抛错，用标记返回。 */
export function readJsonObjectTolerant(filePath: string): JsonObjectReadResult {
  let content: string;
  try {
    content = readFileSync(filePath, 'utf8');
  } catch {
    return { value: undefined, invalid: false, missing: true };
  }
  try {
    const value: unknown = JSON.parse(content);
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return { value: value as Record<string, unknown>, invalid: false, missing: false };
    }
    return { value: undefined, invalid: true, missing: false };
  } catch {
    return { value: undefined, invalid: true, missing: false };
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
