/* 项目看板原型 · 数据与存储对话框 + 新建事项对话框。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  const e = CB.util.esc;
  const icon = CB.util.icon;
  let app = null;
  let dataDialog, newDialog, fileInput;

  function modeCopy(mode, origin) {
    if (mode === 'file') {
      return {
        title: '直接打开（file://）',
        body: '不需要服务器，双击 HTML 即可用。浏览器按「本文件路径」隔离 localStorage：换路径、换浏览器或把文件发给别人，不会自动带上你的修改；用「导出 JSON / 导入 JSON」搬运。下载、文件选择都可用，不保证跨标签页同步。'
      };
    }
    return {
      title: '本地服务（' + origin + '）',
      body: '由 serve.mjs 或任意静态服务器提供，仍是纯前端、无后端 API、不写磁盘。浏览器按 origin 共享 localStorage：同一端口下多个标签页会通过 storage 事件同步；换端口或换主机名会被视为新来源，需要用 JSON 搬运。'
    };
  }

  function openData() {
    const state = app.state;
    const mode = state.storageMode;
    const info = modeCopy(mode, window.location.origin);
    const unresolved = state.annotations.filter(function (a) { return a.status === 'open'; }).length;
    dataDialog.innerHTML =
      '<div class="c-dialog__body">' +
        '<div class="c-dialog__head"><div><h2>数据与存储</h2><p>localStorage 可用，不接后端。当前有 ' + state.data.items.length + ' 条事项、' + state.annotations.length + ' 条批注（' + unresolved + ' 条未解决）。</p></div>' +
        '<button class="iconbtn" type="button" data-close-dialog aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="dialog-info">' +
          '<div><b>当前模式：</b>' + e(info.title) + '</div>' +
          '<div>' + e(info.body) + '</div>' +
          '<div><b>存储键：</b><code class="mono">' + e(CB.store.KEY) + '</code> · <b>来源：</b>' + e(state.source.document + '（' + state.source.revision + '，核验 ' + state.source.verifiedAt + '）') + '</div>' +
        '</div>' +
        '<div class="data-actions">' +
          '<button class="data-action" type="button" data-data-action="export"><strong>' + icon('download') + '导出 JSON</strong><span>包含事项、里程碑、依赖、批注与来源信息；用于备份或跨模式搬运。</span></button>' +
          '<button class="data-action" type="button" data-data-action="import"><strong>' + icon('upload') + '导入 JSON</strong><span>先校验结构；失败不会覆盖当前草稿。导入会整体替换当前数据与批注。</span></button>' +
          '<button class="data-action" type="button" data-data-action="reset"><strong>' + icon('reset') + '恢复示例数据</strong><span>用 todo-map 第一版种子替换当前草稿；需要二次确认，可先导出备份。</span></button>' +
        '</div>' +
        '<p class="form-error" id="dataError" role="alert" hidden></p>' +
        '<div class="dialog-info">' +
          '<div><b>双模式对照：</b>两种模式都是同一份静态原型。直接打开强调零依赖；本地服务强调稳定 origin、可收藏地址与同源标签页同步。两者都不是事实源，也不会写回 todo/ 文件。</div>' +
          '<div><b>如何搬运：</b>在任一模式「导出 JSON」，切到另一模式后「导入 JSON」。导入后数据、批注与视图内锚点一并保存到该模式的 localStorage。</div>' +
        '</div>' +
        '<div class="c-dialog__actions"><button class="btn" type="button" data-close-dialog>完成</button></div>' +
      '</div>';
    const err = dataDialog.querySelector('#dataError');
    dataDialog._showError = function (messages) {
      if (!err) return;
      err.hidden = false;
      err.textContent = '导入失败，未覆盖当前草稿：' + (messages || []).join(' ');
    };
    dataDialog.showModal();
    const first = dataDialog.querySelector('[data-data-action="export"]');
    if (first) first.focus();
  }

  function closeData() { if (dataDialog && dataDialog.open) dataDialog.close(); }

  function openNewItem() {
    const state = app.state;
    if (state.mode !== 'edit') app.setMode('edit');
    const preferred = state.laneFilter && state.laneFilter !== 'all' ? state.laneFilter : 'doing';
    const laneOpts = CB.store.LANE_IDS.map(function (lane) {
      return '<option value="' + lane + '"' + (lane === preferred ? ' selected' : '') + '>' + e(CB.store.LANE_LABELS[lane]) + '</option>';
    }).join('');
    newDialog.innerHTML =
      '<div class="c-dialog__body">' +
        '<div class="c-dialog__head"><div><h2>新建事项</h2><p>ID 会按泳道前缀自动递增（IN- / BL- / WA- / CG- / DN-）。创建后可在右侧继续编辑全部字段。</p></div>' +
        '<button class="iconbtn" type="button" data-new-cancel aria-label="关闭">' + icon('close') + '</button></div>' +
        '<form id="newItemForm" novalidate autocomplete="off">' +
          '<div class="form-grid">' +
            '<div class="form-field"><label for="newLane">状态 / 泳道</label><select class="select" id="newLane">' + laneOpts + '</select></div>' +
            '<div class="form-field"><label for="newId">将生成的 ID</label><input class="input mono" id="newId" type="text" readonly value="' + e(app.nextId(preferred)) + '" tabindex="-1"></div>' +
          '</div>' +
          '<div class="form-field"><label for="newTitle">一句话（必填）</label><input class="input" id="newTitle" type="text" placeholder="例如：补齐 P0 审计缺失的状态回填" required></div>' +
          '<div class="form-field"><label for="newOwner">负责人 / 建议归属（可选）</label><input class="input" id="newOwner" type="text" placeholder="例如：todo-curator"></div>' +
          '<div class="form-field"><label for="newDetail">下一步 / 状态说明 / 证据（可选）</label><textarea class="textarea" id="newDetail" rows="3" placeholder="会写入当前状态对应的字段；之后可在右侧补充其他字段。"></textarea></div>' +
          '<div class="form-field"><label for="newSource">来源（可选）</label><input class="input" id="newSource" type="text" placeholder="例如：todo/plan.md"></div>' +
          '<p class="form-error" id="newError" role="alert" hidden></p>' +
          '<div class="c-dialog__actions"><button class="btn btn--ghost" type="button" data-new-cancel>取消</button><button class="btn btn--primary" type="submit">' + icon('plus') + '创建事项</button></div>' +
        '</form>' +
      '</div>';
    const laneEl = newDialog.querySelector('#newLane');
    const idEl = newDialog.querySelector('#newId');
    const titleEl = newDialog.querySelector('#newTitle');
    const errorEl = newDialog.querySelector('#newError');
    laneEl.addEventListener('change', function () { idEl.value = app.nextId(laneEl.value); });
    newDialog.querySelector('#newItemForm').addEventListener('submit', function (evt) {
      evt.preventDefault();
      const title = titleEl.value.trim();
      if (!title) {
        errorEl.hidden = false;
        errorEl.textContent = '请填写一句话（标题）。';
        titleEl.setAttribute('aria-invalid', 'true');
        titleEl.focus();
        return;
      }
      const created = app.createItem({
        lane: laneEl.value, title: title,
        owner: newDialog.querySelector('#newOwner').value.trim(),
        detail: newDialog.querySelector('#newDetail').value.trim(),
        source: newDialog.querySelector('#newSource').value.trim()
      });
      if (created) newDialog.close();
    });
    titleEl.addEventListener('input', function () { titleEl.removeAttribute('aria-invalid'); errorEl.hidden = true; });
    newDialog.showModal();
    titleEl.focus();
  }

  function init(appInstance) {
    app = appInstance;
    dataDialog = document.getElementById('dataDialog');
    newDialog = document.getElementById('newItemDialog');
    fileInput = document.getElementById('importFile');

    dataDialog.addEventListener('click', function (evt) {
      if (evt.target.closest('[data-close-dialog]')) { closeData(); return; }
      const action = evt.target.closest('[data-data-action]');
      if (!action) return;
      if (action.dataset.dataAction === 'export') { app.exportNow(); return; }
      if (action.dataset.dataAction === 'import') { fileInput.click(); return; }
      if (action.dataset.dataAction === 'reset') { closeData(); app.confirmReset(); }
    });
    newDialog.addEventListener('click', function (evt) {
      if (evt.target.closest('[data-new-cancel]')) newDialog.close();
    });
    fileInput.addEventListener('change', function () {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        let parsed;
        try {
          parsed = JSON.parse(String(reader.result || ''));
        } catch (error) {
          const messages = ['不是有效的 JSON：' + error.message];
          if (dataDialog.open && dataDialog._showError) dataDialog._showError(messages); else CB.util.toast('导入失败：不是有效的 JSON');
          return;
        }
        const result = CB.store.validate(parsed);
        if (!result.ok) {
          if (dataDialog.open && dataDialog._showError) dataDialog._showError(result.errors);
          else CB.util.toast('导入失败：' + (result.errors[0] || '结构不合法'));
          return;
        }
        closeData();
        app.replacePayload(result.payload, { source: 'import' });
      };
      reader.onerror = function () {
        const messages = ['读取文件失败，请重试。'];
        if (dataDialog.open && dataDialog._showError) dataDialog._showError(messages); else CB.util.toast('导入失败：读取文件失败');
      };
      reader.readAsText(file);
    });
  }

  CB.dialogs = { init, openData, closeData, openNewItem };
})();
