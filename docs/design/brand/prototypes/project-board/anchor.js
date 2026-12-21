/* 项目看板原型 · 批注锚点：稳定 key + 相对选择器 + 点击位置比例，重渲染后可重新定位。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
    return String(value).replace(/(["\\])/g, '\\$1');
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function cleanText(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }

  function relPath(root, target) {
    if (!root || !target || root === target) return '';
    const parts = [];
    let node = target;
    while (node && node !== root && node.nodeType === 1) {
      const parent = node.parentElement;
      if (!parent) break;
      const siblings = Array.prototype.filter.call(parent.children, function (el) { return el.tagName === node.tagName; });
      const index = siblings.indexOf(node) + 1;
      parts.unshift(node.tagName.toLowerCase() + ':nth-of-type(' + index + ')');
      node = parent;
    }
    return parts.join(' > ');
  }

  function stagePath(stage, target) {
    const parts = [];
    let node = target;
    while (node && node !== stage && node.nodeType === 1) {
      const parent = node.parentElement;
      if (!parent) break;
      const siblings = Array.prototype.filter.call(parent.children, function (el) { return el.tagName === node.tagName; });
      parts.unshift(node.tagName.toLowerCase() + ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')');
      node = parent;
    }
    return parts.join(' > ');
  }

  function keyRoot(target, stage) {
    const root = target.closest('[data-anno-key]');
    return root && stage.contains(root) ? root : null;
  }

  function isUiTarget(target) {
    return !target || !(target instanceof Element) || !!target.closest('[data-ui]') || !!target.closest('dialog');
  }

  const TAG_LABEL = { h1: '标题', h2: '标题', h3: '标题', h4: '标题', button: '按钮', a: '链接', li: '列表项', img: '图片', svg: '图形', blockquote: '引文', dt: '字段名', dd: '字段值' };
  function labelFor(target, stage) {
    const root = keyRoot(target, stage);
    const base = root ? (root.dataset.annoName || root.dataset.annoKey || root.tagName.toLowerCase()) : (target.dataset.annoName || target.dataset.annoKey || target.tagName.toLowerCase());
    if (!root || root === target) return base;
    const tag = target.tagName.toLowerCase();
    if (['span', 'b', 'strong', 'em', 'i', 'small', 'code', 'q', 'mark', 'br'].indexOf(tag) >= 0) return base;
    return base + ' › ' + (TAG_LABEL[tag] || tag);
  }

  function capture(target, click, stage, view, quoteInfo) {
    const root = keyRoot(target, stage);
    const rect = target.getBoundingClientRect();
    let pointX = click && (click.clientX || click.clientY) ? click.clientX : rect.left + rect.width / 2;
    let pointY = click && (click.clientX || click.clientY) ? click.clientY : rect.top + rect.height / 2;
    let quote = '';
    if (quoteInfo && quoteInfo.text) {
      quote = quoteInfo.text;
      if (quoteInfo.rect && quoteInfo.rect.width) {
        pointX = quoteInfo.rect.left + Math.min(quoteInfo.rect.width / 2, 14);
        pointY = quoteInfo.rect.top + Math.min(quoteInfo.rect.height / 2, 8);
      }
    }
    return {
      view: view,
      key: root ? (root.dataset.annoKey || '') : '',
      rel: root ? relPath(root, target) : '',
      selector: root ? '' : stagePath(stage, target),
      label: labelFor(target, stage),
      text: cleanText(target.textContent).slice(0, 120),
      quote: quote,
      rx: rect.width ? clamp((pointX - rect.left) / rect.width, 0.02, 0.98) : 0.5,
      ry: rect.height ? clamp((pointY - rect.top) / rect.height, 0.02, 0.98) : 0.5
    };
  }

  function resolve(anchor, stage) {
    if (!anchor || !stage) return null;
    let root = null;
    if (anchor.key) {
      try { root = stage.querySelector('[data-anno-key="' + cssEscape(anchor.key) + '"]'); } catch (error) { root = null; }
    }
    if (!root && anchor.selector) {
      try { root = stage.querySelector(anchor.selector); } catch (error) { root = null; }
    }
    if (!root) return null;
    if (anchor.rel) {
      try { return root.querySelector(anchor.rel) || root; } catch (error) { return root; }
    }
    return root;
  }

  function knownOrphan(ann, state) {
    const anchor = ann && ann.anchor;
    if (!anchor) return true;
    const key = String(anchor.key || '');
    if (key.indexOf('item:') === 0) return !state.data.items.some(function (i) { return i.id === key.slice(5); });
    if (key.indexOf('milestone:') === 0) return !(state.data.milestones || []).some(function (m) { return m.id === key.slice(10); });
    if (key.indexOf('other:') === 0) return !(state.data.otherViews || []).some(function (o) { return o.id === key.slice(6); });
    return false;
  }

  CB.anchor = { cssEscape, clamp, cleanText, capture, resolve, knownOrphan, isUiTarget, labelFor, relPath, stagePath };
})();
