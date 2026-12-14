---
name: typo.css
source:
  url: https://github.com/sofish/typo.css
  demo: https://typo.built4.fun
  type: typography-css
  author: sofish
  license: MIT
one_liner: 2012 年活到今天的中文排版重设 —— 1.75 行高 + 48em 栏宽 + 宋/楷/仿宋三套印刷体 helper，2026 版把标点挤压与中西文留白直接交给 `text-spacing-trim`／`text-autospace` 原生能力，零 JS
tags: [cjk, typography, reset, punctuation, ruby, vertical, book, readable]
---

# typo.css

> **中文网页排版的"教科书级 reset"** —— 2012 年 1 月开的仓，到 2026 年 6 月还在更新。它跟 normalize.css 的路线相反：normalize 给每个元素都预设样式，`typo.css` 只求把元素抹平（`ul/ol` 连 padding 都不留），然后在 `.typo` 这个类里给一套中文阅读的排版。
> 和 heti（赫蹏）是同一个问题的两代解法：heti 用 JS 补中西文间隙、42em 栏宽；typo.css 走纯 CSS 路线，把间隙和标点挤压交给浏览器的 `text-autospace` / `text-spacing-trim`。

## 视觉特征

1. **`.typo` 才是排版开关** — 裸 reset 部分覆盖 `html/body`、表单、列表、表格、清浮动；只有挂上 `.typo`（或 `.typo-ul` 这类单标签类）的阅读容器才吃到中文正文样式
2. **行高 1.75 / 字重 400** — `body, button, input, select, textarea` 共用 `font: 400 1em/1.75 <sans-hans 链>`，比西文习惯的 1.5 松，为汉字的字面率让位
3. **中西文自动留白** — `.typo` 上 `text-autospace: ideograph-alpha ideograph-numeric`，汉字与拉丁字母/数字之间由浏览器补那半格，不用手写空格
4. **标点挤压** — `text-spacing-trim: normal`，全角标点两侧的空隙收掉，观感立刻从"网页"变"纸书"
5. **断行从严** — `line-break: strict`，句号逗号不落在行首；裸 reset 部分反而显式关掉（`text-autospace: no-autospace` / `text-spacing-trim: space-all`），只有正文区开
6. **栏宽 48em** — `.typo-readable` 限宽，`.typo-readable-center` 居中；直排下（`.typo-vertical.typo-readable`）自动解除限宽
7. **四大印刷体 helper** — `.typo-serif`（宋）/`.typo-kai`（楷）/`.typo-fangsong`（仿宋），配 `--typo-font-*-hans/hant` 两条回退链，繁简各走一套
8. **中文标点与语文 helper** — `<u>` 专名号、`.typo-em` 着重号、`.typo-zhuyin` 注音 ruby、`.typo-vertical` 直排、`.textwrap` 强制换行、`.borderbox` 切 box-sizing
9. **配色只有四支** — 墨 `#24292f`、强调青 `#1abc9c`（引用块左边框/链接）、荧光底 `#fffdd1`、代码底 `#f8f8f8`，其余全是灰阶
10. **零 JS，带契约测试** — `tests/typography.test.js` 校验排版规则与 demo 元数据，改样式会被测试挡住

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--typo-line-height` | `1.75` | 正文行高 |
| `--typo-font-size` / `--typo-font-weight` | `1em` / `400` | 正文尺度与字重 |
| `--typo-measure` | `48em` | `.typo-readable` 栏宽 |
| `--typo-line-break` | `strict` | CJK 断行策略 |
| `--typo-text-autospace` | `ideograph-alpha ideograph-numeric` | 中西文自动留白 |
| `--typo-text-spacing-trim` | `normal` | 全角标点挤压 |
| `--typo-font-sans(-hans/-hant)` | PingFang SC / Noto Sans CJK SC … | 黑体回退链，繁简各一 |
| `--typo-font-serif(-hans/-hant)` | Songti SC / Noto Serif CJK SC … | 宋体回退链 |
| `--typo-font-kai` / `--typo-font-fangsong` | Kaiti SC / 仿宋 | 楷体、仿宋 |
| `--typo-color-text` / `-accent` | `#24292f` / `#1abc9c` | 墨 / 青绿强调 |

## 配色板

```
#ffffff  #24292f        ← 纸 / 墨
#1abc9c                 ← 强调（引用左边框、链接）
#fffdd1                 ← <mark> 荧光底（下边框 #ffedce）
#f8f8f8  #dddddd        ← 代码块底 / 边框
#999999  #333333        ← 次要文字 / html 兜底墨色
```

> 属于"排版层"框架，配色只够把正文读清楚；正文以外的一切交给站点自己。

## 适合

中文长文阅读：博客文章、专栏、文档站、小说与古籍整理、需要宋/楷/仿宋切换的出版物页面、要直排或注音的语文类页面。也适合当"中文排版最小改动集"——一个 `<link>` 加一个 `.typo` 类就拿到行高、断行、标点挤压和栏宽。
不适合：需要组件（卡片/按钮/导航）的营销页；要求精确跨浏览器一致的项目（`text-autospace`/`text-spacing-trim` 只有新浏览器支持，老浏览器会退化成普通排版）；不想动 HTML 结构的站点（`.typo` 类必须自己加）。

## 来源

- **仓库**: [sofish/typo.css](https://github.com/sofish/typo.css) · MIT · 4.5k⭐ · 2012-01 建仓，2026-06-25 仍更新
- **Demo**: [typo.built4.fun](https://typo.built4.fun)（仓库内 `typo.html` 同款）
- **Token 来源**: `typo.css` 的 `:root`（10 个 `--typo-font-*`）＋ 逐条核对的规则值（第 62 行 `font: 400 1em/1.75`、第 335–341 行 `.typo` 的 `line-height/line-break/text-autospace/text-spacing-trim`、第 372 行 `.typo-readable` 48em、第 99/176 行 `#1abc9c`、第 217 行 `#fffdd1`）
- **设计依据**: `docs/modern-chinese-typography.md`（现代中文网页排版依据）、`docs/library-evolution-plan.md`
