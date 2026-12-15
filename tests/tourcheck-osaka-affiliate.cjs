// Run with: node --test tests/tourcheck-osaka-affiliate.cjs
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const html = readFileSync(join(__dirname, "../tourcheck/index.html"), "utf8");

test("Osaka hotel link is hidden by default and discloses the commission", () => {
  const block = html.match(/<div class="stay-affiliate" id="stayAffiliate" hidden>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(block);
  assert.ok(html.indexOf(block) > html.indexOf('id="stayClear"'));
  assert.match(block, /href="https:\/\/www\.trip\.com\/t\/ZVOZE68rZX2"/);
  assert.match(block, /rel="sponsored noopener noreferrer"/);
  assert.match(block, /aria-describedby="stayAffiliateDisclosure"/);
  assert.match(block, /제휴 링크로 예약하면 수수료를 받을 수 있어요/);
});

test("The lodging trigger shows the hotel link only in Osaka and only while all lodging is unset", () => {
  const nodes = {};
  const state = { city: "tokyo", lodge: null, perNight: false, nights: [] };
  const context = vm.createContext({
    state,
    stayTriggerTxt: () => "",
    $: (id) => (nodes[id] ??= { classList: { toggle() {} } }),
  });
  const start = html.indexOf("function nightsFilled()");
  const end = html.indexOf("/* 요약 문구", start);
  const trigger = html.indexOf("function syncStayTrigger()");
  const next = html.indexOf("function stayHit(", trigger);
  assert.ok(start >= 0 && end > start && trigger >= 0 && next > trigger);
  vm.runInContext(html.slice(start, end) + html.slice(trigger, next), context);
  const visible = (patch) => {
    Object.assign(state, patch);
    context.syncStayTrigger();
    return !nodes.stayAffiliate.hidden;
  };
  assert.equal(visible({}), false);
  assert.equal(visible({ city: "osaka" }), true);
  assert.equal(visible({ lodge: { a: 0 } }), false);
  assert.equal(visible({ lodge: null }), true);
  assert.equal(visible({ perNight: true, nights: [null, null] }), true);
  assert.equal(visible({ nights: [null, { a: 0 }] }), false);
  assert.equal(visible({ nights: [null, null] }), true);
  assert.equal(visible({ city: "fukuoka" }), false);
});
