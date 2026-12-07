---
name: han.css
source:
  url: https://github.com/hanzipro/han.css
  demo: https://hanzipro.github.io/han.css/
  type: typography-css
  author: ethantw (hanzipro)
  license: MIT
one_liner: 「漢字標準格式」— 按 CLReq/CNS 规格做中文排版的老派重型框架：标点挤压、行尾点号悬挂、注音 ruby、行间注、直排、章节计数器全在 CSS + JS 层实现，行高 1.3 / 正文 1.7 / 段首缩进 2em，零配色
tags: [cjk, typography, traditional-chinese, punctuation, ruby, vertical, book, justified]
---

# han.css 漢字標準格式

> **2011 年就开始做、到现在还没人超越的中文排版框架** —— 那时 CSS 还没有 `text-spacing`，汉字的标点挤压、行尾悬挂、注音排列都得靠自定义元素 `h-*` 加一段 JS 去补。han.css 就是这套补丁的集大成者。
> 它跟 heti（赫蹏）是同一问题的两个年代解法：heti 是 2020 年用现代 CSS + 一个附加脚本重做的简体版；han.css 是繁体/简中/日文三语都管、带完整 SASS API 与直排支持的原始版本。

## 视觉特征

1. **标点挤压（`h-jiya`）** — `inline/_jiya.sass` 把全角标点两侧的半格空隙压掉，汉字之间的"洞"立刻收窄；这是中文排版和西文排版最大的观感差异，普通框架一律不管
2. **行尾点号悬挂** — `inline/_hanging.sass` 让句号、逗号悬在版心外沿，保持右边界视觉齐；默认 `$han-hanging-hans: true`、`$han-hanging-hant: false`（繁体要手动开）
3. **中西文混排间隙（`h-hws`）** — 汉字与拉丁字母/数字之间的自动留白，v3.3.0 起"依语言决定是否显示"，不用手工加空格
4. **注音与小字号 ruby** — `<ruby class="zhuyin">` 注音缩小到 `0.4em`（`$han-zhuyin-size`），配 Biaodian Pro 系列字体解决「ㄅㄆㄇ」和调号的定位
5. **行间注（interlinear annotation）** — 双行小字夹注，古籍注释本的排法；靠 `h-annotation` 类元素 + 负 margin 把两行注文塞进一行正文的高度里
6. **直排真的能用** — `writing-mode: vertical-rl` 下，标点方向、引号形态、悬挂方向全都跟着换，不是"竖起来就完事"
7. **强调号按语种分置** — 中文 `filled circle` 置于字下（`under`），日文 `sesame` 置于字上（`over`）；`$han-text-emphasis-color: inherit`，强调号跟随文字色
8. **两套参数决定版面** — `$han-line-height: 1.3`（全局）与 `$han-article-line-height: 1.7`（正文），`$han-indent: 2em`（移动端降到 `1em`，断点 `480px`），正文默认两端对齐
9. **locale 三套** — 繁中走 CNS 标点、简中走 GB 标点、日文走自身规则；`$han-default-variant: hant | hans` 一行切语种，字形集（`default / CNS / GB`）另算一层
10. **零颜色 + 24 个 SASS 模块 + 15 个 JS 模块** — 全库不定义配色（除仿宋缺字时 `i/var` 的 `3px double` 灰线），它只管字形、字距、标点和版心；同时发布 Stylus 构建（v3.3.0 起正式用 Stylus 出 `han.css`）

## 关键 Token

| Token | 值 | 说明 |
|-------|-----|------|
| `$han-line-height` | `1.3` | html 全局行高 |
| `$han-article-line-height` | `1.7` | 正文行高 |
| `$han-indent` / `-md` | `2em` / `1em` | 段首缩进（`480px` 以下减半） |
| `$han-text-emphasis-mark` | `circle`（ja: `sesame`） | 强调号形状 |
| `$han-text-emphasis-posi` | `under`（ja: `over`） | 强调号位置 |
| `$han-zhuyin-size` | `0.4em` | 注音字号 |
| `$han-biaodian-hant` / `-hans` | `CNS` / `GB` | 标点集 |
| `$han-hanging-hant` / `-hans` | `false` / `true` | 点号悬挂开关 |
| `$han-sans` / `serif` / `mono` | `'Helvetica Neue'…` / `Georgia…` / `Menlo…` | 西文通用字族 |
| `$han-mobile-device-width` | `480px` | 移动断点 |

## 配色板

```
#ffffff  #000000        ← 纸 / 墨（框架不含颜色）
#d3d3d3                 ← 仿宋缺字时 i/var 的 3px 双线
#ffff00                 ← <mark> 高亮底（文档默认，非框架变量）
```

> 这套框架是"排版层"，配色留给站点。卡片上这三格是纸/墨/线的中性占位。

## 适合

繁体中文长文与出版级页面：古籍整理、诗词、注音教材、行间注译本、需要直排的页面、想要"字距与标点像纸书"的中文站点。也适合当中文排版的规格参考 —— 想看 CLReq 里的某条规则怎么落成 CSS，来翻它的 24 个 sass 模块。
不适合：需要现成配色/组件的营销页；只做简体、且能接受现代化方案的站点（用 heti 更轻，没有 JS 层）；要求"零 JS"的项目（标点挤压和装饰线修正在部分场景依赖 `han.js`）。

## 来源

- **仓库**: [hanzipro/han.css](https://github.com/hanzipro/han.css)（原 `ethantw/Han`）· MIT · 2.5k⭐ · v3.3.0（2016-03-19）
- **Demo**: [hanzipro.github.io/han.css](https://hanzipro.github.io/han.css/)（测试页索引，`demo/test.html` 是繁体正文样例）
- **文档**: [css.hanzi.co](http://css.hanzi.co/)（SASS API 手册）
- **Token 来源**: `src/sass/var/_default.sass`（155 行变量表，逐个核对）＋ `demo/han.css` 编译产物
- **模块分布**: `src/sass/inline/`（em / hws / jiya / hanging / subst）、`section/`（well-knit / counter）、`locale/`、`typography/`
