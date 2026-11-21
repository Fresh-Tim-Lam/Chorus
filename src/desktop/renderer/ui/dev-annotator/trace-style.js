/** UI-48 dev annotator 轨迹 UI 样式（shadow DOM 内注入）；不改产品全局 CSS。 */
export const TRACE_STYLE = `
.trace-live { color: #d29922; font-size: 10.5px; white-space: nowrap; }
.trace-live[data-recording="false"] { display: none; }
.trace-box { max-height: 260px; margin-top: 8px; overflow: auto; border-top: 1px solid var(--color-border, #30363d); }
.trace-head { display: flex; gap: 8px; align-items: baseline; padding: 6px 0; font-size: 11px; }
.trace-hint { color: var(--color-text-tertiary, #8b949e); font-size: 10px; }
.trace-list { display: flex; flex-direction: column; gap: 3px; }
.trace-item { display: flex; flex-direction: column; gap: 1px; padding: 5px 6px; border: 1px solid var(--color-border, #30363d); border-radius: 5px; background: var(--color-bg-raised, #161b22); color: var(--color-text-secondary, #adbac7); text-align: left; cursor: pointer; }
.trace-item.is-active { border-color: var(--color-highlight, #58a6ff); color: var(--color-text-primary, #e6edf3); }
.trace-item-main { font-size: 11px; }
.trace-item-meta { color: var(--color-text-tertiary, #8b949e); font: 10px/1.4 system-ui, sans-serif; word-break: break-all; }
.trace-steps { margin-top: 5px; }
.trace-steps-head { padding: 4px 0; color: var(--color-highlight, #d2a8ff); font-size: 10.5px; word-break: break-all; }
.trace-step { padding: 5px 0; border-top: 1px solid var(--color-border, #30363d); font-size: 10.5px; }
.trace-step-head { display: flex; gap: 6px; align-items: baseline; }
.trace-seq { color: var(--color-highlight, #d2a8ff); }
.trace-kind { color: #d29922; }
.trace-time { margin-left: auto; color: var(--color-text-tertiary, #8b949e); }
.trace-step-target { margin-top: 2px; color: var(--color-text-primary, #e6edf3); word-break: break-all; }
.trace-step-state, .trace-step-route { color: var(--color-text-tertiary, #8b949e); font-size: 9.8px; word-break: break-all; }
.trace-annotate { margin-top: 3px; padding: 1px 5px; font-size: 10px; }
.bug-point { display: flex; gap: 6px; align-items: center; color: var(--color-danger, #ff7b72); }
.bug-point input { width: auto; }
`;
