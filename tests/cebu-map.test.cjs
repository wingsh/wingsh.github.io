const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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
