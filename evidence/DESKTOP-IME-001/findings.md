# DESKTOP-IME-001 / T-0003 — dev-implementer diagnosis findings

> **状态：BLOCKED（运行时复现）/ PARTIAL（静态与环境事实）**。未标记 T-0003 完成；未声称根因；未修改任何产品代码。

## 1. 结论摘要

| 请求项 | 本轮结果 | 证据性质 |
|---|---|---|
| 精确受影响 selector | 已确定（见 §2） | 静态源码，可机器校验 |
| Windows 版本 | 已测量（见 §3） | 本机 `Win32_OperatingSystem` |
| IME 名称 / 版本 | 部分：本机已安装 Microsoft Pinyin；**用户失败时实际激活的 IME 未确认** | 注册表 + 用户语言列表 |
| 首次 composition 丢失 / 第二次成功 | **未复现、未测得** | 需真机 L5 |
| compositionstart/end、beforeinput、input（含 isComposing） | **未取得事件轨迹**；已交付可选探针（§5） | 需真机 L5 |
| 同 IME + 同文本 Chrome / Edge 对照 | **无法完成**：本机仅装 Edge，未装 Chrome | 环境限制 |
| 故障位于 renderer / Electron / Chromium-IME 边界 | **未判定（BLOCKED）** | 缺事件轨迹，禁止归因 |

## 2. 精确受影响选择器（静态已证）

| 输入 | 选择器 | 来源 |
|---|---|---|
| Dev 批注板 · 原文 | `#__chorus_annotator_host__` 的 open shadow root 内 `textarea[data-field="text"]` | `src/desktop/renderer/ui/dev-annotator-template.js:13`；宿主 `src/desktop/renderer/dev-annotator.js:15-19` |
| Dev 批注板 · 批注/问题/期望 | 同上 shadow root 内 `textarea[data-field="note"]` | `dev-annotator-template.js:14` |
| Dev 批注板 · selector 文本 | 同上 shadow root 内 `input[data-field="selector"]` | `dev-annotator-template.js:12` |
| Agent 会话 composer（Lead） | `section[data-testid="agent-detail"] form[data-testid="lead-composer"] textarea[data-testid="lead-composer-input"]` | `src/desktop/renderer/shell/content/agent-detail-content.js:78-82, 88-90` |
| Sessions 页 composer | `div[data-testid="sessions-screen"] form[data-testid="session-composer"] textarea[data-testid="session-input"]`（等价 `#session-composer-input`） | `src/desktop/renderer/sessions-view.js:160-168`；事件绑定 `src/desktop/renderer/sessions-ui.js:218-224` |
| 对照用（非用户报告） | `textarea[data-testid="command-input"]`（Advanced · 仅记录） | `sessions-view.js:74` |

DevTools 中可用以下表达式定位 shadow DOM 内元素：

```js
document.querySelector('#__chorus_annotator_host__').shadowRoot.querySelector('textarea[data-field="note"]')
document.querySelector('[data-testid="lead-composer-input"]')
document.querySelector('[data-testid="session-input"]')
```

静态补充：两个 composer 的 `keydown` 仅拦截 `Ctrl/Cmd+Enter`（`agent-detail-content.js:188-193`、`sessions-ui.js:230-236`）；批注模板无 `ime-mode`；renderer 中不存在 `compositionstart/compositionend/beforeinput/isComposing` 监听或日志。这些事实**不支持**"renderer JS 主动拦截输入法"这一假设，但也不排除 Electron/Chromium 层问题。

## 3. 环境事实（本机实测）

| 项 | 值 | 采集方式 |
|---|---|---|
| OS | Microsoft Windows 11 专业版，10.0.26200，build 26200，x64 | `Get-CimInstance Win32_OperatingSystem` |
| 会话 | `SESSIONNAME=Console`，`UserInteractive=True`，主机 `LAMTIMS-DESKTOP` | 环境变量 / `[Environment]::UserInteractive` |
| 用户语言列表 | `zh-Hans-CN` + `en-US`；zh-Hans 输入方法 `0804:{81D4E9C9-…}{FA550B04-…}` | `Get-WinUserLanguageList` |
| IME 名称 | Microsoft Pinyin（注册表 `Description`），TIP CLSID `{81D4E9C9-1D3B-41BC-9E6C-4B40BF79E35E}`，Language Profile `{FA550B04-5AD7-411F-A5AC-CA038EC515D7}` | `HKLM\SOFTWARE\Microsoft\CTF\TIP\…\LanguageProfile\0x00000804\…` |
| IME 版本 | **未取得可引用的独立版本号**（该 profile 的 `Enable=0`；微软拼音随系统更新，未从磁盘解析出可信版本串） | 注册表 / System32 DLL 版本不匹配该 TIP，故不填造 |
| 文本服务 | `ctfmon.exe` 运行中（PID 18976） | `Get-Process ctfmon` |
| Electron | 44.7.0（已验证 `node_modules/electron/dist/electron.exe` 的 `ProductVersion` / `FileVersion`） | PowerShell 文件版本资源 |
| Chromium | 152（D-198 登记值；**本轮未独立复验**） | `report.json.hypothesis.statement` |
| 浏览器 | Microsoft Edge 158.0.4370.33 已安装；**Google Chrome 未安装** | 可执行文件路径探测 |
| 被测应用 | 检查时无 `electron` 进程，Chorus 桌面端**未运行**；无 Chorus renderer CDP 端点 | `Get-Process` + 本地监听端口 |

本机安装微软拼音 ≠ 用户失败时正在使用微软拼音；失败现场的 IME 名称/版本仍需用户确认。

## 4. 为什么本轮不能复现（BLOCKED 的具体原因）

1. 真正的 IME composition 由 Windows TSF/IME 把 `WM_IME_*` 送入 Chromium 才会产生。本会话没有能驱动该链路的工具：
   - 可用工具只能发 click/fill/press 或读取 CDP 元数据，不能注入 OS 级 IME composition，也不能在页面中执行任意 JS 派发合成事件；
   - 用 `SendInput(KEYEVENTF_UNICODE)` 只会产生 `WM_CHAR`，**绕过 composition 路径**，用它"复现"会得出假结论；全局按键注入还会误输入到用户当前焦点窗口。
2. 被测 Chorus 桌面端未运行，且本机无其 renderer 调试端点。
3. Chrome 未安装，无法完成同 IME 对照的其中一半。

因此：**未取得任何 composition 事件、未观察首次/第二次输入法行为、未判定故障边界**。以下仅为静态候选，均属未证实假设。

## 5. 已交付的采集工具（不修改产品代码）

`evidence/DESKTOP-IME-001/ime-probe.js` 是与产品代码完全分离的自包含控制台探针：

- 粘贴到 Chorus 桌面端 DevTools Console；**导入时不安装任何监听器**，只有调用 `__imeProbe.start()` 才开始记录；
- 记录 `compositionstart/compositionupdate/compositionend/beforeinput/input/keydown/focusin/focusout`，含 `isComposing`、`inputType`、`data`、节点 ID、shadow root 路径、值长度与尾部文本；
- 额外用 `MutationObserver` 记录 `dom-removed-textarea`，用于检验"重渲染销毁输入框"假设；
- `__imeProbe.dump()` 输出 `chorus/desktop-ime-probe/v1` JSON；`stop()` 卸载，`clear()` 清空；环形缓冲上限 500 条；
- 输出含用户输入文本，按用户数据处理。
- 由 `tests/unit/desktop-ime-001-selectors.test.ts` 断言其 opt-in 特性；同一测试还 pin 住 D-198 登记的两个产品源文件 SHA-256，证明本轮**未改产品代码**。

## 6. 真机复现协议（需用户 / Lead 执行，L5 + L6）

1. 确认失败现场使用的 IME 名称与版本（Settings → Time & language → Language & region → Input；或 Win+Space 切换并截图确认）。
2. `pnpm desktop:dev` 启动 Chorus 桌面端（dev flag 才会挂载批注板）。
3. DevTools Console 粘贴 `ime-probe.js` 全文 → `__imeProbe.start()`。
4. 对每个输入框分别执行两轮：聚焦 → 用真实 IME 键入 `测试中文输入法` → 空格/回车上屏 → 记录"第一次是否丢失、第二次是否成功"。
   - 批注板需先 `Alt+Shift+A` 点选任一元素以打开编辑面板，再聚焦 `textarea[data-field="note"]`；
   - Agent composer 需打开 Lead 详情的 Session 页；
   - Sessions composer 需选中一个会话。
5. `__imeProbe.dump()`，将 JSON 保存到 `evidence/DESKTOP-IME-001/events-<input>-<browser>.json`。
6. 同一 IME、同一文本，在 Edge 重复；安装/授权 Chrome 后在 Chrome 重复（本机当前无 Chrome）。
7. 附加对照：在同一 Electron 44.7.0 中打开一个只含 `<input>`/`<textarea>` 的空白页，确认是否同样失败；用于区分 renderer / Electron / Chromium-IME 边界。
8. 将结果与事件轨迹交回 dev-implementer；**任何修复上线前仍需 L6 用户点检**。

## 7. 静态候选假设（未证实，禁止当作根因）

- **H1（仅能解释 sessions composer）**：`sessions-ui.js` 的 `render()` 以 `mountedRoot.innerHTML = …` 整体重建节点；只要任一会话处于 `active/waiting`，`POLL_INTERVAL_MS = 1500` 的轮询会持续触发 `refreshData() → render()`，随后 `focus()` + `setSelectionRange()` 恢复焦点。若轮询恰好落在 composition 期间，textarea 节点被替换会中断 composition，并用 `state.composerValue`（上次 `input` 的值）重建。该机制对 shadow DOM 中的批注板 textarea 不成立（挂载一次、无轮询重渲染）——**若两个输入框都失败，H1 不能作为共同根因**。
- **H2（共同因素候选）**：Electron/Chromium 与 Windows IME 边界回归（D-198 假设）；外部报告主要针对 contenteditable，而 Chorus 使用 textarea，故仅作假设。`global user-select:none`（D-198 staticFinding）未被证明会抑制 IME。
- **H3（倾向排除）**：renderer JS 主动拦截输入。两个 composer 只处理 Ctrl/Cmd+Enter，模板无 `ime-mode`，无 composition 监听/改写代码。

**边界判定：BLOCKED。** 缺少真实 composition 事件轨迹与跨浏览器对照，不能把故障归到 renderer、Electron 或 Chromium/IME 任一层。

## 8. 缺失证据清单

1. 真机事件轨迹 dump（每个输入框、首次与第二次分别记录）。
2. 失败现场的 IME 名称/版本与激活方式（含截图或设置页导出）。
3. "首次丢失、第二次成功"是否稳定复现及其频率/时序。
4. Edge 同 IME 同文本结果；Chrome 同 IME 同文本结果（需安装/授权）。
5. 空白页原生 `<textarea>` 在同一 Electron 构建下的对照结果。
6. Chorus 运行日志（含 `--enable-logging=stderr` 时与 IME 相关的行），如有。
7. L6 用户点检结论（仅在未来提出修复后需要）。

## 9. 风险与范围声明

- 本轮未改产品源码；D-198 登记的两个源文件 SHA-256 由单测 pin 住，可复核。
- 新增文件仅：`evidence/DESKTOP-IME-001/ime-probe.js`、`evidence/DESKTOP-IME-001/findings.md`、`tests/unit/desktop-ime-001-selectors.test.ts`，以及对 `evidence/DESKTOP-IME-001/README.md` 的索引更新。
- 探针输出可能含用户键入内容，按敏感数据处理；用完可通过 `__imeProbe.stop()` 卸载，刷新页面即完全消失。
- T-0003 **保持 open**；本报告不替代 L5/L6。
