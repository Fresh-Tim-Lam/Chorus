/** UI-48/task-153 dev annotator Feed 样式：统一批注/轨迹列表 + shadow DOM 自定义细滚动条。 */
export const TRACE_STYLE = `
.trace-live { color: #d29922; font-size: 10.5px; white-space: nowrap; }
.trace-live[data-recording="false"] { display: none; }
*::-webkit-scrollbar { width: 3px; height: 3px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: var(--color-text-tertiary, #8b949e); border-radius: 3px; }
*::-webkit-scrollbar-thumb:hover { background: var(--color-highlight, #58a6ff); }
.feed { display: flex; flex-direction: column; gap: 5px; padding: 5px 0; }
.feed-empty { margin-top: 6px; }
.feed-item { padding: 6px 0; border-bottom: 1px solid var(--color-border, #30363d); font-size: 11px; }
.feed-item.is-resolved { opacity: .62; }
.feed-head { display: flex; gap: 6px; align-items: baseline; }
.feed-kind { flex: 0 0 auto; color: var(--color-highlight, #d2a8ff); font-size: 9.5px; }
.feed-title { color: var(--color-text-primary, #e6edf3); word-break: break-all; }
.feed-time { margin-left: auto; flex: 0 0 auto; color: var(--color-text-tertiary, #8b949e); font-size: 9.8px; }
.feed-note { margin-top: 2px; color: var(--color-text-secondary, #adbac7); word-break: break-word; }
.feed-ops { display: flex; gap: 5px; margin-top: 4px; }
.feed-ops button { padding: 1px 5px; font-size: 10.5px; }
.feed-annotation.is-child { margin: 5px 0 1px 10px; padding: 5px 6px; border-left: 2px solid var(--color-highlight, #58a6ff); background: var(--color-bg-raised, #161b22); }
.feed-trace-head { display: flex; gap: 6px; align-items: baseline; width: 100%; }
.feed-trace-toggle { all: unset; display: flex; gap: 6px; align-items: baseline; flex: 1; min-width: 0; cursor: pointer; }
.feed-trace-toggle:hover { color: var(--color-text-primary, #e6edf3); }
.feed-trace-delete { flex: 0 0 auto; padding: 0 4px; border: 1px solid transparent; border-radius: 3px; font-size: 9.5px; line-height: 1.4; cursor: pointer; }
.feed-trace-delete:hover { border-color: var(--color-danger, #ff7b72); }
.feed-trace-actions { margin-top: 5px; }
.feed-trace-actions button { padding: 2px 6px; font-size: 10px; }
.feed-chevron { margin-left: auto; color: var(--color-text-tertiary, #8b949e); }
.feed-sub { margin-top: 2px; color: var(--color-text-tertiary, #8b949e); font: 10px/1.4 system-ui, sans-serif; word-break: break-all; }
.feed-steps { margin: 5px 0 0 8px; padding-left: 8px; border-left: 1px solid var(--color-border, #30363d); }
.feed-step { padding: 5px 0; border-top: 1px solid var(--color-border, #30363d); font-size: 10.5px; }
.feed-step-head { display: flex; gap: 6px; align-items: baseline; }
.feed-seq { color: var(--color-highlight, #d2a8ff); }
.feed-step-kind { color: #d29922; }
.feed-step-target { margin-top: 2px; color: var(--color-text-primary, #e6edf3); word-break: break-all; }
.feed-step-state, .feed-step-route { color: var(--color-text-tertiary, #8b949e); font-size: 9.8px; word-break: break-all; }
.feed-annotate { margin-top: 3px; padding: 1px 5px; font-size: 10px; }
.feed-trace-orphans { margin-top: 5px; }
.bug-point { display: flex; gap: 6px; align-items: center; color: var(--color-danger, #ff7b72); }
.bug-point input { width: auto; }
`;
