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
