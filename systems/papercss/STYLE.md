---
name: papercss
source:
  url: https://github.com/papercss/papercss
  demo: https://getpapercss.com
  type: theme-css
  author: papercss
  license: ISC
one_liner: 手绘稿风 CSS 框架 — 20px 手写体 Neucha + 2px 歪扭描边（抖动圆角 255px/15px），按钮卡片像随手画在纸上的框
tags: [hand-drawn, sketch, paper, playful, wobbly, comic]
---

# papercss

> **「不那么正式」的框架** —— papercss 组织 2017 年起的项目，一句话定位就是 Less Formal CSS Framework：所有元素都有一条 2px 手绘感描边，圆角用不对称椭圆半径造出「笔画抖了一下」的错位。
> 骨架是 Bootstrap 式的组件集（按钮、卡片、警报、徽章、面包屑、手风琴、模态、导航、进度条、提示气泡），但皮肤换成了圆珠笔 + 便签纸。

## 视觉特征

1. **手写体正文** — 正文 `"Neucha"` 20px（`--global-font-size: 20px` 明显大于常规 16px），标题 `"Patrick Hand SC"`，两者都从 Google Fonts 里 `@import`，风格统一成「笔记本涂写」
2. **抖动圆角** — 每个角的 x 半径和 y 半径差 15 倍：`border-bottom-left-radius: 15px 255px`、`border-top-left-radius: 255px 15px`，四角拼起来就是一条手画出来的弧
3. **2px 墨色描边** — 边框一律 `border: 2px solid #41403e`，没有 1px 细线，也没有半透明；颜色和正文同色，像同一支笔画的
4. **大而软的下垂阴影** — `box-shadow: 15px 28px 25px -18px rgba(0,0,0,.2)`：偏移远、扩散大、负 spread 收紧，模拟纸张从桌面翘起
5. **卡片是「纸片」** — `.paper` 用 1px `#cdcccb` 细边 + `-1px 5px 35px -9px rgba(0,0,0,.2)` 光晕，不像 UI 面板，像压在桌上的一张纸
6. **Bootstrap 式语义色，手绘皮肤** — primary `#41403e` 墨 / secondary `#0b74d5` 蓝 / success `#86a361` 绿 / warning `#ddcd45` 黄 / danger `#a7342d` 红 / muted `#868e96` 灰，每种都有 light / dark / -light-10 / -dark-10 四档派生
7. **暗色靠换纸** — `html.dark` 把背景换成 `#41403e`、墨色换成 `#fff`，等于在牛皮纸上用白笔写
8. **渐变拼手绘下划线** — 局部用 `linear-gradient(5deg, transparent 65%, #0b74d5 80%, transparent 90%)` 这类倾斜硬边渐变，做出笔画歪斜的色块

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--font-family-primary` | `"Neucha", sans-serif` | 手写正文 |
| `--font-family-heading` | `"Patrick Hand SC", sans-serif` | 手写标题 |
| `--font-size-base` | `20px` | 比常规大一档 |
| `--border-radius-sketch` | `255px 15px 225px 15px / 15px 225px 15px 255px` | 抖动圆角 |
| `--palette-1` | `#41403e` | 墨色/描边/正文 |
| `--palette-2` | `#ffffff` | 纸底 |
| `--palette-3` | `#0b74d5` | 蓝 accent |
| `--palette-4` | `#86a361` | 绿 success |
| `--palette-5` | `#ddcd45` | 黄 warning |
| `--palette-6` | `#a7342d` | 红 danger |
| `--palette-7` | `#868e96` | 灰 muted |
| `--palette-10` | `#cdcccb` | `.paper` 卡片细边 |

## 配色板

```
#41403e  #ffffff                         ← 墨 / 纸
#0b74d5  #86a361  #ddcd45  #a7342d       ← 蓝 / 绿 / 黄 / 红
#868e96  #f5f0c6  #d8ebfd  #cdcccb       ← 灰 / 浅黄 / 浅蓝 / 卡片边
```

## 适合

教程页、玩具项目、个人小站、报错页、给小孩看的表单 —— 任何「别做得太严肃」的界面。反过来说，金融/后台/仪表盘别用：歪扭描边和 20px 手写体会让数据看起来不可信。

## 来源

- **仓库**: [papercss/papercss](https://github.com/papercss/papercss) (4198 ⭐)
- **Demo**: [getpapercss.com](https://getpapercss.com)
- **License**: ISC，2017-08 建仓，当前 v1.9.2
- **技术**: SCSS 源码（`src/_config.scss` 95 个变量）编译出 `dist/paper.css` 68KB / `paper.min.css`；运行时纯 CSS（`/build` 下的 JS 只是构建脚本）
