/**
 * UI 工厂公共 HTML 工具（S3-3f / UI-1/2）。
 * 所有用户/接口数据必须经 escapeHtml；raw() 只允许可信模板内部拼接。
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAttr(value) {
  return escapeHtml(value);
}

export function classNames(...parts) {
  return parts.flat().filter((part) => typeof part === 'string' && part !== '').join(' ');
}

/** `attrs` 只接受合法 HTML 属性名；undefined/false/null 不输出，true 输出布尔属性。 */
export function attrs(record = {}) {
  return Object.entries(record)
    .filter(([name, value]) => /^[a-z][a-z0-9-]*$/.test(name) && value !== undefined && value !== null && value !== false)
    .map(([name, value]) => (value === true ? ` ${name}` : ` ${name}="${escapeAttr(value)}"`))
    .join('');
}

/** 仅用于 UI 模块可信模板；禁止把 API/用户数据交给 raw()。 */
export function raw(value) {
  return String(value ?? '');
}
