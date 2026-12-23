import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const errors = [];
const warnings = [];

function check(cond, msg, isWarn = false) {
  if (!cond) {
    if (isWarn) warnings.push(msg);
    else errors.push(msg);
  }
}

const indexPath = path.join(distDir, 'index.html');
check(fs.existsSync(indexPath), 'Missing dist/index.html');

if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf-8');

  // Title & description
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  check(Boolean(titleMatch && titleMatch[1].trim()), 'Missing <title> in dist/index.html');
  if (titleMatch && titleMatch[1].length > 65) {
    warnings.push(`<title> length ${titleMatch[1].length} exceeds recommended 65 chars`);
  }

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  check(Boolean(descMatch && descMatch[1].trim()), 'Missing meta description in dist/index.html');
  if (descMatch && descMatch[1].length > 165) {
    warnings.push(`Meta description length ${descMatch[1].length} exceeds recommended 165 chars`);
  }

  // Canonical & language
  check(/<html[^>]+lang="en-IN"/i.test(html), 'Missing lang="en-IN" on <html>');
  check(/<link\s+rel="canonical"\s+href="https:\/\/growthtown\.co\.in\/"\s*\/?>/i.test(html), 'Missing/invalid canonical URL');

  // Accidental noindex/nosnippet check
  check(!/content="[^"]*noindex/i.test(html), 'Production dist/index.html contains unintended noindex!');
  check(!/content="[^"]*nosnippet/i.test(html), 'Production dist/index.html contains unintended nosnippet!');

  // Heading structure (single prerendered H1)
  const h1Matches = html.match(/<h1[\s>]/gi) || [];
  check(h1Matches.length === 1, `Expected 1 prerendered <h1>, found ${h1Matches.length}`);

  // JSON-LD parse check
  const ldMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  check(ldMatches.length >= 1, 'Missing JSON-LD structured data in dist/index.html');
  for (let i = 0; i < ldMatches.length; i++) {
    try {
      const parsed = JSON.parse(ldMatches[i][1]);
      check(Boolean(parsed['@context']), `JSON-LD block ${i + 1} missing @context`);
    } catch (e) {
      errors.push(`Invalid JSON-LD syntax in block ${i + 1}: ${e.message}`);
    }
  }

  // Image alt attribute check in prerendered HTML
  const imgs = html.match(/<img[^>]*>/gi) || [];
  for (const tag of imgs) {
    check(/\balt="[^"]+"/i.test(tag), `Image missing alt attribute: ${tag}`);
  }
}

// robots.txt check
const robotsPath = path.join(distDir, 'robots.txt');
check(fs.existsSync(robotsPath), 'Missing dist/robots.txt');
if (fs.existsSync(robotsPath)) {
  const robots = fs.readFileSync(robotsPath, 'utf-8');
  check(/User-agent:\s*\*/i.test(robots), 'robots.txt missing User-agent: *');
  check(/^Allow:\s*\/$/m.test(robots), 'robots.txt missing Allow: /');
  check(!/^Disallow:\s*\/$/m.test(robots), 'Production robots.txt blocks root with Disallow: / !');
  check(/Sitemap:\s*https:\/\/growthtown\.co\.in\/sitemap\.xml/i.test(robots), 'robots.txt missing canonical Sitemap URL');
}

// sitemap.xml check
const sitemapPath = path.join(distDir, 'sitemap.xml');
check(fs.existsSync(sitemapPath), 'Missing dist/sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  check(xml.includes('<urlset'), 'sitemap.xml missing <urlset>');
  check(xml.includes('<loc>https://growthtown.co.in/</loc>'), 'sitemap.xml missing canonical homepage <loc>');
}

// _headers check
const headersPath = path.join(distDir, '_headers');
check(fs.existsSync(headersPath), 'Missing dist/_headers');
if (fs.existsSync(headersPath)) {
  const headers = fs.readFileSync(headersPath, 'utf-8');
  check(!/X-Robots-Tag:\s*noindex/i.test(headers), 'Production _headers contains X-Robots-Tag: noindex!');
}

// llms.txt check
check(fs.existsSync(path.join(distDir, 'llms.txt')), 'Missing dist/llms.txt', true);

console.log('=== Growth Town Production SEO Audit ===');
if (warnings.length) {
  console.log(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}
if (errors.length) {
  console.error(`Errors (${errors.length}):`);
  for (const e of errors) console.error(`  [FAIL] ${e}`);
  process.exit(1);
}
console.log('All critical production SEO checks PASSED.');
