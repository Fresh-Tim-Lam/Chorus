/* 项目看板原型 · 本地存储、校验、模式识别与导入导出。localStorage 可用；不接后端。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  const KEY = 'chorus.project-board.v1';
  const SCHEMA = 'chorus.project-board/v1';
  const LANE_IDS = ['doing', 'blocked', 'unclaimed', 'confirmed', 'done'];
  const LANE_LABELS = { doing: '进行中', blocked: '阻塞', unclaimed: '待认领', confirmed: '已确认', done: '最近完成' };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function seed() {
    const raw = clone(window.ChorusSeed);
    return {
      schema: SCHEMA,
      source: raw.source,
      data: {
        project: raw.project, lanes: raw.lanes, items: raw.items,
        milestones: raw.milestones || [], graph: raw.graph || { chains: [], keyPaths: [] },
        otherViews: raw.otherViews || [], gaps: raw.gaps || []
      },
      annotations: raw.annotations || []
    };
  }

  function storageMode() {
    return window.location.protocol === 'file:' ? 'file' : 'local';
  }

  function isObj(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }

  function validate(input) {
    const errors = [];
    if (!isObj(input)) return { ok: false, errors: ['JSON 顶层必须是一个对象。'] };
    const wrapped = isObj(input.data);
    const data = wrapped ? input.data : input;
    const rawSource = wrapped ? input.source : data.source;
    if (!Array.isArray(data.items)) errors.push('缺少 items 数组（事项列表）。');
    if (errors.length) return { ok: false, errors };

    const base = seed();
    const outData = {
      project: Object.assign({}, base.data.project, isObj(data.project) ? data.project : {}),
      lanes: base.data.lanes,
      items: [],
      milestones: Array.isArray(data.milestones) ? clone(data.milestones) : [],
      graph: isObj(data.graph) ? Object.assign({ chains: [], keyPaths: [] }, clone(data.graph)) : { chains: [], keyPaths: [] },
      otherViews: Array.isArray(data.otherViews) ? clone(data.otherViews) : [],
      gaps: Array.isArray(data.gaps) ? clone(data.gaps) : []
    };
    if (!Array.isArray(outData.graph.chains)) outData.graph.chains = [];
    if (!Array.isArray(outData.graph.keyPaths)) outData.graph.keyPaths = [];

    const seen = new Set();
    data.items.forEach(function (item, index) {
      const at = 'items[' + index + ']';
      if (!isObj(item)) { errors.push(at + ' 不是对象。'); return; }
      if (!item.id || typeof item.id !== 'string') errors.push(at + ' 缺少字符串 id。');
      else if (seen.has(item.id)) errors.push('事项 ID 重复：' + item.id);
      if (seen.has(item.id)) return;
      seen.add(item.id);
      if (LANE_IDS.indexOf(item.lane) < 0) errors.push((item.id || at) + ' 的 lane 无效：' + String(item.lane));
      if (typeof item.title !== 'string' || !item.title.trim()) errors.push((item.id || at) + ' 缺少 title。');
      outData.items.push(clone(item));
    });

    const outAnno = [];
    if (input.annotations != null && !Array.isArray(input.annotations)) errors.push('annotations 必须是数组。');
    (Array.isArray(input.annotations) ? input.annotations : []).forEach(function (ann, index) {
      const at = 'annotations[' + index + ']';
      if (!isObj(ann)) { errors.push(at + ' 不是对象。'); return; }
      if (!ann.id || !isObj(ann.anchor) || typeof ann.note !== 'string') { errors.push(at + ' 需要 id、anchor、note。'); return; }
      outAnno.push({
        id: String(ann.id), kind: String(ann.kind || 'suggest'),
        status: ann.status === 'resolved' ? 'resolved' : 'open',
        author: String(ann.author || '本地用户'), demo: !!ann.demo,
        createdAt: ann.createdAt || new Date().toISOString(),
        updatedAt: ann.updatedAt || ann.createdAt || new Date().toISOString(),
        anchor: clone(ann.anchor), note: ann.note
      });
    });

    if (errors.length) return { ok: false, errors: errors.slice(0, 5) };
    const source = Object.assign({}, base.source, isObj(rawSource) ? rawSource : {});
    if (!wrapped && isObj(input.source)) Object.assign(source, input.source);
    return { ok: true, errors: [], payload: { schema: SCHEMA, source, data: outData, annotations: outAnno } };
  }

  function load() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch (error) {
      return { ok: true, payload: seed(), source: 'seed', warning: '浏览器禁止读取 localStorage；已展示示例数据，修改可能无法保存。' };
    }
    if (!raw) return { ok: true, payload: seed(), source: 'seed', warning: null };
    try {
      const parsed = JSON.parse(raw);
      const result = validate(parsed);
      if (!result.ok) return { ok: false, error: result.errors, raw: raw, payload: seed() };
      return { ok: true, payload: result.payload, source: 'storage', warning: null };
    } catch (error) {
      return { ok: false, error: ['本地草稿不是有效的 JSON：' + error.message], raw: raw, payload: seed() };
    }
  }

  function save(payload) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(Object.assign({ savedAt: new Date().toISOString() }, payload)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error && error.name === 'QuotaExceededError' ? '本地存储空间已满' : (error && error.message) || '浏览器拒绝写入' };
    }
  }

  function clear() {
    try { window.localStorage.removeItem(KEY); return { ok: true }; }
    catch (error) { return { ok: false, error: error.message || '无法清除本地草稿' }; }
  }

  function exportPayload(payload) {
    return {
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      source: payload.source,
      data: payload.data,
      annotations: payload.annotations || []
    };
  }

  function storageText(mode) {
    return mode === 'file' ? '直接打开 · 本文件' : '本地服务 · ' + window.location.origin;
  }

  CB.store = { KEY, SCHEMA, LANE_IDS, LANE_LABELS, clone, seed, validate, load, save, clear, exportPayload, storageMode, storageText };
})();
