---
name: missing.css
source:
  url: https://github.com/bigskysoftware/missing
  demo: https://missing.style
  type: classless-css
  author: bigskysoftware
  license: BSD-2-Clause
one_liner: 「classless 起步 + 少量组件」那一派 — 0.2rem 近直角、1px 灰阶硬边、light-dark() 自动深浅色，配 info/ok/warn/bad 四条色道
tags: [classless, minimal, light-dark, semantic, utilities, compact, documentation]
---

# missing.css

> **htmx 团队（Big Sky Software）做的那张「缺的样式表」** —— 30KB 级、零构建、没有 class 也能好看，但要组件时有组件、要工具类时有工具类。
> README 里的定位很明确：不追 Bootstrap 的完整度，也不追 Tailwind 的灵活度，目标是「小站点、内部工具、个人项目」够用就行。和 sakura / new.css / simple.css 同属 classless 阵营，但它是唯一自带 `light-dark()` 语义色体系和一个像样的工具类子集的。

## 视觉特征

1. **`light-dark()` 写死双主题** — 所有语义色写成 `--fg: light-dark(var(--gray-12), var(--gray-0))` 这种形式，配 `color-scheme: light dark` 后浏览器自己切，没有 `@media (prefers-color-scheme)` 的重复块，也没有 JS 切换器
2. **灰阶来自 colar 色板，13 阶** — `--gray-0: #f8fafb` 到 `--gray-12: #121210`，中间 `#ebedef / #d1d6d8 / #979b9d / #666968 / #3a3a37`；底色和文字色都从同一根灰阶上取，所以整页永远是同一种灰，不会出现「三种不一样的灰」
3. **唯一强调色是一道蓝** — `--accent: light-dark(#145591, #a5d8ff)`（blue-10 / blue-2），浅色用深蓝、深色用浅蓝，保证两种模式下的对比度都够。除此之外全站无彩
4. **0.2rem 近直角** — `--border-radius: .2rem`，视觉上就是「几乎方但不扎手」；输入框、按钮、tab（`.4em`）都在这个量级
5. **1px 硬边靠变量拆四向** — `--border-width` / `--border-block-start-width` / `--border-inline-start-width` 等逐个可覆盖，想只留左边一条线就改一个变量，不用写选择器
6. **色道 colorways 是它的组件化思路** — 加 `.info` / `.ok` / `.warn` / `.bad` 到任意块上，那个块自动换上对应的底、边框和强调色（`.plain` 是中性档）。不是「alert 组件」，是给人人都有的 `<div>` 上色的方式
7. **40rem 的 prose 栏宽** — `--line-length: 40rem`，比 simple.css 的 45rem 窄，偏「文档」而不是「文章」
8. **工具有 `.flex` / `.grid` 两个真子集** — `src/flex.css` + `src/grid.css` 提供少量布局工具类，`src/utils.css` 提供 `--density` 驱动的 `--gap` 间距（紧凑/宽松只改一个变量）
9. **`--main-font` 走 Source Sans 3** — 有字体偏好但只声明栈，不打包字体文件；display 和 secondary 默认复用 main，改一处等于改全站
10. **单入口按 @import 拆模块** — `src/missing.css` 只有 13 行，串起 `core/sanitize` → `core/colors` → `main` → `components` → `aria` → `colorways` → `variables` → `layout` → `utils` → `flex` → `grid`。想砍掉某个子集，删一行 import 就行

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--fg` / `--bg` | `light-dark(#3a3a37, #f8fafb)` / `light-dark(#f8fafb, #121210)` | 文字 / 底，自动深浅 |
| `--accent` | `light-dark(#145591, #a5d8ff)` | 全站唯一强调蓝 |
| `--line-length` | `40rem` | 正文栏宽 |
| `--border-radius` | `.2rem` | 近直角 |
| `--border-width` | `1px` | 硬边基准，四向可拆 |
| `--rhythm` | `1.4rem` | 垂直节奏（保留供 calc） |
| `--gap` | `calc(--rhythm × --density)` | 密度开关 |
| `--main-font` | `'Source Sans 3', …system-ui` | 主字体栈 |
| `--mono-font` | `'M Plus Code Latin', monospace` | 等宽 |
| `--palette-1..8` | 灰阶 6 档 + 蓝 2 档 | 卡片色板 |

## 配色板

```
#f8fafb  #ebedef  #d1d6d8    ← 纸底 / 次级面 / 交互面
#979b9d  #666968  #3a3a37    ← 弱文字 / 次级面（深色） / 正文
#121210                       ← 深色模式底
#145591  #a5d8ff             ← 强调蓝（浅色） / 强调蓝（深色）
```

## 适合

小站点、内部工具、个人项目页、文档站、原型、以及「不想写 CSS 但想要一个不像默认浏览器的起点」的任何静态页。它的工具类和色道够撑一个小后台，不够撑一个产品级组件库。
不适合：大型产品设计系统（作者自己说不如 Bootstrap 全、不如 Tailwind 灵活）；需要强品牌色的营销页（就一道蓝）；要精细组件状态的复杂表单（组件集刻意做小）。

## 来源

- **仓库**: [bigskysoftware/missing](https://github.com/bigskysoftware/missing) · BSD-2-Clause · 799⭐
- **Demo**: [missing.style](https://missing.style) · 文档 [missing.style/docs](https://missing.style/docs/)
- **Token 来源**: `src/variables.css`（语义色 / 长度 / 边框全表）+ `src/core/colors.css`（colar 色阶，逐个核对 hex）
- **入口**: `src/missing.css`（13 行 @import）
