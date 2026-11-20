# src/desktop/renderer/shell/runtime/ — UI-45 tabs 页面运行时

> **状态**：UI-43 建立，UI-45 扩展多 tab scene/逐 tab 懒恢复；纯 DOM 读取 + dispatch，不新增业务状态。

## 职责

- `page-runtime.js`：`createPageRuntime({store,contentElements,getTabElement,getState,render,refitArchitecture,onToast})`：
  - UI-45：按 Page 的**全部 tabs**捕获 scene（active tab + 已缓存后台 tab DOM）；每个 tab 的 `scrollByTab[tabId]` 是 `scrollKey → scrollTop` 对象（main/content/file-code/file-content/agent-detail/agent-session/agent-commands/architecture-page/architecture-viewport/details）；
  - replacement/close/切 tab 前由 tabs-view 调用 capture；恢复时 active tab ready 后套用，后台 tab 进入 pending，**切到该 tab/content ready 后逐 tab 恢复**，不提前挂载；
  - content ready/error 时 `pageFinishRestore`；replacement 触发后按 `saved→exiting→replaced` 驱动 `pageAdvance`；统一把 Trigger 结果转 toast。
- `tabs-view.js` 保留渲染/DOM 事件；本目录只处理页面生命周期周边动作，不重复 MainState 语义。

## 边界

- 不创建/销毁 MainState；不保存渲染数据；scene 只通过 `pageUpdateScene`。
- 不直接改 DOM 内容组件（content ready 由 content 组件回调）；只读取 scroll/input 值作为 scene。
- 不启动真实定时器做数据请求；transition 驱动只是 UI 节奏，状态由 Lifecycle 决定。
- 不替换 source Page；trigger 仍由 bridge 调 Trigger Engine。
- Activity 不进入本模块。

## 依赖

- `../state/index.js` actions（`pageUpdateScene/pageFinishRestore/pageAdvance`）；
- `tabs-view.js` 提供 store/getState/render/contentElements；
- content 组件提供 onReady/onError（file/agent）；architecture 由 tabs-view 在 mount 后 ready。

## 设计取舍

- 把 scene/restore/transition 的 DOM 读取从 tabs-view 抽出，避免 tabs-view 继续膨胀（L12 ≤300 行），也便于 UI-44 复用。
- capture 只在 replacement/close 前发生，普通同类型加 tab 不消费 archive。
- restore 期间 content 仍挂载但 dim 显示，overlay 覆盖；ready 后一次性套 scene，失败由 content onError 走 `restore-failed`。
- transition 节奏由 UI 定时器驱动，Lifecycle 状态机保证幂等；页面被关闭/再次触发时 MainState 会 blocked。

## 约束

- 新文件 ≤300 行；本目录 README 五段。
- 不读真实时钟做业务判断；`Date.now()` 仅作为 restore timeout 输入。
- 不把 content 内部状态写入 PageScene；只允许 scroll/selection/draft 等既有字段。
- render/refit 回调必须可重复调用；运行时不得持有内容 DOM 引用。
