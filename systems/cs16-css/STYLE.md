---
name: cs16.css
source:
  url: https://github.com/ekmas/cs16.css
  demo: https://cs16.samke.me/
  type: theme-css
  author: ekmas
  license: MIT
one_liner: Counter-Strike 1.6 界面复刻 — 橄榄绿 #4a5942 面板、金黄 #c4b550 强调、ArialPixel 点阵字体，配 1px 双色斜切浮雕边框的整套 .cs- 控件
tags: [game, pixel, dark, bevel, olive, hud, retro, component-kit]
---

# cs16.css

> **把 1999 年的 CS 1.6 菜单整块搬进浏览器** —— ekmas 做的一套纯 CSS 控件库，单个 22.6KB 的 `cs16.css` 加一个随包的 `ArialPixel.ttf`，就还原了 CS1.6 那颗橄榄绿 + 金黄 + 硬边浮雕的界面。
> 和 98.css / XP.css 那一路「桌面 OS 复刻」是同一个工艺：不画图，全部靠 1px 边框的明暗对调 + 硬阴影做立体感。

## 视觉特征

1. **主色是军绿，不是黑** — 面板 `--bg: #4a5942`（偏灰的橄榄绿），凹槽 `--secondary-bg: #3e4637`，滚动条轨道 `#5a6a50`。整套界面是同色系的四五个绿阶，靠明度分层，不靠描边分隔
2. **强调色只有 HUD 金黄** — `--accent: #c4b550`，按下/次级用 `--secondary-accent: #958831`（同一金黄压暗一档）。全库就这一个色相在用，和军绿形成 CS 界面标志性的搭配
3. **ArialPixel 点阵字体** — `@font-face` 直接挂 `ArialPixel.ttf`，`font-family: ArialPixel, system-ui`。这是复刻像不像的关键：同样的布局换成系统字体就变成普通网页了
4. **1px 双色斜切边框 = 凸起，:active 对调 = 按下** — `.cs-btn` 的 `border-color: var(--border-light) var(--border-dark) var(--border-dark) var(--border-light)`（左上浅、右下深）；`:active` 时反成 `dark light light dark`，按下瞬间按钮「陷进去」。整个立体感就靠这一条，没有渐变、没有阴影模糊
5. **禁用态用 1px 1px 硬投影做刻入** — `color: var(--disabled-text); text-shadow: var(--disabled-text-shadow) 1px 1px`，文字往右下偏一格浅色，看起来像被压进面板
6. **按钮内边距是 4px 5px 3px** — 上下不对称（4 上 / 3 下），故意让文字视觉居中于像素网格；聚焦时整体缩 1px（`padding: 3px 4px 2px`）以免 `outline` 顶出布局
7. **关闭按钮是手绘 SVG 数据 URI** — `.cs-btn.close` 用 `width: 18px; height: 18px` 加内联 `data:image/svg+xml` 画的像素叉（一串 `M…L…` 一格一格的路径），不引外部图标
8. **组件全挂 `.cs-` 前缀，一套齐全** — `.cs-btn` / `.cs-input` / `.cs-select` / `.cs-checkbox` / `.cs-slider` / `.cs-progress-bar` / `.cs-tabs` / `.cs-dialog` / `.cs-fieldset` / `.cs-tooltip` / `.cs-hr`，够拼一个设置面板
9. **tabs 用纯 CSS radio hack** — `.cs-tabs` 里 `.radiotab` 绝对定位 + `opacity: 0`，`.label` 当可见标签（`height: 27px`、`min-width: 64px`），选中靠 `:checked` 兄弟选择器切内容
10. **滑块和滚动条都重画** — `--slider: #7f8c7f` / `--slider-bg: #1f1f1f` 给 range 控件，`--scrollbar-track: #5a6a50` 给 `::-webkit-scrollbar`，连滚动条都是军绿，保证整页没有一处「浏览器原生味」

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--bg` | `#4a5942` | 主面板军绿 |
| `--secondary-bg` | `#3e4637` | 凹槽 / 次级面板 |
| `--accent` | `#c4b550` | HUD 金黄 |
| `--secondary-accent` | `#958831` | 按下 / 次级金黄 |
| `--text` | `#dedfd6` | 主文字 |
| `--text-3` | `#a0aa95` | 三级文字 |
| `--border-light` | `#8c9284` | 边框亮面（左上） |
| `--border-dark` | `#292c21` | 边框暗面（右下） |
| `--disabled-text-shadow` | `#75806f` | 禁用硬投影 |
| `--scrollbar-track` | `#5a6a50` | 滚动条轨道 |
| `--font-family` | `ArialPixel, system-ui` | 点阵字体 |

## 配色板

```
#4a5942  #3e4637  #292c21  #5a6a50    ← 军绿四阶（面板/凹槽/暗边/滚动条）
#c4b550  #958831                       ← HUD 金黄 / 按下金黄
#dedfd6  #a0aa95                       ← 主文字 / 三级文字
```

## 适合

游戏主题站点、复古 LAN party 活动页、CS/半条命相关的工具与服务器面板、复古游戏 UI 的快速原型、要做「老游戏设置菜单」感觉的后台。
不适合：任何需要中性色或浅色的产品界面（这套配色只能整页用，局部嵌入会和周围打架）；移动端密集表单（16px ArialPixel 在手机上偏挤）；需要无障碍对比度 AA 的长文阅读（军绿底 + 米白字对比中等）。

## 来源

- **仓库**: [ekmas/cs16.css](https://github.com/ekmas/cs16.css) · MIT · 2.0k⭐
- **Demo**: [cs16.samke.me](https://cs16.samke.me/)
- **Token 来源**: `src/cs16.css` 顶部 `:root`（15 个变量，逐个核对）
- **体积**: 单文件 `css/cs16.css` 22.6KB + `ArialPixel.ttf`
