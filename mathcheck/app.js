import {recommend, validateData, levelBand} from './rules.js';
const $ = id => document.getElementById(id);
const teams = {
  1: {mascot: 'rabbit', name: '토끼 탐험대', title: '수학 탐험대 출발!'},
  2: {mascot: 'bear', name: '곰 탐험대', title: '수학 탐험대 출발!'},
  3: {mascot: 'fox', name: '여우 탐험대', title: '수학 탐험대 출발!'}
};
const form = $('answers');
const levelForm = $('level-form');
const areas = ['intro', 'levelcheck', 'levelresult', 'quiz', 'result'];
const stops = [...document.querySelectorAll('.progress li')];
const buttons = [...document.querySelectorAll('[data-grade]')];
let data, grade, result = null;

function setMap(active) {
  stops.forEach((stop, i) => {
    if (i === active) stop.setAttribute('aria-current', 'step');
    else stop.removeAttribute('aria-current');
    stop.classList.toggle('done', i < active);
  });
}
function show(id, active) {
  areas.forEach(area => { $(area).hidden = area !== id; });
  setMap(active);
  $(id).querySelector('[tabindex="-1"]').focus({preventScroll: true});
  window.scrollTo(0, 0);
}
function theme() {
  const team = teams[grade];
  if (team) document.body.dataset.grade = grade;
  else delete document.body.dataset.grade;
  document.querySelectorAll('[data-mascot]').forEach(el => el.setAttribute('href', `#${team?.mascot || 'rabbit'}`));
  document.querySelectorAll('[data-team]').forEach(el => {el.textContent = team ? `초${grade} · ${team.name}` : '';});
  $('quiz-title').textContent = team?.title || '수학 탐험대 출발!';
}
function selectBook() {
  const list = $('book');
  const prompt = new Option('목록에서 골라 주세요', '');
  prompt.disabled = true;
  list.replaceChildren(prompt, new Option('지금 푸는 책 없음', 'none'));
  Object.values(data.grades[grade].ladder).flat().forEach(id => list.add(new Option(data.books[id].name, id)));
  const v = data.grades[grade].calcVolume;
  list.add(new Option(`${data.books.calc.name} ${v}권`, 'calc-early'));
  list.add(new Option(`${data.books.calc.name} ${v + 1}권`, 'calc-late'));
  if (Number(grade) > 1) list.add(new Option(`${data.books.calc.name} ${v - 1}권 (이전 학년 복습)`, 'calc-review'));
  list.add(new Option('목록에 없는 책', 'other'));
  list.selectedIndex = 0;
  $('approx').hidden = true;
  $('level').disabled = true;
}

/* ── 레벨 체크: 12문항 × 4영역, 한 문제씩 넘기기 + 문항별 풀이 시간 ── */
const LQ = 12;
const SLOW_MS = 25000; // 문항당 25초를 넘으면 '시간이 걸린다' 신호
const FAST_MS = 4000;  // 문항당 4초가 안 되면 '빨리 답한다' 신호
let lqIndex = 0, lqPicks = [], lqTimes = [], lqShownAt = 0, lqStartedAt = 0, lqAdvance = 0;

const answeredCount = () => lqPicks.filter(v => v !== null).length;

function buildLevel() {
  $('level-lede').textContent = data.level_check[grade].intro || data.level_check.intro || '12문제만 풀면 지금 단계를 알려 줄게요.';
  lqPicks = Array(LQ).fill(null);
  lqTimes = Array(LQ).fill(0);
  lqIndex = 0;
  lqShownAt = 0;
  lqStartedAt = performance.now();
  levelForm.reset();
  renderQuestion();
}

// 문항이 화면에 뜬 뒤 답을 고를 때까지의 시간을 그 문항에 더한다(화면 밖 전송·저장 없음).
function recordTime() {
  const now = performance.now();
  if (lqShownAt) lqTimes[lqIndex] = (lqTimes[lqIndex] || 0) + Math.min(now - lqShownAt, 300000);
  lqShownAt = now;
}

function goTo(next) {
  clearTimeout(lqAdvance);
  recordTime();
  lqIndex = Math.max(0, Math.min(LQ - 1, next));
  renderQuestion();
}

function renderQuestion() {
  const set = data.level_check[grade];
  const i = lqIndex;
  const q = set.questions[i];
  // 두 번째 문제부터는 인사말을 접어 문제·이동 버튼이 작은 화면에서도 한 화면에 들어오게 한다.
  $('level-lede').hidden = i > 0;
  const box = $('level-questions');
  box.replaceChildren();
  const wrap = document.createElement('div');
  wrap.className = 'q';
  const stage = document.createElement('p');
  stage.className = 'qstage';
  stage.textContent = `${i + 1}/12 · ${data.level_check.areas[q.area]} · ${q.stage}`;
  const ask = document.createElement('h3');
  ask.tabIndex = -1;
  ask.textContent = q.ask;
  const list = document.createElement('div');
  list.className = 'choice-list two';
  const addChoice = (text, value, pick, cls) => {
    const label = document.createElement('label');
    if (cls) label.className = cls;
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `lq${i}`;
    input.value = value;
    input.dataset.pick = String(pick);
    input.checked = lqPicks[i] === pick;
    const span = document.createElement('span');
    span.textContent = text;
    label.append(input, span);
    list.appendChild(label);
  };
  q.choices.forEach((c, n) => addChoice(c.t, c.ok ? '1' : '0', n));
  addChoice('모르겠어요', '0', q.choices.length, 'dunno');
  wrap.append(stage, ask, list);

  const nav = document.createElement('div');
  nav.className = 'level-nav';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'back';
  prev.textContent = '‹ 이전 문제';
  prev.disabled = i === 0;
  prev.addEventListener('click', () => goTo(i - 1));
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'primary';
  submit.id = 'level-submit';
  submit.innerHTML = '레벨 확인 <span aria-hidden="true">→</span>';
  nav.append(prev, submit);
  const note = document.createElement('p');
  note.className = 'hint level-note';
  note.id = 'level-note';
  box.append(wrap, nav, note);
  setCounter();
  ask.focus({preventScroll: true});
  lqShownAt = performance.now();
}

function setCounter(done = answeredCount()) {
  $('level-reaction').textContent = lqPicks.length ? `${lqIndex + 1}/12 문제` : '0/12 문제 골랐어요';
  const bar = $('level-bar');
  if (bar) bar.style.width = `${Math.round(done / LQ * 100)}%`;
  const submit = $('level-submit');
  if (submit) submit.disabled = done < LQ;
  const note = $('level-note');
  if (note) note.textContent = done < LQ
    ? `${LQ - done}문제 남았어요 · 보기를 고르면 다음 문제로 넘어가요`
    : '12문제를 다 골랐어요. 레벨 확인을 눌러 주세요.';
}

// 풀이 시간은 단계를 바꾸지 않고 보조 신호 한 줄로만 쓴다(저학년은 기기 조작·독서 속도 편차가 크다).
export function paceText({score, totalMs, avgMs}) {
  const min = Math.floor(totalMs / 60000);
  const sec = Math.floor((totalMs % 60000) / 1000);
  const time = min ? `${min}분 ${sec}초` : `${sec}초`;
  const per = Math.max(1, Math.round(avgMs / 1000));
  const base = `12문제 ${time} · 문항당 평균 ${per}초`;
  const accuracy = score / LQ;
  if (accuracy >= 0.75 && avgMs > SLOW_MS) return `${base} · 정확도는 좋지만 푸는 데 시간이 걸리는 편이에요. 단계는 그대로 두었어요.`;
  if (accuracy <= 0.5 && avgMs < FAST_MS) return `${base} · 문제를 끝까지 읽기 전에 빠르게 답하는 편이에요.`;
  return base;
}

// 약점 문구: 가장 낮은 영역이 여럿이면 하나만 찍지 않고 함께 보여 준다.
function weakText() {
  if (!result) return '';
  const names = result.weakAreas.map(k => data.level_check.areas[k]);
  if (names.length === 0) return '약점 없음 — 네 영역 모두 맞았어요. 지금 단계에서 위로 올라가면 돼요.';
  if (names.length === 1) return `약점 · ${names[0]} — ${data.level_check.weakness_lines[result.weakAreas[0]]}`;
  const line = (data.level_check.tie_line || '{areas} 고르게 다지기 필요').replace('{areas}', names.join('·'));
  return `약점 · ${line}`;
}
function areaChips() {
  return Object.keys(data.level_check.areas).map(k => {
    const li = document.createElement('li');
    li.className = 'area-chip';
    li.innerHTML = `${data.level_check.areas[k]} <b>${result?.perArea[k] ?? 0}/${result?.total[k] ?? 3}</b>`;
    return li;
  });
}

/* ── Step 3: 레벨 진단 결과 먼저 공개 ── */
function renderLevelResult() {
  const band = result.band;
  const info = data.level_check.levels[String(band.band)] || {};
  $('lr-title').textContent = `지금 단계는 ${band.name}`;
  $('lr-level').textContent = `${band.band}단계 ${band.name} · 12문제 중 ${result.score}문제 정답`;
  $('lr-band-line').textContent = band.line || info.line || '';
  $('lr-weak').textContent = weakText();
  $('lr-areas').replaceChildren(...areaChips());
  $('lr-pace').textContent = paceText(result);
  $('lr-speech').textContent = `12문제 다 풀었어요! 지금은 ${band.name} 단계예요.`;
}

levelForm.addEventListener('change', event => {
  const input = event.target;
  if (!input?.name?.startsWith('lq') || !input.dataset?.pick) return;
  const i = Number(input.name.slice(2));
  lqPicks[i] = Number(input.dataset.pick);
  recordTime();
  setCounter();
  if (i === LQ - 1) return; // 마지막 문제는 '레벨 확인' 버튼으로
  clearTimeout(lqAdvance);
  lqAdvance = setTimeout(() => { if (lqIndex === i) goTo(i + 1); }, 220);
});

levelForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!data || !grade) return;
  const missing = lqPicks.findIndex(v => v === null);
  if (missing !== -1) { goTo(missing); return; } // 한 문제도 건너뛰지 않게
  recordTime();
  const questions = data.level_check[grade].questions;
  const perArea = {calc: 0, concept: 0, literacy: 0, thinking: 0};
  const total = {calc: 0, concept: 0, literacy: 0, thinking: 0};
  let score = 0;
  questions.forEach((q, i) => {
    total[q.area] += 1;
    if (q.choices[lqPicks[i]]?.ok) { score += 1; perArea[q.area] += 1; }
  });
  const keys = Object.keys(perArea);
  const allMax = keys.every(k => perArea[k] === total[k]);
  const low = Math.min(...keys.map(k => perArea[k]));
  const weakAreas = allMax ? [] : keys.filter(k => perArea[k] === low);
  const band = levelBand(data.level_check, score);
  // 풀이 시간은 화면 안에서만 재서 보조 신호로 쓴다(단계는 바꾸지 않는다).
  const totalMs = Math.round(performance.now() - lqStartedAt);
  const perQuestionMs = lqTimes.map(ms => Math.round(ms));
  const avgMs = totalMs / LQ;
  result = {score, perArea, total, weakAreas, band, totalMs, perQuestionMs, avgMs};
  // 책·시간·목표 설문보다 진단 결과를 먼저 보여 준다.
  renderLevelResult();
  show('levelresult', 2);
});

$('to-survey').addEventListener('click', () => {
  if (!result) return;
  selectBook();
  form.reset();
  $('reaction').textContent = '';
  show('quiz', 3);
});
$('back-level').addEventListener('click', () => {
  if (!data || !grade) return;
  clearTimeout(lqAdvance);
  lqIndex = Math.max(0, Math.min(LQ - 1, lqIndex));
  renderQuestion();
  show('levelcheck', 1);
});
$('back-levelresult').addEventListener('click', () => { if (result) show('levelresult', 2); });

function start(nextGrade) {
  form.reset();
  $('reaction').textContent = '';
  grade = nextGrade;
  result = null;
  theme();
  buildLevel();
  show('levelcheck', 1);
}
function reset() {
  clearTimeout(lqAdvance);
  form.reset();
  grade = undefined;
  result = null;
  $('reaction').textContent = '';
  setCounter(0);
  $('pick-title').textContent = '';
  $('pick-reason').textContent = '';
  $('pick-level').textContent = '';
  $('pick-level').hidden = true;
  $('pick-dose').textContent = '';
  $('pick-dose').hidden = true;
  $('lr-title').textContent = '지금 단계';
  $('lr-level').textContent = '';
  $('lr-band-line').textContent = '';
  $('lr-weak').textContent = '';
  $('lr-areas').replaceChildren();
  $('lr-pace').textContent = '';
  theme();
  show('intro', 0);
}
buttons.forEach(btn => btn.addEventListener('click', () => {if (data) start(btn.dataset.grade);}));
$('back-grade2').addEventListener('click', reset);
$('lr-restart').addEventListener('click', reset);
$('restart').addEventListener('click', reset);
$('edit').addEventListener('click', () => show('quiz', 3));
form.addEventListener('change', ({target}) => {
  if (target.name === 'book') {
    const extra = target.value === 'other';
    $('approx').hidden = !extra;
    $('level').disabled = !extra;
    $('reaction').textContent = extra ? '다른 책도 괜찮아! 비슷한 단계를 찾아보자.' : '좋아, 지금 어디쯤인지 알겠어!';
  } else if (target.name === 'level') {
    $('reaction').textContent = '고마워! 그 단계에서 출발하자.';
  } else if (target.name === 'need') {
    $('reaction').textContent = ({calc:'실수해도 괜찮아. 다시 연습하면 돼!', concept:'헷갈리는 곳을 알려 줘서 고마워!', apply:'막힌 문제도 하나씩 같이 풀어 보자!', harder:'새로운 도전이라니, 멋지다!'})[target.value];
  } else if (target.name === 'minutes') {
    $('reaction').textContent = '좋아! 이제 다음 책을 찾아보자.';
  }
  setMap(3);
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!grade || !data || !result) return;
  const answers = Object.fromEntries(new FormData(form));
  // 목록에 없는 책은 사용자가 고른 단계를 출발 칸 판정에 그대로 쓴다.
  const singleWeak = result.weakAreas.length === 1 ? result.weakAreas[0] : null;
  const pick = recommend(data, {
    ...answers, grade,
    level: String(result.band?.band ?? 'unsure'),
    bookLevel: answers.book === 'other' ? answers.level : null,
    weak: singleWeak,
    score: result.score
  });
  const band = result.band;
  $('pick-title').textContent = pick.name;
  $('pick-reason').textContent = pick.reason;
  const dose = $('pick-dose');
  if (pick.dose) {
    dose.textContent = `하루 ${pick.dose.pages_per_day}쪽 · 주 ${pick.dose.days_per_week}회`;
    dose.hidden = false;
  } else { dose.hidden = true; }
  const badge = $('pick-level');
  badge.textContent = `지금 단계 · ${band.band}단계 ${band.name} (${result.score}/12)`;
  badge.hidden = false;
  show('result', 4);
});
try {
  const response = await fetch('./books.json', {cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer'});
  if (!response.ok) throw new Error('Data unavailable');
  const loaded = await response.json();
  if (!validateData(loaded)) throw new Error('Invalid recommendation table');
  data = loaded;
  buttons.forEach(btn => {btn.disabled = false;});
  $('load-status').hidden = true;
} catch {
  $('load-status').textContent = '추천표를 불러오지 못했어요. 새로고침해 다시 시도해 주세요.';
}
