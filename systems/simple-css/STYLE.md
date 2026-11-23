---
name: simple.css
source:
  url: https://github.com/kevquirk/simple.css
  demo: https://simplecss.org
  type: classless-css
  author: kevquirk
  license: MIT
one_liner: 无 class 的极简站点骨架 — 1.15rem/1.5 系统字体 + 45rem 中栏 + 单一深蓝强调色，只写语义 HTML 就是一张干净的文档页
tags: [classless, minimal, sans-serif, readable, documentation, blog, accessible]
---

# simple.css

> **「零 class、只写语义 HTML」那一派里最克制的一个** —— kevquirk 2020 年起做，目标写得很直白：让简单的站点看起来「好，但不是被设计过」。没有栅格、没有组件、没有任何工具类，只有 `body > *` 的居中。
> 和 sakura / water.css / new.css 同族，但更偏「文档与博客」：内置 header / nav / footer / 表格 / 表单 / blockquote 的完整版式，还自带 `prefers-color-scheme` 暗色。

## 视觉特征

1. **中栏用三列 grid 收窄** — `body { display: grid; grid-template-columns: 1fr min(45rem, 90%) 1fr }`，所有直接子元素 `grid-column: 2`；不是简单的 `max-width: 45rem`
2. **1.15rem 正文 + 1.5 行高** — 比 16px 略大的正文，读数舒服；`h1 3rem / h2 2.6rem / h3 2rem / h4 1.44rem`，标题行高被压到 1.1
3. **header 满宽反色带** — `body > header` 用 `grid-column: 1 / -1` 拉满整行，背景 `#f5f7ff` 浅蓝紫 + 底部 1px 边框，标题居中，是整页唯一一块「有底色」的区域
4. **唯一强调色 == 链接色 == 按钮色** — 一个 `--accent: #0d47a1` 深海军蓝管全部交互，hover 提亮到 `#1266e2`；`--accent-bg` 只用于 header
5. **行内 code 是品红 `#d81b60`** — 全站唯一的「跳色」，用来把代码从正文里拎出来
6. **5px 圆角贯穿所有控件** — `--standard-border-radius: 5px` 用在按钮、输入框、表格、代码块
7. **边框统一 `#898ea4`**（偏蓝的灰），而不是纯灰 —— 让极简版式不至于发脏
8. **移动端 720px 断点** — 三级标题降一档（3rem→2.5rem 等），中栏自动变 90%
9. **暗色只换值不换结构** — 同一批变量在 `prefers-color-scheme: dark` 里换成 `#212121` 底 / `#dcdcdc` 字 / 琥珀 `#ffb300` 强调

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--sans-font` | `-apple-system, …` | 系统无衬线 |
| `--font-size-base` | `1.15rem` | 正文 | 
| `--line-height` | `1.5` | 正文行高 |
| `--content-column` | `min(45rem, 90%)` | grid 中列宽度 |
| `--border-radius` | `5px` | 控件圆角 |
| `--palette-1` | `#ffffff` | 纸底 |
| `--palette-2` | `#212121` | 正文 |
| `--palette-4` | `#898ea4` | 边框 |
| `--palette-5` | `#0d47a1` | 强调深蓝 |
| `--palette-7` | `#f5f7ff` | header 底 |
| `--palette-8` | `#d81b60` | 行内 code |

## 配色板

```
#ffffff  #f5f7ff         ← 纸底 / header 底
#212121  #585858         ← 正文 / 次要文字
#0d47a1  #1266e2         ← 强调蓝 / hover
#898ea4  #d81b60         ← 边框 / code 品红
```

## 适合

个人博客、文档站、单页说明、Changelog、简历、内网工具的管理页 —— 尤其是「不想写 CSS 但也不想看起来像没写」的场合。不适合：需要多套配色表达层级的营销页；要自定义组件的产品后台（它没有组件，只有标签默认样式）。
注意：自动提取抓到的是 dark 主题块（`#212121` 底），本页 token 已按 light 主题修正为 `#ffffff`。

## 来源

- **仓库**: [kevquirk/simple.css](https://github.com/kevquirk/simple.css) (5034 ⭐)
- **Demo**: [simplecss.org](https://simplecss.org)
- **License**: MIT，2020 年建仓，v2.x
- **技术**: 单文件 `simple.css`（+ `.min.css`），纯 CSS 变量驱动两套主题，无 JS、无构建
