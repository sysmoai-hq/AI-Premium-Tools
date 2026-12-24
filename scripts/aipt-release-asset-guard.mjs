#!/usr/bin/env node
// Release guard: proves that a built storefront can actually start in a browser.
//
// Why: on 2026-12-14 a build made in Git Bash on Windows shipped with every asset
// URL under "/Program Files/Git/". Pages answers unknown paths with index.html and
// HTTP 200, so status-only checks stayed green while no visitor could see a product.
//
// Two modes:
//   node scripts/aipt-release-asset-guard.mjs [distDir]    check the files of a build
//   node scripts/aipt-release-asset-guard.mjs --url <origin>  check a served release:
//       same asset rules over HTTP, plus every product and price against
//       ops/aipt-pricing-v2.json

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Approved plans that have no active catalog row, so a release is expected not to
// show them. Remove an id here when its product is activated in D1.
const APPROVED_BUT_NOT_LISTED = new Set(['ideogram-plus', 'elevenlabs-creator']);

// Local paths a build may reference. A mangled base path never matches.
const LOCAL_ASSET = /^\/(?!\/)[A-Za-z0-9._~/-]+$/;
const MANGLED = /Program(?: |%20)Files|[A-Za-z]:[\\/]+(?:Program|Users|msys)/i;

/** Local URLs the shell loads by itself: scripts, styles, icons and the manifest. */
export function shellAssets(html) {
  const urls = [];
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const url = (/\b(?:src|href)\s*=\s*"([^"]*)"/i.exec(tag) || [])[1];
    if (!url || /^(?:https?:)?\/\//i.test(url)) continue;
    if (/^<link/i.test(tag) && !/\brel\s*=\s*"(?:stylesheet|modulepreload|icon|apple-touch-icon|mask-icon|manifest)"/i.test(tag)) continue;
    urls.push(url);
  }
  return urls;
}

/** Problems visible in the HTML alone. */
export function shellProblems(html) {
  const problems = [];
  if (MANGLED.test(html)) problems.push('index.html contains a Windows path');
  const assets = shellAssets(html);
  for (const url of assets) if (!LOCAL_ASSET.test(url)) problems.push(`index.html has a bad asset URL: ${url}`);
  if (!assets.some((u) => /^\/assets\/[^/]+\.js$/.test(u))) problems.push('index.html does not load a script from /assets/');
  if (!assets.some((u) => /^\/assets\/[^/]+\.css$/.test(u))) problems.push('index.html does not load a stylesheet from /assets/');
  return problems;
}

export function buildProblems(dist) {
  const index = path.join(dist, 'index.html');
  if (!fs.existsSync(index)) return [`${index} does not exist`];
  const html = fs.readFileSync(index, 'utf8');
  const problems = shellProblems(html);
  for (const url of shellAssets(html)) {
    if (LOCAL_ASSET.test(url) && !fs.existsSync(path.join(dist, url))) problems.push(`index.html loads ${url}, which is not in the build`);
  }
  const assetsDir = path.join(dist, 'assets');
  const files = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
  for (const file of files.filter((f) => /\.(?:js|css)$/.test(f))) {
    const text = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    if (MANGLED.test(text)) problems.push(`assets/${file} contains a Windows path`);
    // Lazy page chunks and their preloads, as Vite writes them.
    for (const [, ref] of text.matchAll(/["'`](?:\.\/|\/?assets\/)([A-Za-z0-9_.-]+\.(?:js|css))["'`]/g)) {
      if (!files.includes(ref)) problems.push(`assets/${file} loads ${ref}, which is not in the build`);
    }
  }
  return problems;
}

/** Compare a /api/products response with the approved register. */
export function catalogProblems(products, approved, notListed = APPROVED_BUT_NOT_LISTED) {
  if (!Array.isArray(products)) return ['/api/products did not return a list'];
  const problems = [];
  const bySlug = new Map(products.filter((p) => p?.slug).map((p) => [p.slug, p]));
  for (const rule of approved) {
    const product = bySlug.get(rule.id);
    if (notListed.has(rule.id)) {
      if (product) problems.push(`${rule.id} is listed again: remove it from APPROVED_BUT_NOT_LISTED`);
    } else if (!product) problems.push(`product missing: ${rule.id}`);
    else if (Number(product.price_bdt) !== Number(rule.price_bdt)) {
      problems.push(`price differs for ${rule.id}: shown ${product.price_bdt}, approved ${rule.price_bdt}`);
    }
  }
  return problems;
}

async function servedProblems(origin) {
  const get = (p) => fetch(new URL(p, origin), { redirect: 'follow', signal: AbortSignal.timeout(20_000) });
  const problems = [];
  // An inner page too: a relative asset URL would work on "/" only.
  for (const page of ['/', '/products', '/products/chatgpt-plus']) {
    const res = await get(page);
    if (!res.ok) { problems.push(`${page} returned HTTP ${res.status}`); continue; }
    const html = await res.text();
    problems.push(...shellProblems(html).map((p) => `${page}: ${p}`));
    if (page !== '/') continue;
    for (const url of shellAssets(html).filter((u) => LOCAL_ASSET.test(u))) {
      const asset = await get(url);
      const type = asset.headers.get('content-type') ?? '';
      await asset.arrayBuffer();
      // Pages serves index.html with 200 for a missing file, so the type decides.
      const want = url.endsWith('.js') ? /javascript/ : url.endsWith('.css') ? /text\/css/ : /^(?!text\/html)/;
      if (!asset.ok || !want.test(type)) problems.push(`${url} returned HTTP ${asset.status} ${type || 'without a content type'}`);
    }
  }
  const api = await get('/api/products');
  const products = api.ok ? await api.json().catch(() => null) : null;
  const { approved_direct_sale: approved } = JSON.parse(fs.readFileSync(path.join(repoRoot, 'ops', 'aipt-pricing-v2.json'), 'utf8'));
  problems.push(...catalogProblems(products, approved));
  return { problems, note: `${Array.isArray(products) ? products.length : 0} products, ${approved.length} approved plans, ${APPROVED_BUT_NOT_LISTED.size} approved but not listed` };
}

async function main() {
  const [first, second] = process.argv.slice(2);
  let problems, note;
  if (first === '--url') {
    if (!/^https:\/\//.test(second ?? '')) throw new Error('Usage: node scripts/aipt-release-asset-guard.mjs --url https://…');
    ({ problems, note } = await servedProblems(second));
  } else {
    const dist = path.resolve(first ?? path.join(repoRoot, 'artifacts', 'aipt-store', 'dist', 'public'));
    problems = buildProblems(dist);
    note = path.relative(process.cwd(), dist) || dist;
  }
  if (problems.length) {
    console.error(`[aipt-release-asset-guard] BLOCKED: ${problems.length} problem(s)`);
    for (const p of problems) console.error(`- ${p}`);
    process.exitCode = 1;
  } else console.log(`[aipt-release-asset-guard] PASS: ${note}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
