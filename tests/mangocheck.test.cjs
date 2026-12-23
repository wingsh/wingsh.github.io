const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const main = fs.readFileSync(path.join(__dirname, '..', 'mangocheck', 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(__dirname, '..', 'mangocheck', 'app.js'), 'utf8');
const privacy = fs.readFileSync(path.join(__dirname, '..', 'privacy', 'index.html'), 'utf8');
const legacy = main.match(/<script id="mango-clear-legacy-trip">([\s\S]*?)<\/script>/)[1];

function runPage(initial, { fallback = false } = {}) {
  let location = new URL(initial), copied, selected;
  const elements = new Map();
  const rewrites = [];
  const state = { keep: true };
  const make = () => ({
    value: '', textContent: '', innerHTML: '', hidden: false, handlers: {}, style: {}, attrs: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener(name, fn) { this.handlers[name] = fn; },
    setAttribute(key, value) { this.attrs[key] = value; },
    getAttribute(key) { return this.attrs[key]; },
    focus() {}, contains() { return false; }, select() { selected = this; },
  });
  const input = id => { if (!elements.has(id)) elements.set(id, make()); return elements.get(id); };
  const segments = ['both', 'one', 'none'].map(choice => { const button = make(); button.attrs['data-comp'] = choice; return button; });
  const history = {
    state,
    replaceState(saved, _, next) {
      assert.strictEqual(saved, state);
      rewrites.push(next);
      location = new URL(next, location);
    },
  };
  const document = {
    getElementById: input,
    querySelectorAll(select) { return select.startsWith('.seg button') ? segments : []; },
    addEventListener() {},
    body: { appendChild() {}, removeChild() {} },
    createElement: make,
    execCommand(command) { assert.equal(command, 'copy'); copied = selected.value; return true; },
  };
  function blocked() { throw Error('No calculator input may be stored or transmitted'); }
  const window = { get location() { return location; }, history };
  const ctx = vm.createContext({
    URL, URLSearchParams, history, window, document,
    get location() { return location; },
    localStorage: { setItem: blocked, getItem: blocked },
    sessionStorage: { setItem: blocked, getItem: blocked },
    fetch: blocked,
    navigator: fallback ? {sendBeacon: blocked} : {clipboard:{writeText(value) { copied = value; return Promise.resolve(); }}, sendBeacon: blocked},
    setTimeout() { return 1; }, clearTimeout() {},
  });
  vm.runInContext(legacy, ctx, {timeout:2000});
  vm.runInContext(script, ctx, {timeout:2000});
  return {
    input, rewrites, get copied() { return copied; }, get location() { return location; },
    change(id, value) { input(id).value = value; input(id).handlers.input(); },
    companion(choice) { segments.find(button => button.attrs['data-comp'] === choice).handlers.click(); },
    copy() { input('copyBtn').handlers.click(); },
  };
}
const HOME = 'https://wingsh.github.io/mangocheck/';

test('legacy dates, exact DOB, and companion choice are erased before the ad script without hydration', () => {
  const app = runPage(HOME + '?utm_medium=ref&entry=2027-01-05&exit=2027-02-03&birth=2012-01-06&BiRTh=2012-01-01&companions=none&country=PH&other=note&other=two#packing');
  assert.deepEqual(app.rewrites, ['/mangocheck/?utm_medium=ref&country=PH&other=note&other=two#packing']);
  assert.equal(app.input('birth').value, '');
  assert.equal(app.input('entry').value, '');
  assert.equal(app.input('exit').value, '');
  assert.equal(app.input('stayNum').textContent, '–');
  assert.equal(app.input('etravelFact').textContent, '–');
  assert.ok(main.indexOf('mango-clear-legacy-trip') < main.indexOf('adsbygoogle.js'));
});

test('actual edits do not change the address, and both clipboard routes copy only the clean link', () => {
  for (const fallback of [false, true]) {
    const app = runPage(HOME + '?utm_medium=ref#packing', {fallback});
    app.copy(); assert.equal(app.copied, HOME);
    app.change('entry', '2027-01-05');
    app.change('exit', '2027-01-10');
    app.change('birth', '2012-01-06');
    app.companion('none');
    app.copy();
    assert.equal(app.location.href, HOME + '?utm_medium=ref#packing');
    assert.equal(app.copied, HOME);
    assert.deepEqual(app.rewrites, []);
  }
  assert.doesNotMatch(script, /location|searchParams|localStorage|sessionStorage|sendBeacon|fetch\s*\(/);
});

test('only a valid trip gets a result; 1, 30 and 31 calendar days and reverse dates remain distinct', () => {
  const app = runPage(HOME);
  app.change('entry','2027-01-05');
  assert.equal(app.input('stayNum').textContent, '–');
  assert.equal(app.input('steps').innerHTML, '');
  app.change('exit','2027-01-05');
  assert.equal(app.input('stayNum').textContent, 1);
  app.change('exit','2027-02-03');
  assert.equal(app.input('stayNum').textContent, 30);
  assert.match(app.input('statusPill').textContent, /입국일부터 세어 30일째예요/);
  assert.match(app.input('statusMsg').textContent, /실제 체류 기한/);
  app.change('exit','2027-02-04');
  assert.equal(app.input('stayNum').textContent, 31);
  assert.match(app.input('statusPill').textContent, /1일 넘어요/);
  app.change('exit','2027-01-04');
  assert.match(app.input('statusPill').textContent, /출국일이 입국일보다 빨라요/);
  assert.equal(app.input('etravelFact').textContent, '–');
  assert.equal(app.input('steps').innerHTML, '');
});

test('D−3 is an explicitly Philippine-local reference date, not a midnight registration claim', () => {
  const app = runPage(HOME);
  app.change('entry','2027-01-05');
  app.change('exit','2027-01-10');
  assert.match(app.input('etravelFact').innerHTML, /1월 2일/);
  assert.match(app.input('etravelFact').innerHTML, /도착 시각 기준 72시간 전부터/);
  assert.match(app.input('etravelFact').innerHTML, /필리핀 현지 시간 · 자정부터 아님/);
  assert.match(app.input('steps').innerHTML, /이날 자정부터 등록되는 것이 아니에요/);
  assert.match(app.input('steps').innerHTML, /etravel.gov.ph\/kr\/frequently-asked-questions/);
});

test('parent-unaccompanied cases apply the 15-year cutoff without deciding for unknown ages', () => {
  const app = runPage(HOME);
  app.change('entry','2027-01-05');
  app.change('exit','2027-01-10');
  app.companion('none');
  assert.match(app.input('docsSub').textContent, /판단할 수 없어요/);
  app.change('birth','2012-01-06');
  assert.match(app.input('ageFact').innerHTML, /만 14세/);
  assert.match(app.input('docs').innerHTML, /WEG 적용과 신청 방법/);
  assert.match(app.input('docs').innerHTML, /공증한 부모 동의서·재정보증서/);
  assert.match(app.input('docs').innerHTML, /영문 가족관계 증빙과 여권·항공권 사본/);
  assert.match(app.input('docs').innerHTML, /현지에서 부모와 합류/);
  assert.match(app.input('docs').innerHTML, /philippinetourism.co.kr\/travel\/kids/);
  app.change('birth','2012-01-05');
  assert.match(app.input('ageFact').innerHTML, /만 15세/);
  assert.doesNotMatch(app.input('docs').innerHTML, /WEG 적용과 신청 방법/);
  app.change('birth','2027-01-06');
  assert.match(app.input('ageHint').textContent, /생년월일이 입국일보다 늦어요/);
  assert.match(app.input('docsSub').textContent, /판단할 수 없어요/);
  app.companion('one');
  assert.match(app.input('docs').innerHTML, /한쪽 부모 동반 시 추가 요건/);
});

test('policy accurately describes clean sharing, legacy request limits, and no retained calculator dates', () => {
  assert.match(privacy, /입국일·출국일·생년월일을 주소에 넣지 않습니다/);
  assert.match(privacy, /과거 망고체크 링크는 열기 전의 주소 요청에 그 값이 포함될 수 있습니다/);
  assert.match(privacy, /다른 도구에서는 여행 일수나 탑승 횟수/);
  assert.match(privacy, /‘일정 링크 복사’를 누르면.*출발일, 숙소 이름, 직접 추가한 장소 이름/);
  assert.match(privacy, /마지막 일정을 같은 브라우저에서 다시 열 수 있도록 기기에 자동 저장.*이 자동 저장 기능은 일정을 서버로 보내지 않으며/);
  assert.match(privacy, /TourCheck creates an itinerary link when you choose to copy it/);
  assert.match(privacy, /TourCheck automatically saves the last itinerary on your device/);
});
