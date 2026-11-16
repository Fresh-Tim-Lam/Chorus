/**
 * 版本唯一事实源（single source of truth）。
 *
 * 发布时只改这里，然后运行 `pnpm version:sync` 把版本写进 package.json；
 * `pnpm version:check` 会校验两者一致，防止双源漂移。
 * 规则见 docs/conventions/version.md。
 */
export const VERSION = '0.0.0';
