/** Dev annotator shadow 模板（task-78）：只含结构，不含行为/样式。 */
export const ANNOTATOR_TEMPLATE = `
  <div class="wrap" data-wrap>
    <div class="bar" data-drag>
      <b>Dev 批注 <span class="count" data-count>0</span></b>
      <button class="primary" type="button" data-action="toggle">点选</button>
      <button type="button" data-action="list">列表</button><button type="button" data-action="trace">轨迹</button><span class="trace-live" data-trace-live data-recording="false"></span>
      <span class="status" data-tone="neutral" data-status>恢复中…</span>
    </div>
    <div class="panel" data-panel>
      <div class="meta" data-meta></div>
      <label>selector（可手改）<input data-field="selector" /></label>
      <label>原文（可手改）<textarea data-field="text" rows="2"></textarea></label>
      <label>批注 / 问题 / 期望<textarea data-field="note" rows="3" placeholder="例如：这里应该拆成两个区域；文案应改为…"></textarea></label>
      <label class="bug-point"><input type="checkbox" data-field="bug" /> 标记为 bug 点（轨迹步骤）</label>
      <div class="row">
        <button type="button" data-action="cancel">取消</button>
        <button class="danger" type="button" data-action="delete" hidden>删除批注</button>
        <button class="danger" type="button" data-action="resolve" hidden>标记 resolved</button>
        <button class="primary" type="button" data-action="save">保存（自动同步）</button>
      </div>
      <div class="hint">Alt+Shift+A 点选 · Esc 取消 · Alt+点击复制 selector · 自动保存到 .chorus/dev-annotations.jsonl</div><div class="list" data-list></div>
    </div>
  </div>
  <div class="outline" data-outline></div>
  <div class="markers" data-markers></div>`;
