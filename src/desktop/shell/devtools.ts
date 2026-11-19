/**
 * Dev-shell DevTools wiring: startup detached DevTools plus a runtime F12 toggle.
 * Kept out of main.ts so the window bootstrap does not grow with dev-only shortcuts.
 */
export interface DevToolsWindowLike {
  webContents: {
    openDevTools(options: { mode: 'detach' }): void;
    toggleDevTools(): void;
    on(event: 'before-input-event', listener: (event: DevToolsInputEvent, input: DevToolsInput) => void): void;
  };
}

export interface DevToolsInputEvent {
  preventDefault(): void;
}

export interface DevToolsInput {
  type: string;
  key: string;
  control?: boolean;
  shift?: boolean;
}

/** Open DevTools detached at startup when requested, and bind F12 / Ctrl+Shift+I toggles. */
export function attachDevTools(window: DevToolsWindowLike, showAtStartup: boolean): void {
  if (showAtStartup) window.webContents.openDevTools({ mode: 'detach' });
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const f12 = input.key === 'F12';
    const inspect = input.control === true && input.shift === true && input.key.toLowerCase() === 'i';
    if (!f12 && !inspect) return;
    event.preventDefault();
    window.webContents.toggleDevTools();
  });
}
