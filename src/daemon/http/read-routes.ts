/**
 * 只读路由薄入口（task-71）：仅 re-export，实现移至 read-routes-impl.ts 以满足 L12 存量行数棘轮。
 * 既有 workspace/tasks/team/timeline 与 task-69 tree/file 行为、错误码、安全过滤完全不变。
 */
export { handleReadRoutes } from './read-routes-impl.js';
export type { ReadRouteOptions, ReadRouteResult } from './read-routes-impl.js';
