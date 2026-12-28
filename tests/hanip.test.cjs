const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'hanip', 'index.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');

test('hanip is open to search engines', () => {
  assert.doesNotMatch(html, /<meta[^>]+name=["']robots["'][^>]*noindex/i);
  assert.doesNotMatch(html, /<meta[^>]+name=["']robots["'][^>]*nofollow/i);
});

test('hanip carries basic search tags', () => {
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/wingsh\.github\.io\/hanip\/">/);
  assert.match(html, /<html lang="ko">/);
});

test('sitemap lists hanip exactly once', () => {
  const hits = sitemap.match(/<loc>https:\/\/wingsh\.github\.io\/hanip\/<\/loc>/g) || [];
  assert.equal(hits.length, 1);
});

test('sitemap stays valid xml with a closed urlset', () => {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.ok(sitemap.trim().endsWith('</urlset>'));
  const open = (sitemap.match(/<url>/g) || []).length;
  const close = (sitemap.match(/<\/url>/g) || []).length;
  assert.equal(open, close);
});

test('hanip keeps its product cards and disclosure', () => {
  assert.match(html, /한입 큐레이터/);
  assert.match(html, /수수료를 제공받습니다/);
  const cards = (html.match(/<article class="product/g) || []).length;
  const titles = (html.match(/<h2>[^<]+<\/h2>/g) || []).length;
  assert.ok(cards >= 7, `expected at least 7 product cards, found ${cards}`);
  assert.equal(titles, cards, 'every product card needs a product name heading');
});
