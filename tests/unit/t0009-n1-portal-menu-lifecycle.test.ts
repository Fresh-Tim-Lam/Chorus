import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const js = readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', 'shell', 'content', 'agent-detail-content.js'), 'utf8');

const MOUNT = 'portal.replaceChildren(menu);';
const CLOSE_MENU_SCAN = 'portal.querySelectorAll(\'[data-testid="agent-command-history-menu"]\')';
const between = (start: string, end: string): string => js.slice(js.indexOf(start), js.indexOf(end));

/**
 * N1 regression: no DOM harness is available in this repo (all T-0006..T-0009 pins are
 * source/markup based), so the lifecycle contract is pinned at the exact statements that
 * create and destroy portaled menu nodes. Reverting to appendChild, dropping the portal
 * scan in closeHistory, or moving the mount before the toggle/menu re-query fails here.
 */

describe('T-0009 / N1 portal menu lifecycle', () => {
  it('replaces — never appends — the portaled menu so re-renders cannot accumulate duplicate nodes', () => {
    expect(js).toContain(MOUNT);
    expect(js).not.toContain('portal.appendChild(menu);');
    expect(js).toContain(`if (menu) { ${MOUNT} placeMenu(); }`);

    const rebuilt = js.indexOf('historyBar.innerHTML = historyBarMarkup(older, historyOpen);');
    const toggle = js.indexOf('toggle = historyBar.querySelector(');
    const menu = js.indexOf('menu = historyBar.querySelector(');
    const mount = js.indexOf(MOUNT);
    const place = js.indexOf('placeMenu();', mount);
    const visible = js.indexOf('if (menu) menu.hidden = !historyOpen;');
    expect(rebuilt).toBeGreaterThan(-1);
    expect(toggle).toBeGreaterThan(rebuilt);
    expect(menu).toBeGreaterThan(toggle);
    expect(mount).toBeGreaterThan(menu);
    expect(place).toBeGreaterThan(mount);
    expect(visible).toBeGreaterThan(place);
  });

  it('closeHistory hides every portaled menu before aria-expanded is false, so outside-click/Escape leave no stale paint', () => {
    const close = between('const closeHistory = () => {', 'const renderCommands = (commands) => {');
    expect(close).toContain(CLOSE_MENU_SCAN);
    expect(close).toContain('node.hidden = true;');
    expect(close).toContain('if (menu) menu.hidden = true;');
    expect(close).toContain("toggle?.setAttribute('aria-expanded', 'false');");
    expect(close.indexOf(CLOSE_MENU_SCAN)).toBeLessThan(close.indexOf("toggle?.setAttribute('aria-expanded', 'false');"));

    const outsideClick = between('const onDocumentClick =', 'const onDocumentKeydown =');
    const escape = between('const onDocumentKeydown =', 'const onViewport =');
    expect(outsideClick).toContain('closeHistory();');
    expect(escape).toContain('closeHistory();');
    expect(escape).toContain("toggle?.focus();");
    expect(between('stop: () => {', 'export function mountAgentDetailContent')).toContain('portal.remove();');
  });

  it('keeps exactly one visible menu anchored to the current toggle across a polled re-render while open', () => {
    const render = between('const renderCommands = (commands) => {', 'const refresh = async () => {');
    // Fresh toggle + fresh menu come from the rebuilt bar; the mount reuses that pair only.
    expect(render.match(/querySelector\('\[data-testid="agent-command-history-(toggle|menu)"\]'\)/g)).toHaveLength(2);
    expect(render).toContain(MOUNT);
    expect(render).not.toContain('appendChild(menu)');
    // Visibility follows historyOpen, so an open popover survives the re-render (single node,
    // new anchor) instead of being force-closed or duplicated.
    expect(render).toContain('if (menu) menu.hidden = !historyOpen;');
    expect(js).toContain('renderCommands(Array.isArray(commands) ? commands : []);');
    expect(js).toContain('closeHistory(); renderCommands(currentCommands);');
  });
});
