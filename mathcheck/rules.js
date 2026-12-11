// 계단표 데이터(books.json)만 바꾸면 추천이 따라 바뀐다. 이 모듈은 DOM·저장소·네트워크에 접근하지 않는다.
const AREAS = ['calc', 'concept', 'literacy', 'thinking'];
const TIMES = [20, 30, 60];
const TESTED = ['1', '2', '3', '4'];

const doseOk = book => TIMES.every(t => Number.isFinite(book?.dose?.[String(t)]?.pages_per_day) && Number.isFinite(book.dose[String(t)].days_per_week));

export function validateData(data) {
  if (!data || data.version !== 1 || !data.books?.calc?.name) return false;
  if (!doseOk(data.books.calc)) return false;
  const tableOk = [1, 2, 3].every(grade => {
    const group = data.grades?.[grade];
    if (!Number.isInteger(group?.calcVolume) || group.calcVolume < 1 || !group.ladder) return false;
    const entries = Object.entries(group.ladder);
    const ids = entries.flatMap(([, list]) => list);
    return !!group.ladder[1] && entries.length > 1 && !!group.ladder[group.applicationTier] && ids.length === new Set(ids).size &&
      entries.every(([level, list]) => /^[0-5]$/.test(level) && Array.isArray(list) && list.length &&
        list.every(id => /^[A-Za-z][A-Za-z0-9]*$/.test(id) && id !== 'calc' && Object.hasOwn(data.books, id) &&
          data.books[id].name && data.books[id].grains && doseOk(data.books[id]) &&
          // 출간 학년이 정해진 책(예: 쎈B는 초3부터)은 그 학년 계단에만 들어간다.
          (!data.books[id].grades || data.books[id].grades.includes(Number(grade)))));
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

export function recommend(data, {grade, book, level = 'unsure', bookLevel = null, weak = null, score = null, need, minutes}) {
  const t = Number(minutes);
  if (![1, 2, 3].includes(Number(grade)) || !TIMES.includes(t) || !['calc', 'concept', 'apply', 'harder'].includes(need)) throw new Error('Invalid answers');
  const group = data.grades[grade];
  const levels = Object.keys(group.ladder).map(Number).sort((a, b) => a - b);
  const maxTier = levels[Math.max(levels.length - 1, 0)];
  const baseline = levels.find(n => group.ladder[n].includes(book));
  const known = baseline !== undefined;
  if (!known && !(['none', 'other', 'calc-early', 'calc-late'].includes(book) || (book === 'calc-review' && Number(grade) > 1))) throw new Error('Invalid book');

  // 출발 칸: 아는 책은 그 칸에서, 모르는 책은 고른 단계(목록에 없는 책)나 레벨 체크 단계에서 출발한다.
  const fromBook = TESTED.includes(String(bookLevel)) ? Number(bookLevel) : null;
  const fromCheck = TESTED.includes(String(level)) ? Number(level) : null;
  const tested = fromBook ?? fromCheck;
  let base = baseline ?? (tested ?? 1);
  // 레벨 체크가 책보다 두 칸 이상 높아도, 두 칸 이상 낮아도 한 번에 한 칸씩만 움직인다.
  if (baseline !== undefined && tested !== null && tested > baseline) base = Math.min(tested, baseline + 1);
  if (baseline !== undefined && tested !== null && tested <= baseline - 2) base = Math.min(maxTier, tested + 1);
  if (!group.ladder[base]) base = baseline ?? tested ?? levels[0];

  const isCalcBook = book.startsWith('calc-');
  const timeHint = {20: '짧게 나눠', 30: '하루 한 단위씩', 60: '풀이를 확인하며'}[t];
  const doseOf = id => data.books[id].dose?.[String(t)] ?? data.dose?.[String(t)] ?? null;
  const finish = (id, tier, reason) => ({id, name: data.books[id].name, tier, reason});

  const weakRule = weak ? data.level_check?.weakness_rule?.[weak] : null;

  if (need === 'calc') {
    const volume = group.calcVolume + (book === 'calc-late' ? 1 : book === 'calc-review' ? -1 : 0);
    const current = isCalcBook ? '' : known || book === 'other' ? '지금 교재의 난이도는 유지하고 ' : '교과 진도는 그대로 두고 ';
    const name = `${data.books.calc.name} ${volume}권`;
    const reason = isCalcBook
      ? `연산 실수가 난 단계를 다시 연습할 수 있게 지금 푸는 ${volume}권을 복습용으로 추천해요.`
      : `${current}${timeHint} 같은 계산 유형을 반복해 정확도를 높일 수 있어요.`;
    return {...finish('calc', base, reason), name, volume, dose: doseOf('calc')};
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
  if (offset) target = Math.max(levels[0], Math.min(maxTier, target + offset));

  // 한 번에 두 칸을 뛰지 않는다. 레벨 체크 결과가 책보다 낮으면 그 위로는 올리지 않는다.
  const riseCap = Math.min(maxTier, base + 1, (tested ?? base) + 1);
  target = Math.max(levels[0], Math.min(target, riseCap));
  if (tested !== null && tested <= 1) target = Math.min(target, 1);
  if (!group.ladder[target]) target = base;

  // 마지막 클램핑: 아는 책은 원래 교재 단계에서 한 칸을 넘지 않는다(약점 보정·레벨 차이를 모두 반영한 뒤 자른다).
  if (baseline !== undefined) {
    const clamped = Math.max(0, Math.max(baseline - 1, Math.min(5, Math.min(baseline + 1, target))));
    const inside = levels.filter(n => n >= baseline - 1 && n <= baseline + 1 && group.ladder[n]?.length);
    target = group.ladder[clamped]?.length
      ? clamped
      : inside.sort((a, b) => Math.abs(a - clamped) - Math.abs(b - clamped) || a - b)[0] ?? target;
  }

  // 같은 칸 안에서 약점에 맞는 책을 먼저 고른다.
  const prefer = weakRule?.prefer ?? [];
  const options = group.ladder[target];
  const exclude = need !== 'concept' && options.length > 1;
  const pool = exclude ? options.filter(id => id !== book) : options;
  const preferred = prefer.map(id => pool.find(x => x === id)).find(Boolean);
  const id = preferred ?? pool[t === 20 ? 0 : t === 60 ? pool.length - 1 : Math.floor(pool.length / 2)];
  const grains = data.books[id].grains;

  // 이유 문구는 부모가 보는 실제 이동(지금 책 → 추천 책)과 맞춰 쓴다.
  const fromTier = baseline ?? base;
  const dir = target < fromTier ? 'down' : target > fromTier ? 'up' : 'same';
  const reason = {
    concept: {
      down: `${grains}이라 지금 단계보다 한 칸 내려 개념을 처음부터 다시 짚기 좋아요.`,
      same: `${grains}이라 같은 단계에서 개념을 다른 구성으로 다시 정리하기 좋아요.`,
      up: `${grains}이라 개념을 한 칸 올려 잡아 보기 좋아요.`
    },
    apply: {
      down: `${grains}이라 지금 단계보다 한 칸 내려 응용 문제의 기본형부터 ${timeHint} 다시 연습하기 좋아요.`,
      same: `${grains}이라 같은 단계에서 막힌 응용 유형을 다른 문제로 ${timeHint} 다시 연습하기 좋아요.`,
      up: `${grains}이라 한 칸 높은 응용·서술형 문제에 ${timeHint} 도전하기 좋아요.`
    },
    harder: {
      down: `${grains}이라 지금 단계보다 한 칸 내려 기본을 다진 뒤 올라가기 좋아요.`,
      same: target === maxTier
        ? `이 학년에서 가장 높은 단계예요. 같은 급에서 ${grains}이라 다른 결의 문제로 이어 가기 좋아요.`
        : `한 칸 위로 가기 전에 같은 단계에서 ${grains}으로 문제를 더 다져 보세요.`,
      up: `${grains}이라 지금 단계보다 한 칸 높은 문제에 ${timeHint} 도전할 수 있어요.`
    }
  }[need][dir];

  const calcSide = weak === 'calc' && !isCalcBook
    ? ` 연산이 약점이라 ${data.books.calc.name} ${group.calcVolume}권을 매일 10분씩 옆에 두면 좋아요.`
    : '';
  // 레벨 체크가 더 높아도 두 칸을 뛰지 않아 한 칸에서 멈춘 경우는 그 이유를 밝힌다.
  const capped = tested !== null && tested > target && dir !== 'down' && (need === 'harder' || need === 'apply');
  const capNote = capped ? ` 레벨 체크로는 ${tested}단계예요. 한 번에 두 칸을 뛰지 않도록 지금 책에서 한 칸만 올렸어요.` : '';
  return {...finish(id, target, reason + calcSide + capNote), dose: doseOf(id)};
}
