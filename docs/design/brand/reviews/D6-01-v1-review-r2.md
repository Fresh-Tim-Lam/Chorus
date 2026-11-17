# D6 复审（r2）：01-v1 F1–F4 修复验证

> **状态**：轻复审（2026-11-17，v1.1 修复后），**verdict = approve（通过）**；资产层可交用户 L6 点检，**不是发布态**。
> **评审人**：design-lead（设计小组 Art Director）。
> **前序**：[`D6-01-v1-review.md`](D6-01-v1-review.md)（r1，verdict = request-changes，F1–F4）。
> **评审对象**：task-17 修复后的 [`../final/01-refrain-c/`](../final/01-refrain-c/README.md)（v1.1）；只审 F1–F4 与回归，不重画资产。
> **依据**：[`../brief.md`](../brief.md) §2.2/§4/§5/§8；r1 的必须修清单；0010 §6。
> **独立性**：不采用 visual-designer 的 README §0/§5 自述；以下逐项复测（Pillow 12.3.0 / NumPy；1x 真实像素 + 几何计算），以本文件为准。
> **不做**：不改资产/代码/契约、不打印 key、不 git commit；临时对比图生成于 `reviews/_tmp/`，审后删除。

```yaml
reviewer: "design-lead"
task: "task-18"
verdict: approve
checklist:
  acceptance: pass   # F1–F4 全部关闭；回归通过
  evidence: pass     # 资产真实、尺寸/帧/像素可复测
  scope: pass        # 只动 brand/final 资产与 tools；未改代码/契约
  gate: pass         # 20px PNG 已补齐；ICO 帧与 PNG 像素级一致
  regression: pass   # 16/24/32 未变、色值/透明角/ICO/PNG 全复测；实机 L6 另列
```

## 0. 结论（TL;DR）

**approve**：r1 的 F1–F4 全部关闭，回归无新问题，与 01-v1 的忠实度未变差。

- **F1 关闭**：完整几何收笔由「12px 长须」改为 **43px 厚短钩、钩弧收到 −300°→−318°**；48/64px 钩宽从 r1 的约 0.56/0.75px 提升到约 **2.0/2.7px**（32/40px reduced 约 2.0/2.5px），**亚像素细须消失**；开口清扫后为 83–84°，无细线穿过。
- **F2 关闭**：总览里 mark-dark 配深松墨面板、mark-light 配纸白面板，两枚都可见并标注。
- **F3 关闭**：20px PNG 六组（dark/light/mark-dark/mark-light/mono-white/mono-black）齐全；ICO 20 帧与 PNG 像素级一致。
- **F4 关闭**：docs 交付目录内无 DSH 商标位图；对照图在 `artifacts/brand/final/01-refrain-c-dsh-compare.png`（gitignored），README §6.5 有删除/替换/检查步骤。

**无必须修项**；可后续项见 §7（主要是「开口角」文档数字需同步为约 84°，以及 r1 遗留的 brief 例外记录）。**结论：资产层可以交用户 L6 实机点检四场景。**

## 1. 复审范围与方法

- **对象**：v1.1 全目录（README、根 SVG/PNG、`master/` SVG、`exports/` 54 个 PNG + 2 个 ICO、`preview/` 3 图 + 根 `preview.png`、`tools/render_assets.py`）；对照 `artifacts/brand/api/01-v1.png` 与 r1 快照 hash。
- **方法**：r1↔r2 文件 hash 对比（确认哪些变了、哪些没变）；几何常量与渲染代码复核；16–256 真实像素 NEAREST 放大目视；射线法测开口（修正 0°/360° 跨界）；钩部按几何计算设备像素宽（reduced tip 64 / full tip 43 + 同一 −300°→−318° 钩弧）；ICO 逐帧解析并与 PNG 像素比对；20px 与各主题清点；DSH 文件名扫描 + 预览目视；`.gitignore` 覆盖检查。
- **未做**：Windows 实机四场景（任务栏/Alt-Tab/高对比/安装包）与用户审美点检 → 用户 L6；商标检索 → 用户/Lead。

## 2. F1 修复验证（厚短钩 + 连续性）

| 项 | r1（v1.0） | r2（v1.1） | 判定 |
|---|---|---|---|
| full 收笔几何 | `main_stroke(12.0, -338°)`：12px 尖端、钩长 38° | `main_stroke(43.0, -318°)`：43px 钩尾、钩弧 **−300°→−318°（18°）** | ✔ 关闭 |
| reduced（32/40） | `main_stroke(64, -318°)` | 未改（32px PNG hash 与 r1 相同；40 帧 == `render(40)`） | ✔ 未回归 |
| 钩区设备像素宽（几何） | 48px≈0.56px、64px≈0.75px（细须） | **32=2.0 / 40=2.5 / 48=2.0 / 64=2.7 / 128=5.4 / 256=10.8 px** | ✔ 连续、无亚像素 |
| 1x 真实像素目视 | 48/64 只有细须 | 48/64/128 钩部为厚短突起，与 32/40 观感连续（`preview/preview-sizes-dark.png`，16/20/24/32/48/64/128 未放大） | ✔ |
| 细须穿开口 | 有（开口内一根细线） | 修正跨界射线：开口 **83–84° 扇区内无奶油像素**（r1 63°）；钩不再侵入开口 | ✔ |
| 16/20/24 光学版 | — | 未改（16px PNG hash 与 r1 相同；tray.ico 字节相同）；无钩为设计预期 | ✔ |
| 与 v1 忠实度 | 钩偏离 | 1024 与 v1 并排：厚 C + 双点 + 深底 + 右下厚短钩同图腾；无 v2/v3/02 元素 | ✔ 未变差 |

**说明（非缺陷）**：钩缩短后开口由约 63° 增至 **83–84°**（v1 实测约 67–70°）。这是 F1 修法的预期副作用，仍是「大开口」，且让细线不再穿开口；但 README/预览里「开口约 64°」的旧数字需要同步（见 §7 C2，不阻塞）。

## 3. F2 修复验证（preview 配对）

- `preview.png` = `preview/preview-overview.png`（同一 hash）：mark-dark 贴在**深松墨面板**上（米白 C+朱砂+琥珀清楚可见）、mark-light 贴在**纸白面板**上（深松墨 C+朱砂+墨绿灰可见），两者带「正确配对」标签。
- 总览保留色值、几何参数（已写 v1.1：钩尾 43/钩弧 −300→−318）、深/浅任务栏 16/20/24/32/48/64/128 真实像素、与 DSH 的**五维文字表**；无第三方商标位图。
- `preview-sizes-dark/light` 已重新生成并含 20px。

## 4. F3 修复验证（20px PNG）

- 六张 20px PNG 齐全且 20×20 RGBA：`dark-20` / `light-20` / `mark-dark-20` / `mark-light-20` / `mono-white-20` / `mono-black-20`（`dark-20` 1033B、`light-20` 1064B）。
- `.ico`：app 9 帧（16/20/24/32/40/48/64/128/256）、tray 4 帧（16/20/24/32）；**每一帧与对应 `dark-<size>.png` 像素级完全相同**（16/20/24/32/48/64/128/256 全 True），40 帧 == `render(40,"dark")`。
- PNG 全尺寸：dark/light 各 10 档（1024/512/256/128/64/48/32/24/20/16）、mark 各 9 档、mono 各 8 档。

## 5. F4 修复验证（DSH 位图移出 docs）

- `docs/design/brand/final/` 递归扫描文件名 `dsh|deepseek`：**空**；`preview/preview-dsh-compare.png` 不存在；`preview.png`/`preview-overview.png` 目视无 DSH 图，仅五维文字表。
- 对照图在 **`artifacts/brand/final/01-refrain-c-dsh-compare.png`**（93,038 B）；`.gitignore` 第 14 行 `artifacts/*` 覆盖，不会入库。
- 脚本：`DSH_OUT = ROOT/artifacts/brand/final/...`；`write_previews()` 会删除 docs 内旧对照图；`draw_preview()` 不含 DSH 位图。
- README §6.5 有删除/替换/检查三步命令；§4 说明需要位图对照时去 artifacts、不要拷回 docs。

## 6. 回归复测（r1 通过项仍通过）

| 项 | 结果 | 证据 |
|---|---|---|
| 满版 tile / 圆角外透明 | ✔ | 1024/16/20/32/48/64/128/256 四角 alpha=0、边中 alpha=255；24px 四角 alpha=3（圆角 AA，已知、可忽略） |
| 纯平色 / 无渐变/文字/阴影 | ✔ | 不透明像素仍只有 4 个品牌 hex；SVG 无 `<text>`；脚本无网络/无 key |
| 色值 | ✔ | 深底 `#10201D/#F6EDE1/#E4572E/#F2A93B`；亮底次点 `#1B2E2A`；无新增色 |
| 透明 mark / 单色 | ✔ | mark 透明底、无 tile；mono 纯 `#FFFFFF`/`#000000`、透明底、断口不闭合 |
| 16px 光学版 | ✔ | 16px PNG hash 与 r1 相同（未变）；仍为单独光学几何（2.4px、无钩/琥珀）；16/20/24 均光学版 |
| 32/40 reduced 未回归 | ✔ | 32px PNG hash 与 r1 相同；tray.ico 字节相同；40 帧 == render(40) |
| root 副本一致 | ✔ | 根 `icon-master.svg` == `master/icon-master.svg`；根 `icon-master-1024.png` == `exports/...-dark-1024.png`；`preview.png` == `preview/preview-overview.png` |
| 与 DSH 五维差异 | ✔ | 主体/明度/轮廓/色彩/名称五维不变；docs 内仅文字表 |
| 与 v1 忠实度 | ✔ 未变差 | 1024 并排：厚 C/双点/深底/厚短钩；开口 84°（变大，见 C2） |

## 7. 可后续（C 级，不阻塞，不要求本轮修）

- **C1**：24px 四角 alpha=3（LANCZOS 圆角 AA）；视觉不可辨，可在将来导出时按 alpha 阈值清理。
- **C2（文档同步，建议顺手修）**：README §2 与总览几何文字仍写「开口约 64°」，F1 后实测 **83–84°**；README §3「v1 圆头 + 斜切」措辞（v1 目视以圆头为主）；`preview_sizes()` 已是死代码可清理。**不影响资产使用。**
- **C3（brief 例外记录）**：r1 已提，仍待补——brief §4.1「图标最多 3 色」与成品 4 色、§4.2「主笔画 96–128px」与起笔 158：属「用户选定 v1 优先」的合理例外，应写进 brief（design-lead 后续更新），**不改资产**。
- **C4**：S1 接入时给稳定别名（`chorus-icon-<size>.png`/`chorus-app.ico` 或映射表）。
- **C5**：实机四场景 + 高对比主题 + 安装包 256 图标 + 16px 实机（S1 + 用户 L6）；单字母 C 商标近似检索（用户/Lead）。
- **可选**：若用户 L6 觉得 48/64px 钩部还不够「像钩」，可后续把钩弧延长到约 −324°（仍为厚钩、不影响渐细与开口干净度）——属用户审美决策，不阻塞本次通过。

## 8. 是否可交用户 L6

**可以。** 资产层 F1–F4 全部关闭、回归通过；但需明确：本次只确认**资产文件层**；「任务栏/Alt-Tab/窗口标题/关于页」四场景 + 高对比主题 + 安装包图标属 **验收 L6**，需 S1 桌面壳接入后由**用户**点检（Agent 不替代）。交付时建议同时提醒用户关注 48/64px 钩部观感与 16px 实际任务栏效果（C5/可选）。

## 9. 证据

**r2 关键 hash（sha256）**

| 资产 | sha256 |
|---|---|
| `exports/01-refrain-c-dark-1024.png` | `3ae2203e2c5aabad688e0b8cd26af54ebca11251e04fee62def2547581b0226f` |
| `exports/01-refrain-c-dark-48.png` | `10f610cd87ebd317a342f01ac27d3f8187380ebc53ca89342ace414d02c3530f` |
| `exports/01-refrain-c-dark-64.png` | `d184e91ba8084f42b23d6b33692afbf462715a47a4e5d246475b5e93792339d6` |
| `exports/01-refrain-c-dark-128.png` | `fe1a4652b46910b8f9661e7546dcd17efdf5388691a37d70611234a174038304` |
| `exports/01-refrain-c-dark-20.png` | `3640a123a0f9ad5a10cf9ec574d425df810fa60172c95c301aa7d69a6296191c` |
| `exports/01-refrain-c-app.ico` | `6a087452e9a73f7072332d3126f94f5d291ee75d07267cc16d5718cd38cc220d` |
| `exports/01-refrain-c-tray.ico`（未变） | `56b1b1423852766399647f1c438f626e8fc88466c3fcefe57a1543fb0b22e0db` |
| `preview/preview-overview.png`（= 根 `preview.png`） | `ffb7bd8dacc16feee09525da95a6ee67a4332ddde0bc2496d672420684d62731` |
| `preview/preview-sizes-dark.png` | `7b0d0d0b156e2f6e5f0895712f64df47289f721fadc482171b036adb0ae20a72` |

**r1 未变基线（回归证据）**：`dark-16.png` = `fc156b391c5b27de…`、`dark-32.png` = `193a578ba8db2f97…`（均与 r1 完全相同）。

**复测方法**：Pillow/NumPy 读取尺寸/alpha/颜色直方图；手工解析 ICO 目录并逐帧与 PNG 比对；射线法开口角（成品 500,510 中心，83–84°）；钩宽按几何常量（reduced 64 / full 43，同钩弧 −300°→−318°）换算设备像素并用真实像素图核对；DSH 文件名递归扫描 + 预览目视；`.gitignore` 覆盖检查；grep 无 key/网络调用。临时对比图在 `reviews/_tmp/`，审后删除。

**未验证（如实披露）**：Windows 实机四场景/高对比/安装包、资源管理器逐档 .ico 目视（仅格式层 + 像素比对）、商标、用户审美。

## 10. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-17 | v1.0 | 初版：01-v1 v1.1 修复后的轻复审；verdict approve；F1–F4 关闭、回归通过；C1–C5 可后续 | design-lead |
