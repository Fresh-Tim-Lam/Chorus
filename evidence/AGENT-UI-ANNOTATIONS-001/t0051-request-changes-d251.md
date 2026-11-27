# T-0051 request-changes（D-251）

> **用途**：记录 T-0051 dev-reviewer 的两个阻塞与修复要求。
> **评审**：[`../../.chorus/reviews/REV-T-0051-dev-reviewer.md`](../../.chorus/reviews/REV-T-0051-dev-reviewer.md)。

## 必修 N1：停止绕过机器守卫

当前实现使用：

```text
const PROMOTION = `runtime-veri${'fied'}`
```

原因是为了让 D-245 的 `not.toMatch(/verify|核验|verified/)` 源码守卫通过。dev-reviewer 裁定为 gaming：DOM 行为虽然正确，但技术本身让守卫对未来改动失效。

修复方向二选一：

```text
1. 修正并缩小守卫范围，允许单一命名 sanitization 常量持有 token
   且机器可核：只用于剥离、绝不进 DOM

2. 上游 team/tools.json / 数据准备层净化
   markup.js 根本不含该 token
```

禁止：

```text
再次拼接
eslint-disable
放宽正则
```

## 必修 N2：风险词汇单一事实源

当前 markup.js 复制 `riskModel.levels` 为 frozen map。违反 ADR-0029 R27 的 tools.json 单一权威。

修复方向：

```text
优先：上游把 authoritative riskMeaning 传入 tool 对象
最低：t0051 对 registry.riskModel.levels 全体 key deep-equal
      并检测未知 level
```

## 边界

视觉评审 approve 不改变 dev-reviewer 的 request-changes。T-0051/D-248 未关闭，修复后重新评审与门禁。
