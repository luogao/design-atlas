---
name: typebase.css
source:
  url: https://github.com/devinhunt/typebase.css
  demo: https://devinhunt.github.io/typebase.css/
  type: typography-css
  author: devinhunt
  license: MIT
one_liner: 92 行、零配色、只负责垂直节律的排版底板 —— 根字号 137.5%、行高锁定 1.5rem、标题按 √2 模数（4.242 / 2.828 / 1.414 / 0.707rem），字体与颜色全部留白给自己换
tags: [typography, vertical-rhythm, baseline-grid, modular-scale, boilerplate, serif, minimal, single-file, no-color]
---

# typebase.css

> **把「好排版」压成一张垂直节律表** —— 作者在 README 里点名骂了三类框架：自带审美、竖向节律不统一、和框架其余部分解不开。typebase.css 反过来做：92 行、1300 字节、零颜色、零组件，只有段落/列表/引用/标题/表格的行高与上下边距，全部落在 1.5rem 的同一张网格上（`h1` 4.5rem = 3 格、`h2` 3rem = 2 格）。
> 和 tufte-css 的关系：tufte 给一套完整「论文版式」（配色、边注、sidenote）；typebase 只给基线网格这一层，版式与配色留给你。

## 视觉特征

1. **137.5% 根字号** — `html { font-size: 137.5% }`（L6），浏览器默认 16px → 22px 基准，正文与标题整体放大一档，段落自然更松
2. **1.5rem 一条线贯到底** — 所有 `p / ul / ol / blockquote / li / h1-h6` 的 `line-height` 都是 `1.5rem`（L11/L22/L32/L47），上下边距也用 `1.5rem` 的整数倍（L12-13/L24-25/L33-34）
3. **√2 模数标题表** — h1 4.242 / h2 2.828 / h3 1.414 / h4 0.707 / h5 0.4713 / h6 0.3535 rem（L50/L55/L60/L63/L66/L69），几乎是 1.414 倍的等比级数，h1/h2 额外给 3rem 上边距（L52/L57）和 4.5rem / 3rem 行高（L51/L56）—— 标题越高占的行格越多
4. **嵌套列表不叠加间距** — `ul ul / ol ul / ul ol / ol ol` 的上下边距回收为 0（L26-29），深层列表不会越嵌越散
5. **表格零 padding 靠行高撑** — `border-spacing: 0` + `border-collapse: collapse` + `padding: 0`，单元格高由 `line-height: 33px`（L80）固定，保证和正文网格对齐
6. **两个 utility** — `.lead`（1.414rem 导语段，L88）和 `.hug`（`margin-top: 0`，贴住上方块，L91）
7. **字体故意写死最丑的默认值** — `html{font-family:serif}`、`h1-h6{font-family:sans-serif}`，源码里逐处 `/* Change default typefaces here */` 注释，明摆着"这里就是让你改"
8. **零颜色、零阴影、零圆角、零媒体查询** — 通篇只有字号/行高/边距/表格/`vertical-align`，没有一条 `color` 或 `background`
9. **一文件即框架** — LICENSE / README / typebase.css / src/（less、scss、rework 三种源），装上也只是一个 `<link>` 的事

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| 根字号 | `137.5%` | 16px → 22px 基准（L6），配合 rem 全线缩放 |
| 网格单位 | `1.5rem` | 正文行高 & 段落上下边距（L11-13） |
| 标题上边距 | `3rem` | h1 / h2 专属（L52/L57） |
| h1 | `4.242rem` / 行高 `4.5rem` | L50-51 |
| h2 | `2.828rem` / 行高 `3rem` | L55-56 |
| h3 / h4 | `1.414rem` / `0.707rem` | L60 / L63 |
| h5 / h6 | `0.4713rem` / `0.3535rem` | L66 / L69 |
| `.lead` | `1.414rem` | 导语段（L88） |
| 表格单元格 | `line-height: 33px`、`padding: 0` | L79-80 |

## 配色板

无 —— 全文件 0 条颜色声明，继承站点自身的前景/背景。这也是它作为「底板」可以被塞进任何配色体系（纸感、终端、赛博）的原因。

## 适合

需要一张干净基线网格的中长文页面：博客正文、文档站、已经有一套自己的配色与字体但排版乱的项目；也适合当前端项目的「排版 reset」——只保留 1.5rem 网格和标题尺度，其余全部砍掉。适合当作学习「垂直节律」的最小样本（92 行读完）。
不适合：想要一套开箱即用的完整风格（无颜色无组件，视觉输出完全取决于你换的字体）；中文长文（没有 CJK 断行/标点挤压/中西文间距，这类需求走 heti / typo.css）。

## 来源

- **仓库**: [devinhunt/typebase.css](https://github.com/devinhunt/typebase.css) · MIT · 1.8k⭐ · 2015 年后未再改动
- **Demo**: [devinhunt.github.io/typebase.css](https://devinhunt.github.io/typebase.css/)
- **源码**: `typebase.css` 92 行（单文件，全部值已在上表标注行号）；`src/typebase.less` / `typebase.scss` / `typebase.rework.css` 三种同源写法
