#!/usr/bin/env node
/**
 * Design Atlas — IndexNow submission helper
 * -----------------------------------------
 * Reads every <loc> from sitemap.xml and submits the URL list to IndexNow.
 *
 * Usage:
 *   node scripts/notify-indexnow.mjs --dry-run   # print plan, no network
 *   INDEXNOW_KEY=<key> node scripts/notify-indexnow.mjs
 *
 * Real HTTP submission happens ONLY when INDEXNOW_KEY is set and --dry-run is
 * not passed. The key must also be hosted at:
 *   https://design-atlas.com/<INDEXNOW_KEY>.txt
 * (override with INDEXNOW_KEY_LOCATION if needed).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node scripts/notify-indexnow.mjs [--dry-run] [--sitemap <path>]');
  process.exit(0);
}
let sitemapPath = path.join(ROOT, 'sitemap.xml');
const sitemapArgIndex = args.indexOf('--sitemap');
if (sitemapArgIndex >= 0 && args[sitemapArgIndex + 1]) {
  sitemapPath = path.resolve(process.cwd(), args[sitemapArgIndex + 1]);
}

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

if (!fs.existsSync(sitemapPath)) {
  console.error(`sitemap.xml not found at ${sitemapPath}. Run \`npm run build:seo\` first.`);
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

const host = (process.env.INDEXNOW_HOST || new URL(urls[0]).host).trim();
const key = (process.env.INDEXNOW_KEY || '').trim();
const keyLocation = (
  process.env.INDEXNOW_KEY_LOCATION || (key ? `https://${host}/${key}.txt` : '')
).trim();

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
  console.log(`  INDEXNOW_KEY: ${summary.keyConfigured ? 'set (would submit)' : 'not set (would skip)'}`);
  console.log(`  keyLocation : ${summary.keyLocation}`);
  process.exit(0);
}

if (!key) {
  console.log('INDEXNOW_KEY is not set — skipping IndexNow submission (no network request).');
  process.exit(0);
}

if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error('INDEXNOW_KEY must be 8-128 characters of [A-Za-z0-9-].');
  process.exit(1);
}
if (!/^https?:\/\//.test(keyLocation)) {
  console.error('INDEXNOW_KEY_LOCATION must be an absolute http(s) URL.');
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
