---
name: DoodleCSS
source:
  url: https://github.com/chr15m/DoodleCSS
  demo: https://chr15m.github.io/DoodleCSS
  type: theme-css
  author: Chris McCormick (chr15m)
  license: MIT
one_liner: 3.8KB 的手绘风主题 — 所有边框换成 border-image 引用的手绘 SVG（框/按钮/分割线/引用块四张），暖米纸 #fdf7f1 + 墨 #3c3c3c + Short Stack 手写体，挂一个 `.doodle` 类就整页变手账
tags: [hand-drawn, sketch, wobbly, paper, comic, playful, css-only, single-file]
---

# DoodleCSS

> **"手绘"不是滤镜，是四张 SVG 边框图** —— 全部效果来自 `border-image: url(border.svg) 10 10 10 10 stretch stretch` 这样的切片引用：容器用 `border.svg`，按钮和输入框用 `button.svg`，分割线用 `hr.svg`，引用块左侧用 `bq.svg`，下拉箭头用 `caret.svg`。
> 一个 `<link>` + `<body class="doodle">` 就整页切换，CSS 只有 3.8KB。它不模拟"手绘字体"，而是让**边框本身抖**，这才是它像草稿纸的原因。

## 视觉特征

1. **边框全是 SVG 切片** — `border-image` + `stretch stretch`，线宽在 SVG 里画得不匀，缩放后仍保留"笔抖"的观感
2. **暖米纸底** — `background-color: #fdf7f1`，正文墨 `#3c3c3c`，标题更黑 `#1c1c1c`，表格线 `#bbb`
3. **三档线宽** — 容器框 10px、按钮/输入 3px、`hr` 与表格底边 `0 3 6 3`，不同元素的"笔压"不同
4. **只给按钮 3px 圆角** — 整个主题里唯一的圆角，其余全是手绘直线
5. **字体要自己引** — 推荐 Short Stack（Google Fonts），库不打包字体；不引则退化成系统 cursive
6. **`.doodle-border` 可单点使用** — 任意元素加这个类就套一个手绘框，不必整页切换
7. **自带 SVG 素材包** — `doodles.svg` 里还有一批手绘矢量可另取
8. **零 JS、零构建** — 单文件 CSS + 内联 SVG data，`npm install doodle.css` 也能用

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--doodle-bg` | `#fdf7f1` | 暖米纸底 |
| `--doodle-ink` / `-strong` | `#3c3c3c` / `#1c1c1c` | 正文 / 标题墨色 |
| `--doodle-rule` | `#bbbbbb` | 表格分隔线 |
| `--doodle-border-width` | `10px` | 容器框切片（`border.svg`） |
| `--doodle-control-width` | `3px` | 按钮/输入框切片（`button.svg`） |
| `--doodle-rule-width` | `3px` | `hr` / 表格（`hr.svg` 0 3 6 3） |
| `--doodle-font-family` | `"Short Stack", cursive` | 手写体（需自行引入） |
| `--doodle-radius` | `3px` | 按钮圆角（唯一圆角） |

## 配色板

```
#fdf7f1                 ← 暖米纸
#3c3c3c  #1c1c1c        ← 正文墨 / 标题墨
#bbbbbb                 ← 分隔线
```

## 适合

手账/便签/儿童风页面、教学材料与讲义、个人主页与"草稿感"作品集、原型图与线框演示、儿童产品或创意工具的界面。
不适合：正式商务与金融类页面（手绘线降低可信度）；高密度数据表（抖动的边框在密排里变噪音）；要求像素级对齐的设计系统；中文长文（Short Stack 无中文字形，中文会掉回系统字体，手绘感断裂）。

## 来源

- **仓库**: [chr15m/DoodleCSS](https://github.com/chr15m/DoodleCSS) · MIT · 1.2k⭐ · 2021 建仓，2026-04 更新
- **Demo**: [chr15m.github.io/DoodleCSS](https://chr15m.github.io/DoodleCSS)（全部 HTML 元素样例）
- **Token 来源**: `doodle.css`（3.8KB，逐条核对）：`background-color:#FDF7F1`、`color:#3c3c3c`、标题 `#1c1c1c`、`border-image:url(border.svg) 10 10 10 10`、`button.svg 3 3 3 3`、`hr.svg 0 3 6 3`、`bq.svg`、`caret.svg`、`border-radius:3px`
- **素材**: `doodles.svg`（额外手绘矢量）、`screenshot.png`
