#!/usr/bin/env node
/**
 * Design Atlas — Programmatic SEO static page generator
 * ------------------------------------------------------
 * Zero-dependency Node ESM script.
 *
 * Reads manifest.json + systems/{id}/STYLE.md + tokens.css + preview.png and
 * writes crawlable static HTML to the repository root (which is the Cloudflare
 * assets directory, see wrangler.jsonc):
 *
 *   /styles/{id}/index.html          (every system in manifest.json)
 *   /categories/{category}/index.html (8 categories)
 *   /moods/{mood}/index.html          (9 mood dimensions)
 *   /compare/{a}-vs-{b}/index.html    (40-60 high-value same-category pairs)
 *   /for/{agent}/index.html           (claude-code, codex, cursor, tailwind)
 *   /seo/seo.css                      (shared stylesheet)
 *   /sitemap.xml, /robots.txt
 *
 * The public homepage is /gallery/ (the root index.html is a redirect page), so
 * sitemap, breadcrumbs, nav "home" links and JSON-LD isPartOf all point at
 * https://design-atlas.com/gallery/.
 *
 * Generated paths are git-ignored; run `npm run build` before deploy.
 * Umami analytics is injected ONLY when both UMAMI_SCRIPT_URL (https only) and
 * UMAMI_WEBSITE_ID environment variables are set.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SITE = 'https://design-atlas.com';
const HOME_PATH = '/gallery/';
const AUTHOR_SITE = 'https://gaogao.dev';
const STORE_URL = 'https://gaogao.dev/store';
const GITHUB_REPO = 'https://github.com/luogao/design-atlas';
// Deterministic fallback when manifest.json has no `updated` field.
const FALLBACK_LASTMOD = '2026-01-01';

const COMPARE_TARGET = 48; // deterministic target, kept inside the 40–60 band
const MIN_COMPARE_PAGES = 40;
const MAX_COMPARE_PAGES = 60;

const OWNED_OUTPUTS = [
  'styles',
  'categories',
  'moods',
  'compare',
  'for',
  'seo',
  'sitemap.xml',
  'robots.txt',
];

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));

// URL-scheme allowlist for every external/data URL that reaches HTML or JSON-LD.
// Only absolute http(s) URLs are returned; javascript:, data:, file:, relative
// strings and malformed input all collapse to ''.
function safeHttpUrl(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

const AUTHOR_SITE_SAFE = safeHttpUrl(AUTHOR_SITE);
const STORE_URL_SAFE = safeHttpUrl(STORE_URL);
const GITHUB_REPO_SAFE = safeHttpUrl(GITHUB_REPO);

// Code-unit (ASCII) ordering, independent of locale so builds are byte-stable
// across machines/Node builds.
function cmpStr(a, b) {
  const sa = String(a ?? '');
  const sb = String(b ?? '');
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

// IDs / slugs that become directory names on disk must be strict lowercase
// ASCII tokens: no dots, no slashes, no path traversal.
function assertSafeSlug(value, label) {
  const s = String(value ?? '');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) {
    throw new Error(`Unsafe ${label}: ${JSON.stringify(s)}`);
  }
  return s;
}

function resolveInsideRoot(relPath, label) {
  const full = path.resolve(ROOT, relPath);
  const rel = path.relative(ROOT, full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path escapes repository root for ${label}: ${JSON.stringify(relPath)}`);
  }
  return full;
}

// "艺术风格" already ends with 风格 — avoid "艺术风格设计风格".
function cnStyleLabel(cat) {
  const cn = String(cat?.name_cn || cat?.name || '').trim();
  return /风格$/.test(cn) ? cn : `${cn}风格`;
}

function stripMd(input) {
  return String(input ?? '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max = 150) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

function posixPath(p) {
  return String(p).split(path.sep).join('/');
}

function relUrl(rootRelativePath) {
  return `/${posixPath(rootRelativePath).replace(/^\/+/, '')}`;
}

function absUrl(pathname) {
  return `${SITE}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

function titleCaseTag(tag) {
  return String(tag ?? '').replace(/[-_]/g, ' ');
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while (true) {
    const found = haystack.indexOf(needle, idx);
    if (found === -1) break;
    count += 1;
    idx = found + needle.length;
    if (count >= 3) break;
  }
  return count;
}

function jaccard(aSet, bSet) {
  if (!aSet.size || !bSet.size) return 0;
  let inter = 0;
  for (const v of aSet) if (bSet.has(v)) inter += 1;
  const union = aSet.size + bSet.size - inter;
  return union ? inter / union : 0;
}

function slugifyId(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function jsonLdScript(obj) {
  const payload = JSON.stringify(obj).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${payload}</script>`;
}

// ---------------------------------------------------------------------------
// Data loading & parsing
// ---------------------------------------------------------------------------

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const rawSystems = manifest.systems || [];
const rawCategories = manifest.categories || [];
for (const c of rawCategories) assertSafeSlug(c.id, 'manifest category id');
const categoryById = new Map(rawCategories.map((c) => [c.id, c]));
const BUILD_LASTMOD =
  typeof manifest.updated === 'string' && /^\d{4}-\d{2}-\d{2}/.test(manifest.updated)
    ? manifest.updated
    : FALLBACK_LASTMOD;

// 9 mood dimensions (from manifest.tag_dimensions.mood with a stable fallback).
const MOOD_DEFS = [
  {
    id: 'minimal',
    name_cn: '极简',
    name_en: 'Minimal',
    description:
      '少即是多：克制的排版、充足留白与中性色，适合文档、工具与编辑类界面。',
    advice:
      '当界面以信息传达为主、希望降低视觉噪音时选极简。优先看 classless / 单文件样式库与瑞士网格类风格；如果是产品后台，可再叠加一个功能性强调色。',
    keywords: [
      'minimal', 'minimalist', 'clean', 'classless', 'simple', 'zen', 'swiss',
      'monochrome', 'flat', 'unstyled', 'neutral', '极简', '简洁', '克制', '留白',
      '少即是多', '无装饰', '朴素',
    ],
  },
  {
    id: 'bold',
    name_cn: '大胆',
    name_en: 'Bold',
    description:
      '高对比、粗边框与高饱和色块，让界面第一眼就被记住，适合落地页、活动与品牌表达。',
    advice:
      '需要强烈记忆点时选大胆：新粗野主义、波普艺术与高饱和撞色是首选。注意把大胆留给标题、CTA 和关键卡片，正文保持可读。',
    keywords: [
      'bold', 'brutalist', 'brutalism', 'popart', 'pop-art', 'loud', 'maximalist',
      'high-contrast', 'highcontrast', 'edgy', 'primary', 'memphis', '粗野', '强烈',
      '高饱和', '撞色', '大胆', '醒目', '张力',
    ],
  },
  {
    id: 'playful',
    name_cn: '俏皮',
    name_en: 'Playful',
    description:
      '手绘、像素、圆润形状与游戏感，适合儿童产品、社区、活动页与创意工具。',
    advice:
      '想让用户感到轻松、有趣时选俏皮：手绘边框、像素字体与游戏 HUD 都能快速建立性格。避免同时使用超过两套装饰语言，以免画面失控。',
    keywords: [
      'playful', 'comic', 'cartoon', 'hand-drawn', 'doodle', 'sketch', 'wobbly',
      'squiggle', 'kitsch', 'memphis', 'game', 'arcade', 'pixel', 'animal', 'fun',
      '俏皮', '手绘', '卡通', '童趣', '玩具', '涂鸦', '游戏', '趣味', '活泼',
    ],
  },
  {
    id: 'dark',
    name_cn: '暗色',
    name_en: 'Dark',
    description:
      '深色背景、荧光或终端质感，适合开发者工具、监控面板与夜间使用场景。',
    advice:
      '长时间注视屏幕的工具型界面、开发者产品或数据监控优先选暗色。留意对比度与层次：用表面明度差而不是纯黑堆叠来区分层级。',
    keywords: [
      'dark', 'dark-mode', 'terminal', 'phosphor', 'matrix', 'midnight', 'hacker',
      'black', 'mono', '暗色', '深色', '黑底', '暗黑', '夜', '荧光', '终端',
    ],
  },
  {
    id: 'warm',
    name_cn: '温暖',
    name_en: 'Warm',
    description:
      '纸张、大地色、手写与柔和阴影，适合博客、手账、人文内容与生活方式产品。',
    advice:
      '内容偏人文、生活或手作气质时选温暖：米色纸底、低饱和墨色与柔和圆角最稳妥。避免冷灰与高饱和霓虹破坏温度感。',
    keywords: [
      'warm', 'paper', 'earth', 'pastel', 'sakura', 'beige', 'cream', 'cozy',
      'hand-drawn', 'organic', 'warmth', '暖', '温', '纸', '米色', '柔和', '人文',
      '手账', '治愈', '自然',
    ],
  },
  {
    id: 'futuristic',
    name_cn: '未来感',
    name_en: 'Futuristic',
    description:
      '霓虹、玻璃、渐变与科技材质，适合科幻产品、发布会与数据大屏。',
    advice:
      '要传达前沿科技或科幻叙事时选未来感：赛博切角、玻璃拟态与霓虹渐变是核心语汇。控制发光面积，让关键信息成为唯一焦点。',
    keywords: [
      'futuristic', 'future', 'scifi', 'sci-fi', 'cyber', 'cyberpunk', 'neon',
      'aero', 'glass', 'glassmorphism', 'aqua', 'hologram', 'synth', 'tron', 'y2k',
      'tech', '未来', '赛博', '科幻', '霓虹', '玻璃', '科技', '全息',
    ],
  },
  {
    id: 'nostalgic',
    name_cn: '怀旧',
    name_en: 'Nostalgic',
    description:
      '操作系统、复古 Web 与千禧年记忆，适合致敬页面、独立游戏与创意营销。',
    advice:
      '要唤起年代记忆或做复古主题时选怀旧：System 7、Win98/XP、GeoCities 都是高辨识度入口。保留 1–2 个时代符号即可，不必复刻全部细节。',
    keywords: [
      'nostalgic', 'nostalgia', 'retro', 'classic', 'vintage', '80s', '90s', '70s',
      '60s', 'web1.0', 'web2.0', 'y2k', 'vaporwave', 'win98', 'winxp', 'windows',
      'mac', 'amiga', '怀旧', '复古', '年代', '童年', '经典', '记忆', '千禧',
    ],
  },
  {
    id: 'elegant',
    name_cn: '优雅',
    name_en: 'Elegant',
    description:
      '衬线排版、书籍编辑感与精致留白，适合长文、出版、作品集与品牌站。',
    advice:
      '内容需要信任感与阅读质感时选优雅：书籍排版、学术排版与编辑式网格是首选。配合克制的单强调色，避免过多装饰抢走文字焦点。',
    keywords: [
      'elegant', 'serif', 'editorial', 'book', 'bookish', 'typography', 'tufte',
      'latex', 'academic', 'zen', 'luxury', 'refined', 'documentation', '优雅',
      '典雅', '排版', '衬线', '论文', '编辑', '古籍', '精致', '文艺',
    ],
  },
  {
    id: 'raw',
    name_cn: '粗犷',
    name_en: 'Raw',
    description:
      '原始、未修饰、线框与硬边结构，适合实验设计、原型与反主流品牌。',
    advice:
      '想要未经打磨的真实感或反消费主义气质时选粗犷：浏览器默认样式、线框图与终端字体都是灵感来源。它更适合概念页与作品集，而非高信任交易流程。',
    keywords: [
      'raw', 'brutalist', 'brutalism', 'wireframe', 'sketch', 'unstyled', 'lofi',
      'hacker', 'default', 'terminal', 'monospace', 'mono', 'ascii', '原始', '粗犷',
      '粗糙', '未经修饰', '线框', '毛坯', '直接', '硬核',
    ],
  },
];

const moodIdsFromManifest = manifest.tag_dimensions?.mood;
const moods = MOOD_DEFS.filter(
  (m) => !Array.isArray(moodIdsFromManifest) || moodIdsFromManifest.includes(m.id),
);

// ---------------------------------------------------------------------------
// Markdown / CSS parsing helpers
// ---------------------------------------------------------------------------

function unquoteYaml(value) {
  const v = String(value ?? '').trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  if (v.startsWith('[') && v.endsWith(']')) {
    try {
      const parsed = JSON.parse(v.replace(/'/g, '"'));
      if (Array.isArray(parsed)) return parsed.map((x) => String(x).trim());
    } catch {
      // flow-style YAML without quotes: [a, b, c]
    }
    return v
      .slice(1, -1)
      .split(',')
      .map((x) => unquoteYaml(x))
      .filter(Boolean);
  }
  return v;
}

function parseFrontmatterBlock(text) {
  const out = {};
  const lines = text.split(/\r?\n/);
  let currentKey = null;
  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    if (/^\s+/.test(rawLine) && currentKey) {
      const m = rawLine.trim().match(/^([\w-]+):\s*(.*)$/);
      if (m) {
        if (!out[currentKey] || typeof out[currentKey] !== 'object') out[currentKey] = {};
        out[currentKey][m[1]] = unquoteYaml(m[2]);
      }
      continue;
    }
    const m = rawLine.match(/^([\w-]+):\s*(.*)$/);
    if (m) {
      currentKey = m[1];
      if (m[2].trim() === '') {
        out[currentKey] = {};
      } else {
        out[currentKey] = unquoteYaml(m[2]);
      }
    }
  }
  return out;
}

function extractTokensCss(css) {
  const vars = [];
  const seen = new Map();
  const re = /(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+);/g;
  let m;
  while ((m = re.exec(css))) {
    const name = m[1];
    const value = m[2].trim().replace(/\s+/g, ' ');
    if (!name || !value) continue;
    if (seen.has(name)) {
      vars[seen.get(name)].value = value;
    } else {
      seen.set(name, vars.length);
      vars.push({ name, value });
    }
  }
  return vars;
}

function parseStyleMd(md) {
  let frontmatter = {};
  let body = md;
  const fmMatch = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fmMatch) {
    frontmatter = parseFrontmatterBlock(fmMatch[1]);
    body = md.slice(fmMatch[0].length);
  }

  const lines = body.split(/\r?\n/);
  let title = '';
  const introLines = [];
  const sections = {};
  let current = null;
  let seenH1 = false;

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+?)\s*$/);
    if (h1 && !seenH1) {
      title = stripMd(h1[1]);
      seenH1 = true;
      continue;
    }
    const h2 = line.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      current = h2[1].trim();
      if (!sections[current]) sections[current] = [];
      continue;
    }
    if (current) {
      sections[current].push(line);
    } else if (seenH1) {
      introLines.push(line);
    }
  }

  const headingNames = Object.keys(sections);
  const findSection = (patterns) => {
    for (const heading of headingNames) {
      if (patterns.some((p) => heading.includes(p))) return sections[heading];
    }
    return null;
  };

  // Intro blockquote right after H1
  let intro = '';
  const bq = introLines.filter((l) => /^\s*>/.test(l)).map((l) => l.replace(/^\s*>\s?/, ''));
  if (bq.length) intro = stripMd(bq.join(' '));

  // Do / Don't
  let doList = [];
  let dontList = [];
  const doHeading = headingNames.find((h) => /do\s*\/\s*don.?t/i.test(h));
  if (doHeading) {
    const sec = sections[doHeading];
    for (const raw of sec) {
      const line = raw.trim();
      if (!line) continue;
      const doIdx = line.indexOf('✅');
      const dontIdx = line.indexOf('❌');
      if (doIdx >= 0 && (dontIdx < 0 || doIdx < dontIdx)) {
        const text = stripMd(line.slice(doIdx + 1));
        if (text) doList.push(text);
      } else if (dontIdx >= 0) {
        const text = stripMd(line.slice(dontIdx + 1));
        if (text) dontList.push(text);
      }
    }
  }
  for (const heading of headingNames) {
    if (/不应该|不该做|不要做|Don.?t/i.test(heading)) {
      for (const raw of sections[heading]) {
        const line = stripMd(raw);
        if (line) dontList.push(line.replace(/^[❌✖]\s*/, ''));
      }
    } else if (/应该做的|应该做/.test(heading)) {
      for (const raw of sections[heading]) {
        const line = stripMd(raw);
        if (line) doList.push(line.replace(/^[✅✔]\s*/, ''));
      }
    }
  }
  const dedupe = (arr) => [...new Set(arr.filter(Boolean))];
  doList = dedupe(doList);
  dontList = dedupe(dontList);

  // Features
  const featureSec =
    findSection(['视觉特征', '核心设计特征']) ||
    findSection(['设计哲学']) ||
    findSection(['关键 Token']) ||
    [];
  const rawFeatureItems = [];
  let cur = null;
  for (const raw of featureSec) {
    const line = raw.trim();
    if (!line || line.startsWith('<!--') || line.startsWith('|')) continue;
    if (/^\d+\.\s+/.test(line) || /^[-*]\s+/.test(line)) {
      if (cur) rawFeatureItems.push(cur);
      cur = line.replace(/^\d+\.\s+/, '').replace(/^[-*]\s+/, '');
    } else if (cur) {
      cur += ` ${line}`;
    }
  }
  if (cur) rawFeatureItems.push(cur);
  let features = rawFeatureItems
    .map((x) => stripMd(x))
    .filter((x) => x.length > 3);

  if (!features.length) {
    const prose = stripMd(featureSec.join('\n'));
    if (prose) {
      features = prose
        .split(/(?<=[。！？.!?])\s*/)
        .map((x) => x.trim())
        .filter((x) => x.length > 6);
    }
  }
  features = features.slice(0, 8);

  // Suitable / not suitable
  const suitableSec = findSection(['适用场景', '适合']);
  let suitable = '';
  let notSuitable = '';
  if (suitableSec) {
    const rawText = stripMd(suitableSec.join('\n'));
    const splitMatch = rawText.match(/^(.*?)(?:不适合|不建议|不适用)\s*[:：]?\s*(.+)$/);
    if (splitMatch) {
      suitable = splitMatch[1].trim();
      notSuitable = splitMatch[2].trim();
    } else {
      suitable = rawText;
    }
  }

  // Token tables anywhere in STYLE.md
  const tokenRows = [];
  const rowSeen = new Set();
  for (const raw of body.split(/\r?\n/)) {
    if (!raw.trim().startsWith('|')) continue;
    const cells = raw
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
    if (cells.length < 2) continue;
    const nameCell = cells[0].replace(/`/g, '').trim();
    if (!/^--[A-Za-z0-9_-]+$/.test(nameCell)) continue;
    const value = cells[1].replace(/`/g, '').trim();
    const note = cells[2] ? stripMd(cells[2]) : '';
    const key = `${nameCell}=${value}`;
    if (rowSeen.has(key)) continue;
    rowSeen.add(key);
    tokenRows.push({ name: nameCell, value, note });
  }

  // Palette section hex list (fallback only)
  const paletteSection = findSection(['配色板']);
  const paletteHexes = paletteSection
    ? [...paletteSection.join('\n').matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0])
    : [];

  return {
    raw: md,
    frontmatter,
    title,
    intro,
    sections,
    headingNames,
    doList,
    dontList,
    features,
    suitable,
    notSuitable,
    tokenRows,
    paletteHexes,
  };
}

// ---------------------------------------------------------------------------
// Build enriched system objects
// ---------------------------------------------------------------------------

function extractTypography(style, vars, tags) {
  const items = [];
  const looksLikeFontName = /font|family/i;
  for (const v of vars) {
    if (
      looksLikeFontName.test(v.name) &&
      !/weight|size|line-height|letter-spacing|spacing/i.test(v.name)
    ) {
      items.push(`${v.name}: ${v.value}`);
    }
  }
  if (items.length < 2) {
    for (const row of style.tokenRows) {
      if (/font|family/i.test(row.name) || /font-family/i.test(row.value)) {
        items.push(`${row.name}: ${row.value}`);
      }
    }
  }
  const uniq = [...new Set(items)];
  if (uniq.length) return { source: 'tokens', items: uniq.slice(0, 4) };

  const typoTags = tags.filter((t) =>
    /serif|sans|mono|pixel|display|handwritten|script|segoe|cjk|typography|book|editorial/i.test(t),
  );
  if (typoTags.length) {
    return { source: 'tags', items: typoTags.map((t) => `字体标签：${titleCaseTag(t)}`) };
  }

  const fm = style.raw.match(/font-family\s*:\s*([^;`"\n]+)/i);
  if (fm) return { source: 'style', items: [fm[0].trim()] };

  return { source: 'default', items: ['未声明独立字体变量（沿用系统默认字体栈）'] };
}

function collectColors(sys, style, vars) {
  let colors = Array.isArray(sys.palette)
    ? sys.palette.filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(String(c)))
    : [];
  if (!colors.length) {
    for (const v of vars) {
      for (const m of v.value.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) colors.push(m[0]);
    }
  }
  if (!colors.length && style.paletteHexes.length) colors = style.paletteHexes;
  const seen = new Set();
  const out = [];
  for (const c of colors) {
    const key = c.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out.slice(0, 12);
}

const systems = rawSystems.map((sys, index) => {
  const safeId = assertSafeSlug(sys.id, 'system id');
  const mdRel = sys.style_md || `systems/${safeId}/STYLE.md`;
  const tokensRel = sys.tokens || `systems/${safeId}/tokens.css`;
  const previewRel = sys.preview || `systems/${safeId}/preview.png`;

  const mdAbs = resolveInsideRoot(mdRel, `style_md for ${safeId}`);
  const tokensAbs = resolveInsideRoot(tokensRel, `tokens for ${safeId}`);
  const previewAbs = resolveInsideRoot(previewRel, `preview for ${safeId}`);

  const md = fs.existsSync(mdAbs) ? fs.readFileSync(mdAbs, 'utf8') : '';
  const tokensRaw = fs.existsSync(tokensAbs) ? fs.readFileSync(tokensAbs, 'utf8').trim() : '';
  const previewExists = fs.existsSync(previewAbs);
  const style = parseStyleMd(md);
  const vars = extractTokensCss(tokensRaw);
  const tags = [...new Set((sys.tags || []).map((t) => String(t).toLowerCase()))];
  const GENERIC_AUTO_TAGS = new Set(['warm', 'duotone']);
  const fmTags = Array.isArray(style.frontmatter?.tags)
    ? style.frontmatter.tags
        .map((t) =>
          String(t)
            .toLowerCase()
            .replace(/^(mood|palette|typography|density|best_for):/, ''),
        )
        .filter(Boolean)
    : [];
  // Some auto-ingested systems only carry generic auto-extracted manifest tags
  // ("warm", "duotone") while their STYLE.md frontmatter has better tags.
  const weakManifestTags =
    fmTags.length === 0 &&
    tags.length > 0 &&
    tags.every((t) => GENERIC_AUTO_TAGS.has(t));
  const manifestLooksGeneric =
    fmTags.length > 0 &&
    tags.length > 0 &&
    tags.every((t) => GENERIC_AUTO_TAGS.has(t));
  const allTags = manifestLooksGeneric
    ? [...new Set(fmTags)]
    : [...new Set([...tags, ...fmTags])];
  const palette = collectColors(sys, style, vars);
  const typography = extractTypography(style, vars, allTags);

  const oneLiner =
    sys.one_liner ||
    style.frontmatter?.one_liner ||
    (style.intro ? truncate(style.intro, 160) : '') ||
    `${sys.name} 设计风格`;

  const category = categoryById.get(sys.category) || {
    id: sys.category || 'other',
    name: sys.category || 'Other',
    name_cn: sys.category || '其他',
    description: '',
  };
  assertSafeSlug(category.id, `category id for ${safeId}`);

  // Fallback Do / Don't for auto-generated STYLE.md files without the section.
  let doList = style.doList;
  let dontList = style.dontList;
  let doDontDerived = false;
  if (!doList.length && !dontList.length) {
    doDontDerived = true;
    doList = [
      vars.length
        ? `用 tokens.css 中的 CSS 变量（共 ${vars.length} 个）统一 ${sys.name} 的配色与排版`
        : `遵循 ${sys.name} 的视觉规范（源仓库未暴露独立 CSS 变量，请参考 STYLE.md 与源仓库）`,
      sys.best_for ? `优先用于：${sys.best_for}` : '先在小范围组件中验证视觉一致性',
      style.features[0] ? `保留核心视觉特征：${truncate(style.features[0], 86)}` : '保留 STYLE.md 中描述的核心视觉语言',
    ];
    dontList = [
      `不要混入与 ${tags.slice(0, 3).join(' / ') || '该风格'} 冲突的视觉语言`,
      palette.length
        ? `不要偏离主色板（${palette.slice(0, 4).join(' ')}）随意加入高饱和色`
        : '不要在 tokens 之外随意引入新的颜色和字号',
      '不要在未覆盖 hover / active / disabled 状态的情况下直接上线组件',
    ];
  }

  const suitable = style.suitable || sys.best_for || '';
  const notSuitable = style.notSuitable || '';
  // External links are scheme-filtered once here, so every HTML/JSON-LD
  // consumer only ever sees http(s) URLs (or an empty string).
  const repo = safeHttpUrl(sys.source?.repo);
  const license = sys.source?.license || '';
  const author = sys.source?.author || '';
  const previewUrl = relUrl(previewRel);

  const base = {
    id: safeId,
    index,
    sys,
    name: sys.name || style.title || sys.id,
    category,
    year: sys.year || '',
    tags,
    allTags,
    tagSet: new Set(allTags),
    source: sys.source || {},
    repo,
    license,
    author,
    palette,
    oneLiner,
    bestFor: sys.best_for || suitable || '',
    suitable,
    notSuitable,
    style,
    tokensRaw,
    vars,
    tokenRows: style.tokenRows,
    features: style.features,
    typography,
    doList: doList.slice(0, 6),
    dontList: dontList.slice(0, 6),
    doDontDerived,
    weakManifestTags,
    previewRel: posixPath(previewRel),
    previewUrl,
    previewExists,
    mdRel: posixPath(mdRel),
    tokensRel: posixPath(tokensRel),
    demoUrl: safeHttpUrl(sys.demo_url),
    styleUrl: `/styles/${safeId}/`,
    categoryUrl: `/categories/${category.id}/`,
  };
  base.value = richnessScore(base);
  base.moodCorpus = [
    base.name,
    base.oneLiner,
    base.bestFor,
    base.suitable,
    base.style.intro,
    base.category?.name,
    base.category?.name_cn,
    ...(base.weakManifestTags ? [] : base.allTags),
    ...base.features.slice(0, 4),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return base;
});

function richnessScore(s) {
  let score = 0;
  score += Math.min(s.style.raw.length, 6000) / 100;
  score += Math.min(s.tokensRaw.length, 4000) / 100;
  score += s.features.length * 3;
  score += (s.style.doList.length + s.style.dontList.length) * 2;
  score += s.palette.length * 2;
  score += Math.min(s.vars.length, 60) * 0.5;
  if (s.demoUrl) score += 3;
  if (s.year) score += 2;
  if (s.bestFor) score += 2;
  if (s.repo) score += 2;
  return Math.round(score * 100) / 100;
}

const systemById = new Map(systems.map((s) => [s.id, s]));
const systemsByCategory = new Map();
for (const cat of rawCategories) systemsByCategory.set(cat.id, []);
for (const s of systems) {
  if (!systemsByCategory.has(s.category.id)) systemsByCategory.set(s.category.id, []);
  systemsByCategory.get(s.category.id).push(s);
}

// ---------------------------------------------------------------------------
// Deterministic mood classification
// ---------------------------------------------------------------------------

function moodScore(system, mood) {
  let score = 0;
  for (const kw of mood.keywords) {
    const lower = kw.toLowerCase();
    if (system.weakManifestTags) {
      // ignored: generic auto-extracted tags only
    } else if (system.allTags.includes(lower)) score += 5;
    else if (system.allTags.some((t) => t.includes(lower))) score += 2;
    const hits = countOccurrences(system.moodCorpus, lower);
    score += Math.min(hits, 2);
  }
  return score;
}

const moodMatches = new Map();
for (const mood of moods) {
  const scored = systems
    .map((s) => ({ s, score: moodScore(s, mood) }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.s.value - a.s.value ||
        cmpStr(a.s.id, b.s.id),
    );
  let picked = scored.filter((x) => x.score >= 5).slice(0, 18);
  if (picked.length < 4) picked = scored.slice(0, 8);
  moodMatches.set(
    mood.id,
    picked.map((x) => ({ ...x.s, moodScore: x.score })),
  );
}

// ---------------------------------------------------------------------------
// Deterministic compare page selection (40–60 high-value same-category pairs)
// ---------------------------------------------------------------------------

function selectComparePairs() {
  const candidatesByCat = new Map();
  for (const cat of rawCategories) {
    const catSystems = systemsByCategory.get(cat.id) || [];
    if (catSystems.length < 2) continue;
    const ranked = [...catSystems].sort(
      (a, b) => b.value - a.value || cmpStr(a.id, b.id),
    );
    const top = ranked.slice(0, Math.min(8, ranked.length));
    const list = [];
    for (let i = 0; i < top.length; i += 1) {
      for (let j = i + 1; j < top.length; j += 1) {
        const left = top[i];
        const right = top[j];
        const [a, b] = cmpStr(left.id, right.id) < 0 ? [left, right] : [right, left];
        if (a.id === b.id) continue;
        const overlap = jaccard(a.tagSet, b.tagSet);
        const score = a.value + b.value - (i + j) * 4 + overlap * 12;
        list.push({
          a,
          b,
          catId: cat.id,
          score: Math.round(score * 100) / 100,
          overlap: Math.round(overlap * 100) / 100,
        });
      }
    }
    list.sort(
      (p, q) =>
        q.score - p.score ||
        cmpStr(p.a.id, q.a.id) ||
        cmpStr(p.b.id, q.b.id),
    );
    candidatesByCat.set(cat.id, list);
  }

  const target = Math.min(
    MAX_COMPARE_PAGES,
    Math.max(MIN_COMPARE_PAGES, COMPARE_TARGET),
  );
  const catOrder = rawCategories.map((c) => c.id);
  const catIds = catOrder.filter((id) => (candidatesByCat.get(id) || []).length > 0);
  if (!catIds.length) return [];

  // Every category gets up to 3 compare pages first, then the remaining slots
  // are split proportionally to category size (largest remainder, stable order).
  const quotas = new Map();
  let allocated = 0;
  const MIN_PER_CAT = 3;
  for (const catId of catIds) {
    const avail = candidatesByCat.get(catId).length;
    const minQ = Math.min(MIN_PER_CAT, avail);
    quotas.set(catId, minQ);
    allocated += minQ;
  }
  const remaining = Math.max(0, target - allocated);
  const totalSystems = catIds.reduce(
    (sum, id) => sum + (systemsByCategory.get(id) || []).length,
    0,
  );
  const remainders = [];
  if (remaining > 0 && totalSystems > 0) {
    let distributed = 0;
    for (const catId of catIds) {
      const size = (systemsByCategory.get(catId) || []).length;
      const exact = (remaining * size) / totalSystems;
      const base = Math.floor(exact);
      quotas.set(catId, quotas.get(catId) + base);
      distributed += base;
      remainders.push({ catId, frac: exact - base });
    }
    remainders.sort(
      (p, q) =>
        q.frac - p.frac ||
        catOrder.indexOf(p.catId) - catOrder.indexOf(q.catId),
    );
    let leftover = remaining - distributed;
    let idx = 0;
    while (leftover > 0 && remainders.length) {
      const catId = remainders[idx % remainders.length].catId;
      const avail = candidatesByCat.get(catId).length;
      if (quotas.get(catId) < avail) {
        quotas.set(catId, quotas.get(catId) + 1);
        leftover -= 1;
      }
      idx += 1;
      if (idx > remainders.length * 4 && leftover > 0) break;
    }
  }

  const picked = [];
  const seenPairs = new Set();
  const add = (pair) => {
    if (!pair) return false;
    const key = `${pair.a.id}|${pair.b.id}`;
    if (seenPairs.has(key)) return false;
    seenPairs.add(key);
    picked.push(pair);
    return true;
  };

  for (const catId of catIds) {
    const list = candidatesByCat.get(catId);
    const quota = Math.min(quotas.get(catId) || 0, list.length);
    for (let i = 0; i < quota; i += 1) add(list[i]);
  }

  // Fill any remaining slots from the globally highest-scoring unused pairs.
  if (picked.length < target) {
    const rest = catIds
      .flatMap((catId) => candidatesByCat.get(catId))
      .sort(
        (p, q) =>
          q.score - p.score ||
          catOrder.indexOf(p.catId) - catOrder.indexOf(q.catId) ||
          cmpStr(p.a.id, q.a.id) ||
          cmpStr(p.b.id, q.b.id),
      );
    for (const c of rest) {
      if (picked.length >= target) break;
      add(c);
    }
  }

  picked.sort(
    (p, q) =>
      catOrder.indexOf(p.catId) - catOrder.indexOf(q.catId) ||
      q.score - p.score ||
      cmpStr(p.a.id, q.a.id),
  );

  return picked.map((p) => ({ ...p, slug: `${p.a.id}-vs-${p.b.id}` }));
}

const comparePairs = selectComparePairs();
const compareSlugSet = new Set(comparePairs.map((p) => p.slug));
if (compareSlugSet.size !== comparePairs.length) {
  throw new Error('Compare slug collision detected');
}
const comparesBySystem = new Map();
for (const pair of comparePairs) {
  for (const s of [pair.a, pair.b]) {
    if (!comparesBySystem.has(s.id)) comparesBySystem.set(s.id, []);
    comparesBySystem.get(s.id).push(pair);
  }
}

// ---------------------------------------------------------------------------
// Related / curated helpers
// ---------------------------------------------------------------------------

function relatedStyles(system, limit = 4) {
  const sameCategory = systems
    .filter((x) => x.id !== system.id && x.category.id === system.category.id)
    .map((x) => ({ x, overlap: jaccard(system.tagSet, x.tagSet), value: x.value }))
    .sort(
      (p, q) =>
        q.overlap - p.overlap ||
        q.value - p.value ||
        cmpStr(p.x.id, q.x.id),
    );
  const picked = sameCategory.slice(0, limit).map((r) => r.x);
  if (picked.length < limit) {
    const pickedIds = new Set(picked.map((x) => x.id));
    const rest = systems
      .filter((x) => x.id !== system.id && !pickedIds.has(x.id))
      .map((x) => ({ x, overlap: jaccard(system.tagSet, x.tagSet), value: x.value }))
      .sort(
        (p, q) =>
          q.overlap - p.overlap ||
          q.value - p.value ||
          cmpStr(p.x.id, q.x.id),
      );
    for (const r of rest) {
      if (picked.length >= limit) break;
      picked.push(r.x);
    }
  }
  return picked.slice(0, limit);
}

function relatedComparesForCategory(catId, limit = 8) {
  return comparePairs.filter((p) => p.catId === catId).slice(0, limit);
}

function relatedComparesForPair(pair, limit = 6) {
  const result = [];
  const seen = new Set([`${pair.a.id}|${pair.b.id}`]);
  for (const s of [pair.a, pair.b]) {
    for (const other of comparesBySystem.get(s.id) || []) {
      const key = `${other.a.id}|${other.b.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(other);
      if (result.length >= limit) return result;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Install commands & agent pages
// ---------------------------------------------------------------------------

const INSTALL_CMDS = {
  'claude-code':
    'git clone --depth 1 https://github.com/luogao/design-atlas.git ~/.design-atlas && mkdir -p .claude/skills && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .claude/skills/design-atlas',
  codex:
    'git clone --depth 1 https://github.com/luogao/design-atlas.git ~/.design-atlas && mkdir -p .agents/skills && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .agents/skills/design-atlas',
  cursor:
    'git clone --depth 1 https://github.com/luogao/design-atlas.git ~/.design-atlas && mkdir -p .cursor/skills && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .cursor/skills/design-atlas',
  tailwind:
    'git clone --depth 1 https://github.com/luogao/design-atlas.git ~/.design-atlas && mkdir -p .claude/skills .agents/skills .cursor/skills && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .claude/skills/design-atlas && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .agents/skills/design-atlas && ln -sfn ~/.design-atlas/.agents/skills/design-atlas .cursor/skills/design-atlas',
};

const AGENTS = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    skillPath: '.claude/skills/design-atlas/SKILL.md',
    title: 'Claude Code UI 风格指南：告别“一眼 AI”的界面',
    h1: '让 Claude Code 不再生成“一眼 AI”的界面',
    lede: 'Claude Code 很会写组件，但默认审美常常落回同一套模板。安装 Design Atlas Skill 后，它会先选风格、读 STYLE.md 与 tokens.css，再写代码。',
    painPoints: [
      '所有页面都长成紫色渐变 + 居中 Hero + 三栏圆角卡片',
      '字体永远是 Inter，配色永远来自同一套灰阶',
      '不知道“复古终端”“Swiss 网格”“手绘纸感”具体该用什么边框、阴影和色值',
    ],
    preferredMoods: ['minimal', 'elegant', 'dark', 'nostalgic'],
    steps: [
      '在项目根目录运行下面这行命令，把仓库克隆到 ~/.design-atlas 并链接到 .claude/skills/。',
      '确认 `.claude/skills/design-atlas/SKILL.md` 已存在（Claude Code 会自动发现 `.claude/skills/`）。',
      '对 Claude Code 说：“用 {style} 风格重做这个页面，先读 design-atlas 的 STYLE.md 和 tokens.css。”',
    ],
  },
  {
    id: 'codex',
    name: 'Codex',
    skillPath: '.agents/skills/design-atlas/SKILL.md',
    title: 'Codex UI 风格指南：用 Skill 固定设计语言',
    h1: '给 Codex 一套可检索的设计语言',
    lede: 'Codex 能读文件，但需要明确的设计目录。把 Design Atlas 放进 .agents/skills/ 后，它就能按 manifest、分类与 mood 找到合适的风格并读取 token。',
    painPoints: [
      '无提示时倾向生成通用 Bootstrap / Tailwind 默认外观',
      '反复在同一项目里混用不同圆角、阴影和间距体系',
      '缺少 Do / Don’t 约束，改着改着就偏离原风格',
    ],
    preferredMoods: ['dark', 'minimal', 'raw', 'futuristic'],
    steps: [
      '在项目根目录运行下面这行命令，把仓库克隆到 ~/.design-atlas 并链接到 `.agents/skills/`。',
      '确认 `.agents/skills/design-atlas/SKILL.md` 已存在（所有支持 Agent Skills 的工具都会读取它）。',
      '给 Codex 下指令：“先读 design-atlas 的 SKILL.md，选一种 {style} 风格，再按 Do / Don’t 实现。”',
    ],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    skillPath: '.cursor/skills/design-atlas/SKILL.md',
    title: 'Cursor UI 风格指南：在编辑器里直接调用设计系统',
    h1: '在 Cursor 里让每次生成都有明确风格',
    lede: 'Cursor 会扫描 `.cursor/skills/` 与 `.cursor/rules/`。链接 Design Atlas Skill 后，Composer / Chat 在写 UI 前会先读风格文件，而不是即兴发挥。',
    painPoints: [
      'Chat 里说“做得好看点”，结果还是通用 AI 审美',
      '团队项目里每个人生成的卡片、按钮样式各不相同',
      '不知道某个复古/编辑风风格对应的精确色板与字体栈',
    ],
    preferredMoods: ['minimal', 'playful', 'elegant', 'nostalgic'],
    steps: [
      '在项目根目录运行下面这行命令，把仓库克隆到 ~/.design-atlas 并链接到 `.cursor/skills/`。',
      '确认 `.cursor/skills/design-atlas/SKILL.md` 已存在（Cursor 会自动扫描 `.cursor/skills/`）。',
      '在 Cursor Chat 中说：“按 {style} 风格的 tokens.css 和 Do / Don’t 重构这个组件。”',
    ],
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    skillPath: '.claude/skills/design-atlas/SKILL.md',
    title: 'Tailwind CSS 设计风格指南：把 tokens 接入 @theme',
    h1: '给 Tailwind 项目一套不撞车的设计 token',
    lede: 'Tailwind 解决了原子类，但颜色、字体和圆角仍需要一个有性格的来源。把 Design Atlas 的 tokens.css 引入项目，并让 AI Agent 按 Skill 选风格。',
    painPoints: [
      '所有 Tailwind 项目都用 indigo-500、rounded-lg、shadow-md',
      '工具类写满屏幕，却说不清整体属于哪种视觉风格',
      '换风格时要逐个类名替换，没有统一的 token 入口',
    ],
    preferredMoods: ['minimal', 'futuristic', 'bold', 'playful'],
    steps: [
      '在项目根目录运行下面这行命令，把仓库克隆到 ~/.design-atlas 并链接 Skill（同时兼容 Claude Code / Codex / Cursor）。',
      '选一个 `systems/{id}/tokens.css`，从 clone 目录复制到项目内（`mkdir -p design-atlas && cp ~/.design-atlas/systems/{id}/tokens.css design-atlas/tokens.css`），再用 `@import` 引入你的 `app.css`，或在 Tailwind v4 的 `@theme` 中引用它定义的变量。',
      '让 AI 先读对应 `STYLE.md` 的 Do / Don’t，再选一个 {style} 风格把类名收敛到 token。',
    ],
  },
];

const agentById = new Map(AGENTS.map((a) => [a.id, a]));

function curatedStylesForAgent(agent, limit = 8) {
  const preferred = new Set(agent.preferredMoods || []);
  const scored = systems
    .map((s) => {
      let moodBoost = 0;
      for (const mood of moods) {
        if (preferred.has(mood.id)) moodBoost += moodScore(s, mood);
      }
      return { s, score: s.value + moodBoost * 2.5 };
    })
    .sort((p, q) => q.score - p.score || cmpStr(p.s.id, q.s.id));

  // Keep category variety: max 2 per category, fall back to filling afterwards.
  const picked = [];
  const catCount = new Map();
  for (const item of scored) {
    if (picked.length >= limit) break;
    const c = item.s.category.id;
    if ((catCount.get(c) || 0) >= 2) continue;
    picked.push(item.s);
    catCount.set(c, (catCount.get(c) || 0) + 1);
  }
  if (picked.length < limit) {
    const pickedIds = new Set(picked.map((x) => x.id));
    for (const item of scored) {
      if (picked.length >= limit) break;
      if (!pickedIds.has(item.s.id)) {
        picked.push(item.s);
        pickedIds.add(item.s.id);
      }
    }
  }
  return picked.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Shared layout & CSS
// ---------------------------------------------------------------------------

let umamiCache;
function umamiConfig() {
  if (umamiCache !== undefined) return umamiCache;
  const src = (process.env.UMAMI_SCRIPT_URL || '').trim();
  const id = (process.env.UMAMI_WEBSITE_ID || '').trim();
  if (!src || !id) {
    umamiCache = null;
    return umamiCache;
  }
  // Only absolute https script URLs are allowed for analytics injection.
  let parsed;
  try {
    parsed = new URL(src);
  } catch {
    console.warn(`Ignoring invalid UMAMI_SCRIPT_URL: ${JSON.stringify(src)}`);
    umamiCache = null;
    return umamiCache;
  }
  if (parsed.protocol !== 'https:') {
    console.warn(`Ignoring non-https UMAMI_SCRIPT_URL: ${JSON.stringify(src)}`);
    umamiCache = null;
    return umamiCache;
  }
  umamiCache = { src: parsed.href, id };
  return umamiCache;
}

function analyticsTags() {
  const cfg = umamiConfig();
  if (!cfg) return '';
  return `\n<script defer src="${esc(cfg.src)}" data-website-id="${esc(cfg.id)}"></script>`;
}

function navHtml() {
  const agents = AGENTS.map((a) => {
    const label = a.id === 'claude-code' ? 'Claude Code' : a.id === 'codex' ? 'Codex' : a.id === 'cursor' ? 'Cursor' : 'Tailwind';
    return `<a href="/for/${a.id}/">${label}</a>`;
  }).join('');
  const author = AUTHOR_SITE_SAFE;
  return `<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="${HOME_PATH}">Design Atlas</a>
    <nav class="site-nav" aria-label="主导航">
      <a href="${HOME_PATH}">画廊</a>
      ${agents}
      <a href="${esc(author)}" rel="noopener" class="nav-out">gaogao.dev ↗</a>
    </nav>
  </div>
</header>`;
}

function footerHtml() {
  const catLinks = rawCategories
    .map((c) => `<li><a href="/categories/${c.id}/">${esc(c.name_cn)}</a></li>`)
    .join('');
  const moodLinks = moods
    .map((m) => `<li><a href="/moods/${m.id}/">${esc(m.name_cn)}</a></li>`)
    .join('');
  const forLinks = AGENTS.map(
    (a) => `<li><a href="/for/${a.id}/">${esc(a.name)}</a></li>`,
  ).join('');
  const author = AUTHOR_SITE_SAFE;
  const store = STORE_URL_SAFE;
  const repo = GITHUB_REPO_SAFE;
  return `<footer class="site-footer">
  <div class="footer-grid">
    <div>
      <p class="footer-brand">Design Atlas</p>
      <p class="footer-note">收录 ${systems.length} 个可复用的 CSS 设计风格系统，让人类和 AI Agent 都能找到“好看”的具体做法。</p>
      <p class="footer-note">作者主页：<a href="${esc(author)}" rel="noopener">gaogao.dev</a></p>
    </div>
    <div>
      <h2 class="footer-title">按分类</h2>
      <ul class="footer-links">${catLinks}</ul>
    </div>
    <div>
      <h2 class="footer-title">按情绪</h2>
      <ul class="footer-links">${moodLinks}</ul>
    </div>
    <div>
      <h2 class="footer-title">AI 工具与延伸</h2>
      <ul class="footer-links">${forLinks}<li><a href="${esc(store)}" rel="noopener">Pro 套件 ↗</a></li><li><a href="${esc(repo)}" rel="noopener">GitHub ↗</a></li></ul>
    </div>
  </div>
  <p class="footer-bottom">© Design Atlas · 设计系统版权归各原作者所有，遵循各自许可证 · <a href="${esc(author)}" rel="noopener">gaogao.dev</a> · <a href="${esc(repo)}" rel="noopener">GitHub</a></p>
</footer>`;
}

const COPY_SCRIPT = `<script>
document.querySelectorAll('[data-copy], [data-copy-text]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var direct = btn.getAttribute('data-copy-text');
    var target = direct ? null : document.getElementById(btn.getAttribute('data-copy'));
    if (!direct && !target) return;
    var text = direct || target.innerText;
    var labelEl = direct ? btn.querySelector('code') : btn;
    var old = labelEl ? labelEl.textContent : '';
    var done = function () {
      if (!labelEl) return;
      labelEl.textContent = '已复制';
      setTimeout(function () { labelEl.textContent = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
  });
});
</script>`;

function layout({
  title,
  description,
  canonicalPath,
  ogImage,
  ogType = 'website',
  body,
  jsonLd = [],
  extraHead = '',
}) {
  const canonical = absUrl(canonicalPath);
  const safeImage = ogImage.startsWith('http') ? safeHttpUrl(ogImage) : safeHttpUrl(absUrl(ogImage));
  const image = safeImage || absUrl('/gallery/apple-touch-icon.png');
  const ld = jsonLd.map(jsonLdScript).join('\n');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="Design Atlas">
<meta property="og:type" content="${esc(ogType)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" sizes="32x32" href="/gallery/favicon-32x32.png">
<link rel="icon" type="image/x-icon" href="/gallery/favicon.ico">
<link rel="stylesheet" href="/seo/seo.css">
${ld}${analyticsTags()}${extraHead}
</head>
<body>
<a class="skip-link" href="#main">跳到主要内容</a>
${navHtml()}
<main id="main" class="page">
${body}
</main>
${footerHtml()}
${COPY_SCRIPT}
</body>
</html>
`;
}

const SEO_CSS = `:root {
  --bg: #0a0a0b;
  --bg-soft: #111113;
  --card: #151517;
  --card-hover: #1b1b1e;
  --text: #e6e6e6;
  --text-dim: #9b9b9b;
  --text-faint: #6f6f6f;
  --accent: #e8a230;
  --accent-soft: rgba(232, 162, 48, .14);
  --border: #252528;
  --border-bright: #36363a;
  --radius: 12px;
  --serif: Georgia, "Songti SC", "Noto Serif SC", serif;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--sans); line-height: 1.65; -webkit-font-smoothing: antialiased; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
img { max-width: 100%; display: block; }
.skip-link { position: absolute; left: -999px; top: 0; background: var(--accent); color: #111; padding: 8px 14px; z-index: 20; }
.skip-link:focus { left: 12px; top: 12px; }
.site-header { border-bottom: 1px solid var(--border); background: rgba(10, 10, 11, .92); position: sticky; top: 0; z-index: 10; backdrop-filter: blur(8px); }
.header-inner { max-width: 1120px; margin: 0 auto; padding: 12px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.brand { font-family: var(--serif); font-size: 22px; font-weight: 700; color: var(--text); letter-spacing: .2px; }
.brand:hover { text-decoration: none; color: var(--accent); }
.site-nav { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 13px; align-items: center; }
.site-nav a { color: var(--text-dim); }
.site-nav a:hover { color: var(--text); text-decoration: none; }
.site-nav .nav-out { color: var(--accent); }
.page { max-width: 1120px; margin: 0 auto; padding: 28px 20px 64px; }
.breadcrumb { font-size: 13px; color: var(--text-faint); margin-bottom: 22px; display: flex; flex-wrap: wrap; gap: 8px; }
.breadcrumb a { color: var(--text-dim); }
.breadcrumb a:hover { color: var(--accent); }
.hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: 32px; align-items: center; margin-bottom: 36px; }
.hero-text h1 { font-family: var(--serif); font-size: clamp(34px, 5vw, 54px); line-height: 1.1; margin: 6px 0 14px; letter-spacing: -.5px; }
.eyebrow { margin: 0; color: var(--accent); font-size: 12px; letter-spacing: 1.6px; text-transform: uppercase; }
.lede { color: var(--text-dim); font-size: 17px; margin: 0 0 18px; max-width: 62ch; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
.tag { display: inline-block; font-size: 12px; padding: 2px 9px; border: 1px solid var(--border-bright); border-radius: 999px; color: var(--text-dim); background: var(--bg-soft); }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.btn { display: inline-block; padding: 9px 16px; border-radius: 999px; border: 1px solid var(--border-bright); color: var(--text); font-size: 14px; background: var(--card); }
.btn:hover { text-decoration: none; border-color: var(--accent); color: var(--accent); }
.btn.primary { background: var(--accent); color: #14100a; border-color: var(--accent); font-weight: 600; }
.btn.primary:hover { background: #f2b855; color: #14100a; }
.preview { margin: 0; border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; background: var(--card); }
.preview img { width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; }
.preview figcaption { padding: 8px 12px; font-size: 12px; color: var(--text-faint); border-top: 1px solid var(--border); }
section { margin: 36px 0; }
h2 { font-family: var(--serif); font-size: 27px; line-height: 1.25; margin: 0 0 14px; }
h3 { font-size: 17px; margin: 0 0 8px; }
p { margin: 0 0 12px; }
ul, ol { padding-left: 1.3em; }
li { margin: 4px 0; }
.two-col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
.panel { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 20px; }
.panel h2, .panel h3 { margin-top: 0; }
.muted { color: var(--text-dim); }
.small { font-size: 13px; }
.swatches { display: flex; flex-wrap: wrap; gap: 10px; }
.swatch { display: flex; flex-direction: column; width: 96px; font-size: 12px; color: var(--text-dim); }
.swatch-color { height: 54px; border-radius: 8px; border: 1px solid var(--border-bright); margin-bottom: 5px; }
.swatch code { color: var(--text-dim); word-break: break-all; }
.swatch-btn { background: transparent; border: 0; padding: 0; cursor: pointer; text-align: left; font: inherit; color: inherit; }
.swatch-btn:hover code { color: var(--accent); }
.swatch-row { display: flex; flex-wrap: wrap; gap: 4px; }
.swatch-dot { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(255,255,255,.15); display: inline-block; }
.table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
th { color: var(--text-dim); font-weight: 600; font-size: 12px; letter-spacing: .4px; text-transform: uppercase; background: var(--bg-soft); white-space: nowrap; }
tbody tr:last-child td { border-bottom: none; }
tbody tr:hover { background: var(--card-hover); }
td code, li code, p code { font-family: var(--mono); font-size: .88em; background: var(--bg-soft); border: 1px solid var(--border); border-radius: 5px; padding: 1px 5px; color: #d9cbb5; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; display: flex; flex-direction: column; }
.card:hover { border-color: var(--border-bright); }
.card > a { display: block; }
.card img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: var(--bg-soft); }
.card-body { padding: 13px 14px 15px; }
.card-body h3 { margin: 0 0 5px; font-size: 16px; }
.card-body h3 a { color: var(--text); }
.card-body h3 a:hover { color: var(--accent); text-decoration: none; }
.card-body p { color: var(--text-dim); font-size: 13px; margin: 0 0 8px; }
.code-block { position: relative; background: var(--bg-soft); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
.code-block pre { margin: 0; padding: 16px; overflow-x: auto; font-family: var(--mono); font-size: 13px; line-height: 1.55; color: #dcd6cc; }
.copy-btn { position: absolute; top: 8px; right: 8px; background: var(--card); border: 1px solid var(--border-bright); color: var(--text-dim); border-radius: 7px; padding: 4px 10px; font-size: 12px; cursor: pointer; }
.copy-btn:hover { color: var(--accent); border-color: var(--accent); }
.cmd-list { display: grid; gap: 10px; }
.cmd-row { background: var(--bg-soft); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; display: grid; grid-template-columns: 98px minmax(0, 1fr) auto; gap: 10px; align-items: center; }
.cmd-label { font-size: 12px; color: var(--accent); font-weight: 600; }
.cmd-row code { font-family: var(--mono); font-size: 12px; color: #dcd6cc; overflow-x: auto; white-space: nowrap; display: block; }
.do-dont { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.do, .dont { border: 1px solid var(--border); border-radius: var(--radius); padding: 16px 18px; background: var(--card); }
.do { border-left: 3px solid #4caf7d; }
.dont { border-left: 3px solid #d96a5b; }
.do h3, .dont h3 { margin-top: 0; }
.faq details { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px 16px; margin-bottom: 10px; }
.faq summary { cursor: pointer; font-weight: 600; color: var(--text); }
.faq details p { margin: 10px 0 0; color: var(--text-dim); }
.pro-cta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 22px; border-radius: var(--radius); border: 1px solid rgba(232,162,48,.4); background: linear-gradient(135deg, rgba(232,162,48,.14), rgba(232,162,48,.03)); }
.pro-cta h2 { margin: 0 0 4px; font-size: 22px; }
.pro-cta p { margin: 0; color: var(--text-dim); }
.cards-mini { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.compact-card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; }
.compact-card a { color: var(--text); font-weight: 600; }
.compact-card p { font-size: 13px; color: var(--text-dim); margin: 5px 0 0; }
.site-footer { border-top: 1px solid var(--border); margin-top: 60px; padding: 36px 20px 28px; background: var(--bg-soft); }
.footer-grid { max-width: 1120px; margin: 0 auto; display: grid; grid-template-columns: 1.5fr repeat(3, minmax(0, 1fr)); gap: 28px; }
.footer-brand { font-family: var(--serif); font-size: 20px; font-weight: 700; margin: 0 0 8px; }
.footer-note { font-size: 13px; color: var(--text-dim); margin: 0 0 8px; }
.footer-title { font-family: var(--sans); font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: var(--text-faint); margin: 0 0 10px; }
.footer-links { list-style: none; padding: 0; margin: 0; font-size: 13px; }
.footer-links li { margin: 5px 0; }
.footer-links a { color: var(--text-dim); }
.footer-links a:hover { color: var(--accent); }
.footer-bottom { max-width: 1120px; margin: 28px auto 0; padding-top: 18px; border-top: 1px solid var(--border); font-size: 12px; color: var(--text-faint); }
.footer-bottom a { color: var(--text-dim); }
.note { font-size: 13px; color: var(--text-faint); }
.pill-list { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; list-style: none; }
.pill-list li { margin: 0; }
.pill-link { display: inline-block; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--border-bright); background: var(--card); color: var(--text-dim); font-size: 13px; }
.pill-link:hover { color: var(--accent); border-color: var(--accent); text-decoration: none; }
.steps { counter-reset: step; list-style: none; padding: 0; display: grid; gap: 16px; }
.steps > li { counter-increment: step; position: relative; padding: 16px 18px 16px 56px; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); }
.steps > li::before { content: counter(step); position: absolute; left: 16px; top: 16px; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #14100a; font-weight: 700; display: grid; place-items: center; font-size: 13px; }
.steps h3 { margin: 0 0 6px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.callout { border: 1px solid var(--border); background: var(--card); border-radius: var(--radius); padding: 16px 18px; }
@media (max-width: 820px) {
  .hero, .two-col, .do-dont, .footer-grid, .grid-3 { grid-template-columns: 1fr; }
  .cmd-row { grid-template-columns: 1fr; }
  h2 { font-size: 23px; }
}
`;

// ---------------------------------------------------------------------------
// Shared HTML fragments
// ---------------------------------------------------------------------------

function tagsHtml(tags, limit = 10) {
  if (!tags || !tags.length) return '';
  return `<div class="tags">${tags
    .slice(0, limit)
    .map((t) => `<span class="tag">${esc(titleCaseTag(t))}</span>`)
    .join('')}</div>`;
}

function swatchesHtml(colors) {
  if (!colors.length) {
    return '<p class="muted small">该风格未在 manifest 中指定固定色板，颜色由 tokens.css 与源项目决定。</p>';
  }
  return `<div class="swatches">${colors
    .map(
      (c) =>
        `<button type="button" class="swatch swatch-btn" data-copy-text="${esc(c)}" aria-label="复制色值 ${esc(c)}" title="点击复制 ${esc(c)}"><span class="swatch-color" style="background:${esc(c)}"></span><code>${esc(c)}</code></button>`,
    )
    .join('')}</div>`;
}

function swatchRowHtml(colors, max = 8) {
  if (!colors.length) return '<span class="muted small">—</span>';
  return `<span class="swatch-row">${colors
    .slice(0, max)
    .map(
      (c) =>
        `<span class="swatch-dot" style="background:${esc(c)}" title="${esc(c)}"></span>`,
    )
    .join('')}</span>`;
}

function cardHtml(system) {
  const img = system.previewExists
    ? `<img src="${esc(system.previewUrl)}" alt="${esc(system.name)} 界面预览" loading="lazy" width="480" height="300">`
    : '';
  return `<article class="card">
  <a href="${esc(system.styleUrl)}" aria-label="${esc(system.name)}">${img}</a>
  <div class="card-body">
    <h3><a href="${esc(system.styleUrl)}">${esc(system.name)}</a></h3>
    <p>${esc(truncate(system.oneLiner, 110))}</p>
    ${tagsHtml(system.tags, 4)}
  </div>
</article>`;
}

function miniCardHtml(system) {
  return `<div class="compact-card">
  <a href="${esc(system.styleUrl)}">${esc(system.name)}</a>
  <p>${esc(truncate(system.oneLiner, 90))}</p>
</div>`;
}

function typographyText(system) {
  return system.typography.items.join('；');
}

function tokenDisplayRows(system, limit = 12) {
  const rows = [];
  const seen = new Set();
  for (const r of system.tokenRows) {
    if (rows.length >= limit) break;
    if (seen.has(r.name)) continue;
    seen.add(r.name);
    rows.push(r);
  }
  if (rows.length < Math.min(6, limit)) {
    for (const v of system.vars) {
      if (rows.length >= limit) break;
      if (seen.has(v.name)) continue;
      seen.add(v.name);
      rows.push({ name: v.name, value: v.value, note: '' });
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Page writers
// ---------------------------------------------------------------------------

const pages = [];

function writePage(type, relPath, html) {
  const normalized = posixPath(relPath);
  if (!normalized || normalized.startsWith('/') || normalized.includes('..')) {
    throw new Error(`Unsafe output path: ${JSON.stringify(relPath)}`);
  }
  const segments = normalized.split('/');
  for (const seg of segments.slice(0, -1)) assertSafeSlug(seg, `output path segment in ${normalized}`);
  const full = resolveInsideRoot(normalized, `output ${normalized}`);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
  const dir = posixPath(path.posix.dirname(normalized));
  pages.push({
    type,
    relPath: normalized,
    urlPath: `/${dir}/`,
    lastmod: BUILD_LASTMOD,
  });
}

// ---------------------------------------------------------------------------
// /styles/{id}/
// ---------------------------------------------------------------------------

function renderStylePage(system) {
  const cat = system.category;
  const related = relatedStyles(system, 4);
  const colors = system.palette;
  const displayRows = tokenDisplayRows(system, 12);
  const fallbackTokens =
    system.tokensRaw ||
    `/* ${system.name} 未提供独立 tokens.css，请参考下方关键 Token 与源仓库。 */`;

  const faqItems = [
    {
      q: `${system.name} 是什么风格？`,
      a: `${system.name} 是 Design Atlas 收录的 ${cnStyleLabel(cat)}（${cat.name}）设计系统。${system.oneLiner}`,
    },
    {
      q: `${system.name} 适合用在什么场景？`,
      a: `${system.bestFor || system.suitable || '适合作为该视觉语言的界面基础风格'}${system.notSuitable ? ` 不适合：${system.notSuitable}` : ''}`,
    },
    {
      q: `${system.name} 的许可证是什么？可以商用吗？`,
      a: system.license
        ? `${system.name} 的源项目标注为 ${system.license} 许可证${system.repo ? `（${system.repo}）` : ''}。具体商用条款请以源仓库许可证文件为准。`
        : `${system.name} 来自 ${system.repo || 'Design Atlas 收录源'}，请在使用前核对源仓库的许可证条款。`,
    },
    {
      q: `如何把 ${system.name} 装进 Claude Code / Codex / Cursor？`,
      a: `在项目根目录运行对应工具的一行安装命令（见本页“1 行命令装进 Claude Code / Codex / Cursor”），然后对 AI 说“用 ${system.name} 风格实现这个界面”。Agent 会读取 STYLE.md 与 tokens.css。`,
    },
  ];

  const faqHtml = faqItems
    .map(
      (item) =>
        `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`,
    )
    .join('\n');

  const tokenTableRows = displayRows.length
    ? displayRows
    : system.vars
        .slice(0, 12)
        .map((v) => ({ name: v.name, value: v.value, note: '' }));

  const body = `<nav class="breadcrumb" aria-label="面包屑">
  <a href="${HOME_PATH}">首页</a><span>/</span><a href="${esc(system.categoryUrl)}">${esc(cat.name_cn)}</a><span>/</span><span>${esc(system.name)}</span>
</nav>
<header class="hero">
  <div class="hero-text">
    <p class="eyebrow">${esc(cat.name_cn)} · ${esc(system.year || '设计风格档案')}</p>
    <h1>${esc(system.name)}</h1>
    <p class="lede">${esc(system.oneLiner)}</p>
    ${tagsHtml(system.allTags.length ? system.allTags : system.tags, 12)}
    <div class="actions">
      ${system.demoUrl ? `<a class="btn primary" href="${esc(system.demoUrl)}" rel="noopener">查看在线 Demo ↗</a>` : ''}
      ${system.repo ? `<a class="btn" href="${esc(system.repo)}" rel="noopener">GitHub 源码 ↗</a>` : ''}
      <a class="btn" href="/for/claude-code/">装进 AI 工具</a>
    </div>
    <p class="note" style="margin-top:14px">来源：${esc(system.author || 'Design Atlas')}${system.license ? ` · ${esc(system.license)}` : ''} · ${esc(system.year || '')}</p>
  </div>
  <figure class="preview">
    ${system.previewExists ? `<img src="${esc(system.previewUrl)}" alt="${esc(system.name)} 界面预览图" width="800" height="500" loading="eager">` : ''}
    <figcaption>${esc(system.name)} 预览 · ${esc(system.previewRel)}</figcaption>
  </figure>
</header>

<section>
  <h2>风格定位</h2>
  ${system.style.intro ? `<p class="lede">${esc(system.style.intro)}</p>` : ''}
  <p>${esc(system.oneLiner)}</p>
  <p><strong>适合：</strong>${esc(system.suitable || system.bestFor || '直接作为该风格页面的视觉与 token 基线')}${system.notSuitable ? `<br><strong>不适合：</strong>${esc(system.notSuitable)}` : ''}</p>
  <p class="small muted">所属分类：<a href="${esc(system.categoryUrl)}">${esc(cat.name_cn)}（${esc(cat.name)}）</a> · 标签：${esc((system.allTags.length ? system.allTags : system.tags).join(' / ') || '—')}</p>
</section>

<section>
  <h2>核心色板</h2>
  ${swatchesHtml(colors)}
  <p class="small muted" style="margin-top:10px">配色取自 manifest.json${system.vars.length ? ` 与 tokens.css（共 ${system.vars.length} 个变量）` : ''}。点击色块可一键复制色值。</p>
</section>

<section class="two-col">
  <div class="panel">
    <h2>核心视觉特征</h2>
    ${system.features.length ? `<ol>${system.features.slice(0, 7).map((f) => `<li>${esc(truncate(f, 220))}</li>`).join('')}</ol>` : '<p class="muted">STYLE.md 未列出细项，请参考源仓库与预览图。</p>'}
  </div>
  <div class="panel">
    <h2>字体与排版</h2>
    <ul>${system.typography.items.map((t) => `<li><code>${esc(t)}</code></li>`).join('')}</ul>
    <p class="small muted">Key tokens 数量：${system.vars.length} · Token 表 ${system.tokenRows.length} 行 · 色板 ${colors.length} 色</p>
  </div>
</section>

<section>
  <h2>Do / Don't</h2>
  ${system.doDontDerived ? '<p class="note">该风格的 STYLE.md 未单独列出 Do / Don\'t 章节，以下条目根据 tokens 与适用场景自动整理。</p>' : ''}
  <div class="do-dont">
    <div class="do">
      <h3>✅ 应该做的</h3>
      <ul>${system.doList.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    </div>
    <div class="dont">
      <h3>❌ 不应该做的</h3>
      <ul>${system.dontList.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
    </div>
  </div>
</section>

<section>
  <h2>tokens.css 一键复制</h2>
  <div class="code-block">
    <button class="copy-btn" type="button" data-copy="tokens-css">复制 tokens.css</button>
    <pre><code id="tokens-css">${esc(fallbackTokens)}</code></pre>
  </div>
  ${system.vars.length === 0 ? '<p class="small muted" style="margin-top:10px">说明：该源仓库未暴露可自动提取的 CSS 变量（或仅使用内联类名），复制内容以 STYLE.md 中的 Token 说明与源仓库为准。</p>' : ''}
  ${tokenTableRows.length ? `<h3 style="margin-top:22px">关键 Token 速查</h3>
  <div class="table-wrap"><table>
    <thead><tr><th>Token</th><th>值</th><th>说明</th></tr></thead>
    <tbody>${tokenTableRows.map((r) => `<tr><td><code>${esc(r.name)}</code></td><td><code>${esc(truncate(r.value, 120))}</code></td><td>${esc(r.note || '—')}</td></tr>`).join('')}</tbody>
  </table></div>` : ''}
</section>

<section>
  <h2>1 行命令装进 Claude Code / Codex / Cursor</h2>
  <p class="muted">把 Design Atlas 作为 Agent Skill 链接进你的项目，Agent 就会先读 <code>STYLE.md</code> 和 <code>tokens.css</code>，再按 Do / Don't 写代码。已安装 skills CLI 的环境也可以运行 <code>npx skills add luogao/design-atlas</code>。</p>
  <div class="cmd-list">
    ${['claude-code', 'codex', 'cursor']
      .map(
        (agentId) => `<div class="cmd-row">
      <span class="cmd-label">${esc(agentById.get(agentId).name)}</span>
      <code id="cmd-${agentId}">${esc(INSTALL_CMDS[agentId])}</code>
      <button class="copy-btn" type="button" data-copy="cmd-${agentId}" style="position:static">复制</button>
    </div>`,
      )
      .join('')}
  </div>
  <p class="small muted" style="margin-top:12px">装好后直接对你的 AI 说：“用 ${esc(system.name)} 风格实现这个页面/组件。” 更多步骤见 <a href="/for/claude-code/">Claude Code</a> · <a href="/for/codex/">Codex</a> · <a href="/for/cursor/">Cursor</a>。</p>
</section>

<section class="faq">
  <h2>常见问题 FAQ</h2>
  ${faqHtml}
</section>

<section>
  <h2>同类相关风格</h2>
  <div class="card-grid">${related.map(cardHtml).join('\n')}</div>
  <p style="margin-top:16px"><a href="${esc(system.categoryUrl)}">查看全部 ${esc(cnStyleLabel(cat))} →</a></p>
</section>

<aside class="pro-cta">
  <div>
    <h2>Design Atlas Pro 套件</h2>
    <p>更多完整主题包、组件示例与持续更新的设计系统合集。</p>
  </div>
  <a class="btn primary" href="${STORE_URL_SAFE}" rel="noopener">查看 Pro 套件 ↗</a>
</aside>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: system.name,
      description: system.oneLiner,
      url: absUrl(system.styleUrl),
      image: absUrl(system.previewUrl),
      codeRepository: system.repo || GITHUB_REPO_SAFE,
      programmingLanguage: 'CSS',
      genre: cat.name,
      keywords: (system.allTags.length ? system.allTags : system.tags).join(', '),
      license: system.license || undefined,
      author: {
        '@type': 'Organization',
        name: system.author || 'Design Atlas',
      },
      dateCreated: system.year ? String(system.year) : undefined,
      isPartOf: {
        '@type': 'WebSite',
        name: 'Design Atlas',
        url: absUrl(HOME_PATH),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: absUrl(HOME_PATH) },
        { '@type': 'ListItem', position: 2, name: cat.name_cn, item: absUrl(system.categoryUrl) },
        { '@type': 'ListItem', position: 3, name: system.name, item: absUrl(system.styleUrl) },
      ],
    },
  ];

  return layout({
    title: `${system.name} — ${cnStyleLabel(cat)}与 CSS Tokens | Design Atlas`,
    description: truncate(
      `${system.name}：${system.oneLiner} 含 ${colors.length} 色配色板、${system.vars.length} 个 CSS 变量、Do/Don't 指南与 Claude Code / Codex / Cursor 一行安装命令。`,
      160,
    ),
    canonicalPath: system.styleUrl,
    ogImage: absUrl(system.previewUrl),
    body,
    jsonLd,
  });
}

// ---------------------------------------------------------------------------
// /categories/{cat}/
// ---------------------------------------------------------------------------

function renderCategoryPage(cat) {
  const list = [...(systemsByCategory.get(cat.id) || [])].sort(
    (a, b) => b.value - a.value || cmpStr(a.id, b.id),
  );
  const recommended = list.slice(0, 3);
  const compares = relatedComparesForCategory(cat.id, 8);
  const catMoodCounts = new Map();
  for (const s of list) {
    for (const mood of moods) {
      const sc = moodScore(s, mood);
      if (sc >= 3) catMoodCounts.set(mood.id, (catMoodCounts.get(mood.id) || 0) + 1);
    }
  }
  const topMoods = [...catMoodCounts.entries()]
    .sort((a, b) => b[1] - a[1] || cmpStr(a[0], b[0]))
    .slice(0, 6)
    .map(([moodId, count]) => ({ mood: moods.find((m) => m.id === moodId), count }))
    .filter((x) => x.mood);

  const firstPreview = list.find((s) => s.previewExists)?.previewUrl || '/gallery/apple-touch-icon.png';

  const rows = list
    .map((s) => {
      const typoTags = (s.allTags.length ? s.allTags : s.tags)
        .filter((t) => /serif|sans|mono|pixel|display|hand|script|segoe|cjk/i.test(t))
        .slice(0, 3)
        .join(' / ');
      return `<tr>
  <td><a href="${esc(s.styleUrl)}">${esc(s.name)}</a></td>
  <td>${esc(s.year || '—')}</td>
  <td>${esc(truncate(s.oneLiner, 70))}</td>
  <td>${swatchRowHtml(s.palette, 6)}</td>
  <td>${esc(typoTags || typographyText(s).slice(0, 28) || '—')}</td>
  <td>${esc(truncate(s.bestFor || s.suitable || '—', 70))}</td>
</tr>`;
    })
    .join('\n');

  const adviceHtml = recommended
    .map(
      (s, i) =>
        `<li><strong>${esc(['首选代表', '最易落地', '差异化之选'][i] || '推荐')}：<a href="${esc(s.styleUrl)}">${esc(s.name)}</a></strong> — ${esc(s.oneLiner)}（适合：${esc(truncate(s.bestFor || s.suitable || '通用界面', 60))}）</li>`,
    )
    .join('');

  const body = `<nav class="breadcrumb" aria-label="面包屑">
  <a href="${HOME_PATH}">首页</a><span>/</span><span>分类</span><span>/</span><span>${esc(cat.name_cn)}</span>
</nav>
<header class="hero">
  <div class="hero-text">
    <p class="eyebrow">Category · ${list.length} 个设计系统</p>
    <h1>${esc(cnStyleLabel(cat))}（${esc(cat.name)}）</h1>
    <p class="lede">${esc(cat.description || `${cnStyleLabel(cat)}合集`)}</p>
    <div class="actions">
      <a class="btn primary" href="/gallery/">在画廊中浏览 ↗</a>
      <a class="btn" href="/for/claude-code/">装进 AI 工具</a>
    </div>
  </div>
  ${list[0]?.previewExists ? `<figure class="preview"><img src="${esc(list[0].previewUrl)}" alt="${esc(list[0].name)} 预览" width="800" height="500" loading="eager"><figcaption>${esc(list[0].name)} · ${esc(cat.name)}</figcaption></figure>` : ''}
</header>

<section>
  <h2>选型建议</h2>
  <p>${esc(cat.name_cn)}共收录 ${list.length} 个设计系统。${esc(selectionGuidance(cat))}</p>
  <ol>${adviceHtml}</ol>
  ${topMoods.length ? `<div class="tags" style="margin-top:14px">${topMoods.map(({ mood, count }) => `<a class="pill-link" href="/moods/${mood.id}/">${esc(mood.name_cn)} ${count}</a>`).join('')}</div>` : ''}
</section>

<section>
  <h2>${esc(cnStyleLabel(cat))}对比表</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>风格</th><th>年份</th><th>一句话</th><th>主色板</th><th>字体线索</th><th>适用场景</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
</section>

<section>
  <h2>全部 ${list.length} 个${esc(cnStyleLabel(cat))}</h2>
  <div class="card-grid">
    ${list.map(cardHtml).join('\n')}
  </div>
</section>

${compares.length ? `<section>
  <h2>热门风格对比</h2>
  <div class="cards-mini">
    ${compares
      .map(
        (p) =>
          `<div class="compact-card"><a href="/compare/${esc(p.slug)}/">${esc(p.a.name)} vs ${esc(p.b.name)}</a><p>配色、字体与适用场景差异一目了然。</p></div>`,
      )
      .join('\n')}
  </div>
</section>` : ''}

<section>
  <h2>按情绪继续筛选</h2>
  <ul class="pill-list">${moods.map((m) => `<li><a class="pill-link" href="/moods/${m.id}/">${esc(m.name_cn)} ${esc(m.name_en)}</a></li>`).join('')}</ul>
</section>

<aside class="pro-cta">
  <div>
    <h2>需要完整主题包？</h2>
    <p>Design Atlas Pro 套件提供更多主题、组件示例与持续更新。</p>
  </div>
  <a class="btn primary" href="${STORE_URL_SAFE}" rel="noopener">查看 Pro 套件 ↗</a>
</aside>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${cnStyleLabel(cat)}合集（${cat.name}）`,
      description: cat.description,
      url: absUrl(`/categories/${cat.id}/`),
      image: absUrl(firstPreview),
      isPartOf: { '@type': 'WebSite', name: 'Design Atlas', url: absUrl(HOME_PATH) },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: s.name,
          url: absUrl(s.styleUrl),
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: absUrl(HOME_PATH) },
        { '@type': 'ListItem', position: 2, name: cat.name_cn, item: absUrl(`/categories/${cat.id}/`) },
      ],
    },
  ];

  return layout({
    title: `${cnStyleLabel(cat)}合集（${cat.name}）— ${list.length} 个 CSS 设计系统 | Design Atlas`,
    description: truncate(
      `${cat.description || cat.name_cn} 共收录 ${list.length} 个设计系统，提供对比表、配色板、字体线索与选型建议，可 1 行命令接入 Claude Code / Codex / Cursor。`,
      160,
    ),
    canonicalPath: `/categories/${cat.id}/`,
    ogImage: absUrl(firstPreview),
    body,
    jsonLd,
  });
}

function selectionGuidance(cat) {
  const map = {
    'os-interfaces': '按目标年代选：System 7 的灰度 bevel、Win98 的硬边浮雕、XP Luna 的圆角蓝色渐变、Win7 的 Aero 玻璃，各自对应明确的年代记忆。',
    'terminal-tui': '优先确认终端颜色与字体：荧光绿/琥珀单色适合黑客与监控界面，16 色 VGA 适合复古 DOS 与 BBS，等宽字体是共同底线。',
    gaming: '像素字体与有限色板是核心。8-bit 街机、Game Boy 四阶绿与 CS 1.6 军绿 HUD 的情绪差别很大，按游戏类型挑。',
    'design-movements': '设计运动类有完整理论支撑：Swiss 网格重秩序、Bauhaus 重几何、Memphis 重俏皮撞色、新粗野主义重硬边阴影。',
    'web-eras': 'Web 时代跨度最大。想复刻怀旧记忆选 GeoCities / Web 2.0 / Frutiger Aero；想做干净文档站选 classless / 极简库。',
    'retro-futurism': '复古未来强调“过去想象的未来”：霓虹、扫描线、切角与故障感。需要高识别度营销页时优先考虑。',
    'print-craft': '印刷工艺类适合内容型页面：Risograph 套色、Blueprint 蓝图、网格纸与纸面尺寸系统，重点是可读性与网格秩序。',
    art: '艺术风格类数量不多但视觉冲击强，适合海报、实验页面与品牌表达；落地时注意控制装饰面积，保证正文可读。',
  };
  return map[cat.id] || `可从代表风格入手，再按配色、字体与适用场景筛选最接近的一种。`;
}

// ---------------------------------------------------------------------------
// /moods/{mood}/
// ---------------------------------------------------------------------------

function renderMoodPage(mood) {
  const list = moodMatches.get(mood.id) || [];
  const recommended = list.slice(0, 3);
  const categoryIds = [...new Set(list.map((s) => s.category.id))];
  const firstPreview = list.find((s) => s.previewExists)?.previewUrl || '/gallery/apple-touch-icon.png';

  const rows = list
    .map(
      (s) => `<tr>
  <td><a href="${esc(s.styleUrl)}">${esc(s.name)}</a></td>
  <td><a href="${esc(s.categoryUrl)}">${esc(s.category.name_cn)}</a></td>
  <td>${esc(s.year || '—')}</td>
  <td>${esc(truncate(s.oneLiner, 76))}</td>
  <td>${swatchRowHtml(s.palette, 6)}</td>
  <td>${esc(typographyText(s).slice(0, 34))}</td>
</tr>`,
    )
    .join('\n');

  const adviceItems = recommended
    .map(
      (s, i) =>
        `<li><strong>${esc(['最匹配', '同样合适', '备选方向'][i] || '备选')}：<a href="${esc(s.styleUrl)}">${esc(s.name)}</a></strong> — ${esc(truncate(s.oneLiner, 90))}</li>`,
    )
    .join('');

  const body = `<nav class="breadcrumb" aria-label="面包屑">
  <a href="${HOME_PATH}">首页</a><span>/</span><span>情绪</span><span>/</span><span>${esc(mood.name_cn)}</span>
</nav>
<header class="hero">
  <div class="hero-text">
    <p class="eyebrow">Mood · ${list.length} 个匹配风格</p>
    <h1>${esc(mood.name_cn)}（${esc(mood.name_en)}）设计风格</h1>
    <p class="lede">${esc(mood.description)}</p>
    <div class="actions">
      <a class="btn primary" href="/gallery/">在画廊中浏览 ↗</a>
      <a class="btn" href="/for/claude-code/">装进 AI 工具</a>
    </div>
  </div>
  ${list[0]?.previewExists ? `<figure class="preview"><img src="${esc(list[0].previewUrl)}" alt="${esc(list[0].name)} 预览" width="800" height="500" loading="eager"><figcaption>${esc(list[0].name)} · ${esc(mood.name_cn)}</figcaption></figure>` : ''}
</header>

<section>
  <h2>选型建议</h2>
  <p>${esc(mood.advice)}</p>
  <ol>${adviceItems}</ol>
</section>

<section>
  <h2>${esc(mood.name_cn)}风格对比表</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>风格</th><th>分类</th><th>年份</th><th>一句话</th><th>主色板</th><th>字体线索</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
</section>

<section>
  <h2>全部 ${list.length} 个${esc(mood.name_cn)}风格</h2>
  <div class="card-grid">
    ${list.map(cardHtml).join('\n')}
  </div>
</section>

<section>
  <h2>相关分类</h2>
  <ul class="pill-list">${categoryIds.map((id) => {
    const c = categoryById.get(id);
    return c ? `<li><a class="pill-link" href="/categories/${c.id}/">${esc(c.name_cn)}</a></li>` : '';
  }).join('')}</ul>
</section>

<section>
  <h2>其他情绪维度</h2>
  <ul class="pill-list">${moods.map((m) => `<li><a class="pill-link" href="/moods/${m.id}/">${esc(m.name_cn)} ${esc(m.name_en)}</a></li>`).join('')}</ul>
</section>

<aside class="pro-cta">
  <div>
    <h2>Design Atlas Pro 套件</h2>
    <p>更多完整主题包与持续更新的风格合集。</p>
  </div>
  <a class="btn primary" href="${STORE_URL_SAFE}" rel="noopener">查看 Pro 套件 ↗</a>
</aside>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${mood.name_cn}（${mood.name_en}）设计风格合集`,
      description: mood.description,
      url: absUrl(`/moods/${mood.id}/`),
      image: absUrl(firstPreview),
      isPartOf: { '@type': 'WebSite', name: 'Design Atlas', url: absUrl(HOME_PATH) },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: list.length,
        itemListElement: list.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: s.name,
          url: absUrl(s.styleUrl),
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: absUrl(HOME_PATH) },
        { '@type': 'ListItem', position: 2, name: mood.name_cn, item: absUrl(`/moods/${mood.id}/`) },
      ],
    },
  ];

  return layout({
    title: `${mood.name_cn}设计风格（${mood.name_en} Mood）— ${list.length} 个 CSS 设计系统推荐 | Design Atlas`,
    description: truncate(
      `${mood.description} 共匹配 ${list.length} 个设计系统，含对比表、色板与 AI 工具安装指引。`,
      160,
    ),
    canonicalPath: `/moods/${mood.id}/`,
    ogImage: absUrl(firstPreview),
    body,
    jsonLd,
  });
}

// ---------------------------------------------------------------------------
// /compare/{a}-vs-{b}/
// ---------------------------------------------------------------------------

function renderComparePage(pair) {
  const { a, b, slug, catId } = pair;
  const cat = categoryById.get(catId) || a.category;
  const sharedTags = a.allTags.filter((t) => b.allTags.includes(t));
  const onlyA = a.allTags.filter((t) => !b.allTags.includes(t));
  const onlyB = b.allTags.filter((t) => !a.allTags.includes(t));
  const colorsA = new Set(a.palette.map((c) => c.toLowerCase()));
  const sharedColors = b.palette.filter((c) => colorsA.has(c.toLowerCase()));

  const row = (label, va, vb) => `<tr><th>${esc(label)}</th><td>${va}</td><td>${vb}</td></tr>`;

  const fontRow = row(
    '字体与排版',
    esc(typographyText(a)),
    esc(typographyText(b)),
  );
  const featureRow = row(
    '核心视觉特征',
    a.features.length
      ? `<ul class="small">${a.features.slice(0, 3).map((f) => `<li>${esc(truncate(f, 110))}</li>`).join('')}</ul>`
      : '<span class="muted">—</span>',
    b.features.length
      ? `<ul class="small">${b.features.slice(0, 3).map((f) => `<li>${esc(truncate(f, 110))}</li>`).join('')}</ul>`
      : '<span class="muted">—</span>',
  );
  const paletteRow = row(
    '主色板',
    swatchesHtml(a.palette),
    swatchesHtml(b.palette),
  );
  const tableRows = [
    row(
      '分类',
      `<a href="${esc(a.categoryUrl)}">${esc(a.category.name_cn)}</a>`,
      `<a href="${esc(b.categoryUrl)}">${esc(b.category.name_cn)}</a>`,
    ),
    row('年份', esc(a.year || '—'), esc(b.year || '—')),
    row('一句话', esc(a.oneLiner), esc(b.oneLiner)),
    row('来源与许可证', esc(`${a.author || 'Design Atlas'}${a.license ? ` · ${a.license}` : ''}`), esc(`${b.author || 'Design Atlas'}${b.license ? ` · ${b.license}` : ''}`)),
    fontRow,
    featureRow,
    paletteRow,
    row('适用场景', esc(a.bestFor || a.suitable || '—'), esc(b.bestFor || b.suitable || '—')),
    row('Token 数量', `${a.vars.length} 个 CSS 变量 · ${a.tokenRows.length} 行关键表`, `${b.vars.length} 个 CSS 变量 · ${b.tokenRows.length} 行关键表`),
    row(
      '标签',
      tagsHtml(a.allTags.length ? a.allTags : a.tags, 8) || '—',
      tagsHtml(b.allTags.length ? b.allTags : b.tags, 8) || '—',
    ),
  ].join('\n');

  const sharedSummary = [];
  if (sharedTags.length) sharedSummary.push(`共同标签：${sharedTags.join(' / ')}`);
  if (sharedColors.length) sharedSummary.push(`共同色值：${sharedColors.join(' ')}`);
  sharedSummary.push(`相同分类：${cat.name_cn}`);
  if (!sharedColors.length) sharedSummary.push('色板几乎没有重叠，视觉气质差异明显');

  const differs = [];
  differs.push(`${a.name} 提供 ${a.vars.length} 个 CSS 变量，${b.name} 提供 ${b.vars.length} 个`);
  if (onlyA.length) differs.push(`${a.name} 独有标签：${onlyA.slice(0, 5).join(' / ')}`);
  if (onlyB.length) differs.push(`${b.name} 独有标签：${onlyB.slice(0, 5).join(' / ')}`);
  differs.push(`${a.name} 的字体线索：${truncate(typographyText(a), 70)}`);
  differs.push(`${b.name} 的字体线索：${truncate(typographyText(b), 70)}`);

  const chooseA = [
    a.bestFor ? `你的场景是「${a.bestFor}」` : '',
    onlyA.length ? `你更看重 ${onlyA.slice(0, 3).join(' / ')} 这些特征` : '',
    a.features[0] ? `你想要「${truncate(a.features[0], 60)}」` : '',
  ].filter(Boolean);
  const chooseB = [
    b.bestFor ? `你的场景是「${b.bestFor}」` : '',
    onlyB.length ? `你更看重 ${onlyB.slice(0, 3).join(' / ')} 这些特征` : '',
    b.features[0] ? `你想要「${truncate(b.features[0], 60)}」` : '',
  ].filter(Boolean);

  const relatedPairs = relatedComparesForPair(pair, 6);
  const related = relatedStyles(a, 4).filter((x) => x.id !== b.id).slice(0, 3);

  const body = `<nav class="breadcrumb" aria-label="面包屑">
  <a href="${HOME_PATH}">首页</a><span>/</span><a href="${esc(`/categories/${catId}/`)}">${esc(cat.name_cn)}</a><span>/</span><span>${esc(a.name)} vs ${esc(b.name)}</span>
</nav>
<header class="hero">
  <div class="hero-text">
    <p class="eyebrow">Compare · ${esc(cat.name_cn)}</p>
    <h1>${esc(a.name)} vs ${esc(b.name)}</h1>
    <p class="lede">同为${esc(cnStyleLabel(cat))}，它们在配色、字体、视觉特征与适用场景上怎么选？下面按两份 STYLE.md 与 tokens.css 自动并排对比。</p>
    <div class="actions">
      <a class="btn primary" href="${esc(a.styleUrl)}">查看 ${esc(a.name)}</a>
      <a class="btn" href="${esc(b.styleUrl)}">查看 ${esc(b.name)}</a>
      <a class="btn" href="${esc(`/categories/${catId}/`)}">全部${esc(cnStyleLabel(cat))}</a>
    </div>
  </div>
  <div class="two-col">
    <figure class="preview">${a.previewExists ? `<img src="${esc(a.previewUrl)}" alt="${esc(a.name)} 预览" width="480" height="300" loading="eager">` : ''}<figcaption>${esc(a.name)}</figcaption></figure>
    <figure class="preview">${b.previewExists ? `<img src="${esc(b.previewUrl)}" alt="${esc(b.name)} 预览" width="480" height="300" loading="eager">` : ''}<figcaption>${esc(b.name)}</figcaption></figure>
  </div>
</header>

<section>
  <h2>并排对比表</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>维度</th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr></thead>
    <tbody>${tableRows}</tbody>
  </table></div>
</section>

<section class="two-col">
  <div class="panel">
    <h2>共同点</h2>
    <ul>${sharedSummary.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${sharedTags.length ? tagsHtml(sharedTags, 10) : ''}
  </div>
  <div class="panel">
    <h2>关键差异</h2>
    <ul>${differs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  </div>
</section>

<section>
  <h2>该怎么选？</h2>
  <div class="do-dont">
    <div class="do">
      <h3>选 ${esc(a.name)}，如果……</h3>
      <ul>${chooseA.map((x) => `<li>${esc(x)}</li>`).join('')}<li>想使用 <a href="${esc(a.styleUrl)}">${esc(a.name)} 的 tokens.css 与配色板</a></li></ul>
    </div>
    <div class="do">
      <h3>选 ${esc(b.name)}，如果……</h3>
      <ul>${chooseB.map((x) => `<li>${esc(x)}</li>`).join('')}<li>想使用 <a href="${esc(b.styleUrl)}">${esc(b.name)} 的 tokens.css 与配色板</a></li></ul>
    </div>
  </div>
  <p class="small muted" style="margin-top:12px">也可以两个都不选：回到 <a href="${esc(`/categories/${catId}/`)}">${esc(cat.name_cn)}分类页</a>，按年份、色板与适用场景继续筛选。</p>
</section>

<section class="two-col">
  <div class="panel">
    <h2>${esc(a.name)} 视觉特征</h2>
    ${a.features.length ? `<ul>${a.features.slice(0, 5).map((f) => `<li>${esc(truncate(f, 150))}</li>`).join('')}</ul>` : '<p class="muted">—</p>'}
    <p class="small muted">${esc(a.notSuitable ? `不适合：${a.notSuitable}` : `适合：${a.bestFor || a.suitable || '—'}`)}</p>
  </div>
  <div class="panel">
    <h2>${esc(b.name)} 视觉特征</h2>
    ${b.features.length ? `<ul>${b.features.slice(0, 5).map((f) => `<li>${esc(truncate(f, 150))}</li>`).join('')}</ul>` : '<p class="muted">—</p>'}
    <p class="small muted">${esc(b.notSuitable ? `不适合：${b.notSuitable}` : `适合：${b.bestFor || b.suitable || '—'}`)}</p>
  </div>
</section>

${relatedPairs.length ? `<section>
  <h2>相关对比</h2>
  <div class="cards-mini">
    ${relatedPairs
      .map(
        (p) =>
          `<div class="compact-card"><a href="/compare/${esc(p.slug)}/">${esc(p.a.name)} vs ${esc(p.b.name)}</a><p>${esc(categoryById.get(p.catId)?.name_cn || '')}</p></div>`,
      )
      .join('\n')}
  </div>
</section>` : ''}

<section>
  <h2>相关风格入口</h2>
  <div class="cards-mini">
    ${miniCardHtml(a)}
    ${miniCardHtml(b)}
    ${related.map(miniCardHtml).join('\n')}
  </div>
</section>

<aside class="pro-cta">
  <div>
    <h2>Design Atlas Pro 套件</h2>
    <p>更多完整主题包与设计系统合集，助你快速定下视觉方向。</p>
  </div>
  <a class="btn primary" href="${STORE_URL_SAFE}" rel="noopener">查看 Pro 套件 ↗</a>
</aside>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `${a.name} vs ${b.name} — 风格对比`,
      description: `${a.name} 与 ${b.name} 的配色、字体、视觉特征与适用场景对比。`,
      url: absUrl(`/compare/${slug}/`),
      image: absUrl(a.previewExists ? a.previewUrl : b.previewUrl),
      isPartOf: { '@type': 'WebSite', name: 'Design Atlas', url: absUrl(HOME_PATH) },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 2,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: a.name, url: absUrl(a.styleUrl) },
          { '@type': 'ListItem', position: 2, name: b.name, url: absUrl(b.styleUrl) },
        ],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: absUrl(HOME_PATH) },
        { '@type': 'ListItem', position: 2, name: cat.name_cn, item: absUrl(`/categories/${catId}/`) },
        { '@type': 'ListItem', position: 3, name: `${a.name} vs ${b.name}`, item: absUrl(`/compare/${slug}/`) },
      ],
    },
  ];

  return layout({
    title: `${a.name} vs ${b.name} — ${cnStyleLabel(cat)}对比与选型建议 | Design Atlas`,
    description: truncate(
      `${a.name} 与 ${b.name} 同属${cnStyleLabel(cat)}：对比配色、字体、视觉特征、Do/Don't 与适用场景，帮你快速决定用哪一个。`,
      160,
    ),
    canonicalPath: `/compare/${slug}/`,
    ogImage: absUrl(a.previewExists ? a.previewUrl : b.previewUrl),
    body,
    jsonLd,
  });
}

// ---------------------------------------------------------------------------
// /for/{agent}/
// ---------------------------------------------------------------------------

function renderAgentPage(agent) {
  const curated = curatedStylesForAgent(agent, 8);
  const sampleStyle = curated[0];
  const sampleName = sampleStyle ? sampleStyle.name : '极简';
  const stepsHtml = agent.steps
    .map((s) => s.replace('{style}', sampleName))
    .map((s, i) => {
      let extra = '';
      if (i === 0) {
        extra = `<div class="code-block" style="margin-top:10px"><button class="copy-btn" type="button" data-copy="install-${agent.id}">复制命令</button><pre><code id="install-${agent.id}">${esc(INSTALL_CMDS[agent.id])}</code></pre></div>`;
      }
      if (agent.id === 'tailwind' && i === 1) {
        const sampleId = esc(sampleStyle ? sampleStyle.id : 'rds-01-mac-system-7');
        extra = `<div class="code-block" style="margin-top:10px"><button class="copy-btn" type="button" data-copy="tw-import">复制示例</button><pre><code id="tw-import">/* 先复制安装好的 tokens；仓库由第 1 步克隆到 ~/.design-atlas */
/* mkdir -p design-atlas && cp ~/.design-atlas/systems/${sampleId}/tokens.css design-atlas/tokens.css */
@import "tailwindcss";
@import "./design-atlas/tokens.css";

@theme {
  /* 将 tokens.css 中的变量映射为 Tailwind 主题变量 */
  --font-display: var(--font-sys, Georgia, serif);
}</code></pre></div>`;
      }
      if (i === 2) {
        extra = `<p class="small muted" style="margin-top:8px">示例提示词：<code>先读 design-atlas SKILL.md，选一个 ${esc(sampleName)} 风格，按它的 tokens.css 与 Do / Don't 实现这个页面。</code></p>`;
      }
      return `<li><h3>步骤 ${i + 1}</h3><p>${esc(s)}</p>${extra}</li>`;
    })
    .join('\n');

  const painCards = agent.painPoints
    .map((p) => `<div class="panel"><p style="margin:0">${esc(p)}</p></div>`)
    .join('\n');

  const faq = [
    {
      q: '为什么 AI 生成的 UI 总看起来一样？',
      a: '模型默认会落回训练数据里最常见的通用模板（紫蓝渐变、Inter 字体、圆角卡片）。Design Atlas 把 100+ 种有明确来源的视觉风格、精确色板、字体栈和 Do / Don\'t 整理成 Agent 可直接读取的文件，让 AI 先做风格决策再写代码。',
    },
    {
      q: `在 ${agent.name} 中使用 Design Atlas 需要 API Key 或启动服务吗？`,
      a: '不需要。Design Atlas 是纯本地文件 Skill：一行命令把仓库克隆到本机并 symlink 到对应工具的技能目录，Agent 直接读取 manifest.json、STYLE.md 与 tokens.css。',
    },
    {
      q: 'Design Atlas 里的风格可以商用吗？',
      a: '每个风格都标注了源仓库、作者与许可证。使用前请核对对应源仓库的许可证条款；Design Atlas 本身只做索引与整理，不改变原始授权。',
    },
  ];

  const faqHtml = faq
    .map((item) => `<details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`)
    .join('\n');

  const body = `<nav class="breadcrumb" aria-label="面包屑">
  <a href="${HOME_PATH}">首页</a><span>/</span><span>AI 工具</span><span>/</span><span>${esc(agent.name)}</span>
</nav>
<header class="hero">
  <div class="hero-text">
    <p class="eyebrow">For ${esc(agent.name)}</p>
    <h1>${esc(agent.h1)}</h1>
    <p class="lede">${esc(agent.lede)}</p>
    <div class="tags"><span class="tag">Agent Skill</span><span class="tag">零服务</span><span class="tag">${systems.length} 个设计系统</span><span class="tag">CSS Tokens</span></div>
    <div class="actions">
      <a class="btn primary" href="#install">3 步安装</a>
      <a class="btn" href="/gallery/">浏览画廊 ↗</a>
      <a class="btn" href="${STORE_URL_SAFE}" rel="noopener">Pro 套件 ↗</a>
    </div>
  </div>
  ${sampleStyle?.previewExists ? `<figure class="preview"><img src="${esc(sampleStyle.previewUrl)}" alt="${esc(sampleStyle.name)} 预览" width="800" height="500" loading="eager"><figcaption>精选风格示例：${esc(sampleStyle.name)}</figcaption></figure>` : ''}
</header>

<section>
  <h2>AI 通用 UI 的 3 个老毛病</h2>
  <p class="muted">AI 不是不会写 CSS，而是缺少“什么是好看的”的具体参照。通用 UI 往往不是因为能力不足，而是因为没有先选定一种设计语言。</p>
  <div class="grid-3">${painCards}</div>
</section>

<section id="install">
  <h2>3 步把 Design Atlas 装进 ${esc(agent.name)}</h2>
  <ol class="steps">${stepsHtml}</ol>
  <p class="small muted" style="margin-top:12px">也可以使用 skills CLI：<code>npx skills add luogao/design-atlas</code>。安装后 Skill 位于 <code>${esc(agent.skillPath)}</code>（相对你的项目根目录）。</p>
</section>

<section>
  <h2>为 ${esc(agent.name)} 精选的风格入口</h2>
  <p class="muted">以下风格按内容完整度与「${esc(agent.name)} 常见任务」相关度确定性选出，均带预览图、STYLE.md、tokens.css 与一行安装命令。</p>
  <div class="card-grid">${curated.map(cardHtml).join('\n')}</div>
  <p style="margin-top:14px"><a href="/categories/web-eras/">浏览全部 8 大分类 →</a> · <a href="/moods/minimal/">按情绪筛选 →</a></p>
</section>

<section class="panel">
  <h2>安装后的第一条提示词</h2>
  <div class="code-block">
    <button class="copy-btn" type="button" data-copy="prompt-${agent.id}">复制提示词</button>
    <pre><code id="prompt-${agent.id}">先读 design-atlas 的 SKILL.md，选择一种 ${esc(sampleName)} 风格，读取对应系统的 STYLE.md 和 tokens.css，然后按 Do / Don't 实现这个页面。不要使用默认的紫色渐变和通用圆角卡片。</code></pre>
  </div>
</section>

<section class="faq">
  <h2>常见问题 FAQ</h2>
  ${faqHtml}
</section>

<section>
  <h2>其他 AI 工具接入</h2>
  <ul class="pill-list">
    ${AGENTS.map((a) => `<li><a class="pill-link" href="/for/${a.id}/">${esc(a.name)}${a.id === agent.id ? '（当前）' : ''}</a></li>`).join('')}
  </ul>
</section>

<aside class="pro-cta">
  <div>
    <h2>Design Atlas Pro 套件</h2>
    <p>需要更完整的主题包、组件示例和持续更新？Pro 套件入口已预留。</p>
  </div>
  <a class="btn primary" href="${STORE_URL_SAFE}" rel="noopener">前往 gaogao.dev/store ↗</a>
</aside>`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: agent.title,
      description: `${agent.lede} 3 步安装 Design Atlas Skill，精选 ${curated.length} 个设计风格入口。`,
      url: absUrl(`/for/${agent.id}/`),
      image: absUrl(sampleStyle?.previewUrl || '/gallery/apple-touch-icon.png'),
      isPartOf: { '@type': 'WebSite', name: 'Design Atlas', url: absUrl(HOME_PATH) },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `3 步把 Design Atlas 装进 ${agent.name}`,
      totalTime: 'PT2M',
      step: agent.steps.map((stepText, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: `步骤 ${i + 1}`,
        text: stepText.replace('{style}', sampleName),
        url: absUrl(`/for/${agent.id}/#install`),
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];

  return layout({
    title: `${agent.title} | Design Atlas`,
    description: truncate(
      `${agent.lede} 3 步安装 Skill，1 行命令接入，精选风格直接可用。`,
      160,
    ),
    canonicalPath: `/for/${agent.id}/`,
    ogImage: absUrl(sampleStyle?.previewUrl || '/gallery/apple-touch-icon.png'),
    body,
    jsonLd,
  });
}

// ---------------------------------------------------------------------------
// sitemap.xml & robots.txt
// ---------------------------------------------------------------------------

function renderSitemap(urlEntries) {
  const urls = urlEntries
    .map(
      (entry) => `  <url>
    <loc>${esc(entry.loc)}</loc>
    <lastmod>${esc(entry.lastmod)}</lastmod>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

const ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /collector/
Disallow: /scripts/
Disallow: /server/
Disallow: /_templates/
Disallow: /_vendor/

Sitemap: ${SITE}/sitemap.xml
`;

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const started = Date.now();

  // Safety: never wipe directories that contain tracked files.
  for (const rel of OWNED_OUTPUTS) {
    fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
  }

  // Shared stylesheet
  fs.mkdirSync(resolveInsideRoot('seo', 'seo output dir'), { recursive: true });
  fs.writeFileSync(resolveInsideRoot('seo/seo.css', 'seo stylesheet'), SEO_CSS);

  // 1. Style pages
  for (const system of systems) {
    const html = renderStylePage(system);
    if (html.includes('__EMPTY__')) throw new Error(`Unexpected placeholder in ${system.id}`);
    writePage('style', `styles/${assertSafeSlug(system.id, 'system id')}/index.html`, html);
  }

  // 2. Category pages
  for (const cat of rawCategories) {
    writePage('category', `categories/${assertSafeSlug(cat.id, 'category id')}/index.html`, renderCategoryPage(cat));
  }

  // 3. Mood pages
  for (const mood of moods) {
    writePage('mood', `moods/${assertSafeSlug(mood.id, 'mood id')}/index.html`, renderMoodPage(mood));
  }

  // 4. Compare pages
  for (const pair of comparePairs) {
    writePage('compare', `compare/${assertSafeSlug(pair.slug, 'compare slug')}/index.html`, renderComparePage(pair));
  }

  // 5. For-agent pages
  for (const agent of AGENTS) {
    writePage('for', `for/${assertSafeSlug(agent.id, 'agent id')}/index.html`, renderAgentPage(agent));
  }

  // 6. sitemap.xml (public homepage /gallery/ + every generated page)
  const lastmod = BUILD_LASTMOD;
  const sitemapEntries = [{ loc: `${SITE}${HOME_PATH}`, lastmod }, ...pages.map((p) => ({ loc: absUrl(p.urlPath), lastmod: p.lastmod || lastmod }))];
  fs.writeFileSync(resolveInsideRoot('sitemap.xml', 'sitemap'), renderSitemap(sitemapEntries));

  // 7. robots.txt
  fs.writeFileSync(resolveInsideRoot('robots.txt', 'robots.txt'), ROBOTS_TXT);

  const count = (type) => pages.filter((p) => p.type === type).length;
  const umamiOn = Boolean(umamiConfig());

  console.log('Design Atlas pSEO build complete');
  console.log(`  styles     : ${count('style')} / ${systems.length} manifest systems`);
  console.log(`  categories : ${count('category')} / ${rawCategories.length}`);
  console.log(`  moods      : ${count('mood')} / ${moods.length}`);
  console.log(`  compare    : ${count('compare')} (target ${COMPARE_TARGET}, allowed ${MIN_COMPARE_PAGES}-${MAX_COMPARE_PAGES})`);
  console.log(`  for        : ${count('for')} / ${AGENTS.length}`);
  console.log(`  sitemap    : ${sitemapEntries.length} URLs (1 home ${HOME_PATH} + ${pages.length} generated pages)`);
  console.log(`  lastmod    : ${lastmod}${manifest.updated ? '' : ' (deterministic fallback)'}`);
  console.log(`  umami      : ${umamiOn ? 'injected' : 'disabled (both UMAMI_SCRIPT_URL=https://... and UMAMI_WEBSITE_ID required)'}`);
  console.log(`  elapsed    : ${Date.now() - started} ms`);

  if (comparePairs.length < MIN_COMPARE_PAGES || comparePairs.length > MAX_COMPARE_PAGES) {
    throw new Error(
      `Compare page count ${comparePairs.length} outside allowed ${MIN_COMPARE_PAGES}-${MAX_COMPARE_PAGES}`,
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}

export { safeHttpUrl, assertSafeSlug, cnStyleLabel, cmpStr };
