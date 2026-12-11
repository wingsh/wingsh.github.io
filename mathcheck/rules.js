// 조이 확정표로 교체 예정: 단계와 교재는 books.json에서 교체. 이 모듈은 DOM, 저장소, 네트워크에 접근하지 않는다.
export function validateData(data) {
  if (!data || data.version !== 1 || !data.books?.calc?.name) return false;
  return [1, 2, 3].every(grade => {
    const group = data.grades?.[grade];
    if (!Number.isInteger(group?.calcVolume) || group.calcVolume < 1 || !group.ladder) return false;
    const levels = Object.entries(group.ladder);
    const ids = levels.flatMap(([, books]) => books);
    return !!group.ladder[1] && levels.length > 1 && !!group.ladder[group.applicationTier] && ids.length === new Set(ids).size &&
      levels.every(([level, ids]) => /^[0-5]$/.test(level) && Array.isArray(ids) && ids.length &&
        ids.every(id => /^[A-Za-z][A-Za-z0-9]*$/.test(id) && id !== 'calc' && Object.hasOwn(data.books, id) && data.books[id].name && data.books[id].grains));
  });
}

export function recommend(data, {grade, book, level = 'unsure', need, minutes}) {
  const t = Number(minutes);
  if (![1, 2, 3].includes(Number(grade)) || ![20, 30, 60].includes(t) || !['calc', 'concept', 'apply', 'harder'].includes(need)) throw new Error('Invalid answers');
  const group = data.grades[grade];
  const levels = Object.keys(group.ladder).map(Number).sort((a, b) => a - b);
  const baseline = levels.find(n => group.ladder[n].includes(book));
  const known = baseline !== undefined;
  if (!known && !(['none', 'other', 'calc-early', 'calc-late'].includes(book) || (book === 'calc-review' && Number(grade) > 1))) throw new Error('Invalid book');
  const approx = book === 'other' && ['1', '2', '3', '4'].includes(level) ? Number(level) : 1;
  const starting = baseline ?? levels.filter(n => n <= approx).at(-1) ?? levels[0];
  const at = levels.indexOf(starting);
  const isCalcBook = book.startsWith('calc-');
  const nearest = (tier, excludeBook = false) => {
    const options = group.ladder[tier];
    const choices = excludeBook && options.length > 1 ? options.filter(id => id !== book) : options;
    return choices[t === 20 ? 0 : t === 60 ? choices.length - 1 : Math.floor(choices.length / 2)];
  };
  const timeHint = {
    20: '짧게 나눠', 30: '하루 한 단위씩', 60: '풀이를 확인하며'
  }[t];
  const finish = (id, tier, reason) => ({id, name: data.books[id].name, tier, reason});
  if (need === 'calc') {
    const volume = group.calcVolume + (book === 'calc-late' ? 1 : book === 'calc-review' ? -1 : 0);
    const current = isCalcBook ? '' : known || book === 'other' ? '지금 교재의 난이도는 유지하고 ' : '교과 진도는 그대로 두고 ';
    const name = `${data.books.calc.name} ${volume}권`;
    const reason = isCalcBook
      ? `연산 실수가 난 단계를 다시 연습할 수 있게 지금 푸는 ${volume}권을 복습용으로 추천해요.`
      : `${current}${timeHint} 같은 계산 유형을 반복해 정확도를 높일 수 있어요.`;
    return {...finish('calc', starting, reason), name, volume};
  }
  if (need === 'concept') {
    // Never call an application workbook a concept book. Move to the nearest lower concept-focused step.
    const target = levels.filter(n => n < starting && n <= 1).at(-1) ?? levels[0];
    const id = nearest(target);
    const prefix = target === starting ? '지금 교재에서' : '응용보다 먼저';
    return finish(id, target, `${prefix} ${data.books[id].grains}이라 헷갈린 개념을 ${timeHint} 정리하기 좋아요.`);
  }
  if (need === 'apply') {
    // Keep within the current application family when a peer exists; use its entry
    // point for foundation-only titles. Grade 3 basic+application is the bridge.
    const applicationTier = group.applicationTier;
    const target = group.ladder[starting].length > 1 && starting >= applicationTier ? starting : applicationTier;
    const tier = group.ladder[target] ? target : starting;
    const id = nearest(tier, true);
    return finish(id, tier, `${data.books[id].grains}이라 막힌 유형을 ${timeHint} 다시 연습하기 좋아요.`);
  }
  const target = levels[at + 1] ?? starting;
  const id = nearest(target, true);
  if (target === starting) return finish(id, target, '이 학년 임시표의 가장 높은 단계라 새 책을 사기보다 현재 책에서 남은 심화 문제를 다시 풀어 보세요.');
  return finish(id, target, `${data.books[id].grains}이라 지금 단계보다 한 칸 높은 문제에 ${timeHint} 도전할 수 있어요.`);
}
