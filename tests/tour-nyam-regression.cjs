// Run from the repo root: node --test tests/tour-nyam-regression.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
const tour = read('tourcheck/index.html');
const data = JSON.parse(read('nyamnyamcheck/data.json'));
const section = (src, start, end) => {
  const i = src.indexOf(start), j = src.indexOf(end, i + 1);
  assert.ok(i >= 0 && j > i, start);
  return src.slice(i, j);
};

function tourPage() {
  const elements = {};
  const noop = () => {};
  const ctx = {
    URLSearchParams, location: new URL('https://wingsh.github.io/tourcheck/'),
    $: id => elements[id] ??= { setAttribute(key, value) { this[key] = value; } },
    state: { city: 'tokyo', ap: 'nrt', dur: 3, style: 'custom', plan: [] },
    ICON: { pin: '' }, PLACES: {}, CITIES: Object.fromEntries(
      ['tokyo', 'osaka', 'fukuoka'].map(k => [k, { name: k, pass: { note: '' } }])),
    place: id => id ? { n: id } : null, placeQuery: p => p.n, lodgeQuery: l => l,
    morningLodge: () => null, eveningLodge: () => null,
    presetPlan: () => [], isMobile: () => false, confirmOverwrite: () => true,
    planParam: () => '', timeParam: () => '', ensureTimes: noop, alignTimesToPlan: noop,
    toast: noop, buildConds: noop, render: noop, syncSegs: noop,
    dayMoves: () => 0, durLabel: String, styleLabel: String, lodgeSummary: noop, todayLabel: noop,
  };
  vm.runInNewContext([
    section(tour, 'function esc(', 'function place('),
    section(tour, 'function routeUrl(', '/* ── 시간 도우미'),
    section(tour, 'var AIRPORTS =', '/* ── 모노톤'),
    section(tour, 'function shareURL(', '/* 바꾼 시간만'),
    section(tour, 'function readURL(', '/* ── 설정 UI'),
    section(tour, 'function setCity(', 'function setDur('),
    section(tour, 'function setAirport(', '$("apSeg").addEventListener'),
    section(tour, 'function syncApNote(', 'function buildConds('),
    section(tour, 'function updateSideCopy()', '/* ── 선택'),
  ].join('\n'), ctx);
  return ctx;
}

function routes(html) {
  return [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => {
    const url = new URL(href.replaceAll('&amp;', '&'));
    const q = url.searchParams, via = q.get('waypoints')?.split('|') ?? [];
    assert.equal(url.hostname, 'www.google.com');
    assert.ok(url.href.length <= 2048);
    assert.ok(via.length <= 3);
    if (q.get('travelmode') === 'transit') assert.equal(via.length, 0);
    return { mode: q.get('travelmode'), stops: [q.get('origin'), ...via, q.get('destination')] };
  });
}

test('Tour: empty, one-stop, and direct transit links', () => {
  const page = tourPage();
  assert.equal(page.mapsDirLinks([], 0, 'df-map'), '');
  assert.equal(page.mapsDirLinks(['A', null], 0, 'df-map'), '');
  assert.deepEqual(routes(page.mapsDirLinks(['A & B', null, 'C'], 0, 'df-map')),
    [{ mode: 'transit', stops: ['A & B', 'C'] }]);
});

test('Tour: both route views keep every stop, including hotels, with numbered links and transit legs', () => {
  const page = tourPage();
  page.morningLodge = () => '출발';
  page.eveningLodge = () => '도착';
  for (const css of ['df-map', 'rd-map']) {
    assert.ok(tour.includes('mapsDirLinks(row, di, "' + css + '")'));
    for (const count of [1, 3, 4, 8]) {
      const row = Array.from({ length: count }, (_, i) => '장소 ' + i);
      const all = ['출발', ...row, '도착'];
      const html = page.mapsDirLinks(row, 0, css);
      const links = routes(html);
      const walks = links.filter(x => x.mode === 'walking');
      const transit = links.filter(x => x.mode === 'transit');
      assert.equal(walks.length, Math.ceil((all.length - 1) / 4));
      assert.equal(transit.length, all.length - 1);
      walks.forEach((x, i) => assert.deepEqual(x.stops, all.slice(i * 4, i * 4 + 5)));
      transit.forEach((x, i) => assert.deepEqual(x.stops, all.slice(i, i + 2)));
      if (count === 4) { assert.match(html, /1\/2/); assert.match(html, /2\/2/); }
    }
  }
});

test('Tour: city defaults follow city switches, explicit choices survive sharing with a warning', () => {
  const p = tourPage();
  p.readURL('?c=tokyo&ap=nrt');
  p.setCity('osaka');
  assert.equal(p.state.ap, 'kix');
  p.setCity('fukuoka');
  assert.equal(p.state.ap, 'fuk');
  p.setAirport('fuk'); // intentionally select the current default
  const restored = tourPage();
  restored.readURL(new URL(p.shareURL()).search);
  restored.setCity('tokyo');
  assert.equal(restored.state.ap, 'fuk');
  restored.syncApNote();
  assert.match(restored.$('apNote').textContent, /다른 권역/);
  restored.readURL('?c=osaka&ap=hnd');
  restored.setCity('fukuoka');
  assert.equal(restored.state.ap, 'hnd');
});

test('Tour: Neko receives the right airport, city, duration and labeled estimate only for filled plans', () => {
  const p = tourPage();
  const params = () => new URL(p.$('passLink').href, p.location).searchParams;
  p.updateSideCopy();
  assert.equal(params().has('r'), false);
  p.state.plan = [['A'], ['B'], ['C']];
  for (const [id, name] of Object.entries({
    nrt: 'narita', hnd: 'haneda', itm: 'itami', kix: 'kix', ukb: 'kobe', fuk: 'fukuoka'
  })) {
    p.setAirport(id);
    p.updateSideCopy();
    assert.deepEqual(Object.fromEntries(params()), { c: 'tokyo', ap: name, d: '3', r: '3' });
    assert.match(p.$('passNote').innerHTML, /3회.*추정/);
  }
});

for (const lang of ['ko', 'en']) {
  const html = read('nyamnyamcheck/' + (lang === 'ko' ? '' : 'en/') + 'index.html');
  function nyamPage() {
    const elements = {};
    const page = {
      $: id => elements[id] ??= { addEventListener(event, handler) { this[event] = handler; } },
      DATA: data, peopleById: Object.fromEntries(data.people.map(p => [p.id, p])),
      filterStar: null, filterRegion: '', filterCourse: null, query: '', sortByDistance: false,
      COURSES: [], PAGE_SIZE: 10, visibleCount: 10, renderList() {}, renderPins() {},
      search(value) {
        this.$('#q').input({ target: { value } });
        return Array.from(this.filteredPlaces(), p => p.id);
      }
    };
    vm.runInNewContext([
      read('nyamnyamcheck/search.js'),
      section(html, 'function courseStops(', 'const BIGBANG_AVATAR'),
      section(html, '$("#q").addEventListener("input"', '$("#chips").addEventListener("scroll"')
    ].join('\n'), page);
    return page;
  }
  test('Nyam ' + lang + ': credits and aliases only match documented restaurants', () => {
    const p = nyamPage();
    const ids = predicate => data.places.filter(predicate).map(place => place.id);
    const ssg = ids(place => place.person === 'ssg');
    const bts = ids(place => place.person === 'bts' || /\bBTS\b/.test(place.en_star));
    assert.ok(ssg.length && bts.length);
    assert.deepEqual(p.search('성시경'), ssg);
    assert.deepEqual(p.search('  Sung Si-KYUNG '), ssg);
    assert.deepEqual(p.search('방탄소년단'), bts);
    assert.deepEqual(p.search('bTs'), bts);
    assert.ok(bts.includes('geumdwaeji')); // credited to Chung and BTS Jungkook
    assert.deepEqual(p.search('정국'), ids(place => /\bJungkook\b/.test(place.en_star)));
    assert.deepEqual(p.search('빅뱅'), ids(place => /\bBIGBANG\b/.test(place.en_star)));
    assert.deepEqual(p.search('ssg'), []); // internal ID is not a name
    assert.deepEqual(p.search('없는인물'), []);
    assert.ok(p.search('칼국수').includes('munbae'));
    assert.ok(p.search(data.places[0].name_en).includes(data.places[0].id));
  });
  test('Nyam ' + lang + ': search intersects region, celebrity or ordered course, clearing preserves filters', () => {
    const p = nyamPage();
    p.filterStar = 'ssg';
    p.filterRegion = data.places.find(x => x.id === 'daesungjip').region;
    assert.deepEqual(p.search('성시경'), data.places
      .filter(x => x.region === p.filterRegion && x.person === 'ssg').map(x => x.id));
    assert.deepEqual(p.search('방탄소년단'), []);
    p.filterRegion = ''; p.filterStar = null;
    p.COURSES = [{ id: 'ordered', stops: ['jeonwon', 'yujeong', 'daesungjip'] }];
    p.filterCourse = 'ordered';
    assert.deepEqual(p.search('성시경'), ['jeonwon', 'daesungjip']);
    p.$('#q-clear').click();
    assert.equal(p.$('#q-clear').hidden, true);
    assert.deepEqual(Array.from(p.filteredPlaces(), x => x.id), p.COURSES[0].stops);
  });
}

test('Tour: separate overlapping mobile markers without moving the route coordinates or desktop markers', () => {
  const mobile = { matches: true };
  const point = (x, y) => ({ x, y, add: q => point(x + q.x, y + q.y) });
  const coord = (lat, lng) => ({ lat, lng, equals: q => lat === q.lat && lng === q.lng });
  const anchors = [coord(100, 100), coord(101, 109), coord(250, 160)];
  const pins = anchors.map(latLng => {
    let current = latLng;
    return { latLng, mk: { getLatLng: () => current, setLatLng: next => { current = next; } } };
  });
  const map = { getContainer: () => ({ clientWidth: 300 }), latLngToLayerPoint: c => point(c.lat, c.lng), layerPointToLatLng: p => coord(p.x, p.y) };
  const page = { mm: { map, pins }, L: { point: ([x, y]) => point(x, y) }, isMobile: () => mobile.matches };
  vm.runInNewContext(section(tour, 'function mmSpacePins()', 'function mmFit('), page);
  page.mmSpacePins();
  assert.equal(pins[0].mk.getLatLng(), anchors[0]);
  assert.ok(Math.abs(pins[1].mk.getLatLng().lat - anchors[0].lat) >= 34);
  assert.equal(pins[1].latLng, anchors[1]);
  assert.equal(pins[2].mk.getLatLng(), anchors[2]);
  mobile.matches = false;
  page.mmSpacePins();
  assert.deepEqual(pins.map(p => p.mk.getLatLng()), anchors);
});

test('Nyam: mobile search fits between wrapped filters and either sheet position', () => {
  let topOfSheet = 382;
  const styles = {};
  const nodes = {
    '.filters': { getBoundingClientRect: () => ({ bottom: 314 }) },
    '#sheet': { getBoundingClientRect: () => ({ top: topOfSheet }), style: { setProperty: (k, v) => { styles[k] = v; } } }
  };
  const page = { document: { querySelector: key => nodes[key] } };
  vm.runInNewContext(read('nyamnyamcheck/map-viewport.js'), page);
  const point = [[35.9, 126.7]];
  let options;
  const map = { getContainer: () => ({ getBoundingClientRect: () => ({ top: 0, bottom: 667 }) }), fitBounds: (bounds, opts) => { assert.equal(bounds, point); options = opts; } };
  page.fitNyamSearchPins(map, point);
  assert.equal(styles['--search-map-min-height'], '382px');
  assert.equal(options.paddingTopLeft[1], 350);
  assert.equal(options.paddingBottomRight[1], 293);
  assert.equal(options.animate, false);
  topOfSheet = 591;
  page.fitNyamSearchPins(map, point);
  assert.equal(options.paddingBottomRight[1], 84);
});
