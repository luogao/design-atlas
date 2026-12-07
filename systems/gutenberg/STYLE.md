---
name: Gutenberg
source:
  url: https://github.com/matejlatin/Gutenberg
  demo: https://matejlatin.github.io/Gutenberg/
  type: typography-css
  author: matejlatin
  license: CC-BY-3.0
one_liner: 把排版压成三个旋钮 — 基准字号（100%→112.5%）、行高（1.625→1.7）、栏宽（35rem≈70字符），其余 margin 与行盒全由 SASS mixin 对齐 26px/31px 的基线网格；Merriweather 衬线 + #222 墨色，右上角有 TURN GRID ON 网格开关
tags: [typography, serif, baseline-grid, modular-scale, editorial, sass, starter-kit, minimal]
---

# Gutenberg

> **"网页排版底子"而不是"设计系统"** —— Matej Latin 2015 年做的一个 SASS 起步套件。它不给你按钮卡片弹窗，只给一套能撑住长文的垂直节奏：设好字号、行高、量尺，剩下的 h1–h5、段落、引用、图片、代码块全部自动落进基线网格。
> 名字取自活字印刷的 Johannes Gutenberg，定位是"写作站的第一层"：先有节奏，再谈风格。跟 Tufte CSS / latex.css 是同一族（学术/书籍排版），但 Gutenberg 更轻，且把"网格"做成了可视化开关。

## 视觉特征

1. **三个旋钮决定一切** — `$base-font-size`（100%）、`$line-height`（1.625）、`$max-width`（35，单位 rem）三个变量一改，整站的字号、行距、间距、量尺全跟着重算，因为所有间距都是从 `$leading` 派生的
2. **基线网格是真网格，不是说法** — `body` 上挂 `background-image: linear-gradient(to bottom, rgba(0,170,255,.3) 1px, transparent 1px)` + `background-size: 100% 1.625rem`，页面里那条淡蓝横线就是基线；右上角 `TURN GRID ON` 按钮（`$edit-mode: true`）可以现场开关
3. **断点 = 35em + 5em = 40em** — 媒体查询用 `#{$max-width + 5 + 'em'}` 算出来，所以改量尺会连带改断点，两者不会脱钩：手机 16px/1.625，桌面 18px/1.7
4. **十档模块化音阶** — `$modular-scale` 从 `xxxxs: .8125` 到 `xxxl: 4.3`，但标题实测值不直接照搬音阶（h1 是 2.5rem/3.25rem，不是 4.3），说明音阶只是备选池，标题尺寸被单独调过
5. **h1 上边距 6.5rem、下边距 1.625rem** — 上边距是行高的 4 倍，保证大标题前留够"章节气口"，这个比例是全库的节奏基准
6. **字体主题三选一** — `$theme: Merriweather | OpenSans | custom`；Merriweather 走 Google Fonts `@import`，custom 模式下 body/headings 可分别指定字族
7. **段落默认空行分段，不缩进** — `$paragraph-indent: false`，走 `<p>` 间距分段（英美习惯）；改成 `true` 才是段首缩进的书籍式排法
8. **配色只有三条** — 正文 `#222`、次要文字 `#888`、`mark` 高亮黄底 `#000` 字；标题颜色继承正文，不做强调色。整套东西没有任何品牌色
9. **结构是 31 个 SCSS 模块** — `modules/_heading.scss`、`_quote.scss`、`_table.scss`… 按语义元素拆文件，Grunt 编译；想改哪类元素就动哪个模块，不用跟一个大文件搏斗
10. **2015 年的东西，2022 年停更** — 没有 CSS 变量、没有 dark mode、没有 clamp()，是纯粹的"前设计 token 时代"手工排版；但也因此没有一层层抽象，读起来就是 CSS

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `$base-font-size` | `100%` → 16px | 移动端基准 |
| `$base-font-size-desktop` | `112.5%` → 18px | 40em 以上 |
| `$line-height` / `-desktop` | `1.625` / `1.7` | 行高，同时是基线单位 |
| `$max-width` | `35`（rem）= 630px | 正文量尺 ≈70 字符 |
| `$modular-scale` | `.8125 … 4.3` | 十档字阶 |
| `$color-font-body` | `#222222` | 正文墨色 |
| `$color-font-light` | `#888888` | 次要文字 |
| `$font-body` | `Merriweather, Georgia, serif` | 默认主题 |
| `--leading` | `1.625rem` / `1.7rem` | 26px / 31px 基线格 |

## 配色板

```
#ffffff  #222222  #888888        ← 纸 / 墨 / 次要文字
#ffff00                          ← 仅 <mark> 高亮底
```

> 没有强调色，没有 hover 变色。颜色在这套系统里是"最后才考虑"的东西。

## 适合

长文阅读站：博客文章、杂志式长报道、个人写作站、文档与 wiki、想把"文章页看起来像书"又不想自己算基线的手工站。也适合当排版教学的样板 —— 31 个模块、每个模块几十行，能直接看到"怎么把 margin 对齐到行高"。
不适合：需要组件（按钮、卡片、导航栏）的项目 —— 它只有语义元素；需要暗色模式或现代 CSS 特性的新项目；营销落地页（它不制造视觉冲击，第一屏是一篇论文）。

## 来源

- **仓库**: [matejlatin/Gutenberg](https://github.com/matejlatin/Gutenberg) · CC-BY-3.0 · 2.8k⭐ · v1.2.3
- **Demo**: [matejlatin.github.io/Gutenberg](https://matejlatin.github.io/Gutenberg/)（example2 是正文样例页）
- **Token 来源**: `src/style/_gutenberg-config.scss`（20 个变量，逐个核对）＋ `assets/combined.css` 编译产物里的实测 px/rem
- **网格实现**: `src/style/mixins/_line-height.scss` + `_margin.scss`，`body` 的渐变基线在 `layout/_base.scss`
