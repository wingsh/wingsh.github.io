// Run with: node --test tests/tourcheck-osaka-affiliate.cjs
// Covers the trip.com hotel links on 투어체크: one disclosed link beside the lodging
// trigger and one card after the itinerary, both city-aware (trip_sub1 per city).
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const html = readFileSync(join(__dirname, "../tourcheck/index.html"), "utf8");

const ALLIANCE = "Allianceid=11658718";
const SID = "SID=338011997";

function slice(startNeedle, endNeedle) {
  const start = html.indexOf(startNeedle);
  const end = html.indexOf(endNeedle, start);
  assert.ok(start >= 0 && end > start, "slice not found: " + startNeedle);
  return html.slice(start, end);
}

function boot() {
  const nodes = {};
  const state = { city: "tokyo", lodge: null, perNight: false, nights: [] };
  const context = vm.createContext({
    state,
    stayTriggerTxt: () => "",
    $: (id) => (nodes[id] ??= { classList: { toggle() {} } }),
  });
  vm.runInContext(
    slice("function nightsFilled()", "/* 요약 문구")
      + slice("var TRIP_HOTEL", "function syncStayTrigger()")
      + slice("function syncStayTrigger()", "function stayHit("),
    context
  );
  return { state, nodes, context };
}

test("Both hotel links are disclosed, sponsored and start on a valid fallback URL", () => {
  const block = html.match(/<div class="stay-affiliate" id="stayAffiliate" hidden>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(block);
  assert.ok(html.indexOf(block) > html.indexOf('id="stayClear"'));
  assert.match(block, /id="stayAffiliateLink"/);
  assert.match(block, /href="https:\/\/kr\.trip\.com\/hotels\/list\?city=228/);
  assert.match(block, /rel="sponsored noopener noreferrer"/);
  assert.match(block, /aria-describedby="stayAffiliateDisclosure"/);
  assert.match(block, /제휴 링크로 예약하면 수수료를 받을 수 있어요/);

  const card = html.match(/<section class="pass-card stay-card" id="stayCard"[\s\S]*?<\/section>/)?.[0];
  assert.ok(card);
  assert.match(card, /id="stayCardLink"[\s\S]*?rel="sponsored noopener noreferrer"/);
  assert.match(card, /id="stayCardDisclosure">제휴 링크로 예약하면 수수료를 받을 수 있어요/);
});

test("Each city gets its own trip.com deep link and trip_sub1 label", () => {
  const { state, nodes, context } = boot();
  const cases = [
    ["tokyo", 228, "tour-tokyo", "도쿄"],
    ["osaka", 219, "tour-osaka", "오사카"],
    ["fukuoka", 248, "tour-fukuoka", "후쿠오카"],
  ];
  for (const [city, id, sub, name] of cases) {
    Object.assign(state, { city });
    context.syncStayTrigger();
    for (const key of ["stayAffiliateLink", "stayCardLink"]) {
      const href = nodes[key].href;
      assert.ok(href.includes("city=" + id), key + " city " + city);
      assert.ok(href.includes(ALLIANCE) && href.includes(SID), key + " ids " + city);
      assert.ok(href.includes("trip_sub1=" + sub), key + " sub " + city);
    }
    assert.equal(nodes.stayAffiliate.hidden, false, city);
    assert.equal(nodes.stayCard.hidden, false, city);
    assert.equal(nodes.stayCardTitle.textContent, name + " 숙소, 가격부터 볼까요?");
    assert.equal(nodes.stayAffiliateText.textContent, name + " 숙소 가격 보기 · 트립닷컴");
    assert.equal(nodes.stayCardLinkText.textContent, name + " 호텔 최저가 보기");
  }
});

test("Both hotel links stay hidden once any lodging is set", () => {
  const { state, nodes, context } = boot();
  const shown = (patch) => {
    Object.assign(state, patch);
    context.syncStayTrigger();
    return !nodes.stayAffiliate.hidden;
  };
  assert.equal(shown({}), true);
  assert.equal(shown({ city: "osaka" }), true);
  assert.equal(shown({ city: "fukuoka" }), true);
  assert.equal(shown({ lodge: { a: 0 } }), false);
  assert.equal(shown({ lodge: null }), true);
  assert.equal(shown({ perNight: true, nights: [null, null] }), true);
  assert.equal(shown({ nights: [null, { a: 0 }] }), false);
  assert.equal(shown({ nights: [null, null] }), true);
  assert.equal(nodes.stayCard.hidden, false);
});
