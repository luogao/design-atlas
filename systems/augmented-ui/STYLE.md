---
name: augmented-ui
source:
  url: https://github.com/propjockey/augmented-ui
  demo: https://augmented-ui.com/
  type: theme-css
  author: James0x57 (propjockey)
  license: BSD-2-Clause
one_liner: 赛博朋克切角面板的纯 CSS 方案 — `--aug-*` 变量驱动斜切角、4px 边框、3px 内嵌线，边框跟随 currentColor、内嵌线半透灰，所以它天生无色，霓虹由站点给
tags: [cyberpunk-ui, scifi, hud, clip-path, single-file, monochrome, panel, decorative]
---

# augmented-ui

> **把"科幻 HUD 面板"做成一个 CSS 属性** —— 你不需要 SVG、不需要 canvas：给元素加 `data-augmented-ui="tl-clip tr-clip bl-clip br-clip both"`，再调 `--aug-*` 变量，就得到一个切角、带内嵌描边、能随内容伸缩的面板。
> 它的关键设计是**故意不含颜色**：`--aug-border-bg: currentColor`、`--aug-inlay-bg: rgba(128,128,128,.5)`。所以你在任何配色方案里都能直接用它——赛博霓虹、Tron 蓝、军事绿都只是把 `color` 换掉。

## 视觉特征

1. **斜切角是核心** — `--aug-tl/-tr/-br/-bl` 控制四角切掉的边长（默认 `15px`），配合 `data-augmented-ui` 上的 `tl-clip / tr-clip …` 声明启用哪些角
2. **边框与内嵌线两层描边** — `--aug-border-all: 4px`（外框）+ `--aug-inlay-all: 3px`（缩进一格的内嵌线），这是"HUD 面板"最像的一点；两者可分别开关（`border` / `inlay`）
3. **边框跟随文字色** — `--aug-border-bg: currentColor`，改 `color` 就换边框色，不额外定义色板
4. **内嵌线是半透灰** — `--aug-inlay-bg: rgba(128,128,128,0.5)`，在深色底上自动变成"提亮一档的描边"
5. **150+ 个变量，粒度到单边**（其中 48 个有默认值） — 除四角外还有 `--aug-t/-r/-b/-l`（单边斜切）、`--aug-border-top`、`--aug-inlay-left`、`--aug-extend`（切角处内容外溢）、`--aug-all-width/height`
6. **纯 CSS 实现** — 靠 `clip-path` + 伪元素 + `@property` 组合，无 JS、无图片；`augmented-ui.min.css` 单文件即用
7. **零圆角** — 全部都是直角或 45° 斜切，没有 border-radius 的位置
8. **可组合的 mixin 变体** — 另发 `border-inlay-mixins` / `region-mixins` / `shape-mixins` 三个精简包，只取需要的形状

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--aug-tl / -tr / -br / -bl` | `15px` | 四角斜切边长 |
| `--aug-t / -r / -b / -l` | `15px` | 单边斜切 |
| `--aug-border-all` | `4px` | 外框厚度 |
| `--aug-inlay-all` | `3px` | 内嵌线厚度 |
| `--aug-border-bg` | `currentColor` | 边框色 = 文字色 |
| `--aug-inlay-bg` | `rgba(128,128,128,0.5)` | 内嵌线（半透灰） |
| `--aug-border-opacity` / `--aug-inlay-opacity` | `1` | 两层描边透明度 |
| `--aug-extend` | `initial` | 切角区内容外溢 |
| `--aug-all-width` / `-height` | `initial` | 整块尺寸锁定 |

## 配色板

```
#000000  #ffffff        ← 深底 / currentColor 描边（默认观感）
#808080                 ← 内嵌线（rgba(128,128,128,.5)）
```

> 三个值就是全部"默认配色"：库本身不定义色板，霓虹青/洋红/军绿都要自己在 `color` 上给。这正是它能塞进任何主题的原因。

## 适合

科幻/赛博朋克游戏 UI、仪表盘与监控大屏的装饰面板、HUD 式数据卡片、AI/安全类产品的"科技感"边角、需要切角面板的 demo 与 landing page。
不适合：内容型页面（切角会吃掉文字安全区）；需要圆角/柔和观感的设计；旧浏览器（依赖 `clip-path` 与 CSS 自定义属性，IE/旧 Safari 直接失效）；想要现成配色的项目（它不给颜色）。

## 来源

- **仓库**: [propjockey/augmented-ui](https://github.com/propjockey/augmented-ui) · BSD-2-Clause · 1.4k⭐ · v2.0.0（2019 建仓，2024-05 更新）
- **Demo / 文档**: [augmented-ui.com](https://augmented-ui.com/)（含 WYSIWYG 调参页 `/mixinmixer/`）
- **Token 来源**: `augmented-ui.css`（v2.0.0，259KB 含 data URI）中 48 个 `--aug-*` 默认值逐个核对：`--aug-b/tl/tr/br/bl: 15px`、`--aug-border-all: 4px`、`--aug-inlay-all: 3px`、`--aug-border-bg: currentColor`、`--aug-inlay-bg: rgba(128,128,128,0.5)`
- **变体包**: `aug-core.min.css`、`border-inlay-mixins.min.css`、`region-mixins.min.css`、`shape-mixins.min.css`
