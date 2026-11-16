---
name: tufte-css
source:
  url: https://github.com/edwardtufte/tufte-css
  demo: https://edwardtufte.github.io/tufte-css/
  type: theme-css
  author: edwardtufte
  license: MIT
one_liner: Tufte 讲义排版 — ET Book 衬线 + 15px 基准 1.4rem 正文，正文左退 12.5%，右侧让给 50% 宽的旁注，读起来像 Edward Tufte 的纸质讲义
tags: [typography, editorial, sidenotes, serif, monochrome, academic]
---

# tufte-css

> **印刷讲义搬上网页** —— 2014 年发布，把 Edward Tufte 手稿的三件事固定成 CSS：宽边距、旁注（sidenote）、图文紧贴。README 直接说明它基于 Tufte-LaTeX 与 R Markdown 的 Tufte Handout。
> 整个文件不到 10KB，没有 JS，没有栅格系统，只有一套字阶和一套把注释挤到页边的浮动规则。

## 视觉特征

1. **奶油纸底 + 纯墨字** — 背景 `#fffff8`（偏黄的纸白，不是 `#fff`），正文 `#111`；暗色模式只改两个值：底 `#151515`、字 `#ddd`
2. **ET Book 自托管衬线** — `@font-face` 带 4 个字面（roman / italic / bold / old-style figures），回退栈 Palatino → Book Antiqua → Georgia
3. **正文大而松** — 基准 15px，段落 1.4rem / 行高 2rem（约 1.43 倍），行距明显比现代 SaaS 页面宽
4. **标题用斜体分层** — h1 3.2rem 正体、h2 2.2rem 斜体、h3 1.7rem 斜体，全部 `font-weight: 400`；靠字号 + 斜体而不是加粗来区分层级
5. **正文左退 12.5%** — `body { width: 87.5%; padding-left: 12.5%; max-width: 1400px }`，页面天然生成一条右边距走廊
6. **旁注浮到页边** — `.sidenote { float: right; width: 50%; margin-right: -60%; font-size: 1.1rem }`，直接推出正文右边界，落在走廊里
7. **旁注编号自动生成** — `counter(sidenote-counter)` 写在 `.sidenote:before`，编号字形用 et-book-old-style（老式数字，会掉到基线以下）
8. **窄屏折叠** — `@media (max-width: 760px)` 把旁注收回正文流，宽屏/窄屏是两套布局
9. **分隔线只占 55% 宽** — `hr { width: 55%; border-top: 1px solid #ccc }`，居左的短横线，印刷式的留白分隔

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--font-family-primary` | `et-book, Palatino, …` | 自托管衬线 |
| `--font-size-base` | `15px` | 基准字号 |
| `--line-height` | `2rem` | 段落行高（1.4rem 字号） |
| `--page-width` | `87.5%` | 页面宽 |
| `--content-offset` | `12.5%` | 正文左退，右边留走廊 |
| `--sidenote-width` | `50%` | 旁注宽度 |
| `--sidenote-offset` | `-60%` | 旁注推出右边界 |
| `--palette-1` | `#fffff8` | 奶油纸底 |
| `--palette-2` | `#111111` | 正文墨色 |
| `--palette-3` | `#151515` | 暗色模式底 |
| `--palette-4` | `#dddddd` | 暗色模式字 / 引用线 |
| `--palette-5` | `#cccccc` | `hr` 短横线 |

## 配色板

```
#fffff8  #111111                         ← 纸底 / 正文
#151515  #dddddd  #cccccc                ← 暗色底 / 暗色字 / 分隔线
```

只有一个强调色可用：`.danger{color:red}`。整套风格靠字距、留白、旁注撑起来，不靠颜色。

## 适合

长文阅读页、研究笔记、论文解读、书籍章节、带大量脚注的教程 —— 任何「正文 + 大量旁注」的内容。不适合：卡片列表、仪表盘、需要多强调色的营销页；旁注需要作者手动标 `<label for>` + `<span class="sidenote">`，不是自动的。

## 来源

- **仓库**: [edwardtufte/tufte-css](https://github.com/edwardtufte/tufte-css) (6592 ⭐)
- **Demo**: [edwardtufte.github.io/tufte-css](https://edwardtufte.github.io/tufte-css/)（index.html 本身就是自解释的演示文档）
- **License**: MIT，2014-10 建仓
- **技术**: 单文件 `tufte.css` + `et-book/` 字体目录；基于 Tufte-LaTeX 与 R Markdown Tufte Handout 改写
