#!/usr/bin/env node
/**
 * Design Atlas — pSEO page acceptance verifier
 * --------------------------------------------
 * Zero-dependency Node ESM script. Run after `npm run build`.
 *
 * Asserts:
 *   1. 100% of manifest.json systems have /styles/{id}/index.html.
 *   2. Every generated HTML page has non-empty <title>, <h1>, canonical link
 *      (matching its URL) and at least one valid JSON-LD block.
 *   3. Zero dead internal links / images (styles, categories, moods, compare,
 *      for, preview.png, stylesheet, favicon, ...), and every same-origin
 *      https://design-atlas.com/... link resolves to a real file.
 *   4. sitemap.xml URL count equals 1 homepage (/gallery/) + all generated
 *      pages, with exact set equality and canonical https://design-atlas.com
 *      URLs.
 *   5. Structure matches the spec: exact category ID set (8), exact mood ID
 *      set (9), 4 agents, 40–60 compare pages with no reverse-duplicate pairs
 *      (a-vs-b / b-vs-a), and style pages carry the required SEO blocks.
 *   6. The public homepage /gallery/index.html exists, is not a redirect, and
 *      declares its self-referencing canonical.
 *   7. Umami script is injected only when both env vars are set (https URL)
 *      and never as an empty tag when unset.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://design-atlas.com';
const HOME_PATH = '/gallery/';

const errors = [];
const warnings = [];
const checks = [];

function fail(message) {
  errors.push(message);
}
function pass(name, detail = '') {
  checks.push(detail ? `${name}: ${detail}` : name);
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function exists(rel) {
  try {
    return fs.statSync(path.join(ROOT, rel)).isFile();
  } catch {
    return false;
  }
}

function walkHtml(dirRel) {
  const dirAbs = path.join(ROOT, dirRel);
  const out = [];
  if (!fs.existsSync(dirAbs)) return out;
  const stack = [dirAbs];
  while (stack.length) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const abs = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(abs);
      else if (entry.isFile() && entry.name.endsWith('.html')) {
        out.push(path.relative(ROOT, abs).split(path.sep).join('/'));
      }
    }
  }
  return out.sort();
}

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(html) {
  return decodeEntities(String(html).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(tag))) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function resolveInternal(rawUrl, fromRelFile) {
  let value = rawUrl.trim();
  if (!value) return { skip: true };
  if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(value)) return { skip: true };
  if (value.startsWith('#')) return { skip: true };
  value = value.replace(/[?#].*$/, '');
  if (!value) return { skip: true };
  let relTarget;
  if (value.startsWith('/')) {
    relTarget = value.slice(1);
  } else {
    const fromDir = path.posix.dirname(fromRelFile);
    relTarget = path.posix.normalize(path.posix.join(fromDir, value));
  }
  relTarget = relTarget.replace(/^\.\//, '');
  if (value.endsWith('/') || relTarget === '') {
    const dir = relTarget.replace(/\/+$/, '');
    return { path: path.posix.join(dir, 'index.html'), shown: value };
  }
  // Directory-style internal links may omit trailing slash.
  if (exists(relTarget)) return { path: relTarget, shown: value };
  const asIndex = path.posix.join(relTarget, 'index.html');
  if (exists(asIndex)) return { path: asIndex, shown: value };
  return { path: relTarget, shown: value };
}

// ---------------------------------------------------------------------------
// Load manifest & discover generated pages
// ---------------------------------------------------------------------------

const manifest = readJson('manifest.json');
const systems = manifest.systems || [];
const categories = manifest.categories || [];
const moods = manifest.tag_dimensions?.mood || [];

const styleFiles = walkHtml('styles');
const categoryFiles = walkHtml('categories');
const moodFiles = walkHtml('moods');
const compareFiles = walkHtml('compare');
const forFiles = walkHtml('for');

const knownGroups = {
  styles: styleFiles,
  categories: categoryFiles,
  moods: moodFiles,
  compare: compareFiles,
  for: forFiles,
};
const allGeneratedFiles = [
  ...styleFiles,
  ...categoryFiles,
  ...moodFiles,
  ...compareFiles,
  ...forFiles,
];

// 1. 100% manifest coverage
{
  const missing = [];
  for (const s of systems) {
    const rel = `styles/${s.id}/index.html`;
    if (!exists(rel)) missing.push(rel);
  }
  if (missing.length) fail(`Missing style pages for ${missing.length} systems: ${missing.slice(0, 8).join(', ')}`);
  else pass('manifest coverage', `${systems.length}/${systems.length} systems have /styles/{id}/index.html`);

  // Extra unexpected style dirs/pages
  const expectedStyle = new Set(systems.map((s) => `styles/${s.id}/index.html`));
  const extraStyle = styleFiles.filter((f) => !expectedStyle.has(f));
  if (extraStyle.length) fail(`Unexpected extra style pages: ${extraStyle.slice(0, 5).join(', ')}`);
}

// 2. Structure counts + exact ID sets
{
  const actualCategoryIds = new Set(categoryFiles.map((f) => f.split('/')[1]));
  const expectedCategoryIds = new Set(categories.map((c) => c.id));
  const missingCats = [...expectedCategoryIds].filter((id) => !actualCategoryIds.has(id)).sort();
  const extraCats = [...actualCategoryIds].filter((id) => !expectedCategoryIds.has(id)).sort();
  if (missingCats.length || extraCats.length) {
    fail(`Category page ID mismatch: missing [${missingCats.join(', ')}], extra [${extraCats.join(', ')}]`);
  } else {
    pass('category IDs', `${categories.length} exact match (${[...expectedCategoryIds].sort().join(', ')})`);
  }

  const actualMoodIds = new Set(moodFiles.map((f) => f.split('/')[1]));
  const expectedMoodIds = new Set(moods);
  const missingMoods = [...expectedMoodIds].filter((id) => !actualMoodIds.has(id)).sort();
  const extraMoods = [...actualMoodIds].filter((id) => !expectedMoodIds.has(id)).sort();
  if (missingMoods.length || extraMoods.length) {
    fail(`Mood page ID mismatch: missing [${missingMoods.join(', ')}], extra [${extraMoods.join(', ')}]`);
  } else {
    pass('mood IDs', `${expectedMoodIds.size} exact match (${[...expectedMoodIds].sort().join(', ')})`);
  }

  if (compareFiles.length < 40 || compareFiles.length > 60) {
    fail(`Compare page count ${compareFiles.length} outside required 40-60 range`);
  } else pass('compare count', `${compareFiles.length} (within 40-60)`);

  const seenPairs = new Map();
  for (const f of compareFiles) {
    const slug = f.split('/')[1];
    const parts = String(slug).split('-vs-');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      fail(`Invalid compare slug (expected a-vs-b): ${slug}`);
      continue;
    }
    const [a, b] = parts;
    if (a === b) fail(`Compare page compares a system with itself: ${slug}`);
    const unordered = [a, b].sort().join('\u0000');
    if (seenPairs.has(unordered)) {
      fail(`Duplicate/reverse compare pair: ${slug} duplicates ${seenPairs.get(unordered)}`);
    } else {
      seenPairs.set(unordered, slug);
    }
  }
  if (seenPairs.size === compareFiles.length) {
    pass('compare pairs', 'unique unordered pairs, no a-vs-b / b-vs-a duplication');
  }

  const agents = ['claude-code', 'codex', 'cursor', 'tailwind'];
  const actualAgentIds = new Set(forFiles.map((f) => f.split('/')[1]));
  const missingAgents = agents.filter((a) => !exists(`for/${a}/index.html`));
  const extraAgents = [...actualAgentIds].filter((a) => !agents.includes(a)).sort();
  if (missingAgents.length || extraAgents.length || forFiles.length !== agents.length) {
    fail(`/for/ pages invalid: found ${forFiles.length}, missing ${missingAgents.join(', ') || 'none'}, extra ${extraAgents.join(', ') || 'none'}`);
  } else pass('for count', `${forFiles.length}`);

  // Public homepage: gallery/index.html must exist, be a real page (not the
  // root redirect), and self-canonicalize to https://design-atlas.com/gallery/.
  {
    const galleryRel = 'gallery/index.html';
    if (!exists(galleryRel)) {
      fail(`Missing homepage ${galleryRel}`);
    } else {
      const galleryHtml = fs.readFileSync(path.join(ROOT, galleryRel), 'utf8');
      const isRedirect =
        /<meta[^>]+http-equiv=["']?refresh/i.test(galleryHtml) ||
        /location\.(?:replace|href)\s*\(/i.test(galleryHtml);
      if (isRedirect) fail(`${galleryRel} must be a real homepage, not a redirect page`);
      const canonicalMatch = galleryHtml.match(
        /<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i,
      );
      const canonical = canonicalMatch ? decodeEntities(canonicalMatch[1]) : '';
      if (canonical !== `${SITE}${HOME_PATH}`) {
        fail(`${galleryRel}: canonical ${canonical || '(missing)'} != ${SITE}${HOME_PATH}`);
      } else if (!isRedirect) {
        pass('homepage canonical', `${SITE}${HOME_PATH}`);
      }
    }
  }

  if (!exists('seo/seo.css')) fail('Missing /seo/seo.css');
  if (!exists('robots.txt')) fail('Missing /robots.txt');
  else {
    const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
    if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) {
      fail('robots.txt missing Sitemap: https://design-atlas.com/sitemap.xml');
    } else pass('robots.txt', 'Sitemap declared');
  }
}

// 3. Per-page assertions + internal link graph
const linkTotals = { internal: 0, external: 0, checkedFiles: 0 };
const deadLinks = [];
const deadSameDomain = [];
let sameDomainLinks = 0;
let stylePagesWithPreview = 0;
let stylePagesWithFourRelated = 0;
let stylePagesWithRequiredBlocks = 0;
let pagesWithGaogaoFooter = 0;
let pagesWithProLink = 0;

const umamiSrc = (process.env.UMAMI_SCRIPT_URL || '').trim();
const umamiId = (process.env.UMAMI_WEBSITE_ID || '').trim();
const umamiExpected = Boolean(umamiSrc && umamiId);

for (const group of Object.keys(knownGroups)) {
  for (const file of knownGroups[group]) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    linkTotals.checkedFiles += 1;

    // URL path of page
    const urlPath = `/${path.posix.dirname(file)}/`;
    const isStyle = group === 'styles';
    const styleId = isStyle ? file.split('/')[1] : null;
    const manifestSystem = isStyle ? systems.find((s) => s.id === styleId) : null;

    // <title>
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeEntities(titleMatch[1]).trim() : '';
    if (!title) fail(`${file}: empty/missing <title>`);

    // <h1>
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const h1 = h1Match ? stripTags(h1Match[1]) : '';
    if (!h1) fail(`${file}: empty/missing <h1>`);

    // canonical
    const canonicalMatch = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
    const canonical = canonicalMatch ? decodeEntities(canonicalMatch[1]) : '';
    if (!canonical) fail(`${file}: missing canonical`);
    else if (canonical !== `${SITE}${urlPath}`) {
      fail(`${file}: canonical ${canonical} != ${SITE}${urlPath}`);
    }

    // OG / Twitter meta
    for (const prop of ['og:title', 'og:description', 'og:url', 'og:image']) {
      if (!html.includes(`property="${prop}"`)) fail(`${file}: missing ${prop}`);
    }
    for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
      if (!html.includes(`name="${name}"`)) fail(`${file}: missing ${name}`);
    }

    // JSON-LD
    const ldMatches = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if (!ldMatches.length) fail(`${file}: missing JSON-LD`);
    else {
      for (let i = 0; i < ldMatches.length; i += 1) {
        try {
          const obj = JSON.parse(ldMatches[i][1]);
          if (!obj || typeof obj !== 'object') throw new Error('not an object');
          if (!obj['@context'] || !String(obj['@context']).includes('schema.org')) {
            throw new Error('missing schema.org @context');
          }
          if (!obj['@type']) throw new Error('missing @type');
        } catch (err) {
          fail(`${file}: invalid JSON-LD block #${i + 1}: ${err.message}`);
        }
      }
    }

    // Style page specifics
    if (isStyle && manifestSystem) {
      const expectedOgImage = `${SITE}/${manifestSystem.preview.replace(/^\/+/, '')}`;
      if (!html.includes(`property="og:image" content="${expectedOgImage}"`)) {
        fail(`${file}: og:image does not reference preview.png (${expectedOgImage})`);
      }
      if (!html.includes(`name="twitter:image" content="${expectedOgImage}"`)) {
        fail(`${file}: twitter:image does not reference preview.png (${expectedOgImage})`);
      }
      if (!html.includes('"SoftwareSourceCode"') || !html.includes('"@type":"FAQPage"')) {
        fail(`${file}: missing SoftwareSourceCode or FAQPage JSON-LD`);
      }
      const previewUrl = `/${manifestSystem.preview.replace(/^\/+/, '')}`;
      if (html.includes(`<img src="${previewUrl}"`)) stylePagesWithPreview += 1;
      else fail(`${file}: missing <img> for ${previewUrl}`);

      const requiredCopy = [
        'data-copy="tokens-css"',
        'data-copy="cmd-claude-code"',
        'data-copy="cmd-codex"',
        'data-copy="cmd-cursor"',
        'tokens.css 一键复制',
        '1 行命令装进 Claude Code / Codex / Cursor',
      ];
      if (requiredCopy.every((snippet) => html.includes(snippet))) stylePagesWithRequiredBlocks += 1;
      else fail(`${file}: missing required copy/install blocks`);

      const relatedStart = html.indexOf('<h2>同类相关风格</h2>');
      const relatedEnd = relatedStart >= 0 ? html.indexOf('</section>', relatedStart) : -1;
      if (relatedStart >= 0 && relatedEnd > relatedStart) {
        const chunk = html.slice(relatedStart, relatedEnd);
        const ids = [...chunk.matchAll(/href="\/styles\/([^/"]+)\/"/g)]
          .map((m) => m[1])
          .filter((id) => id !== styleId);
        const unique = [...new Set(ids)];
        if (unique.length >= 4) stylePagesWithFourRelated += 1;
        else fail(`${file}: only ${unique.length} related style links in related section (need 4)`);
      } else {
        fail(`${file}: missing related styles section`);
      }
    }

    if (/href="https:\/\/gaogao\.dev\/?"/.test(html) && html.includes('class="site-footer"')) {
      pagesWithGaogaoFooter += 1;
    } else {
      fail(`${file}: footer missing link to https://gaogao.dev`);
    }

    if (group === 'for') {
      if (html.includes('https://gaogao.dev/store')) pagesWithProLink += 1;
      else fail(`${file}: missing Pro link https://gaogao.dev/store`);
    }

    // Umami injection rule
    if (umamiExpected) {
      if (!html.includes(`src="${umamiSrc}"`) || !html.includes(`data-website-id="${umamiId}"`)) {
        fail(`${file}: expected Umami script injection when env vars are set`);
      }
    } else {
      if (/<script[^>]*data-website-id=/i.test(html)) {
        fail(`${file}: Umami script present even though env vars are not both set`);
      }
      if (/<script[^>]*\bsrc=["']\s*["']/i.test(html)) {
        fail(`${file}: empty script src found`);
      }
    }

    // Internal links: <a href>, <img src>, <link href>, <script src>
    const attrRegex = /<(a|img|link|script)\b[^>]*\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    let m;
    while ((m = attrRegex.exec(html))) {
      const tag = m[1].toLowerCase();
      const rawUrl = decodeEntities(m[3] ?? m[4] ?? '');
      if (!rawUrl || rawUrl.startsWith('#')) continue;
      if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(rawUrl)) {
        linkTotals.external += 1;
        continue;
      }
      const resolved = resolveInternal(rawUrl, file);
      if (resolved.skip) continue;
      linkTotals.internal += 1;
      if (!exists(resolved.path)) {
        deadLinks.push({ page: file, tag, href: rawUrl, resolved: resolved.path });
      }
    }

    // Same-domain absolute URLs (canonical, OG, JSON-LD, absolute links) must
    // resolve to a real file in the deployed assets tree.
    const siteUrlRe = /https:\/\/design-atlas\.com(\/[^"'\s<>\\)]*)?/g;
    let sm;
    while ((sm = siteUrlRe.exec(html))) {
      let pathname = decodeEntities(sm[1] || '/').replace(/[?#].*$/, '');
      if (!pathname) pathname = '/';
      let relTarget = pathname.replace(/^\/+/, '');
      let target;
      if (pathname.endsWith('/')) {
        target = path.posix.join(relTarget, 'index.html');
      } else if (exists(relTarget)) {
        target = relTarget;
      } else if (exists(path.posix.join(relTarget, 'index.html'))) {
        target = path.posix.join(relTarget, 'index.html');
      } else {
        target = relTarget;
      }
      sameDomainLinks += 1;
      if (!exists(target)) {
        deadSameDomain.push({
          page: file,
          url: `${SITE}${pathname}`,
          resolved: target,
        });
      }
    }
  }
}

if (deadSameDomain.length) {
  for (const d of deadSameDomain.slice(0, 30)) {
    fail(`Dead same-domain URL in ${d.page}: ${d.url} -> ${d.resolved}`);
  }
  if (deadSameDomain.length > 30) fail(`... and ${deadSameDomain.length - 30} more dead same-domain URLs`);
} else {
  pass('same-domain absolute URLs', `0 dead across ${linkTotals.checkedFiles} pages (${sameDomainLinks} URLs)`);
}

if (deadLinks.length) {
  for (const d of deadLinks.slice(0, 30)) {
    fail(`Dead internal link in ${d.page}: <${d.tag}> ${d.href} -> ${d.resolved}`);
  }
  if (deadLinks.length > 30) fail(`... and ${deadLinks.length - 30} more dead links`);
} else {
  pass('internal links', `0 dead links across ${linkTotals.checkedFiles} pages (${linkTotals.internal} internal, ${linkTotals.external} external)`);
}

if (stylePagesWithPreview === systems.length) {
  pass('style preview images', `${stylePagesWithPreview}/${systems.length} reference existing preview.png`);
}

// Ensure every manifest preview.png itself exists
{
  const missingPreviews = systems.filter((s) => !exists(s.preview.replace(/^\/+/, '')));
  if (missingPreviews.length) {
    fail(`Missing preview files: ${missingPreviews.slice(0, 5).map((s) => s.preview).join(', ')}`);
  }
}

// 4. sitemap.xml
{
  if (!exists('sitemap.xml')) {
    fail('Missing sitemap.xml');
  } else {
    const xml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    const locs = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) =>
      decodeEntities(m[1]).trim(),
    );
    const expected = [
      `${SITE}${HOME_PATH}`,
      ...allGeneratedFiles.map((f) => {
        const dir = path.posix.dirname(f);
        return `${SITE}/${dir}/`;
      }),
    ];
    const expectedSet = new Set(expected);
    const locSet = new Set(locs);

    if (locs.length !== expected.length) {
      fail(`sitemap.xml URL count ${locs.length} != expected ${expected.length} (1 home ${HOME_PATH} + ${allGeneratedFiles.length} generated pages)`);
    } else pass('sitemap count', `${locs.length} URLs = 1 home ${HOME_PATH} + ${allGeneratedFiles.length} generated pages`);

    if (locSet.size !== locs.length) fail('sitemap.xml contains duplicate <loc> entries');

    const missing = [...expectedSet].filter((u) => !locSet.has(u));
    const extra = [...locSet].filter((u) => !expectedSet.has(u));
    if (missing.length) fail(`sitemap.xml missing URLs: ${missing.slice(0, 6).join(', ')}`);
    if (extra.length) fail(`sitemap.xml has unexpected URLs: ${extra.slice(0, 6).join(', ')}`);
    if (!missing.length && !extra.length) pass('sitemap coverage', 'exact set match');
    if (!locs.every((u) => u.startsWith('https://design-atlas.com/'))) {
      fail('sitemap.xml contains URLs outside https://design-atlas.com/');
    }
  }
}

// 5. Footer / pro-link counters summary
if (pagesWithGaogaoFooter === allGeneratedFiles.length) {
  pass('gaogao.dev footer link', `${pagesWithGaogaoFooter}/${allGeneratedFiles.length} pages`);
}
if (pagesWithProLink === forFiles.length) {
  pass('/for/ Pro suite link', `${pagesWithProLink}/${forFiles.length} pages`);
}
if (stylePagesWithRequiredBlocks === systems.length) {
  pass('style required blocks', `${stylePagesWithRequiredBlocks}/${systems.length} pages`);
}
if (stylePagesWithFourRelated === systems.length) {
  pass('style related internal links', `${stylePagesWithFourRelated}/${systems.length} pages`);
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

console.log('Design Atlas pSEO verification');
console.log(`  generated pages : ${allGeneratedFiles.length} (styles ${styleFiles.length}, categories ${categoryFiles.length}, moods ${moodFiles.length}, compare ${compareFiles.length}, for ${forFiles.length})`);
for (const c of checks) console.log(`  ✓ ${c}`);
for (const w of warnings) console.log(`  ⚠ ${w}`);
if (errors.length) {
  console.error(`\n✗ ${errors.length} failure(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\n✓ All pSEO checks passed.');
