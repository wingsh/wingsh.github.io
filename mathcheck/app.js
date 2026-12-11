import {recommend, validateData} from './rules.js';
const $ = id => document.getElementById(id);
const teams = {
  1: {mascot: 'rabbit', name: '토끼 탐험대', title: '수학 탐험대 출발!'},
  2: {mascot: 'bear', name: '곰 탐험대', title: '수학 탐험대 출발!'},
  3: {mascot: 'fox', name: '여우 탐험대', title: '수학 탐험대 출발!'}
};
const form = $('answers');
const areas = ['intro', 'quiz', 'result'];
const stops = [...document.querySelectorAll('.progress li')];
const buttons = [...document.querySelectorAll('[data-grade]')];
let data, grade;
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
  return !$('book').value ? 1 : !form.elements.need.value ? 2 : 3;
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
function start(nextGrade) {
  form.reset();
  $('reaction').textContent = '';
  grade = nextGrade;
  theme();
  selectBook();
  show('quiz', 1);
}
function reset() {
  form.reset();
  grade = undefined;
  $('reaction').textContent = '';
  $('pick-title').textContent = '';
  $('pick-reason').textContent = '';
  theme();
  show('intro', 0);
}
buttons.forEach(btn => btn.addEventListener('click', () => {if (data) start(btn.dataset.grade);}));
$('back-grade').addEventListener('click', reset);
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
  const pick = recommend(data, {...answers, grade});
  $('pick-title').textContent = pick.name;
  $('pick-reason').textContent = pick.reason;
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
