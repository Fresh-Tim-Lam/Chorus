# L5 真机检查：Tools accordion 与 popover 顶栏

> **执行**：Lead 亲自在真实 Chorus Electron/CDP 会话中检查。
> **范围**：D-259/D-260/D-261/D-262 的 accordion 行为，以及 D-266/D-272/D-273 的顶栏实现。
> **结论**：可见行为与当前设计一致；L5 只完成已列检查，L6 用户点检仍待完成。

## 环境

```text
Chorus Electron PID 26944
CDP endpoint http://127.0.0.1:9224
target http://127.0.0.1:5178/?chorusTest=1#/workspace
Electron 44.7.0 / Chrome 152.0.7977.130 / DPR 1
viewport 1264x761
```

启动过程中发现宿主环境继承 `ELECTRON_RUN_AS_NODE=1`，且 Electron 44 需要 `--no-sandbox`；清掉该变量并用 `--no-sandbox --remote-debugging-port=9224` 后启动成功。启动自检所有 check=true，`BOOT_ERRORS=[]`。

## 真机证据

### 1. Tools accordion

截图：

```text
evidence/AGENT-UI-ANNOTATIONS-001/l5-tools-accordion-before-open.png
evidence/AGENT-UI-ANNOTATIONS-001/l5-tools-accordion-expanded.png
```

CDP DOM 实测：

```text
展开 evidence 后：
  .agent-tool-buttons 直接子节点包含 evidence.read / evidence.append
  两个细项按钮 hidden=false，rect 为真实非零尺寸
  全部按钮的 y=250.5，处于同一行
  .agent-tool-buttons 内 div 数 = 0
  evidence aria-expanded=true；decision/task=false

切换 decision：
  evidence 收起；decision.create / decision.wait 展开
  同一时刻只有一组展开

再次点击 decision：
  三组全部收起，细项均 hidden
```

结论：用户要求的“细项直接插入按钮容器、重新排列、不换行、切组/同组收起”在真机成立。

### 2. 颜色与 badge

截图中：

```text
组按钮 evidence / decision / task 为琥珀描边 + 右上角数字角标
顶层 read/grep 与展开细项 evidence.read/evidence.append 为中性灰按钮
组按钮与 tool 按钮颜色有明确区分
```

### 3. 小窗顶栏

截图：

```text
evidence/AGENT-UI-ANNOTATIONS-001/l5-popover-header-open.png
```

CDP 计算样式与几何：

```text
.cvn-win: 1 个，aria-labelledby=cvn-title-primitive-read-2-2
titleText: read\n#2
.cvn-head: display:flex, background:rgba(0,0,0,0)
.cvn-rail: x=401.015625, width=4, height=39, position:absolute, z-index:1,
           border:0, background=rgb(242,169,59)
.cvn-dot: 8x8, background=rgb(242,169,59)
identity / title-group / actions 三段存在且顺序正确
copy / minimize / close 均为 32x32
actions gap=4
close 无 :active，只有 danger hover/focus
```

结论：三段式、真实 rail、8px 身份点、次级 #9、透明动作簇、去盒化在真机成立。

### 4. 外部点击

```text
未钉住小窗：打开后点击外部，窗口数 1 -> 0
```

符合 D-265 的 pinned-only 语义。

## 未闭合项

```text
pin 后外部点击存活：本次 CDP 探针状态污染，未形成可信结论；不判通过、不判 bug
320px 窄窗省略：未做
1x DPR 4px rail / 16px 描边取整：只确认 DPR=1，未做像素级目视
forced-colors 压平：未做
读屏对 task.create #9 的读法：未做
close 焦点色源序耦合：静态评审已记，L5 未做
```

## 边界

```text
L5 证据不替代 L6 用户点检。
Q11 / Q16 仍 OPEN。
D-266 / D-272 未因本轮自动关闭。
```
