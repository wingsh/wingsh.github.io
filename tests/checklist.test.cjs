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

test('checklist loads no outside assets', () => {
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
  assert.match(html, /subs\.every\(function \(s\) \{ return s\.done; \}\)/);
  assert.match(html, /cb\.indeterminate = true/);
  assert.match(html, /s\.done = checked;/);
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

test('checklist syncs only with its own firestore project', () => {
  assert.match(html, /https:\/\/firestore\.googleapis\.com\/v1\/projects\//);
  assert.match(html, /FS_PROJECT = "wingsh-checklist"/);
  assert.match(html, /databases\/\(default\)\/documents\/lists\//);
  const hosts = html.match(/https?:\/\/[a-z0-9.-]+/gi) || [];
  const external = hosts.filter((h) => !/firestore\.googleapis\.com/i.test(h) && !/w3\.org/i.test(h));
  assert.deepEqual(external, [], `unexpected external hosts: ${external.join(', ')}`);
  assert.doesNotMatch(html, /XMLHttpRequest|sendBeacon/);
});

test('checklist opens one fixed shared list for everyone', () => {
  assert.match(html, /FIXED_LIST_ID = "[A-Za-z0-9]{22}"/);
  assert.match(html, /listId = FIXED_LIST_ID/);
  assert.doesNotMatch(html, /listId = hash/);
  assert.doesNotMatch(html, /randomId\(22\)/);
  assert.match(html, /id="shareLink"/);
  assert.match(html, /var url = location\.origin \+ location\.pathname;/);
});

test('checklist folds old per-id links into the fixed list', () => {
  assert.match(html, /legacyListId = hash/);
  assert.match(html, /function pullLegacy\(cb\)/);
  assert.match(html, /mergeInto\(state, remote\)/);
  assert.match(html, /history\.replaceState/);
  assert.match(html, /location\.hash/);
});

test('checklist wording matches the single shared list', () => {
  assert.match(html, /이 주소를 여는 사람은 모두 같은 목록/);
  assert.doesNotMatch(html, /링크를 잃어버리면/);
  assert.doesNotMatch(html, /링크 공유/);
});

test('checklist merges by item time and keeps deletions deleted', () => {
  assert.match(html, /function mergeInto\(base, incoming\)/);
  assert.match(html, /inc\.ts \|\| 0\) > curTs/);
  assert.match(html, /del = true/);
  assert.match(html, /currentDocument\.updateTime/);
});

test('checklist touch targets stay at least 44px', () => {
  const del = html.match(/\.edit,\.del\{[^}]*(?:min-)?height:(\d+)px/);
  assert.ok(del, 'delete and edit buttons need an explicit height');
  assert.ok(Number(del[1]) >= 44, `edit/delete height ${del ? del[1] : '?'} is under 44px`);
  const add = html.match(/\.btn\.primary\{[^}]*min-height:(\d+)px/);
  assert.ok(add && Number(add[1]) >= 44, 'primary add button must be at least 44px tall');
});
