#!/usr/bin/env node
/**
 * Design Atlas — IndexNow submission helper
 * -----------------------------------------
 * Reads every <loc> from sitemap.xml and submits the URL list to IndexNow.
 *
 * Usage:
 *   node scripts/notify-indexnow.mjs --dry-run      # print plan, no network
 *   node scripts/notify-indexnow.mjs --submit       # real submission
 *
 * Safety gate: running the script with neither --dry-run nor --submit is an
 * error — a real HTTP submission happens ONLY when --submit is passed
 * explicitly AND INDEXNOW_KEY is set. Every URL in urlList and keyLocation
 * must belong to the declared host. The key must also be hosted at:
 *   https://design-atlas.com/<INDEXNOW_KEY>.txt
 * (override with INDEXNOW_KEY_LOCATION if needed, same host required).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENDPOINT = 'https://api.indexnow.org/indexnow';

function usage() {
  console.log(
    'Usage: node scripts/notify-indexnow.mjs --dry-run [--sitemap <path>]\n' +
      '       node scripts/notify-indexnow.mjs --submit [--sitemap <path>]',
  );
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  usage();
  process.exit(0);
}
const dryRun = args.includes('--dry-run');
const submit = args.includes('--submit');

let sitemapPath = path.join(ROOT, 'sitemap.xml');
const sitemapArgIndex = args.indexOf('--sitemap');
if (sitemapArgIndex >= 0) {
  const value = args[sitemapArgIndex + 1];
  if (!value || value.startsWith('--')) {
    console.error('Error: --sitemap requires a path argument.');
    usage();
    process.exit(1);
  }
  sitemapPath = path.resolve(process.cwd(), value);
}
// Reject stray positional arguments.
const allowedIndexes = new Set();
if (sitemapArgIndex >= 0) allowedIndexes.add(sitemapArgIndex + 1);
const stray = args.filter((a, i) => {
  if (allowedIndexes.has(i)) return false;
  if (a === '--dry-run' || a === '--submit' || a === '--sitemap') return false;
  return true;
});
if (stray.length) {
  console.error(`Error: unexpected argument(s): ${stray.join(' ')}`);
  usage();
  process.exit(1);
}

if (dryRun && submit) {
  console.error('Error: --dry-run and --submit are mutually exclusive.');
  usage();
  process.exit(1);
}
if (!dryRun && !submit) {
  console.error(
    'Error: refusing to run without an explicit mode. Pass --dry-run to preview, or --submit to actually push URLs to IndexNow.',
  );
  usage();
  process.exit(1);
}

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseHttpUrl(raw, label, expectedHost) {
  let parsed;
  try {
    parsed = new URL(String(raw));
  } catch {
    return { error: `${label} is not a valid absolute URL: ${raw}` };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { error: `${label} must use http(s): ${raw}` };
  }
  if (expectedHost && parsed.host.toLowerCase() !== expectedHost.toLowerCase()) {
    return {
      error: `${label} host ${parsed.host} does not match declared host ${expectedHost}: ${raw}`,
    };
  }
  return { url: parsed };
}

if (!fs.existsSync(sitemapPath)) {
  console.error(`sitemap.xml not found at ${sitemapPath}. Run \`npm run build\` first.`);
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urls = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map((m) =>
  decodeEntities(m[1]).trim(),
);
if (!urls.length) {
  console.error('No <loc> entries found in sitemap.xml');
  process.exit(1);
}

const firstParsed = parseHttpUrl(urls[0], 'first sitemap URL');
if (firstParsed.error) {
  console.error(`Error: ${firstParsed.error}`);
  process.exit(1);
}
const host = (process.env.INDEXNOW_HOST || firstParsed.url.host).trim();
if (!/^[A-Za-z0-9.-]+(:\d+)?$/.test(host)) {
  console.error(`Error: invalid host ${JSON.stringify(host)}`);
  process.exit(1);
}

const key = (process.env.INDEXNOW_KEY || '').trim();
const keyLocation = (
  process.env.INDEXNOW_KEY_LOCATION || (key ? `https://${host}/${key}.txt` : '')
).trim();

// Validate every URL in urlList belongs to the declared host.
const urlErrors = [];
for (let i = 0; i < urls.length; i += 1) {
  const checked = parseHttpUrl(urls[i], `urlList[${i}]`, host);
  if (checked.error) urlErrors.push(checked.error);
}
if (urlErrors.length) {
  console.error(`Error: ${urlErrors.length} invalid sitemap URL(s) for host ${host}:`);
  for (const e of urlErrors.slice(0, 10)) console.error(`  - ${e}`);
  process.exit(1);
}

// Validate keyLocation (when configured) belongs to the declared host too.
if (keyLocation) {
  const checkedKeyLoc = parseHttpUrl(keyLocation, 'keyLocation', host);
  if (checkedKeyLoc.error) {
    console.error(`Error: ${checkedKeyLoc.error}`);
    process.exit(1);
  }
}

const summary = {
  endpoint: ENDPOINT,
  host,
  urlCount: urls.length,
  firstUrls: urls.slice(0, 5),
  lastUrl: urls[urls.length - 1],
  keyConfigured: Boolean(key),
  keyLocation: keyLocation || '(not set)',
};

if (dryRun) {
  console.log('IndexNow dry run — no network request sent');
  console.log(`  endpoint    : ${summary.endpoint}`);
  console.log(`  host        : ${summary.host}`);
  console.log(`  urlCount    : ${summary.urlCount}`);
  console.log(`  firstUrls   : ${summary.firstUrls.join(', ')}`);
  console.log(`  lastUrl     : ${summary.lastUrl}`);
  console.log(`  INDEXNOW_KEY: ${summary.keyConfigured ? 'set (would submit with --submit)' : 'not set (--submit would fail)'}`);
  console.log(`  keyLocation : ${summary.keyLocation}`);
  process.exit(0);
}

if (!key) {
  console.error('Error: --submit requires INDEXNOW_KEY to be set.');
  process.exit(1);
}

if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error('INDEXNOW_KEY must be 8-128 characters of [A-Za-z0-9-].');
  process.exit(1);
}
if (!keyLocation) {
  console.error('INDEXNOW_KEY_LOCATION is empty.');
  process.exit(1);
}

const payload = {
  host,
  key,
  keyLocation,
  urlList: urls,
};

try {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  const bodyText = await res.text().catch(() => '');
  if (res.ok) {
    console.log(
      `IndexNow submitted ${urls.length} URLs to ${ENDPOINT} -> HTTP ${res.status} ${res.statusText}`,
    );
    if (bodyText.trim()) console.log(bodyText.trim().slice(0, 500));
  } else {
    console.error(
      `IndexNow submission failed: HTTP ${res.status} ${res.statusText}${bodyText ? ` — ${bodyText.slice(0, 500)}` : ''}`,
    );
    process.exit(1);
  }
} catch (err) {
  console.error(`IndexNow submission error: ${err?.message || err}`);
  process.exit(1);
}
