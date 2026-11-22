# 图片安全样本

本地相对图片：

![local](./missing-image.png)

缺失图片：

![missing](./not-found.png)

非法路径：

![traversal](../../../../etc/passwd)

外链图片：

![remote](https://example.invalid/a.png)

data URL 图片：

![data](data:image/png;base64,iVBORw0KGgo=)

图片后正文仍可读。
