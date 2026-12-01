# D-294：通知/拍板与 comment 用户原文

## 用户原话

```text
在chorus中，通知和拍板放在一起， 用户可以对通知进行comment, mvp的通知形式是文本， 用户可以comment、拖拽选择文字然后comment（这个是重要的一个板块，mvp只把这个做在拍板和通知，后续要扩展到整个chorus的每个可选的角落，可能会和批注版融合，自动把批注/comment 注册成事件，智能地分发给对应负责的agent）
```

## Lead 不加工说明

```text
本文件只保存用户原话。
解释、结构化、规格和任务拆分必须另写文件。
```

## 初步识别的产品对象

```text
通知
拍板
文本通知
comment
拖拽选择文字 comment
批注版融合
comment → event
event 智能分发给负责 agent
```

## 待澄清

```text
1. MVP comment 是否必须注册成事件，还是先只保存为文本？
2. 通知与拍板是同一页面对象，还是同一数据流的两类视图？
3. 拖拽选择 comment 的最小数据模型是什么？
4. 与现有 Decisions / AGENT-UI-ANNOTATIONS 批注版如何衔接？
```
