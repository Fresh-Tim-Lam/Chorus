import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const agentDetail = read('shell/content/agent-detail-content.js');
const architecture = read('shell/architecture/architecture-page.js');
const architectureCss = read('shell/shell.css');
const tabsView = read('shell/tabs-view.js');
const annotator = read('dev-annotator.js');
const fileContent = read('shell/content/file-content.js');

describe('task-155 页面 header 与 architecture 点选', () => {
  it('Agent 页移除 content-header，页签栏作为首个内容', () => {
    expect(agentDetail).not.toContain('content-header');
    expect(agentDetail).not.toContain('content-heading');
    expect(agentDetail).toContain('agent-detail-tabs');
    expect(agentDetail.indexOf('agent-detail-tabs')).toBeLessThan(agentDetail.indexOf('detail-fields'));
  });

  it('File page 也移除 content-header；页签显示完整标题的页面不再有主内容标题头', () => {
    expect(fileContent).not.toContain('content-header');
    expect(fileContent).not.toContain('content-title--file');
    expect(fileContent).toContain('data-testid="file-code"');
    expect(agentDetail).not.toContain('content-header');
    expect(architecture).not.toContain('architecture-header');
  });

  it('Architecture 页移除 architecture-header，画布/legend/popover 保留且 viewport 直接填充', () => {
    expect(architecture).not.toContain('architecture-header');
    expect(architecture).not.toContain('architecture-heading');
    expect(architecture).not.toContain('ARCHITECTURE_SOURCE_NOTE');
    expect(architecture).toContain('data-testid="architecture-viewport"');
    expect(architecture).toContain('data-testid="architecture-canvas"');
    expect(architecture).toContain('data-testid="architecture-legend"');
    expect(architecture).toContain('arch-popover');
    expect(architectureCss).not.toContain('.architecture-header');
    expect(architectureCss).not.toContain('.architecture-title');
    expect(architectureCss).toMatch(/\.architecture-viewport\s*\{[^}]*flex:\s*1/s);
  });

  it('active pane 的 pointerdown 不再重复 render，避免 click 的 down/up 目标被替换', () => {
    expect(tabsView).toMatch(/regions\[regionId\]\s*\|\|\s*activeRegion\(getState\(\)\)\s*===\s*regionId\)\s*return/);
    expect(tabsView).toContain('pageFocusSide');
    expect(tabsView).toContain("regionEl.classList.toggle('is-active'");
  });

  it('dev annotator 点选仍是 document capture，且 node popover 不受影响', () => {
    expect(annotator).toContain("document.addEventListener('click'");
    expect(annotator).toContain('event.composedPath().includes(host)');
    expect(architecture).toContain('data-popover-action="detail"');
    expect(architecture).toContain('closePopover');
  });
});
