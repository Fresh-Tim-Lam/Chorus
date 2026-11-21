/**
 * Dev annotator shadow-DOM 样式（task-78）：仅此文件字符串，不污染全局 CSS/token。
 * 使用现有 token 的自定义属性（通过 host 继承），并提供深色 fallback。
 */
export const ANNOTATOR_STYLE = `
:host, * { box-sizing: border-box; }
[hidden] { display: none !important; }
.wrap { position: fixed; right: 18px; bottom: 18px; z-index: 2147483000; max-width: calc(100vw - 36px); pointer-events: auto; font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--color-text-primary, #e6edf3); }
.wrap.is-dragging, .wrap.is-dragging * { user-select: none; }
.bar { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 7px 10px; background: var(--color-bg-panel, #0d1117); border: 1px solid var(--color-border, #30363d); border-radius: 10px; box-shadow: 0 8px 28px rgba(0,0,0,.45); cursor: grab; touch-action: none; user-select: none; pointer-events: auto; }
.wrap.is-dragging .bar { cursor: grabbing; }
.bar b { color: var(--color-text-secondary, #adbac7); font-size: 12px; font-weight: 650; }
.bar .count { color: var(--color-highlight, #58a6ff); }
button { all: unset; cursor: pointer; padding: 5px 8px; border: 1px solid var(--color-border, #30363d); border-radius: 7px; background: var(--color-bg-raised, #161b22); color: var(--color-text-primary, #e6edf3); font: inherit; }
button:hover { background: var(--color-bg-deep, #21262d); }
button.primary { background: var(--color-action, #1f6feb); border-color: var(--color-action, #1f6feb); color: var(--color-on-action, #fff); }
button.danger { color: var(--color-danger, #ff7b72); }
button.tiny { padding: 2px 6px; font-size: 11px; }
.status { margin-left: auto; max-width: 190px; overflow: hidden; color: var(--color-text-tertiary, #8b949e); font-size: 10.5px; text-overflow: ellipsis; white-space: nowrap; }
.status[data-tone="ok"] { color: var(--color-success, #3fb950); }
.status[data-tone="error"], .status[data-tone="warn"] { color: var(--color-danger, #ff7b72); }
.panel { display: none; width: 390px; max-width: calc(100vw - 36px); max-height: calc(100vh - 120px); margin-top: 8px; padding: 11px; overflow-x: hidden; overflow-y: auto; background: var(--color-bg-panel, #0d1117); border: 1px solid var(--color-border, #30363d); border-radius: 10px; box-shadow: 0 8px 28px rgba(0,0,0,.45); pointer-events: auto; }
.bar, .panel { background: rgba(10, 23, 20, 0.97); backdrop-filter: blur(8px); }
.panel.open { display: block; }
.meta { margin-bottom: 7px; color: var(--color-text-tertiary, #8b949e); font-size: 10.5px; word-break: break-all; }
label { display: block; margin: 7px 0 3px; color: var(--color-text-secondary, #adbac7); font-size: 11px; }
input, textarea { width: 100%; padding: 6px; border: 1px solid var(--color-border, #30363d); border-radius: 6px; background: var(--color-bg-raised, #161b22); color: var(--color-text-primary, #e6edf3); font: inherit; resize: vertical; }
textarea { min-height: 58px; }
.row { display: flex; justify-content: flex-end; gap: 7px; margin-top: 8px; }
.hint { margin-top: 6px; color: var(--color-text-tertiary, #8b949e); font-size: 10.5px; }
.list { max-height: 220px; margin-top: 8px; overflow: auto; border-top: 1px solid var(--color-border, #30363d); }
.item { padding: 6px 0; border-bottom: 1px solid var(--color-border, #30363d); font-size: 11px; }
.item .k { color: var(--color-highlight, #d2a8ff); word-break: break-all; }
.item .n { margin-top: 2px; color: var(--color-text-secondary, #adbac7); }
.item .ops { display: flex; gap: 5px; margin-top: 4px; }
.item .ops button { padding: 1px 5px; font-size: 10.5px; }
.item.is-resolved { opacity: .62; }
.outline { position: fixed; display: none; pointer-events: none; z-index: 2147482999; border: 2px solid var(--color-highlight, #58a6ff); background: rgba(88,166,255,.12); border-radius: 3px; }
.markers { position: fixed; inset: 0; pointer-events: none; z-index: 2147482998; }
.marker { position: fixed; min-width: 18px; height: 18px; padding: 0 4px; border: 1px solid #fff; border-radius: 9px; background: var(--color-action, #1f6feb); color: var(--color-on-action, #fff); box-shadow: 0 1px 4px rgba(0,0,0,.5); font: 11px/16px system-ui, sans-serif; text-align: center; pointer-events: auto; }
.marker:hover { background: var(--color-highlight, #388bfd); }
`;
