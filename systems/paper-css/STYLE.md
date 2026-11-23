---
name: paper-css
source:
  url: https://github.com/cognitom/paper-css
  demo: https://cognitom.github.io/paper-css/
  type: theme-css
  author: cognitom
  license: MIT
one_liner: 让浏览器里的 HTML 直接分页成 A4/A5/Letter 纸 — 用 .sheet 包一层 + body 标纸张名，打印出来就是真纸张尺寸
tags: [print, paper, a4, page-layout, minimal, document, css-only]
---

# paper-css

> **不是配色系统，是纸张系统** —— cognitom 2014 年做的：把「一页纸」抽象成 `.sheet` 容器，`body.A4` / `body.letter` 决定尺寸，屏幕上给一层灰色桌面 + 投影做预览，打印时 `@page { margin: 0 }` 直接出纸。
> 全文 1.5KB，只有尺寸和 `padding` 预设，一个颜色都没定义 —— 具体排版交给你的内容或别的框架。

## 视觉特征

1. **尺寸用 mm，不用 px** — `body.A4 .sheet { width: 210mm; height: 296mm }`，纸张感来自真实物理单位（注意它的 A4 高写的是 296mm，不是标准 297mm）
2. **五种纸张 + 横竖两向** — A3 / A4 / A5 / letter / legal，每张都有 `.landscape` 变体（`body.A4.landscape` 宽高互换）
3. **`.sheet` 强制分页** — `page-break-after: always` + `overflow: hidden`，一个 div 一页，内容溢出会被裁而不是流到下一页
4. **屏幕预览是「桌面 + 投影」** — `@media screen` 里 `body { background: #e0e0e0 }`、纸张 `background: white`、`box-shadow: 0 .5mm 2mm rgba(0,0,0,.3)`，模拟纸叠在桌上
5. **投影单位也是 mm** — `.5mm / 2mm`，打印比例下阴影才不变形
6. **四档内边距预设** — `.padding-10mm / 15mm / 20mm / 25mm`，对应常见的信封 / 公文 / 装订边距
7. **打印时反向修正宽度** — `@media print` 里再把各尺寸的 `width` 重设一遍，绕过 Chrome 对横向页面的旧 bug（代码注释指向 issue #273306）
8. **零颜色、零字体** — 全文件只有 `page.css` 这套几何规则，风格完全取决于塞进去的内容

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `--sheet-a4` | `210mm 296mm` | A4 纸张 |
| `--sheet-letter` | `216mm 279mm` | Letter |
| `--padding-presets` | `10 / 15 / 20 / 25mm` | 四档内边距 |
| `--sheet-shadow` | `0 .5mm 2mm rgba(0,0,0,.3)` | 屏幕预览投影 |
| `--sheet-gutter` | `5mm auto` | 纸张间距 |
| `--palette-1` | `#e0e0e0` | 预览桌面灰 |
| `--palette-2` | `#ffffff` | 纸张白 |

## 配色板

```
#e0e0e0  #ffffff         ← 预览桌面 / 纸张
```

没有强调色。这套系统的「视觉」是物理的：纸张比例、毫米级边距、真实的投影。

## 适合

浏览器里出 PDF 的场景 —— 简历、发票、证书、合同、报告、印刷用传单；也可以直接当「纸感网页」的骨架（套一层 `.sheet` 就得到带投影的纸页）。不适合：需要滚动阅读的网页正文（它是分页而不是流式的）、需要配色系统的项目（一个颜色都没给）。

## 来源

- **仓库**: [cognitom/paper-css](https://github.com/cognitom/paper-css) (2585 ⭐)
- **Demo**: [cognitom.github.io/paper-css](https://cognitom.github.io/paper-css/)
- **License**: MIT，2014 年建仓
- **技术**: 单文件 `paper.css`（1.5KB，+ `.min.css`）；无变量、无预处理器，纯选择器规则
