---
name: heti
source:
  url: https://github.com/sivan/heti
  demo: https://sivan.github.io/heti/
  type: typography-css
  author: sivan
  license: MIT
one_liner: 中文排版增强 — 42em 栏宽、1.5 行高、2em 段首缩进，配 JS 附加脚本自动做中西文混排补空与全角标点挤压，纯排版零配色
tags: [cjk, typography, serif, grid, editorial, book, poem, dark-mode]
---

# 赫蹏 heti

> **「中文网页默认很难读」这件事的正面解法** —— Sivan 疫情期间做的一个 class 级排版增强：容器加 `class="heti"`，里面的语义标签全部按中文排版规范重排。
> 它不做栅格、不做组件、不定颜色，只管字距、行高、缩进、标点和分栏。和 sakura / new.css 那种「拉丁排版顺手管中文」的 classless 库不是一回事：heti 的每一个数值都是从汉字排版规范倒推的。

## 视觉特征

1. **一切尺寸对齐一个行网格** — 标准垂直单位 = 标准行高（`$std-block-unit = 16px × 1.5 = 24px`），标准水平单位 = 标准字号；标题行盒高度被显式钉死（h1 32/48、h2 24/36、h3 20/36、h4–h6 24），所以块与块之间的间距永远是 24 的倍数
2. **`--line-length: 42em`** — 正文行宽 42em ≈ 每行 42 个汉字，比西文常用的 60–70 字符窄一档，符合中文长文的舒适区间
3. **段首缩进 2em** — `--text-indent-length: 2em` 正好两个汉字宽，不靠 `<p>` 之间留白来分段，是纸书做法
4. **全角标点挤压 + 中西文混排补空，靠 JS 不动 CSS** — `heti-addon.js` 的 `heti.autoSpacing()` 在运行时插 `<heti-spacing>` 元素，把「中文里夹英文」的缝自动补上，同时压掉行首行尾标点占的半格。纯 CSS 做不到，所以它带了一个约 9.7KB 的附加脚本
5. **三套中文标点方案可切** — `$chinese-quote-set: cn | tw | common`：cn 走 GB/T 15834（“”‘’），tw 走《重订标点符号手册》（「」『』），common 是知乎一类的社区习惯；直排时自动换直角引号
6. **预置版式 modifier，不写自定义样式** — `.heti--ancient`（古文／无标点密排）、`.heti--poetry`（诗词，居中＋大字距）、`.heti--annotation`（行间注／双行夹注）、`.heti--vertical`（竖排）、`.heti--columns-2/3/4`（分栏，栏宽 16em–48em 九档）
7. **自带三套桌面中文字体族** — 随包分发 Heti Hei / Heti Song / Heti Kai 三款字体（`lib/fonts/_hei.scss` 等），`font-stack` modifier 一键切换黑/宋/楷，回退到系统 Helvetica / Times
8. **暗色是「按需生效」而不是默认** — `$darkmode: true | false | 'manual'`；manual 模式下认 `[data-darkmode="dark"]` 容器和 `prefers-color-scheme: dark` 两种触发
9. **兼容 reset 派** — `$_css-reset-scheme: reset | normalize`，假定外部已经做了 Meyer reset 或 normalize.css，heti 只叠加自己的排版权重
10. **不含任何颜色声明** — 抓 `_site/heti.css`（23KB）里的 hex/rgb 字面量是 0 条，全部 `currentColor` / 继承。这是它跟所有「主题库」的根本区别：它给的是版式，配色留给站点

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--line-length` | `42em` | 正文行宽 |
| `--line-height-normal` | `1.5` | 正文行高 |
| `--text-indent-length` | `2em` | 段首缩进（两个汉字） |
| `--font-size-h1` / `--line-height-size-h1` | `32px` / `48px` | 标题字与行盒 |
| `--letter-spacing-medium` | `0.02em` | 常用字距档 |
| `--font-weight-bolder` | `800` | 最重字重 |
| `--chinese-quote-set` | `"common"` | 标点方案 |
| `--column-width` | `24em` | 分栏栏宽（16–48em 九档） |
| `--palette-1..3` | `#ffffff` / `#1a1a1a` / `#767676` | 中性纸墨（非框架定义） |

## 配色板

```
#ffffff  #1a1a1a         ← 纸 / 墨（框架不含颜色，取文档默认）
#767676                  ← 次要文字（站点侧自行给）
```

> heti 自身零颜色声明，卡片上这三格是「墨/纸/次级」的中性占位，不代表它规定配色。

## 适合

中文长文阅读页：博客文章、专栏、小说、古籍整理、诗集、注释本、公司内部的中文文档站。也适合做中文排版的「正确基线」——写中文网页时先套 heti，再谈视觉风格。
不适合：需要强视觉风格的营销页（它没有配色和装饰）；纯西文站点（挤标点和补空全是为 CJK 写的）；要竖排又要兼容老浏览器的项目（`writing-mode` + 附加脚本的组合有门槛）。

## 来源

- **仓库**: [sivan/heti](https://github.com/sivan/heti) · MIT · 6.7k⭐
- **Demo**: [sivan.github.io/heti](https://sivan.github.io/heti/)
- **Token 来源**: `lib/_variables.scss`（43 个 SCSS 变量，逐个核对）
- **样式入口**: `_site/heti.css`（23KB，零颜色字面量）
