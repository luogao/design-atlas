---
name: Ambient CSS
source:
  url: https://github.com/kikkupico/ambientcss
  demo: https://ambientcss.com
  type: theme-css
  author: kikkupico
  license: MIT
one_liner: 用物理光场代替 shadow-sm/md/lg —— 定一个光源方向与强度，所有投影、倒角高光、曲面渐变按同一盏灯推导，Blender 光线追踪当标尺校准
tags: [skeuomorphism, lighting, physics, shadows, material, hardware, bevelled, depth, css-vars, hardware-ui]
---

# Ambient CSS

> **把「阴影」从装饰值升级成物理量** —— 传统 shadow-sm / shadow-md 之间没有共同场景，Ambient CSS 要求你只描述光：方向 `--amb-light-x/y`、主光/补光强度、光色、悬浮高度，之后每个元素的 5 层 `box-shadow`（投影 / 圆角高光 / 圆角暗边 / 斜切高光 / 斜切暗边）都从这一盏灯算出来。改容器上的光向量，**所有子元素同时跟着变**。
> 标尺不是审美手感：仓库里带 Blender 场景 `ambient3d/`，是把同一块面板先光线追踪、再用 DOM 复现的双联对比（hero gif 左右各一半）。

## 视觉特征

1. **光源是一个场景变量，不是每个元素的参数** — `.amb-light-tl/tr/bl/br/top/bottom/left/right` 八个预设，或直接写 `--amb-light-x/-y`（-1…1 的向量）、`--amb-key-light-intensity`（主光 0.9）、`--amb-fill-light-intensity`（补光 0.7）、`--amb-light-hue`（默认 234 冷调光）＋ `--amb-light-saturation`（15%）；这些属性写在任意祖先上、自动继承
2. **材质五件事拆开组合** — 结构 `.ambient` → 面 `.amb-surface/-concave/-convex` → 边 `.amb-chamfer/-chamfer-2/-fillet/-fillet-2/-groove` → 质感 `.amb-mat-matte/-shiny/-glass/-brushed/-brushed-round/-blasted` → 深度 `.amb-elevation-0…3` ＋ `.amb-thickness-0…2`
3. **表面是「albedo × 光」，不是固定颜色** — `--amb-albedo` 接任何 CSS 颜色（默认 srgb-linear 0.82，约 `#e8e8e8`），暗处自然变暗、吃灯光色偏；`--amb-shade` 是同材质倍率（0.07 深井 … 1.16 亮盖），替代了早先五个写死明度的 `.amb-surface-*` 类
4. **倒角真的算了宽度** — `--amb-chamfer-width/-fillet-width` 与 `--amb-thickness` 取 min/max 耦合，板厚 1/2 决定斜切在投影里占多少；`--amb-elevation` 每级给 6.8px 投影位移
5. **拉丝金属/喷砂是微起伏而不是渐变** — `.amb-mat-brushed`（横向纹）、`.amb-mat-brushed-round`（旋压纹，给旋钮盖用，conic 渐变）、`.amb-mat-blasted`（喷砂）；三者把原始高度场与反相高度场错位，只有错位量跟光走，所以颗粒不滑动、光在颗粒上方扫过；振幅 `--amb-grain-amount`
6. **玻璃与光泽各一根 specular 轴** — `--amb-mat-specular: 0…1` ＋ `--amb-mat-roughness: 1` ＋ `--amb-mat-opacity: 1`，`.amb-mat-shiny` 在宿主背景上画各向异性高光，`.amb-mat-glass` 挂磨砂层
7. **自发光指示灯** — `.amb-emit-red #ef4444 / -green #4ade80 / -amber #f59e0b / -cyan #22d3d3 / -blue #3b82f6 / -white` 配 `.amb-glow` 光晕（用发光替代投影）
8. **出厂烘焙预设六种灯位** — `apps/demo/public/baked/{desk,golden,overcast,overhead,studio,sun}.css`，每套 light/dark 各一份，编成无变量的静态 `.ambk-*` 类（surface / card / panel / button / key / well / knob / dish / glass / metal / rubber / led）——不想维护变量链就直接用 baked
9. **纯 CSS，无 JS** — 全靠 `@property --amb-elevation` ＋ 自定义属性嵌套与 `color-mix(in oklab …)` / `hsl(from …)` 相对色语法；现代浏览器（Safari 18 / Chrome 123+）才跑得出完整效果
10. **自带 React 组件包与设计刻度** — `@ambientcss/components`（AmbientProvider / Button / Knob / Panel），间距按 12 / 20 / 32 mm 三档，面板边距也吃同一套刻度

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--amb-light-x` / `--amb-light-y` | `-1` / `-1` | 光向量（默认左上） |
| `--amb-key-light-intensity` / `--amb-fill-light-intensity` | `0.9` / `0.7` | 主光 / 补光 |
| `--amb-light-hue` / `--amb-light-saturation` | `234` / `15%` | 光色 |
| `--amb-albedo` | `color(srgb-linear 0.82 0.82 0.82)` | 面材反射率（≈ `#e8e8e8`） |
| `--amb-shade` | `1` | 同材质明暗倍率（0.07 … 1.16） |
| `--amb-lume-hue` | `17` | 暖辉光色相（弱光时浮出） |
| `--amb-chamfer` / `--amb-fillet` | `0` / `0` | 斜切 / 圆角倒角开关 |
| `--amb-chamfer-width` / `--amb-fillet-width` | `1` / `1` | 倒角宽度（被 `--amb-thickness` 夹住） |
| `--amb-thickness` / `--amb-elevation` | `0` / `0` | 板厚 0-2 / 悬浮 0-3 |
| `--amb-mat-specular` / `--amb-mat-roughness` / `--amb-mat-opacity` | `0` / `1` / `1` | 材质光学三轴 |
| `--amb-grain-amount` / `--amb-curve-scale` | `1` / `1` | 颗粒振幅 / 曲面深度 |
| `.amb-emit-*` | `#ef4444` `#4ade80` `#f59e0b` `#22d3d3` `#3b82f6` `#ffffff` | 六色指示灯 |

## 配色板

```
#e8e8e8  #111111        ← 默认面（srgb-linear 0.82） / 深色场景底
#ef4444  #f59e0b        ← 指示灯 红 / 琥珀
#4ade80  #22d3d3        ← 指示灯 绿 / 青
#3b82f6  #ffffff        ← 指示灯 蓝 / 白
```

> 框架本身没有品牌色：颜色由 `--amb-albedo` + 灯光 hue 现算，这六支是唯一写死的高饱和值。
> 圆角档位 `4 / 8 / 12 / 16 / 9999px`（`.amb-rounded/-md/-lg/-xl/-full`）。

## 适合

需要「手感」的实体感界面：硬件控制面板 / 音频设备皮肤、车载与工业 HMI、智能家居中控、拟物化的音乐播放器与仪表盘、把 3D 渲染质感搬到 DOM 的产品 landing。
不适合：扁平极简的后台管理、要求 IE / 老 Chromium 支持的站点、低端机（每个元素 5 层 shadow + `@property` 动画，代价不小）。

## 来源

- **仓库**: [kikkupico/ambientcss](https://github.com/kikkupico/ambientcss) · MIT · 610⭐ · 2026-12 仍在推
- **Demo**: [ambientcss.com](https://ambientcss.com) · 文档 [kikkupico.github.io/ambientcss](https://kikkupico.github.io/ambientcss/)
- **主文件**: `packages/ambient-css/src/ambient.css`（1636 行）——`:root` 灯光/材质变量在第 32–89 行，光源预设 1583–1590 行，指示灯 1596–1601 行，`.ambient` 289 行、`.amb-surface` 451 行、`.amb-elevation-*` 273–276 行、`.amb-thickness-*` 265–267 行
- **校验来源**: `ambient3d/`（Blender 光线追踪参考模型，README 的 hero 双联对比即由 `tools/hero-gif` 生成）
