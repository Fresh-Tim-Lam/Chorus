import { describe, expect, it, vi } from 'vitest';
import { attachDevTools, type DevToolsInput, type DevToolsInputEvent, type DevToolsWindowLike } from '../../src/desktop/shell/devtools';

function fakeWindow() {
  const listeners: Array<(event: DevToolsInputEvent, input: DevToolsInput) => void> = [];
  const window: DevToolsWindowLike = {
    webContents: {
      openDevTools: vi.fn(),
      toggleDevTools: vi.fn(),
      on: vi.fn((_event, listener) => {
        listeners.push(listener);
      }),
    },
  };
  return { window, listeners };
}

describe('desktop DevTools shortcut', () => {
  it('opens detached DevTools at startup only when requested', () => {
    const first = fakeWindow();
    attachDevTools(first.window, true);
    expect(first.window.webContents.openDevTools).toHaveBeenCalledWith({ mode: 'detach' });

    const second = fakeWindow();
    attachDevTools(second.window, false);
    expect(second.window.webContents.openDevTools).not.toHaveBeenCalled();
  });

  it('toggles on F12 keydown and blocks the default browser action', () => {
    const { window, listeners } = fakeWindow();
    attachDevTools(window, false);
    const event = { preventDefault: vi.fn() };
    listeners[0]?.(event, { type: 'keyDown', key: 'F12' });
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(window.webContents.toggleDevTools).toHaveBeenCalledOnce();
  });

  it('toggles on Ctrl+Shift+I and ignores unrelated keys', () => {
    const { window, listeners } = fakeWindow();
    attachDevTools(window, false);
    const event = { preventDefault: vi.fn() };
    listeners[0]?.(event, { type: 'keyDown', key: 'I', control: true, shift: true });
    expect(window.webContents.toggleDevTools).toHaveBeenCalledOnce();
    listeners[0]?.(event, { type: 'keyDown', key: 'F11' });
    expect(window.webContents.toggleDevTools).toHaveBeenCalledOnce();
    listeners[0]?.(event, { type: 'keyUp', key: 'F12' });
    expect(window.webContents.toggleDevTools).toHaveBeenCalledOnce();
  });
});
