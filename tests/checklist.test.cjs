const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'checklist', 'index.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const hub = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('checklist page is a standalone korean page', () => {
  assert.match(html, /<html lang="ko">/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test('checklist stays out of search and off the hub', () => {
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.doesNotMatch(sitemap, /wingsh\.github\.io\/checklist\//);
  assert.doesNotMatch(hub, /href="\/checklist\//);
});

test('checklist loads nothing from outside', () => {
  const urls = html.match(/(?:src|href)="(https?:)?\/\/[^"]+"/g) || [];
  assert.deepEqual(urls, [], `unexpected external resources: ${urls.join(', ')}`);
  assert.doesNotMatch(html, /fonts\.googleapis|google-analytics|gtag\(/);
});

test('checklist keeps its add, check and storage wiring', () => {
  assert.match(html, /id="addForm"/);
  assert.match(html, /id="newItem"/);
  assert.match(html, /id="list"/);
  assert.match(html, /wingsh-checklist-v2/);
  assert.match(html, /localStorage\.setItem\(KEY/);
  assert.match(html, /localStorage\.getItem\(KEY\)/);
});

test('checklist nests sub tasks under tasks and auto checks the parent', () => {
  assert.match(html, /addSub\.className = "addsub"/);
  assert.match(html, /하위 항목/);
  assert.match(html, /subs: \[\]/);
  assert.match(html, /function syncTask\(task\)/);
  assert.match(html, /task\.done = task\.subs\.every/);
  assert.match(html, /cb\.indeterminate = true/);
  assert.match(html, /task\.subs\.forEach\(function \(s\) \{ s\.done = checked; \}\)/);
});

test('checklist migrates the first version of stored items', () => {
  assert.match(html, /OLD_KEY = "wingsh-checklist-v1"/);
  assert.match(html, /legacy/);
});

test('checklist escapes item text instead of injecting html', () => {
  assert.doesNotMatch(html, /innerHTML\s*=\s*entry\.text/);
  assert.doesNotMatch(html, /insertAdjacentHTML/);
  assert.match(html, /text\.textContent = entry\.text/);
});

test('checklist has no server calls', () => {
  assert.doesNotMatch(html, /\bfetch\s*\(/);
  assert.doesNotMatch(html, /XMLHttpRequest/);
  assert.doesNotMatch(html, /navigator\.sendBeacon/);
});

test('checklist touch targets stay at least 44px', () => {
  const del = html.match(/\.edit,\.del\{[^}]*(?:min-)?height:(\d+)px/);
  assert.ok(del, 'delete and edit buttons need an explicit height');
  assert.ok(Number(del[1]) >= 44, `edit/delete height ${del ? del[1] : '?'} is under 44px`);
  const add = html.match(/\.btn\.primary\{[^}]*min-height:(\d+)px/);
  assert.ok(add && Number(add[1]) >= 44, 'primary add button must be at least 44px tall');
});
