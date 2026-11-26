# T-0024 关闭纠错（D-222）

> **用途**：纠正错误的 L6 收口与 tools 领域模型。
> **用户纠正**：没有看到“未声明”；tools 是独立能力砖块，不由角色拥有。
> **决策**：D-221（tools registry 模型）、D-222（T-0024 关闭无效）。

## 事实

此前把用户对验收清单的回答解读为“未声明（unknown）可见”，据此关闭 T-0024 并把 tools 批注标为 resolved。用户随后明确纠正：

```text
没有看到未声明。
tools 就是底层能力的砖块：
read / write / edit / grep
以及 Chorus 封装的 evidence / decision / task 等。
tools 不依赖某个角色，是独立的；
可以自由拼装 role、给它选能力。
```

因此：

```text
T-0024 的 L6 通过结论无效
T-0024 完成记录不得作为后续 tools 实现通过依据
旧 tools 批注恢复 open
```

## 边界

这不是要求立刻写产品代码。先纠正模型：

```text
tools = 独立工具目录
roles = 工具能力组合
UI 显示某 agent 的 tools = role → tool bindings 展开结果
unknown / explicit-none 仍需区分，但不再由角色自带 tools 字段决定
```

## 下一步

按 D-221 由 team-architect 产出 ADR-0029 与独立工具目录草案；评审和拍板后再决定是否实现。
