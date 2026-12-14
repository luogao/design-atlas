---
name: hackcss
source:
  url: https://github.com/egoist/hackcss
  demo: https://hackcss.egoist.dev
  type: theme-css
  author: egoist
  license: MIT
one_liner: 黑底等宽 12px 的极客框架 —— 全站只有一支粉色强调 #ff2e88，边框 #333，纯黑背景，配四套主题（hack / hack-dark / standard / solarized-dark），密度按代码编辑器而不是阅读版心来排
tags: [terminal, mono, dark, hacker, grid, markdown, single-accent, doc-site]
---

# hackcss

> **给"黑客风文档站"用的最小框架** —— 2016 年的产物，`html { font-size: 12px }`，正文 Menlo 等宽，背景纯黑，文字 `#ccc`。它不追求阅读舒适，追求"像终端/代码编辑器"的密度与质感：一行能塞更多字，标题靠字号与字重拉开层次，几乎没有留白。
> 与 tuicss / terminal-css 的差别：那两个在做字符网格与 ANSI 观感，hackcss 更像一个**能用的极客版 Bootstrap tiny** —— 有 grid、card、btn、form、menu、markdown 样式，只是所有东西都被压到 12px 黑底等宽。

## 视觉特征

1. **12px 基准 + 等宽字族** — `html{font-size:12px}`，`body` 用 Menlo/Monaco/Liberation Mono 链，`code` 字重压到 `100`
2. **纯黑底、`#ccc` 文字** — 默认主题 bg `#000`、text `#ccc`，弱化文字 `#808080`，分隔线 `#333`／较强线 `#444`
3. **唯一强调色 `#ff2e88`** — 粉色只出现在链接和 ghost 按钮上；其余全是灰阶，这是它"高级感"的全部来源
4. **四套主题** — `hack`（纯黑）、`hack-dark`（黑底但 `strong/code` 提亮到白）、`hack-standard`（浅色：`#f0f0f0` 底 `#333` 字、`hr` `#e2e2e2`）、`solarized-dark`（`#073642` 底）
5. **有组件，但都很小** — `card / btn / form-control / menu / tag / placeholder / avatarholder`，全部靠 1px `#333` 边框勾出来，无阴影无圆角
6. **自带 markdown 排版** — `markdown.css` 直接给 `.markdown` 容器一套标题/列表/表格/引用样式，适合 README 类页面
7. **网格与响应式** — `grid.css` + `responsive.css`，flex 栅格，断点很少
8. **看不上花活** — 无动画、无渐变、无圆角体系；`standard` 主题里 `blockquote` 只有一条 5px `#f0f0f0` 左边框

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--hack-font-family` | `Menlo, Monaco, …` | 等宽字族 |
| `--hack-font-size` | `12px` | html 基准字号 |
| `--hack-font-weight` | `100` | code 字重 |
| `--hack-color-bg` / `-text` | `#000000` / `#cccccc` | 默认主题 |
| `--hack-color-accent` | `#ff2e88` | 链接 / ghost 按钮 |
| `--hack-color-border` / `-strong` | `#333333` / `#444444` | 分隔线与边框 |
| `--hack-color-muted` | `#808080` | 次要文字 |
| `--hack-standard-bg` / `-text` | `#f0f0f0` / `#333333` | standard 浅色主题 |
| `--hack-solarized-bg` | `#073642` | solarized-dark 底 |

## 配色板

```
#000000  #cccccc        ← 黑底 / 正文灰
#ff2e88                 ← 唯一强调（粉）
#333333  #444444        ← 边框 / 较深边框
#f0f0f0  #333333        ← standard 浅色主题
#073642                 ← solarized-dark 底
```

## 适合

终端/极客风文档站、CLI 工具与库的 landing page、README 与变更日志页、需要"高信息密度小界面"的内部工具、黑客松演示页。
不适合：长篇中文阅读（12px 等宽 + 黑底是反阅读的）；营销页（没有视觉重音）；需要留白与呼吸感的品牌页；中文排版（等宽字体对 CJK 回退不可控）。

## 来源

- **仓库**: [egoist/hackcss](https://github.com/egoist/hackcss) · MIT · 2.7k⭐ · v0.8.1（2016 建仓，2025-08 更新）
- **Demo**: [hackcss.egoist.dev](https://hackcss.egoist.dev)
- **Token 来源**: `src/css/reset.css`（`html{font-size:12px}`、`body` 字族、`code{font-weight:100}`）、`src/css/vars.css`（`$light-grey / $dark-grey-bg / $solarized-dark-color-bg`）、`src/css/themes/dark.css`、`themes/dark-grey.css`、`themes/standard.css`、`themes/solarized-dark.css`；`#ff2e88` 来自 `color-preset` 的粉阶，用于链接与 ghost 按钮
- **主题文件**: `src/css/themes/`（4 个），按 class 切换（`.dark` / `.standard` / `.solarized-dark`）
