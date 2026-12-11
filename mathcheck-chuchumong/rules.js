/* Chuchumong MathCheck rules (browser port of lib/rules.js). No modules, no fetch. */
/**
 * 순수 함수 기반 수학 난이도 진단 및 교재 추천 엔진
 * 기존 mathcheck의 rules.js 구조를 반영해 DOM·저장소·네트워크 의존성 없이 동작합니다.
 */

const GRADES = ['1', '2', '3'];
const AREAS = ['calc', 'concept', 'literacy', 'thinking'];
const TESTED = ['1', '2', '3', '4'];

const AREA_LABELS = {
  calc: '연산',
  concept: '개념',
  literacy: '문해·서술',
  thinking: '사고력'
};

const SLOW_MS = 25000;
const FAST_MS = 4000;

/**
 * books.json 스키마 검증 (학년 1~3, 난이도 단계 0~5, 학년당 12문항)
 */
function validateData(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('books.json 데이터가 비어 있습니다.');
  }
  for (const g of GRADES) {
    const check = data.level_check?.[g];
    if (!check || !Array.isArray(check.questions) || check.questions.length !== 12) {
      throw new Error(`${g}학년 레벨 체크 문항은 정확히 12개여야 합니다.`);
    }
    const areaCount = Object.fromEntries(AREAS.map((a) => [a, 0]));
    for (const q of check.questions) {
      if (!AREAS.includes(q.area)) {
        throw new Error(`알 수 없는 영역: ${q.area}`);
      }
      if (!Array.isArray(q.choices) || q.choices.length < 2) {
        throw new Error(`문항 ${q.id}의 보기가 부족합니다.`);
      }
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.choices.length) {
        throw new Error(`문항 ${q.id}의 정답 인덱스가 올바르지 않습니다.`);
      }
      areaCount[q.area] += 1;
    }
    for (const a of AREAS) {
      if (areaCount[a] !== 3) {
        throw new Error(`${g}학년 ${a} 영역은 3문항이어야 합니다 (현재 ${areaCount[a]}문항).`);
      }
    }
    const group = data.grades?.[g];
    if (!group || !Array.isArray(group.ladder) || group.ladder.length === 0) {
      throw new Error(`${g}학년 교재 계단표(ladder)가 필요합니다.`);
    }
    for (const b of group.ladder) {
      if (typeof b.level !== 'number' || b.level < 0 || b.level > 5) {
        throw new Error(`교재 ${b.id}의 난이도 단계는 0~5 사이여야 합니다.`);
      }
    }
  }
  return true;
}

/**
 * 12점 만점 점수를 bands 기준에 따라 4단계('1'~'4')로 판정
 */
function levelBand(check, score) {
  const bands = check?.bands || [];
  for (const band of bands) {
    if (score >= band.min && score <= band.max) {
      return {
        band: String(band.band),
        label: band.label,
        summary: band.summary
      };
    }
  }
  // Fallback
  if (score <= 4) return { band: '1', label: '기초 다지기 단계', summary: '핵심 개념과 기본 연산부터 차근차근 다져요.' };
  if (score <= 7) return { band: '2', label: '개념 안정 단계', summary: '교과 기본을 익히며 유형 연습을 늘리면 좋아요.' };
  if (score <= 10) return { band: '3', label: '응용 도약 단계', summary: '응용·서술형 문제로 실력을 한 단계 넓혀요.' };
  return { band: '4', label: '심화 도전 단계', summary: '사고력과 심화 유형에 도전할 준비가 되었어요.' };
}

/**
 * 풀이 시간은 단계를 바꾸지 않고 보조 신호 한 줄로만 사용
 */
function paceText(timesMs, score, total = 12) {
  const valid = (timesMs || []).filter((t) => typeof t === 'number' && t >= 0);
  if (valid.length === 0) {
    return '차분하게 문제를 끝까지 잘 풀었어요.';
  }
  const avgMs = Math.round(valid.reduce((s, v) => s + v, 0) / valid.length);
  const fastCount = valid.filter((t) => t < FAST_MS).length;
  const slowCount = valid.filter((t) => t > SLOW_MS).length;
  const accuracy = total > 0 ? score / total : 0;

  if (fastCount >= 5 && accuracy < 0.6) {
    return `평균 ${Math.round(avgMs / 1000)}초로 빠르게 풀었어요. 문제를 끝까지 읽고 검산하는 습관을 들이면 점수가 크게 올라요.`;
  }
  if (fastCount >= 5 && accuracy >= 0.75) {
    return `평균 ${Math.round(avgMs / 1000)}초로 빠르고 정확하게 해결했어요. 한 단계 더 생각할 거리가 있는 문제도 잘 맞아요.`;
  }
  if (slowCount >= 4 && accuracy >= 0.7) {
    return `평균 ${Math.round(avgMs / 1000)}초로 신중하게 고민해서 정확도가 높아요. 대표 유형에 익숙해지면 속도도 자연히 붙어요.`;
  }
  if (slowCount >= 4 && accuracy < 0.7) {
    return `평균 ${Math.round(avgMs / 1000)}초로 오래 고민한 문항이 많았어요. 부담 없는 난이도에서 자신감을 먼저 채워 주세요.`;
  }
  return `평균 ${Math.round(avgMs / 1000)}초의 안정적인 속도로 차분하게 풀이했어요.`;
}

/**
 * 12문항 제출 답안 채점 및 영역별 분석
 */
function evaluateLevelCheck(data, grade, answers) {
  const g = String(grade);
  const check = data.level_check?.[g];
  if (!check) {
    throw new Error(`지원하지 않는 학년입니다: ${grade}`);
  }

  const answerMap = new Map();
  for (const item of answers || []) {
    answerMap.set(item.questionId, item);
  }

  let score = 0;
  let dunnoCount = 0;
  const timesMs = [];
  const areaStats = Object.fromEntries(
    AREAS.map((area) => [area, { area, label: AREA_LABELS[area], correct: 0, total: 0 }])
  );
  const details = [];

  for (const q of check.questions) {
    const submitted = answerMap.get(q.id);
    const isDunno = !submitted || submitted.choiceIndex === 'dunno' || submitted.choiceIndex === null || submitted.choiceIndex === undefined;
    const isCorrect = !isDunno && Number(submitted.choiceIndex) === q.answer;
    const elapsedMs = typeof submitted?.elapsedMs === 'number' ? Math.max(0, Math.min(300000, submitted.elapsedMs)) : 0;

    if (isDunno) dunnoCount += 1;
    if (isCorrect) score += 1;
    if (elapsedMs > 0) timesMs.push(elapsedMs);

    areaStats[q.area].total += 1;
    if (isCorrect) areaStats[q.area].correct += 1;

    details.push({
      questionId: q.id,
      area: q.area,
      areaLabel: AREA_LABELS[q.area],
      correct: isCorrect,
      isDunno,
      elapsedMs
    });
  }

  const bandInfo = levelBand(check, score);
  const areaList = AREAS.map((a) => areaStats[a]);
  const weakestArea = [...areaList].sort((a, b) => a.correct - b.correct)[0];
  const strongestArea = [...areaList].sort((a, b) => b.correct - a.correct)[0];
  const avgMs = timesMs.length ? Math.round(timesMs.reduce((s, v) => s + v, 0) / timesMs.length) : 0;

  return {
    grade: g,
    score,
    total: check.questions.length,
    dunnoCount,
    band: bandInfo.band,
    bandLabel: bandInfo.label,
    bandSummary: bandInfo.summary,
    areaScores: areaList,
    weakestArea,
    strongestArea,
    avgMs,
    pace: paceText(timesMs, score, check.questions.length),
    details
  };
}

/**
 * 현재 교재 기준선(baseline)과 진단 단계(tested)를 비교하되
 * 한 번에 최대 ±1단계까지만 이동하도록 클램핑하고, 막히는 지점(need)과 하루 학습 시간(dailyMinutes)을 반영해 교재 추천
 */
function recommend(data, { grade, testedBand, currentBookId, need, dailyMinutes }) {
  const g = String(grade);
  const group = data.grades?.[g];
  if (!group) {
    throw new Error(`지원하지 않는 학년입니다: ${grade}`);
  }

  const tested = Math.max(1, Math.min(4, Number(testedBand) || 2));
  const currentBook = group.ladder.find((b) => b.id === currentBookId) || null;
  const baseline = currentBook ? currentBook.level : null;

  let targetLevel = tested;
  let clampNote = '진단 결과를 기준으로 바로 알맞은 단계를 골랐어요.';

  if (baseline !== null) {
    // 현재 책 기준에서 한 번에 최대 ±1단계까지만 이동
    const clamped = Math.max(baseline - 1, Math.min(baseline + 1, tested));
    targetLevel = Math.max(1, Math.min(5, clamped));
    if (tested > baseline + 1) {
      clampNote = `진단 점수가 높지만 현재 교재(${currentBook.title})에서 급격히 뛰지 않도록 +1단계로 안정적으로 올렸어요.`;
    } else if (tested < baseline - 1) {
      clampNote = `부담을 줄이면서 자신감을 되찾을 수 있도록 현재 교재(${currentBook.title})에서 -1단계로 부드럽게 조정했어요.`;
    } else if (targetLevel === baseline) {
      clampNote = `현재 교재(${currentBook.title})와 비슷한 단계에서 취약 유형을 탄탄히 다지는 구성이에요.`;
    } else {
      clampNote = `현재 교재(${currentBook.title})에서 자연스럽게 다음 단계로 이어지도록 맞췄어요.`;
    }
  }

  // 막히는 지점(need) 반영: 'harder'는 +1(최대 5), 'concept'/'calc'는 보조 교재 매칭
  if (need === 'harder' && targetLevel < 5 && (baseline === null || targetLevel < baseline + 1)) {
    targetLevel += 1;
  }

  // 주 교재 선정: targetLevel에 가장 가까운 ladder 항목 (현재 책과 겹치지 않는 것 우선)
  const sortedByDist = [...group.ladder].sort((a, b) => {
    const da = Math.abs(a.level - targetLevel);
    const db = Math.abs(b.level - targetLevel);
    if (da !== db) return da - db;
    // need 태그 매칭 우선
    const na = a.focus?.includes(need) ? 0 : 1;
    const nb = b.focus?.includes(need) ? 0 : 1;
    if (na !== nb) return na - nb;
    // 현재 교재와 다른 책 우선
    const ca = a.id === currentBookId ? 1 : 0;
    const cb = b.id === currentBookId ? 1 : 0;
    return ca - cb;
  });

  const primary = sortedByDist[0];
  const secondary =
    sortedByDist.find((b) => b.id !== primary.id && b.focus?.includes(need)) ||
    sortedByDist.find((b) => b.id !== primary.id) ||
    null;

  // 하루 학습 시간(20, 30, 60분)에 따른 권장 학습량
  const mins = Number(dailyMinutes) || 30;
  let studyPlan;
  if (mins <= 20) {
    studyPlan = {
      dailyMinutes: 20,
      volume: '하루 2쪽 (주 4~5회)',
      tip: '짧게 집중해서 매일 끝내는 성공 경험을 만드는 것이 가장 중요해요. 주 교재 1권에만 집중하세요.'
    };
  } else if (mins <= 30) {
    studyPlan = {
      dailyMinutes: 30,
      volume: '하루 3~4쪽 (주 5회)',
      tip: '주 교재 2~3쪽 + 취약 영역(오답 다시 풀기) 1쪽 구성으로 리듬을 잡으면 좋아요.'
    };
  } else {
    studyPlan = {
      dailyMinutes: 60,
      volume: '하루 4~6쪽 + 보조 교재 병행 (주 5회)',
      tip: '주 교재로 진도를 나가면서 보조 교재로 연산·서술형 감각을 함께 키우기 좋은 시간이에요.'
    };
  }

  const needAdviceMap = {
    calc: '계산 실수를 줄이기 위해 풀이 과정을 줄 맞춰 쓰고, 하루 5분 연산 워밍업을 추천해요.',
    concept: '새로운 단원은 예제 2문제를 소리 내어 설명해 본 뒤 본 문제로 넘어가면 훨씬 단단해져요.',
    apply: '문장제·응용 문제는 구하는 것에 밑줄을 긋고, 조건을 숫자나 그림으로 옮겨 적어 보세요.',
    harder: '기본 문제는 빠르게 통과하고, 한 문제에 5분 이상 생각하는 심화·사고력 비중을 늘려 보세요.'
  };

  return {
    grade: g,
    testedBand: String(tested),
    baselineLevel: baseline,
    targetLevel,
    clampNote,
    primary,
    secondary,
    studyPlan,
    need,
    needAdvice: needAdviceMap[need] || needAdviceMap.concept
  };
}
