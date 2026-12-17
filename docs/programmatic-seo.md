# Programmatic SEO（pSEO）静态页面生成

本目录配套脚本把 `manifest.json` + `systems/{id}/(STYLE.md, tokens.css, preview.png)` 预渲染成爬虫可直接索引的静态 HTML。所有脚本都是**零框架依赖的纯 Node ESM**（Node 18+，需 `fetch` 与 `node:` 内置模块）。

## 快速命令

```bash
npm run build                                   # 标准构建入口：生成全部 pSEO 页面、sitemap.xml、robots.txt
npm run build:seo                               # 同上（兼容别名）
node scripts/verify-seo-pages.mjs               # 自动化验收（等价于 npm run verify:seo）
node scripts/notify-indexnow.mjs --dry-run      # 查看 IndexNow 提交计划，不发网络请求
INDEXNOW_KEY=<key> node scripts/notify-indexnow.mjs --submit   # 显式 --submit 才真实推送
```

- `npm run test:seo` = 构建 + 验收。
- 构建是确定性的：同一份数据连续运行两次，产物字节完全一致（`manifest.updated` 缺失时使用固定回退日期 `2026-01-01`，排序使用 ASCII 字典序而非 `localeCompare`）。
- 所有外部链接（`demoUrl`、`repo` 及站外链接）都经过 `safeHttpUrl()` 校验，仅放行绝对 `https:` / `http:` URL，`javascript:` / `data:` / 相对非法协议会被丢弃；写入磁盘的 `id` / `slug` 路径段经过正则校验并确认落在仓库根目录内。
- Umami 的 `UMAMI_SCRIPT_URL` 强制要求为 `https:` URL，否则不注入脚本。

## 生成路由与产物

由于 `wrangler.jsonc` 使用 `assets.directory = "."`（仓库根目录即 Cloudflare 静态资产根），脚本把产物写在仓库根目录下，URL 即文件路径：

| 路由 | 数量 | 内容 |
|------|------|------|
| `/styles/{id}/` | 109（manifest 全部系统） | 独立 title / description / canonical / OG / Twitter、`SoftwareSourceCode` + `FAQPage` + `BreadcrumbList` JSON-LD、色板、`tokens.css` 一键复制、Do/Don't、1 行安装命令（Claude Code / Codex / Cursor）、4 个相关风格、FAQ、页脚 `gaogao.dev`、Pro 套件入口 |
| `/categories/{category}/` | 8 | 对比表、卡片网格、选型建议、热门对比、情绪筛选 |
| `/moods/{mood}/` | 9 | 对比表、卡片网格、选型建议 |
| `/compare/{a}-vs-{b}/` | 48（40–60 区间） | 并排对比字体、色板、视觉特征、Token 数量、适用场景、共同点/差异与选型建议 |
| `/for/{agent}/` | 4（`claude-code`、`codex`、`cursor`、`tailwind`） | AI 通用 UI 痛点、3 步安装 Skill、精选风格入口、FAQ、`https://gaogao.dev/store` Pro 套件 CTA |
| `/seo/seo.css` | 1 | 所有生成页共享的自托管暗色样式 |
| `/sitemap.xml` | 179 条 URL | 1 个公共首页 `https://design-atlas.com/gallery/` + 178 个生成页，规范域名 `https://design-atlas.com` |
| `/robots.txt` | 1 | 允许抓取，声明 sitemap，排除源码/采集脚本目录 |

> **首页规范 URL 为 `/gallery/`**：根目录 `index.html` 是 `0; url=gallery/` 重定向页，因此 `gallery/index.html` 声明自引用 canonical `https://design-atlas.com/gallery/`；sitemap 首页条目、生成页导航品牌链接/面包屑“首页”以及 JSON-LD `isPartOf.url` 全部统一指向 `https://design-atlas.com/gallery/`（站内相对链接为 `/gallery/`），避免 GSC 对 `/` 的“重定向页面被索引”告警。

### 产物不进 Git

生成路径已在 `.gitignore` 中列出，**PR 只包含脚本、测试、文档与配置**，避免几百个生成 HTML 污染 diff。发布前必须运行 `npm run build`，让产物在部署目录中就位。

### Cloudflare Workers Assets 忽略清单（`.assetsignore`）

`wrangler.jsonc` 以仓库根目录（`.`）作为静态资产目录。仓库根目录新增 `.assetsignore`，上传资产时排除所有非站点目录/文件：`.git/`、`node_modules/`、`.wrangler/`、`.agents/`、`.claude/`、`.cursor/`、`scripts/`、`collector/`、`server/`、`_templates/`、`_vendor/`、`docs/`、`tmp/`、`v2ex-promo/`、`package.json`、`package-lock.json`、`wrangler.jsonc`、`.gitignore`、`.assetsignore`、`README.md`、`categories.md`、`sources.md`、`manifest.schema.json`、`.DS_Store`。站点实际需要的 `index.html`、`gallery/`、`systems/`、`palettes/`、`manifest.json`、`palettes_manifest.json` 以及生成的 `styles/`、`categories/`、`moods/`、`compare/`、`for/`、`seo/`、`sitemap.xml`、`robots.txt` 均保留上传。

### 数据解析注意点

- 使用 manifest 中的 `style_md` / `tokens` / `preview` 路径，而不是拼 `systems/{id}/...`：例如 `ext-nes-css` 的文件实际位于 `systems/nes-css/`。
- STYLE.md 存在多种章节格式：`## Do / Don't`（53 个）、`## ✅ 应该做的` / `## ❌ 不应该做的`、`## 视觉特征`、`## 设计哲学`、`## 设计 Token` 等；没有 Do/Don't 的旧条目会按 tokens 与适用场景自动整理，并在页面注明。
- 少数 `tokens.css` 无可提取变量（如 NES.css 使用内联类名），页面会保留原始文件并给出说明。

## 确定性规则

- **相关风格**：优先同分类，按标签 Jaccard 相似度 → 内容完整度 → id 字典序排序取 4 个；分类内不足 4 个时用全库最高相似度补齐（例如 `art` 分类）。
- **对比页选对**：
  1. 每个分类内按内容完整度（STYLE.md 长度、tokens 长度、特征条数、Do/Don't 条数、色板大小、字段完整度）排序，取前 8 个系统生成有序两两组合（`a.id < b.id` 字典序）；
  2. 组合分数 = 双方完整度之和 − 排名位置惩罚 + 标签 Jaccard × 12；
  3. 每个分类至少 3 页，剩余 24 个名额按分类系统数比例（最大余数法）分配，再按分数取每类前 N；不足 48 时用全局高分补足；
  4. 目标固定 48 页，构建脚本会硬性断言落在 40–60 区间且 slug 不冲突。
- **情绪分类**：9 个 mood 的关键词表 + 标签加权打分；STYLE.md 无 frontmatter 标签且 manifest 仅有 `warm`/`duotone` 这类泛化自动标签的系统，不把这两个标签当作情绪依据。每个 mood 取分数 ≥ 5 的前 18 个系统（不足 4 个时退回前 8 个）。

## Umami 埋点

仅当以下两个环境变量**同时存在且非空**时，才会在每个生成页 `<head>` 注入一条自托管 Umami 脚本；否则不输出任何 Umami 或空 `<script src="">` 标签。`UMAMI_SCRIPT_URL` 会经 `new URL()` 校验，**仅允许 `https:`**，非法值会被忽略并打印警告：

```bash
UMAMI_SCRIPT_URL=https://umami.example/script.js \
UMAMI_WEBSITE_ID=<website-id> \
npm run build
```

**与现有 `gallery/index.html` 保持一致**：`gallery/index.html` 目前直接写死了自托管 Umami（`https://umami.deeplife.chat/script.js`）与其 website id。为避免在 pSEO 脚本里写死私有 ID，构建脚本继续采用 env 驱动；如需全站统计一致，在 Cloudflare 构建环境变量中设置：

```bash
UMAMI_SCRIPT_URL=https://umami.deeplife.chat/script.js
UMAMI_WEBSITE_ID=<与 gallery/index.html 相同的 website id>
```

（`UMAMI_WEBSITE_ID` 可从 `gallery/index.html` 的 `data-website-id` 复制，不要提交到仓库或脚本中。）

## IndexNow

- **显式门禁**：不加 `--submit` 或不加 `--dry-run` 直接运行会报错退出（防止误提交）；`--dry-run` 与 `--submit` 互斥。
- `--dry-run`：读取 `sitemap.xml`，打印 endpoint、host、URL 数、首尾 URL、key 是否设置；不发起任何网络请求，同时校验 URL 列表与 `keyLocation` 是否合法且属于声明的 host。
- `--submit`：仅在显式传入 `--submit` 且 `INDEXNOW_KEY` 非空时发起真实请求；未设置 key 时报错退出。
- `--sitemap`：必须提供路径参数，缺失时报错退出。
- 提交前校验所有 `urlList` 条目以及 `keyLocation` 都必须与声明的 `host` 一致（`new URL()` 解析置于 `try/catch` 中），否则报错退出。
- 真实推送前需把 key 文件发布到 `https://design-atlas.com/<INDEXNOW_KEY>.txt`（或通过 `INDEXNOW_KEY_LOCATION` 指定同 host 的绝对 URL）。`INDEXNOW_HOST` 默认取 sitemap 第一条 URL 的 host（`design-atlas.com`）。

## 与周一 `auto-collect.py` 流水线衔接

由于生成页被 gitignore，**部署环节必须执行构建**。两种接入方式（选一或同时使用）：

1. **Cloudflare 构建命令（推荐）**：在 Cloudflare Pages / Workers Builds 项目设置里把 Build command 设为：

   ```bash
   npm run build
   ```

   脚本零外部依赖，无需 `npm install` 即可运行；随后部署仓库根目录（`assets.directory = "."`）时会结合 `.assetsignore` 排除源码/脚本/`.git` 等目录，只发布站点资产与生成的 pSEO 页面。`npm run build:seo` 保留为同义别名。

2. **周一 `collector/auto-collect.py` 的 1 行接入**：在 `collector/auto-collect.py` 的 `if ingested > 0:` 之前（或 ingestion 循环结束之后）加一行，刷新本地生成物（因为产物已 gitignore，不会污染 commit；若你的部署在本地执行，可把 `npm run build` 和部署命令写在一起）：

   ```python
   subprocess.run(['npm', 'run', 'build'], cwd=str(BASE_DIR), check=True)
   ```

   若希望周一推送后由本地直接完成部署，可把该行替换为：

   ```python
   subprocess.run(['bash', '-lc', 'npm run build && npx wrangler deploy'], cwd=str(BASE_DIR), check=True)
   ```

   注意：本 PR 未修改 `auto-collect.py`，也未改动生产 Cloudflare 部署配置，以上由仓库维护者在设置/脚本中启用。

## 回滚

- 代码层：revert/close 本 PR 即可；`index.html`、`systems/`、`manifest.json`、`wrangler.jsonc` 未改动，`gallery/index.html` 仅新增一行 `<link rel="canonical" href="https://design-atlas.com/gallery/">`。
- 产物层：生成物全部位于 gitignore 列表中的独立路径，删除即可彻底移除：

  ```bash
  rm -rf styles categories moods compare for seo sitemap.xml robots.txt
  ```

- 本地生成后可随时重跑 `npm run build` 完整重建；重新部署旧提交后这些静态路径自然消失。

## 备注：未做线上浏览器实测

本次验收为脚本级构建 + HTML/JSON-LD/内链/sitemap 断言，并检查了生成 HTML 文本；未在真实线上浏览器或移动端截图验证最终视觉与复制按钮交互，建议上线前在本地 `python3 -m http.server` 或预发环境抽查 `/styles/`、`/categories/`、`/moods/`、`/compare/`、`/for/` 各一页。
