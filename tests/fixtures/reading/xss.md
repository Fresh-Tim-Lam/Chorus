# XSS 安全 fixture（仅安全测试）

<script>window.__xss = 'script'</script>

<img src=x onerror="window.__xss='onerror'">

<a href="javascript:window.__xss='javascript'">click</a>

<a href="data:text/html,<script>window.__xss='data'</script>">data</a>

<svg onload="window.__xss='svg'"></svg>

[link](javascript:window.__xss='markdown-link')

![img](javascript:window.__xss='markdown-image')

<iframe src="https://example.invalid/"></iframe>

```html
<script>window.__xss='code'</script>
```

> 引用中的 <img src=x onerror="window.__xss='quote'">

`<script>window.__xss='inline-code'</script>`

<!-- B2：以下 10 个 payload 用于 20 payload 基线；本 fixture 只做安全测试，不做视觉验收。 -->
<details open ontoggle="window.__xss='details'"><summary>x</summary></details>

<div style="background-image:url(javascript:window.__xss='style')">style</div>

<math><mi xlink:href="javascript:window.__xss='math'">x</mi></math>

<a href="javas&#99;ript:window.__xss='entity'">entity</a>

<form action="javascript:window.__xss='form'"><button>submit</button></form>

<object data="javascript:window.__xss='object'"></object>

<embed src="data:text/html,<script>window.__xss='embed'</script>">

<meta http-equiv="refresh" content="0;url=javascript:window.__xss='meta'">

<video><source onerror="window.__xss='video'"></video>

<link rel="stylesheet" href="javascript:window.__xss='link'">
