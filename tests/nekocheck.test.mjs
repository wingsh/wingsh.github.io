// Run with: node --test tests/nekocheck.test.mjs (no dependencies).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';

const html = readFileSync(new URL('../nekocheck/index.html', import.meta.url), 'utf8');
const source = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const script = new Script(source.replace(/\}\)\(\);\s*$/, 'globalThis.app = {state, stateQuery, calc, paint, renderOsakaBooking}; })();'));

// Exercise the page's real startup, handlers and rendered messages, without loading ads.
function open(query = '') {
  const fields = new Map();
  const get = id => {
    assert.ok(html.includes('id="' + id + '"'), 'missing element: ' + id);
    if (!fields.has(id)) fields.set(id, {
      style: {}, attributes: {}, handlers: {}, classList: {toggle() {}},
      addEventListener(key, fn) { this.handlers[key] = fn; },
      getAttribute(key) { return this.attributes[key]; },
      setAttribute(key, value) { this.attributes[key] = value; },
      removeAttribute(key) { delete this.attributes[key]; },
      get textContent() { return (this.innerHTML || '').replace(/<[^>]+>/g, ''); },
      set textContent(value) { this.innerHTML = value; },
      fire(key, value, field) {
        this.value = value;
        this.handlers[key].call(this, {target: {value, getAttribute: () => field}});
      },
    });
    return fields.get(id);
  };
  const ctx = {
    location: {search: '?' + query},
    window: {matchMedia: () => ({matches: true}), addEventListener() {}},
    document: {getElementById: get, querySelectorAll: () => [], addEventListener() {}},
    history: {replaceState(_a, _b, url) { ctx.location.search = url; }},
  };
  script.runInNewContext(ctx);
  return {...ctx.app, get, url: () => ctx.location.search, plan: key => ctx.app.calc().plans.find(p => p.key === key)};
}

test('City defaults, fare descriptions and structured data', () => {
  assert.equal(open().calc().best.total, 6500);
  assert.equal(open('c=kyoto').calc().baseline.total, 9460);
  assert.equal(open('c=osaka').get('bigNum').textContent, '–');
  assert.equal(open('c=fukuoka').calc().best.total, 1920);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(schema.length);
  for (const [, raw] of schema) JSON.parse(raw);
});

test('Kyoto Itami is a ¥3,000 bus, never the KIX Haruka or Osaka fare', () => {
  const page = open('c=kyoto&ap=itami&a=1');
  assert.equal(page.calc().air, 3000);
  assert.equal(page.calc().baseline.total, 5280);
  assert.match(page.get('airNote').textContent, /리무진버스.*3,000.*1,500/);
  assert.doesNotMatch(page.get('airHint').textContent, /하루카/);
  assert.equal(open('c=kyoto&ap=itami&a=0').calc().air, 0);
  assert.equal(open('c=osaka&ap=itami').calc().air, 880);
  assert.equal(open('c=kyoto&ap=kix').calc().air, 7180);
  assert.match(open('c=kyoto&ap=kobe').get('airNote').textContent, /제외/);
});

test('Legacy TourCheck short airport IDs normalize in share links', () => {
  for (const [short, long] of Object.entries({itm:'itami', ukb:'kobe', nrt:'narita', hnd:'haneda', fuk:'fukuoka'})) {
    assert.ok(open('ap=' + short).stateQuery().endsWith('ap=' + long));
  }
});

const osaka = 'c=osaka&d=1&r=4&a=0&w=0&x=castle,umeda';
test('No Osaka pass recommendation before choosing an Umeda time', () => {
  const page = open(osaka);
  assert.match(page.calc().pending, /우메다/);
  assert.equal(page.get('planList').textContent, '');
  assert.equal(page.get('resChips').hidden, true);
  assert.equal(page.get('moreDetails').open, true);
  assert.equal(page.get('umedaWhen').hidden, false);
});

test('Umeda daytime → evening updates totals, recommendation and shared URL', () => {
  const page = open(osaka);
  page.get('umedaTime').fire('change', 'early');
  assert.equal(page.calc().best.key, 'ap1');
  assert.equal(page.calc().best.total, 3500);
  assert.equal(page.calc().baseline.total, 3960);
  assert.equal(page.calc().delta, 460);
  page.get('umedaTime').fire('change', 'late');
  assert.equal(page.plan('ap1').total, 5300);
  assert.equal(page.plan('eco').total, 4020);
  assert.equal(page.calc().best.key, 'card');
  assert.equal(page.calc().best.total, 3960);
  assert.match(page.get('statusPill').textContent, /교통카드/);
  assert.match(page.get('tipList').textContent, /5,300.*3,960/);
  assert.match(page.url(), /u=late/);
  assert.equal(open(page.url().slice(1)).plan('ap1').total, 5300);
});

test('Osaka benefits are limited to actual pass days, not all checked locations', () => {
  const page = open(osaka + '&d=2&r=2&u=early');
  assert.match(page.calc().pending, /방문일/);
  page.get('visitDays').fire('change', '1', 'castle');
  page.get('visitDays').fire('change', '2', 'umeda');
  assert.equal(page.plan('ap1').total, 5080);
  assert.equal(page.plan('ap2').total, 5000);
  assert.equal(page.calc().best.total, 3960);
  assert.equal(open(page.stateQuery()).plan('ap1').total, 5080);
  page.get('visitDays').fire('change', '2', 'castle');
  assert.equal(page.plan('ap1').total, 3880);
  assert.equal(page.calc().best.key, 'ap1');
  assert.equal(page.plan('ap28'), undefined);
  assert.equal(open(osaka + '&d=3&u=early&v_castle=1&v_umeda=3').plan('ap2').entry, 1200);
});

test('JR Kyushu: missing dates block claims, 1/4/7 adds one ordinary return fare', () => {
  const page = open('c=fukuoka&d=7&t=3&r=4');
  assert.match(page.calc().pending, /왕복일/);
  assert.equal(page.get('resChips').hidden, true);
  assert.equal(page.get('trainDays').hidden, false);
  assert.equal(page.plan('jr3'), undefined);
  [1,4,7].forEach((day, i) => page.get('trainDays').fire('change', String(day), 'jr' + i));
  assert.equal(page.plan('jr3').total, 41480);
  assert.equal(page.calc().best.key, 'jr5');
  assert.equal(page.calc().best.total, 32480);
  assert.match(page.get('tipList').textContent, /별도 왕복 1회/);
  assert.equal(open(page.stateQuery()).calc().best.total, 32480);
  page.get('daysDec').fire('click');
  assert.match(page.calc().pending, /왕복일/);
  assert.doesNotMatch(page.url(), /jr2=7/);
});

test('JR: consecutive windows, IC local fares and trips no single pass can cover', () => {
  const trips = 'c=fukuoka&d=7&t=3&jr0=1&jr1=2&jr2=3';
  assert.equal(open(trips).calc().best.total, 19480);
  assert.equal(open(trips + '&r=1&a=0').calc().best.total, 16470);
  assert.equal(open('c=fukuoka&d=7&t=2&jr0=1&jr1=7').calc().best.key, 'sub');
  assert.equal(open('c=fukuoka&d=7&t=2&jr0=1&jr1=5').calc().best.key, 'jr5');
  assert.equal(open('c=fukuoka&d=7&t=2&jr0=5&jr1=7').calc().best.key, 'jr3');
});

test('Tokyo: repeated passes, eligible metro-only fares and partial IC days', () => {
  const page = open('c=tokyo&d=7&r=7&a=0');
  assert.equal(page.calc().baseline.total, 10241);
  assert.equal(page.calc().best.total, 5000);
  assert.match(page.get('tipList').textContent, /72시간권 × 2.*24시간권 × 1/);
  page.get('metroOnly').checked = true;
  page.get('metroOnly').fire('change');
  assert.equal(page.calc().best.total, 4700);
  assert.equal(open('c=tokyo&d=4&r=4&a=0').calc().best.total, 2836);
});

test('Tokyo: all 336 day/ride/distance/metro settings agree with a separate shortest-cost recurrence', () => {
  const page = open('c=tokyo&a=0');
  for (const metroOnly of [false,true]) for (const dist of [178,209,252]) {
    for (let rides = 1; rides <= 8; rides++) {
      const cost = [0];
      for (let days = 1; days <= 7; days++) {
        cost[days] = Math.min(cost[days-1] + Math.min(dist * rides, metroOnly ? 700 : 1000),
          days >= 2 ? cost[days-2] + 1500 : Infinity, days >= 3 ? cost[days-3] + 2000 : Infinity);
        assert.equal(page.calc({...page.state, days, rides, dist, metroOnly}).best.total, cost[days]);
      }
    }
  }
});

const approvedKlookUrl = 'https://affiliate.klook.com/redirect?aid=148301&aff_adid=1652656&k_site=https%3A%2F%2Fwww.klook.com%2Fko%2Factivity%2F82312-amazing-pass-osaka';
const richOsaka = 'c=osaka&x=castle,umeda,cruise,tsutenkaku&r=8&u=early';

test('Osaka: a single disclosed booking link guides standard 1-day or 2-day selection', () => {
  const [one, two] = [
    open(osaka + '&u=early'),
    open(richOsaka + '&d=2&ap=kix&a=0&v_castle=1&v_umeda=2&v_cruise=1&v_tsutenkaku=2')
  ];
  for (const [page, days] of [[one, 1], [two, 2]]) {
    assert.equal(page.calc().best.key, 'ap' + days);
    assert.equal(page.get('osakaBooking').hidden, false);
    assert.equal(page.get('osakaBookingLink').getAttribute('href'), approvedKlookUrl);
    assert.equal(page.get('osakaBookingLink').textContent, '클룩에서 [일반] ' + days + '일권 선택');
    assert.match(page.get('osakaBookingHelp').textContent, /이타미공항판/);
  }
  assert.match(html, /제휴 링크 · 이 링크로 구매하면 수수료를 받을 수 있어요/);
  assert.match(html, /id="osakaBookingLink" target="_blank" rel="sponsored noopener noreferrer"/);
  assert.equal((html.match(/id="osakaBookingLink"/g) || []).length, 1);
});

test('Osaka booking: ineligible winning products, cities and incomplete inputs remain hidden', () => {
  for (const [query, winner] of [
    ['c=osaka&d=1&r=8&a=0&x=castle', 'eco'],
    [osaka + '&u=late', 'card'],
    [osaka, null],
    [osaka + '&u=early&d=2', null],
    ['c=osaka&d=1&r=8&a=0', null],
    ['c=tokyo&d=7&r=8', 'subway'],
    ['c=kyoto&d=7&r=8', 'kyoto1day'],
    ['c=fukuoka&d=7&r=8', 'sub']
  ]) {
    const page = open(query);
    if (winner) assert.equal(page.calc().best.key, winner, query);
    assert.equal(page.get('osakaBooking').hidden, true, query);
    assert.equal(page.get('osakaBookingLink').getAttribute('href'), undefined, query);
  }
});

test('Osaka booking: rerender clears stale URL; delta 100, ties and empty config fail closed', () => {
  const page = open(osaka + '&u=early');
  const r = page.calc();
  assert.equal(page.get('osakaBooking').hidden, false);
  page.get('umedaTime').fire('change', 'late');
  assert.equal(page.get('osakaBooking').hidden, true);
  assert.equal(page.get('osakaBookingLink').getAttribute('href'), undefined);
  page.get('umedaTime').fire('change', 'early');
  assert.equal(page.get('osakaBooking').hidden, false);
  page.state.city = 'tokyo';
  page.paint();
  assert.equal(page.get('osakaBookingLink').textContent, '');
  for (const [result, url] of [
    [{...r, delta: 100}, approvedKlookUrl], [{...r, delta: 0}, approvedKlookUrl],
    [{...r, pending: '확인 필요'}, approvedKlookUrl],
    [{...r, bestPass: {key: 'ap28'}}, approvedKlookUrl], [r, '']
  ]) {
    page.renderOsakaBooking(result, 'osaka', url);
    assert.equal(page.get('osakaBooking').hidden, true);
    assert.equal(page.get('osakaBookingLink').getAttribute('href'), undefined);
  }
});

const stayCities = { tokyo: [228, '도쿄'], osaka: [219, '오사카'], kyoto: [734, '교토'], fukuoka: [248, '후쿠오카'] };

test('Stay panel: every city links to its trip.com hotel search with the neko sub-id', () => {
  const page = open();
  for (const [city, [id, name]] of Object.entries(stayCities)) {
    page.state.city = city;
    page.paint();
    assert.equal(page.get('stayBooking').hidden, false, city);
    const href = page.get('stayBookingLink').getAttribute('href');
    assert.ok(href.startsWith('https://kr.trip.com/hotels/list?city=' + id), city);
    assert.match(href, /Allianceid=11658718/);
    assert.match(href, /SID=338011997/);
    assert.match(href, /trip_sub1=neko/);
    assert.match(href, new RegExp('trip_sub2=' + city));
    assert.equal(page.get('stayBookingLink').textContent, name + ' 호텔 최저가 보기');
  }
  assert.match(html, /id="stayBookingLink" target="_blank" rel="sponsored noopener noreferrer"/);
  assert.match(html, /제휴 링크 · 이 링크로 예약하면 수수료를 받을 수 있어요/);
  assert.equal((html.match(/id="stayBookingLink"/g) || []).length, 1);
});
