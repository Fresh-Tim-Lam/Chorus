# vendor —— reading 静态第三方资产

## 职责

- 存放 B1/EXP-002 实验阅读引擎按需加载的第三方本地脚本；当前只有 marked v15.0.12 与许可。

## 边界

- 不改第三方产物、不写内联脚本、不引 CDN；默认 S1a 不加载。

## 依赖

- `/assets/reading/vendor/marked.min.js` 由 renderer reading loader 按需加载。

## 设计取舍

- 保留官方 UMD 字节，便于 sha256 校验/升级；许可与 NOTICE 同目录留痕。

## 约束

- 新增第三方文件必须登记来源、版本、sha256、许可。
