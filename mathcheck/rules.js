// 계단표 데이터(books.json)만 바꾸면 추천이 따라 바뀐다. 이 모듈은 DOM·저장소·네트워크에 접근하지 않는다.
const AREAS = ['calc', 'concept', 'literacy', 'thinking'];

export function validateData(data) {
  if (!data || data.version !== 1 || !data.books?.calc?.name) return false;
  const tableOk = [1, 2, 3].every(grade => {
    const group = data.grades?.[grade];
    if (!Number.isInteger(group?.calcVolume) || group.calcVolume < 1 || !group.ladder) return false;
    const levels = Object.entries(group.ladder);
    const ids = levels.flatMap(([, books]) => books);
    return !!group.ladder[1] && levels.length > 1 && !!group.ladder[group.applicationTier] && ids.length === new Set(ids).size &&
      levels.every(([level, ids]) => /^[0-5]$/.test(level) && Array.isArray(ids) && ids.length &&
        ids.every(id => /^[A-Za-z][A-Za-z0-9]*$/.test(id) && id !== 'calc' && Object.hasOwn(data.books, id) && data.books[id].name && data.books[id].grains));
  });
  if (!tableOk) return false;
  const check = data.level_check;
  if (!check) return true;
  if (!check.levels?.['1'] || !check.levels?.['4']) return false;
  return [1, 2, 3].every(g => {
    const list = check[String(g)]?.questions;
    if (!Array.isArray(list) || list.length !== 12) return false;
    const perArea = AREAS.map(a => list.filter(q => q.area === a).length);
    return perArea.every(n => n === 3) && list.every(q => Array.isArray(q.choices) && q.choices.filter(c => c.ok).length === 1);
  });
}

// 레벨 체크 12점 → 4단계
export function levelBand(check, score) {
  const bands = Object.entries(check.levels).map(([band, info]) => ({band: Number(band), ...info}));
  const hit = bands.find(b => score >= b.min && score <= b.max) || bands[0];
  return hit;
}

export function recommend(data, {grade, book, level = 'unsure', weak = null, score = null, need, minutes}) {
  const t = Number(minutes);
  if (![1, 2, 3].includes(Number(grade)) || ![20, 30, 60].includes(t) || !['calc', 'concept', 'apply', 'harder'].includes(need)) throw new Error('Invalid answers');
  const group = data.grades[grade];
  const levels = Object.keys(group.ladder).map(Number).sort((a, b) => a - b);
  const baseline = levels.find(n => group.ladder[n].includes(book));
  const known = baseline !== undefined;
  if (!known && !(['none', 'other', 'calc-early', 'calc-late'].includes(book) || (book === 'calc-review' && Number(grade) > 1))) throw new Error('Invalid book');

  // 레벨 체크 1~4단계는 계단 1~4칸에 대응한다. 지금 책을 모를 때 출발점이 되고,
  // 아는 책보다 두 칸 이상 낮으면 한 번에 두 칸을 뛰지 않도록 한 칸 위까지만 올린다.
  const tested = ['1', '2', '3', '4'].includes(String(level)) ? Number(level) : null;
  let base = baseline ?? (tested ?? 1);
  if (baseline !== undefined && tested !== null && tested <= baseline - 2) base = Math.min(5, tested + 1);
  const isCalcBook = book.startsWith('calc-');
  const timeHint = {20: '짧게 나눠', 30: '하루 한 단위씩', 60: '풀이를 확인하며'}[t];
  const finish = (id, tier, reason) => ({id, name: data.books[id].name, tier, reason});

  const weakRule = weak ? data.level_check?.weakness_rule?.[weak] : null;
  const weakLine = weak ? data.level_check?.weakness_lines?.[weak] : null;
  const withWeak = reason => reason; // 약점 한 줄은 결과 화면 상단에서 따로 보여 준다

  if (need === 'calc') {
    const volume = group.calcVolume + (book === 'calc-late' ? 1 : book === 'calc-review' ? -1 : 0);
    const current = isCalcBook ? '' : known || book === 'other' ? '지금 교재의 난이도는 유지하고 ' : '교과 진도는 그대로 두고 ';
    const name = `${data.books.calc.name} ${volume}권`;
    const reason = isCalcBook
      ? `연산 실수가 난 단계를 다시 연습할 수 있게 지금 푸는 ${volume}권을 복습용으로 추천해요.`
      : `${current}${timeHint} 같은 계산 유형을 반복해 정확도를 높일 수 있어요.`;
    const calcPages = Math.min(t === 20 ? 2 : t === 60 ? 6 : 4, 3);
    return {...finish('calc', base, reason), name, volume, dose: {pages_per_day: calcPages, days_per_week: 5}};
  }

  // 무엇이 막히는지에 따라 목표 칸을 정한다.
  let target = base;
  if (need === 'concept') target = Math.min(base, 1);
  else if (need === 'apply') {
    if (base < group.applicationTier) target = group.applicationTier;
    else if (group.ladder[base].filter(id => id !== book).length === 0) {
      target = levels.filter(n => n < base && n >= group.applicationTier && group.ladder[n].length > 1).at(-1) ?? group.applicationTier;
    }
  } else {
    target = levels[levels.indexOf(base) + 1] ?? base;
  }

  // 약점이 있으면 목표 칸을 한 칸 조정한다(연산 약점은 연산 병행으로 따로 안내).
  const offset = weak === 'calc' ? 0 : (weakRule?.tierOffset ?? 0);
  if (offset) target = Math.max(0, Math.min(5, target + offset));

  // 한 번에 두 칸을 뛰지 않는다. 기초 단계(1단계)는 위로 한 칸까지만.
  target = Math.min(target, base + 1, 5);
  if (tested !== null && tested <= 1) target = Math.min(target, 1);
  if (!group.ladder[target]) target = base;

  // 같은 칸 안에서 약점에 맞는 책을 먼저 고른다.
  const prefer = weakRule?.prefer ?? [];
  const options = group.ladder[target];
  const exclude = need !== 'concept' && options.length > 1;
  const pool = exclude ? options.filter(id => id !== book) : options;
  const preferred = prefer.map(id => pool.find(x => x === id)).find(Boolean);
  const id = preferred ?? pool[t === 20 ? 0 : t === 60 ? pool.length - 1 : Math.floor(pool.length / 2)];
  const grains = data.books[id].grains;
  const reason = need === 'concept'
    ? `${target === base ? '지금 교재에서' : '응용보다 먼저'} ${grains}이라 헷갈린 개념을 ${timeHint} 정리하기 좋아요.`
    : need === 'apply'
      ? `${grains}이라 막힌 유형을 ${timeHint} 다시 연습하기 좋아요.`
      : target === base
        ? (target === Math.max(...levels)
          ? `이 학년에서 가장 높은 단계예요. 같은 급에서 ${grains}이라 다른 결의 문제로 이어 가기 좋아요.`
          : `한 칸 위로 가기 전에 같은 단계에서 ${grains}으로 문제를 더 다져 보세요.`)
        : `${grains}이라 지금 단계보다 한 칸 높은 문제에 ${timeHint} 도전할 수 있어요.`;
  const calcSide = weak === 'calc' && !isCalcBook
    ? ` 연산이 약점이라 ${data.books.calc.name} ${group.calcVolume}권을 매일 10분씩 옆에 두면 좋아요.`
    : '';
  const perDay = Math.min(t === 20 ? 2 : t === 60 ? 6 : 4, 6);
  return {...finish(id, target, withWeak(reason) + calcSide), dose: {pages_per_day: perDay, days_per_week: 5}};
}
