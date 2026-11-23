---
name: github-markdown-css
source:
  url: https://github.com/sindresorhus/github-markdown-css
  demo: https://sindresorhus.com/github-markdown-css
  type: theme-css
  author: sindresorhus
  license: MIT
one_liner: GitHub 文档排版 — 16px/1.5 无衬线 + 半透明标题下划线 + 6px 圆角灰底代码块，把 README 原样搬到任何页面上
tags: [github, markdown, docs, minimal, sans-serif, neutral, developer]
---

# github-markdown-css

> **GitHub 的 README 皮肤，抽成一个 CSS 文件** —— sindresorhus 2017 年做的：把 GitHub 渲染 Markdown 的那套样式（`github-markdown.css`）从站点样式里剥出来，套在任意 `<article class="markdown-body">` 上就能得到和 github.com 一模一样的排版。
> 全部样式挂在 `.markdown-body` 下，不改 body、不重置全局，天然适合塞进已有站点。提供 light / dark / dimmed / colorblind 共 7 个变体。

## 视觉特征

1. **16px 系统无衬线** — `font-size: 16px` / `line-height: 1.5`，字体栈从 `-apple-system` 起，macOS 上就是 SF Pro，所以「长得像系统原生」
2. **文字色不是纯黑** — 正文 `#1f2328`（微暖的近黑），次要 `#59636e`，纯白底 `#ffffff`
3. **标题底部一条半透明细线** — h1/h2 用 `border-bottom: 1px solid #d1d9e0b3`，比常规 `#d1d9e0` 淡 30%，是 GitHub 的标志性细节
4. **字号阶梯靠 em 递进** — h1 `2em` → h2 `1.5em` → h3 `1.25em` → h4 `1em` → h6 `.85em`，全部 `font-weight: 600`，不靠加粗区分层级
5. **代码块灰底 + 6px 圆角** — 背景 `#f6f8fa`、`border-radius: 6px`，行内 code 是半透明灰而不是独立色，和正文不打架
6. **引用只有左边一根竖线** — `border-left: .25em solid #d1d9e0`，文字转 `#59636e`，没有背景色
7. **唯一的高饱和色是链接蓝 `#0969da`** — 其余全靠灰阶；mark 高亮用 `#fff8c5` 浅黄
8. **7 个配色变体同名不同值** — `github-markdown.css`（跟随系统）、`-light`、`-dark`、`-dark-dimmed`、`-dark-high-contrast` 和两个 colorblind 版本，切换只换一个 link

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--font-family-primary` | `-apple-system, …` | 系统无衬线栈 |
| `--font-size-base` | `16px` | 基准字号 |
| `--line-height` | `1.5` | 正文行高 |
| `--border-radius` | `6px` | 代码块 / 表格圆角 |
| `--heading-rule` | `1px solid #d1d9e0b3` | 标题下划线（半透明） |
| `--blockquote-bar` | `.25em solid #d1d9e0` | 引用左边竖线 |
| `--palette-1` | `#ffffff` | 纸底 |
| `--palette-2` | `#1f2328` | 正文墨色 |
| `--palette-3` | `#59636e` | 次要文字 |
| `--palette-4` | `#0969da` | 链接蓝 |
| `--palette-6` | `#f6f8fa` | 代码块底 |
| `--palette-7` | `#fff8c5` | mark 高亮 |

## 配色板

```
#ffffff  #f6f8fa         ← 纸底 / 代码块底
#1f2328  #59636e         ← 正文 / 次要文字
#0969da  #d1d9e0         ← 链接蓝 / 边框
#fff8c5                  ← 高亮黄
```

一个强调色 + 五级灰。整套风格的说服力来自「你熟悉它」：几乎每个开发者每天都在这套排版上读文档。

## 适合

把 README、CHANGELOG、API 文档原样嵌进产品页或博客；给纯文本笔记 / 静态站补一份「看起来可信」的排版；日志、条款、更新公告这类「内容本身就是界面」的页面。不适合：营销落地页（没有任何视觉冲击力）、需要品牌色的产品界面（只有 GitHub 蓝和灰）。
注意它是**作用域样式**（`.markdown-body` 内），不是全局重置；要全站生效得自己挂 class。

## 来源

- **仓库**: [sindresorhus/github-markdown-css](https://github.com/sindresorhus/github-markdown-css) (8953 ⭐)
- **Demo**: [sindresorhus.com/github-markdown-css](https://sindresorhus.com/github-markdown-css)
- **License**: MIT，2017 年建仓，当前 v5.9
- **技术**: 手写 CSS，无预处理器；7 个变体文件，`@media (prefers-color-scheme)` 版本自动跟随系统
