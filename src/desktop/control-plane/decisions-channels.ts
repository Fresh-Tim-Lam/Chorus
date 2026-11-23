/** UI-65 决策控制面 IPC 频道；preload/main/renderer 共用，避免字符串漂移。 */
export const DECISIONS_LIST_ALL_CHANNEL = 'chorus:decisions:listAll';
export const DECISIONS_RESOLVE_CHANNEL = 'chorus:decisions:resolve';
export const DECISIONS_UPDATE_CHANNEL = 'chorus:decisions:update';
/** task-256：resolved+未落地拍板更正（仅当前 workspace 在线可写）。 */
export const DECISIONS_AMEND_CHANNEL = 'chorus:decisions:amend';
