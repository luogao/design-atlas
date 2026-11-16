---
name: latex-css
source:
  url: https://github.com/vincentdoerig/latex-css
  demo: https://latex.vercel.app
  type: theme-css
  author: vincentdoerig
  license: MIT
one_liner: 网页上的 LaTeX 论文 — Latin Modern 字体 + 1.463rem 首行缩进 + booktabs 粗细表线，80ch 行宽两端对齐，裸 HTML 编译出像 PDF 论文的页面
tags: [academic, latex, serif, print, document, justified]
---

# latex-css

> **把 `.tex` 的排版规则抄进 CSS** —— Vincent Doerig 2020 年做的单文件样式表，目标是「用 HTML 写出来和 LaTeX 编译的 PDF 长得一样」：字体、缩进、表线、定理编号全都照 LaTeX 文章的默认值搬。
> 关键细节都带注释：`--text-indent-size: 1.463rem /* In 12pt [Latin Modern font] LaTeX article */`。

## 视觉特征

1. **Latin Modern 自托管** — 编译 LaTeX 用的那套 Computer Modern 后继字体，4 个字面 woff2/woff/ttf；回退 Georgia → Cambria → Times
2. **80ch 行宽 + 两端对齐** — `body { max-width: 80ch; line-height: 1.8; text-align: justify }`，默认就是排版好的行宽和字距
3. **段落首行缩进 1.463rem** — 复刻 LaTeX article 12pt 的缩进量；标题后、列表后、图片后的首段自动取消缩进（`text-indent: 0`）
4. **booktabs 粗细表线** — 表格顶端和底端 2.27px 粗线、表头下 1.36px 细线（`--border-width-thick/thin`），没有任何竖线，正是学术表格规范
5. **自动编号** — `caption` 计数器输出「Table N.」「Figure N.」，`theorem` 计数器输出「Theorem N.」，有序列表用 `counters(item, '.')` 输出 1.1 / 1.1.1 层级编号；这些全是 CSS counter，不需要 JS
6. **旁注在页边** — `.sidenote { float: right; width: 18vw; margin-right: -20vw; font-size: .8rem }`，另有 `.sidenote.left` 靠左，窄屏用 `label.sidenote-toggle` 折叠成脚注
7. **脚注线 + kbd 键帽** — 脚注分隔线 `#636363`；`kbd` 有独立底/边色，插在正文里像论文里的键位
8. **链接不用蓝色下划线** — 默认继承正文色，hover/focus 才出现描边，visited 是深红 `hsl(0,100%,33%)`（比 Web 蓝更像印刷链接）
9. **暗色是换一套 token** — `.latex-dark` 类把底换 `hsl(0,0%,16%)`、字换 86% 白、表线换白；`.latex-dark-auto` 跟系统 `prefers-color-scheme`

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--font-family-primary` | `"Latin Modern", Georgia, …` | 学术衬线 |
| `--line-height` | `1.8` | 正文行高 |
| `--measure` | `80ch` | 行宽 |
| `--text-indent` | `1.463rem` | 段落首行缩进 |
| `--border-width-thick` | `2.27px` | booktabs 粗线 |
| `--border-width-thin` | `1.36px` | booktabs 细线 |
| `--palette-1` | `#f9fafb` | 页面底 |
| `--palette-2` | `#1b1818` | 正文墨色 |
| `--palette-3` | `#1660f3` | focus 蓝 |
| `--palette-4` | `#a80000` | visited 深红 |
| `--palette-5` | `#e8edf2` | 代码块底 |
| `--palette-6` | `#636363` | 脚注分隔线 |
| `--palette-7` | `#ddd688` | 旁注锚点高亮条 |
| `--palette-8` | `#000000` | 表格线 |

## 配色板

```
#f9fafb  #1b1818                         ← 页底 / 正文
#1660f3  #a80000  #ddd688                ← focus / visited / 旁注标
#e8edf2  #636363  #000000                ← 代码底 / 脚注线 / 表线
```

几乎无色：整套风格靠字阶、缩进、线条粗细和两端对齐建立，颜色只用来标链接状态。

## 适合

论文预印本、课程讲义、技术笔记、RFC 式长文、教程里的数学推导 —— 「要有学术味儿」的页面。不适合：营销页、卡片网格、需要强视觉冲击的界面；两端对齐在窄屏会拉出难看的字距，务必保留移动端断点。

## 来源

- **仓库**: [vincentdoerig/latex-css](https://github.com/vincentdoerig/latex-css) (3482 ⭐)
- **Demo**: [latex.vercel.app](https://latex.vercel.app)
- **License**: MIT，2020-05 建仓，当前 v1.14.0
- **技术**: 单文件 `style.css`（16KB）+ `fonts/` Latin Modern 字体；带 dark（`.latex-dark`）、auto dark、RTL、多语言断词（`lang/*.css`）扩展
