const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'mangocheck', 'cebu-map', 'data', 'spots.json'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'mangocheck', 'cebu-map', 'index.html'), 'utf8');
const spotId = 'pungryujeong-banilad';
const spot = data.spots.find(item => item.id === spotId);

test('Cebu map keeps spot counts data-driven and IDs unique', () => {
  assert.ok(data.spots.length > 0);
  assert.equal(new Set(data.spots.map(item => item.id)).size, data.spots.length);
  assert.match(html, /SPOTS = data\.spots \|\| \[\]/);
  assert.match(html, /filtered\.length === SPOTS\.length/);
  assert.match(html, /총 \$\{SPOTS\.length\}곳 등록/);
});

test('Pungryujeong Banilad uses the verified place coordinate', () => {
  assert.ok(spot, `${spotId} exists exactly once`);
  assert.equal(data.spots.filter(item => item.id === spotId).length, 1);
  assert.deepEqual([spot.lat, spot.lng], [10.3441212, 123.9100437]);
  assert.ok(Number.isFinite(spot.lat) && Number.isFinite(spot.lng));
});

test('map pin and KML export use the same spot longitude and latitude', () => {
  assert.match(html, /L\.marker\(\[s\.lat, s\.lng\]/);
  assert.match(html, /spacedPins\.push\(\{ marker: m, lat: s\.lat, lng: s\.lng \}\)/);
  assert.match(html, /<coordinates>\$\{s\.lng\},\$\{s\.lat\},0<\/coordinates>/);
});

test('static directory lists every spot name and note for crawlers', () => {
  const block = html.split('<!-- cebu-static:start')[1].split('<!-- cebu-static:end -->')[0];
  assert.ok(block, 'static directory block exists');
  assert.equal((block.match(/<li id="spot-/g) || []).length, data.spots.length);
  const text = block
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  for (const item of data.spots) {
    assert.ok(block.includes(`id="spot-${item.id}"`), `static entry for ${item.id}`);
    assert.ok(text.includes(item.name), `static name for ${item.id}`);
    assert.ok(text.includes(item.note), `static note for ${item.id}`);
  }
});

test('JSON-LD ItemList mirrors spots.json order, names and coordinates', () => {
  const block = html.split('<!-- cebu-jsonld:start')[1].split('<!-- cebu-jsonld:end -->')[0];
  const json = block.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(json, 'JSON-LD script present');
  const parsed = JSON.parse(json[1]);
  const list = parsed['@graph'].find(node => node['@type'] === 'ItemList');
  assert.ok(list, 'ItemList node present');
  assert.equal(list.numberOfItems, data.spots.length);
  assert.equal(list.itemListElement.length, data.spots.length);
  list.itemListElement.forEach((element, index) => {
    const spot = data.spots[index];
    assert.equal(element.position, index + 1);
    assert.equal(element.item.name, spot.name);
    assert.deepEqual([element.item.geo.latitude, element.item.geo.longitude], [spot.lat, spot.lng]);
    assert.equal(element.item.address.streetAddress, spot.address);
    assert.equal(element.item.url, `https://wingsh.github.io/mangocheck/cebu-map/#spot-${spot.id}`);
  });
});

test('static directory and JSON-LD are regenerated from spots.json', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'cebu-static.mjs'), '--check'], { stdio: 'pipe' });
});
