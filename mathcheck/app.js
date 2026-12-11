import {recommend, validateData, levelBand} from './rules.js';
const $ = id => document.getElementById(id);
const teams = {
  1: {mascot: 'rabbit', name: '토끼 탐험대', title: '수학 탐험대 출발!'},
  2: {mascot: 'bear', name: '곰 탐험대', title: '수학 탐험대 출발!'},
  3: {mascot: 'fox', name: '여우 탐험대', title: '수학 탐험대 출발!'}
};
const form = $('answers');
const levelForm = $('level-form');
const areas = ['intro', 'levelcheck', 'quiz', 'result'];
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
function step() {
  return !$('book').value ? 2 : !form.elements.need.value ? 3 : 4;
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

/* ── 레벨 체크: 12문항 × 4영역 ── */
function buildLevel() {
  const box = $('level-questions');
  box.replaceChildren();
  const set = data.level_check[grade];
  $('level-lede').textContent = set.intro || data.level_check.intro || '12문제만 풀면 지금 단계를 알려 줄게요.';
  set.questions.forEach((q, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'q';
    const stage = document.createElement('p');
    stage.className = 'qstage';
    stage.textContent = `${i + 1}/12 · ${data.level_check.areas[q.area]} · ${q.stage}`;
    const ask = document.createElement('h3');
    ask.textContent = q.ask;
    const list = document.createElement('div');
    list.className = 'choice-list two';
    q.choices.forEach(c => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `lq${i}`;
      input.value = c.ok ? '1' : '0';
      const span = document.createElement('span');
      span.textContent = c.t;
      label.append(input, span);
      list.appendChild(label);
    });
    const dunno = document.createElement('label');
    dunno.className = 'dunno';
    const di = document.createElement('input');
    di.type = 'radio';
    di.name = `lq${i}`;
    di.value = '0';
    di.required = true;
    const ds = document.createElement('span');
    ds.textContent = '모르겠어요';
    dunno.append(di, ds);
    list.appendChild(dunno);
    wrap.append(stage, ask, list);
    box.appendChild(wrap);
  });
  levelForm.reset();
  setCounter(0);
}

function setCounter(done) {
  $('level-reaction').textContent = `${done}/12 문제 골랐어요`;
  const bar = $('level-bar');
  if (bar) bar.style.width = `${Math.round(done / 12 * 100)}%`;
}

levelForm.addEventListener('change', () => {
  const done = data.level_check[grade].questions.filter((_, i) => levelForm.elements[`lq${i}`].value).length;
  setCounter(done);
});

levelForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!data || !grade) return;
  const questions = data.level_check[grade].questions;
  const perArea = {calc: 0, concept: 0, literacy: 0, thinking: 0};
  const total = {calc: 0, concept: 0, literacy: 0, thinking: 0};
  let score = 0;
  questions.forEach((q, i) => {
    total[q.area] += 1;
    if (levelForm.elements[`lq${i}`].value === '1') { score += 1; perArea[q.area] += 1; }
  });
  const keys = Object.keys(perArea);
  const allMax = keys.every(k => perArea[k] === total[k]);
  const low = Math.min(...keys.map(k => perArea[k]));
  // 가장 낮은 영역이 여럿이면 하나만 약점으로 찍지 않고 함께 보여 준다.
  const weakAreas = allMax ? [] : keys.filter(k => perArea[k] === low);
  const band = levelBand(data.level_check, score);
  result = {score, perArea, total, weakAreas, band};
  selectBook();
  form.reset();
  $('reaction').textContent = `${score}점 · ${band.name}!`;
  show('quiz', 2);
  setMap(step());
});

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
  $('pick-weak').textContent = '';
  $('pick-weak').hidden = true;
  $('pick-areas').replaceChildren();
  $('pick-areas').hidden = true;
  theme();
  show('intro', 0);
}
buttons.forEach(btn => btn.addEventListener('click', () => {if (data) start(btn.dataset.grade);}));
$('back-grade').addEventListener('click', reset);
$('back-grade2').addEventListener('click', reset);
$('restart').addEventListener('click', reset);
$('edit').addEventListener('click', () => show('quiz', step()));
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
  setMap(step());
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!grade || !data) return;
  const answers = Object.fromEntries(new FormData(form));
  // 목록에 없는 책은 사용자가 고른 단계를 출발 칸 판정에 그대로 쓴다.
  const singleWeak = result && result.weakAreas.length === 1 ? result.weakAreas[0] : null;
  const pick = recommend(data, {
    ...answers, grade,
    level: String(result?.band?.band ?? 'unsure'),
    bookLevel: answers.book === 'other' ? answers.level : null,
    weak: singleWeak,
    score: result?.score ?? null
  });
  const set = data.level_check;
  const band = result?.band ?? levelBand(set, 0);
  $('pick-title').textContent = pick.name;
  $('pick-reason').textContent = pick.reason;
  const dose = $('pick-dose');
  if (pick.dose) {
    dose.textContent = `하루 ${pick.dose.pages_per_day}쪽 · 주 ${pick.dose.days_per_week}회`;
    dose.hidden = false;
  } else { dose.hidden = true; }
  const badge = $('pick-level');
  badge.textContent = `지금 단계 · ${band.band}단계 ${band.name} (${result?.score ?? 0}/12)`;
  badge.hidden = false;
  const weak = $('pick-weak');
  const weakNames = result?.weakAreas?.map(k => data.level_check.areas[k]) ?? [];
  weak.textContent = !result || result.weakAreas.length === 0
    ? '약점 없음 — 네 영역 모두 맞았어요. 지금 단계에서 위로 올라가면 돼요.'
    : result.weakAreas.length === 1
      ? `약점 · ${weakNames[0]} — ${data.level_check.weakness_lines[result.weakAreas[0]]}`
      : `약점 · ${(data.level_check.tie_line || '{areas} 고르게 다지기 필요').replace('{areas}', weakNames.join('·'))}`;
  weak.hidden = false;
  const chips = $('pick-areas');
  chips.replaceChildren();
  Object.keys(data.level_check.areas).forEach(k => {
    const li = document.createElement('li');
    li.className = 'area-chip';
    li.innerHTML = `${data.level_check.areas[k]} <b>${result?.perArea[k] ?? 0}/${result?.total[k] ?? 3}</b>`;
    chips.appendChild(li);
  });
  chips.hidden = false;
  show('result', 5);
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
