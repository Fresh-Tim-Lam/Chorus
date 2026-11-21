import { describe, expect, it } from 'vitest';
import { normalizeIntent, TRIGGER_INTENTS } from '../../../src/desktop/renderer/shell/main-state/trigger/trigger-engine.js';

describe('FilePage 内部相对链接导航', () => {
  it('registers file-to-file trigger intent and aliases', () => {
    expect(TRIGGER_INTENTS).toHaveProperty('file-to-file');
    expect(TRIGGER_INTENTS['file-to-file']).toEqual({ sourceType: 'file', targetType: 'file' });
    expect(normalizeIntent('file-to-file')).toBe('file-to-file');
    expect(normalizeIntent('file-file')).toBe('file-to-file');
  });
});
