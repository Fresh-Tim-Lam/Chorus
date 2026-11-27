/** T-0061 / D-255 / ADR-0029 R30+R37: renderer-only group-level capability label.
 * Exact registry id lookup only; no fine capability-tag fallback, no prefix slicing, no registry write.
 */

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const MISSING = '未记录';
export { MISSING as CAPABILITY_MISSING };

/** Pure id index (null-prototype), shared with the tools accordion; never a second authority. */
export function indexTools(registry) {
  if (!isObject(registry) || !Array.isArray(registry.tools)) return Object.create(null);
  const index = Object.create(null);
  for (const tool of registry.tools) if (isObject(tool) && typeof tool.id === 'string') index[tool.id] = tool;
  return index;
}

/**
 * operation -> resolved parent group's own name; group -> own name; primitive -> 'primitive';
 * parent missing / group missing / group without name -> '未记录'.
 * The label comes from the resolved group entry, never from the tool id string.
 */
export function deriveCapabilityCategoryDisplay(tool, registry) {
  if (!isObject(tool) || typeof tool.id !== 'string') return MISSING;
  const byId = indexTools(registry);
  const def = byId[tool.id];
  if (!def || !isObject(def)) return MISSING;
  if (def.granularity === 'atomic') return 'primitive';
  if (def.granularity === 'group') return typeof def.name === 'string' && def.name ? def.name : MISSING;
  if (def.granularity === 'operation') {
    if (typeof def.parent !== 'string') return MISSING;
    const group = byId[def.parent];
    if (!group || group.granularity !== 'group') return MISSING;
    return typeof group.name === 'string' && group.name ? group.name : MISSING;
  }
  return MISSING;
}
