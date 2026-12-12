/* Chuchumong MathCheck rules (browser port of lib/rules.js). No modules, no fetch. */
/**
 * 순수 함수 기반 수학 난이도 진단 및 교재 추천 엔진
 * 기존 mathcheck의 rules.js 구조를 반영해 DOM·저장소·네트워크 의존성 없이 동작합니다.
 */

const GRADES = ['k7', '1', '2', '3', '4', '5', '6'];
const AREAS = ['calc', 'concept', 'literacy', 'thinking'];
const K7_AREAS = ['count', 'compare', 'shape', 'order', 'pattern'];
const TESTED = ['1', '2', '3', '4'];

const AREA_LABELS = {
  calc: '단순 연산',
  concept: '개념 이해',
  literacy: '수학 문해력',
  thinking: '응용·사고력',
  count: '수 세기',
  compare: '많고 적음',
  shape: '모양·도형',
  order: '순서',
  pattern: '규칙 찾기'
};

/** 학년별 영역 목록 — 7세는 그림 영역 5가지 */
function areasFor(grade) {
  return String(grade) === 'k7' ? K7_AREAS.slice() : AREAS.slice();
}

function gradeTag(grade) {
  return String(grade) === 'k7' ? '7세' : `초${grade}`;
}

/** 4갈래 교재 트랙 (학년 사다리와 별개) */
const TRACKS = ['calc', 'basic', 'deep', 'thinking'];
const TRACK_LABELS = {
  calc: '연산',
  basic: '기본교과',
  deep: '심화·준심화',
  thinking: '사고력'
};

const SLOW_MS = 25000;
const FAST_MS = 4000;

/**
 * books.json 스키마 검증 (학년 1~6, 난이도 단계 0~5, 학년당 12문항, 4갈래 트랙)
 */
function validateData(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('books.json 데이터가 비어 있습니다.');
  }
  for (const g of GRADES) {
    const check = data.level_check?.[g];
    if (!check || !Array.isArray(check.questions) || check.questions.length < 10) {
      throw new Error(`${g} 레벨 체크 문항이 없습니다.`);
    }
    const want = areasFor(g);
    const areaCount = Object.fromEntries(want.map((a) => [a, 0]));
    for (const q of check.questions) {
      if (!want.includes(q.area)) {
        throw new Error(`알 수 없는 영역: ${q.area}`);
      }
      if (!Array.isArray(q.choices) || q.choices.length < 2) {
        throw new Error(`문항 ${q.id}의 보기가 부족합니다.`);
      }
      for (const c of q.choices) {
        const ok = typeof c === 'string' || (c && typeof c.text === 'string');
        if (!ok) throw new Error(`문항 ${q.id}의 보기 형식이 올바르지 않습니다.`);
      }
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.choices.length) {
        throw new Error(`문항 ${q.id}의 정답 인덱스가 올바르지 않습니다.`);
      }
      areaCount[q.area] += 1;
    }
    for (const a of want) {
      if (!areaCount[a]) {
        throw new Error(`${g} ${a} 영역 문항이 없습니다.`);
      }
    }
    if (!Array.isArray(check.bands) || check.bands.length !== 4) {
      throw new Error(`${g} 단계 구간(bands) 4개가 필요합니다.`);
    }
    const total = check.questions.length;
    if (Number(check.bands[0].min) !== 0 || Number(check.bands[3].max) !== total) {
      throw new Error(`${g} 단계 구간이 0~${total}을 덮지 않습니다.`);
    }
    const group = data.grades?.[g];
    if (!group || !Array.isArray(group.ladder) || group.ladder.length === 0) {
      throw new Error(`${g} 교재 계단표(ladder)가 필요합니다.`);
    }
    for (const b of group.ladder) {
      if (typeof b.level !== 'number' || b.level < 0 || b.level > 5) {
        throw new Error(`교재 ${b.id}의 난이도 단계는 0~5 사이여야 합니다.`);
      }
    }
    for (const t of TRACKS) {
      const books = group.tracks?.[t]?.books;
      if (!Array.isArray(books) || books.length === 0) {
        throw new Error(`${g} ${t} 갈래 교재 목록이 필요합니다.`);
      }
      for (const b of books) {
        if (!b.id || !b.title || !b.publisher) {
          throw new Error(`${g} ${t} 갈래 교재에 id/title/publisher가 빠졌습니다.`);
        }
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

  const areaKeys = Array.isArray(check.areas) && check.areas.length
    ? check.areas.map((a) => a.key)
    : areasFor(g);
  const labelOf = (a) => (check.areas || []).find((x) => x.key === a)?.label || AREA_LABELS[a] || a;

  let score = 0;
  let dunnoCount = 0;
  const timesMs = [];
  const areaStats = Object.fromEntries(
    areaKeys.map((area) => [area, { area, label: labelOf(area), correct: 0, total: 0 }])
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

    if (!areaStats[q.area]) areaStats[q.area] = { area: q.area, label: labelOf(q.area), correct: 0, total: 0 };
    areaStats[q.area].total += 1;
    if (isCorrect) areaStats[q.area].correct += 1;

    const chosenIndex = isDunno ? null : Number(submitted.choiceIndex);
    const chosen = chosenIndex === null ? null : q.choices?.[chosenIndex];
    const chosenText = chosen && typeof chosen === 'object' ? chosen.text : chosen;
    const trap = Array.isArray(q.trap) && chosenIndex !== null ? q.trap[chosenIndex] : null;

    details.push({
      questionId: q.id,
      area: q.area,
      areaLabel: labelOf(q.area),
      type: q.type || '',
      level: q.level || 'mid',
      correct: isCorrect,
      isDunno,
      chosenIndex,
      chosenText: chosenText === undefined ? null : chosenText,
      trap: trap || null,
      elapsedMs
    });
  }

  const bandInfo = levelBand(check, score);
  const areaList = areaKeys.map((a) => areaStats[a]).filter(Boolean);
  const byScore = [...areaList].sort((a, b) => (b.correct / Math.max(1, b.total)) - (a.correct / Math.max(1, a.total)) || b.correct - a.correct);
  const weakestArea = byScore[byScore.length - 1];
  const strongestArea = byScore[0];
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

/* ------------------------------------------------------------------
 * 4갈래 교재 추천 (2026-12-11 팩트체크 반영)
 *  - 연산     : calc 3문항 점수 기준. 낮으면 한 학기 아래(초2·3) 또는 같은 학년 기초 계산서(초1·4~6),
 *               정상이면 현 학년 권. 이유 문구는 실제로 고르는 책과 맞춘다.
 *  - 기본교과 : 종합 band 기준. band 1~2 원리·개념 / 3 기본·우공비 / 4 쎈·응용·유형.
 *  - 심화     : band 4에서만 최상위S → (사고력 3/3 또는 '더 어려운 문제') 최상위, 도전 점프왕.
 *  - 사고력   : 학년이 아니라 교과 이수 기준(1031 Pre/입문/초급, 팩토, 필즈).
 *  - dailyMinutes < 30 이면 병행 교재 없이 주 교재 1권만.
 * ------------------------------------------------------------------ */

const CALC_PLAN = {
  '1': {
    low: 'g1_calc_somaA', normal: 'g1_calc_gi1', strong: 'g1_calc_gi2',
    comp: { low: 'g1_calc_victor1A', normal: 'g1_calc_sen1', strong: 'g1_calc_sen2' }
  },
  '2': {
    low: 'g2_calc_gi2', normal: 'g2_calc_gi3', strong: 'g2_calc_gi4',
    comp: { low: 'g2_calc_somaB', normal: 'g2_calc_sen3', strong: 'g2_calc_sen4' }
  },
  '3': {
    low: 'g3_calc_gi4', normal: 'g3_calc_gi5', strong: 'g3_calc_gi6',
    comp: { low: 'g3_calc_somaC', normal: 'g3_calc_sen5', strong: 'g3_calc_sen6' }
  },
  '4': {
    low: 'g4_calc_somaD', normal: 'g4_calc_gi7', strong: 'g4_calc_gi8',
    comp: { low: 'g4_calc_step4a', normal: 'g4_calc_sen7', strong: 'g4_calc_sen8' }
  },
  '5': {
    low: 'g5_calc_step5a', normal: 'g5_calc_gi9', strong: 'g5_calc_gi10',
    comp: { low: 'g5_calc_sen9', normal: 'g5_calc_step5b', strong: 'g5_calc_sen10' }
  },
  '6': {
    low: 'g6_calc_step6a', normal: 'g6_calc_gi11', strong: 'g6_calc_gi12',
    comp: { low: 'g6_calc_sen11', normal: 'g6_calc_step6b', strong: 'g6_calc_sen12' }
  }
};

const BASIC_PLAN = {
  '1': {
    1: { main: 'g1_basic_wonri', comp: 'g1_basic_cube' },
    2: { main: 'g1_basic_cube', comp: 'g1_basic_gi' },
    3: { main: 'g1_basic_gi', comp: 'g1_basic_woo' },
    4: { main: 'g1_basic_app', comp: 'g1_basic_sen' },
    lit3: { main: 'g1_basic_app', comp: 'g1_basic_woo' }
  },
  '2': {
    1: { main: 'g2_basic_wonri', comp: 'g2_basic_cube' },
    2: { main: 'g2_basic_cube', comp: 'g2_basic_gi' },
    3: { main: 'g2_basic_gi', comp: 'g2_basic_woo' },
    4: { main: 'g2_basic_sen', comp: 'g2_basic_app' },
    lit3: { main: 'g2_basic_app', comp: 'g2_basic_woo' }
  },
  '3': {
    1: { main: 'g3_basic_wonri', comp: 'g3_basic_cube' },
    2: { main: 'g3_basic_cube', comp: 'g3_basic_gi' },
    3: { main: 'g3_basic_gi', comp: 'g3_basic_woo' },
    4: { main: 'g3_basic_sen', comp: 'g3_basic_apply' },
    lit3: { main: 'g3_basic_apply', comp: 'g3_basic_woo' }
  },
  '4': {
    1: { main: 'g4_basic_wonri', comp: 'g4_basic_cube' },
    2: { main: 'g4_basic_cube', comp: 'g4_basic_gi' },
    3: { main: 'g4_basic_gi', comp: 'g4_basic_woo' },
    4: { main: 'g4_basic_sen', comp: 'g4_basic_app' },
    lit3: { main: 'g4_basic_app', comp: 'g4_basic_woo' }
  },
  '5': {
    1: { main: 'g5_basic_wonri', comp: 'g5_basic_cube' },
    2: { main: 'g5_basic_cube', comp: 'g5_basic_gi' },
    3: { main: 'g5_basic_gi', comp: 'g5_basic_woo' },
    4: { main: 'g5_basic_sen', comp: 'g5_basic_app' },
    lit3: { main: 'g5_basic_app', comp: 'g5_basic_woo' }
  },
  '6': {
    1: { main: 'g6_basic_wonri', comp: 'g6_basic_cube' },
    2: { main: 'g6_basic_cube', comp: 'g6_basic_gi' },
    3: { main: 'g6_basic_gi', comp: 'g6_basic_woo' },
    4: { main: 'g6_basic_sen', comp: 'g6_basic_app' },
    lit3: { main: 'g6_basic_app', comp: 'g6_basic_woo' }
  }
};
const DEEP_PLAN = {
  '1': { semi: 'g1_deep_advS', hard: 'g1_deep_adv', challenge: 'g1_deep_jump' },
  '2': { semi: 'g2_deep_advS', hard: 'g2_deep_adv', challenge: 'g2_deep_jump' },
  '3': { semi: 'g3_deep_advS', hard: 'g3_deep_adv', challenge: 'g3_deep_jump' },
  '4': { semi: 'g4_deep_advS', hard: 'g4_deep_adv', challenge: 'g4_deep_jump' },
  '5': { semi: 'g5_deep_advS', hard: 'g5_deep_adv', challenge: 'g5_deep_jump' },
  '6': { semi: 'g6_deep_advS', hard: 'g6_deep_adv', challenge: 'g6_deep_jump' }
};

const THINK_PLAN = {
  '1': { base: 'g1_think_1031pre', baseComp: 'g1_think_factoK', up: 'g1_think_facto1', upComp: 'g1_think_fieldsB' },
  '2': { base: 'g2_think_1031pre', baseComp: 'g2_think_facto1', up: 'g2_think_1031ipmun', upComp: 'g2_think_facto2' },
  '3': { base: 'g3_think_1031ipmun', baseComp: 'g3_think_fieldsCho', up: 'g3_think_1031chogeup', upComp: 'g3_think_facto3' },
  '4': { base: 'g4_think_1031jung', baseComp: 'g4_think_facto4', up: 'g4_think_fieldsJung', upComp: 'g4_think_fieldsCho' },
  '5': { base: 'g5_think_1031go', baseComp: 'g5_think_facto5', up: 'g5_think_fieldsGo', upComp: 'g5_think_fieldsJung' },
  '6': { base: 'g6_think_1031go', baseComp: 'g6_think_facto6', up: 'g6_think_fieldsGo', upComp: 'g6_think_facto6eung' }
};

/**
 * 현재 교재 입력을 항상 배열로 정리한다.
 * - 새 형식: currentBookIds = ['id1', 'id2', ...] (여러 권 동시 선택)
 * - 옛 형식: currentBookId = 'id' (한 권) — 저장된 옛 기록·외부 호출 호환
 */
function normalizeCurrentBookIds(input) {
  const raw = input?.currentBookIds;
  const list = Array.isArray(raw)
    ? raw
    : (typeof raw === 'string' && raw.trim() ? raw.split(',') : []);
  const ids = list
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean);
  if (input?.currentBookId) ids.push(String(input.currentBookId).trim());
  return [...new Set(ids)];
}

/** 학년 안에서 교재 id → { track, book } (4갈래 목록 + 사다리표 모두 조회) */
function bookIndexFor(group) {
  const index = new Map();
  for (const t of TRACKS) {
    for (const b of group?.tracks?.[t]?.books || []) {
      if (!index.has(b.id)) index.set(b.id, { track: t, book: b });
    }
  }
  for (const b of group?.ladder || []) {
    if (!index.has(b.id) && b.track) index.set(b.id, { track: b.track, book: b });
  }
  return index;
}

/** 체크된 교재 id 목록 → { id, title, track, level } 목록 (없는 id는 버림) */
function currentBookList(group, ids) {
  const index = bookIndexFor(group);
  return ids
    .map((id) => {
      const hit = index.get(id);
      if (!hit) return null;
      return { id, title: hit.book.title, track: hit.track, level: hit.book.level };
    })
    .filter(Boolean);
}

/** 같은 갈래에 체크한 책 중 추천 책과 난이도가 가장 가까운 책 (다음 권 안내용) */
function nearestBook(books, primary) {
  const target = typeof primary?.level === 'number' ? primary.level : null;
  let best = books[0];
  if (target === null) return best;
  let bestGap = Infinity;
  for (const b of books) {
    const lv = typeof b.level === 'number' ? b.level : target;
    const gap = Math.abs(lv - target);
    if (gap < bestGap || (gap === bestGap && lv > (typeof best.level === 'number' ? best.level : -1))) {
      best = b;
      bestGap = gap;
    }
  }
  return best;
}

/** 이유 문장에 넣을 교재 이름: 1~2권은 그대로, 3권 이상은 '첫 책 외 N권' */
function bookListText(books) {
  const titles = books.map((b) => b.title);
  if (titles.length <= 2) return titles.join('·');
  return `${titles[0]} 외 ${titles.length - 1}권`;
}

function bookById(data, grade, track, id) {
  const books = data.grades?.[String(grade)]?.tracks?.[track]?.books || [];
  const found = books.find((b) => b.id === id);
  if (!found) {
    throw new Error(`${grade}학년 ${track} 갈래에서 교재 ${id}를 찾지 못했습니다.`);
  }
  return found;
}

function bookRef(b) {
  return { id: b.id, title: b.title, publisher: b.publisher, level: b.level, desc: b.desc };
}

function areaTotal(areaScores, area) {
  const row = (areaScores || []).find((a) => a.area === area);
  return row && Number(row.total) > 0 ? Number(row.total) : 0;
}

function areaRate(areaScores, area) {
  const row = (areaScores || []).find((a) => a.area === area);
  if (!row || !Number(row.total)) return 0;
  return Number(row.correct) / Number(row.total);
}

function areaScore(areaScores, area) {
  const item = (areaScores || []).find((a) => a.area === area);
  if (!item) return 0;
  return Number(item.correct) || 0;
}

function studyPlanFor(dailyMinutes) {
  const mins = Number(dailyMinutes) || 30;
  if (mins <= 20) {
    return {
      dailyMinutes: 20,
      volume: '하루 2쪽 (주 4~5회)',
      tip: '짧게 집중해서 매일 끝내는 성공 경험을 만드는 것이 가장 중요해요. 주 교재 1권에만 집중하세요.'
    };
  }
  if (mins <= 30) {
    return {
      dailyMinutes: 30,
      volume: '하루 3~4쪽 (주 5회)',
      tip: '주 교재 2~3쪽 + 병행 교재 1쪽 구성으로 리듬을 잡으면 좋아요.'
    };
  }
  return {
    dailyMinutes: 60,
    volume: '하루 4~6쪽 + 병행 교재 (주 5회)',
    tip: '주 교재로 진도를 나가면서 병행 교재로 연산·문장제 감각을 함께 키우기 좋은 시간이에요.'
  };
}

const NEED_ADVICE = {
  calc: '계산 실수를 줄이기 위해 풀이 과정을 줄 맞춰 쓰고, 하루 5분 연산 워밍업을 추천해요.',
  concept: '새로운 단원은 예제 2문제를 소리 내어 설명해 본 뒤 본 문제로 넘어가면 훨씬 단단해져요.',
  apply: '문장제·응용 문제는 구하는 것에 밑줄을 긋고, 조건을 숫자나 그림으로 옮겨 적어 보세요.',
  harder: '기본 문제는 빠르게 통과하고, 한 문제에 5분 이상 생각하는 심화·사고력 비중을 늘려 보세요.'
};

/**
 * 4갈래 카드 추천.
 * @param {object} data books.json (BOOKS_DATA)
 * @param {object} input { grade, band, areaScores, currentBookIds, currentBookId, need, dailyMinutes }
 *   currentBookIds(배열)를 우선 쓰고, 예전 currentBookId(문자열)도 함께 받는다.
 * @returns {{cards: Array, summary: string, studyPlan: object, needAdvice: string}}
 */
function recommendTracks(data, input) {
  const g = String(input?.grade ?? '1');
  if (g === 'k7') return recommendK7(data, input);
  const group = data.grades?.[g];
  if (!group) {
    throw new Error(`지원하지 않는 학년입니다: ${input?.grade}`);
  }
  const band = Math.max(1, Math.min(4, Number(input?.band) || 2));
  const need = input?.need || 'concept';
  const mins = Number(input?.dailyMinutes) || 30;
  const withCompanion = mins >= 30;
  const currentBookIds = normalizeCurrentBookIds(input);
  const currentBooks = currentBookList(group, currentBookIds);
  const currentInTrack = (track) => currentBooks.filter((b) => b.track === track);
  const calcScore = areaScore(input?.areaScores, 'calc');
  const thinkScore = areaScore(input?.areaScores, 'thinking');
  const litScore = areaScore(input?.areaScores, 'literacy');

  const mk = (track, primary, opts = {}) => {
    // 이 갈래에서 체크한 책들 (여러 권 가능)
    const checked = currentInTrack(track);
    const same = !!(primary && checked.some((b) => b.id === primary.id));
    const others = checked.filter((b) => !primary || b.id !== primary.id);
    const tags = [];
    if (track === 'basic') tags.push('주 추천');
    if (same) tags.push('지금 책 이어 풀기');
    let reason = opts.reason || '';
    if (same) {
      // 추천 책이 체크한 책 중 하나 → 이어 풀기. 같은 갈래에 더 체크한 책이 있으면 함께 안내.
      const alsoText = others.length ? ` ${bookListText(others)}도 이어서 챙겨요.` : ' 끝까지 마무리해요.';
      reason = `지금 책이에요.${alsoText} ${reason}`;
    } else if (checked.length) {
      // 이 갈래에 체크한 다른 책(들) → 그 책 다음으로 안내
      const next = nearestBook(checked, primary);
      const extra = checked.length > 1 ? ` 외 ${checked.length - 1}권` : '';
      const where = opts.currentNote === 'short'
        ? '지금 책 다음으로'
        : `지금 책(${next.title}${extra}) 다음으로`;
      reason = `${where} 이 책을 골랐어요. ${reason}`;
    }
    const companion = withCompanion && opts.companion ? bookRef(opts.companion) : null;
    return {
      track,
      label: TRACK_LABELS[track],
      mode: 'book',
      tags,
      primary: bookRef(primary),
      companion,
      companionTag: opts.companionTag || '병행',
      reason
    };
  };

  const guide = (track, headline, reason, opts = {}) => {
    // 준비 단계 안내 카드: 이 갈래에 체크한 책이 있으면 '나중에 이어 가요'로 짚어 준다.
    // (이유에서 이미 그 책을 언급한 경우는 skipCurrentNote로 끈다)
    const checked = currentInTrack(track);
    const withCurrent = checked.length && !opts.skipCurrentNote
      ? `${reason} 지금 책(${bookListText(checked)})은 그 뒤에 이어 가요.`
      : reason;
    return {
      track,
      label: TRACK_LABELS[track],
      mode: 'guide',
      tags: opts.tags || [],
      primary: null,
      headline,
      companion: withCompanion && opts.companion ? bookRef(opts.companion) : null,
      companionTag: opts.companionTag || '선택',
      reason: withCurrent
    };
  };

  /* 1) 연산 — calc 3문항 */
  const calcTotal = areaTotal(input?.areaScores, 'calc') || 3;
  const calcRate = calcScore / calcTotal;
  const calcTier = calcRate >= 0.85 ? 'strong' : calcRate >= 0.5 ? 'normal' : 'low';
  const calcPlan = CALC_PLAN[g];
  let calcReason;
  if (calcTier === 'strong') {
    calcReason = `계산 ${calcScore}/${calcTotal}이에요. 학년 권을 마저 풀며 속도까지 붙여요.`;
  } else if (calcTier === 'normal') {
    calcReason = `계산 ${calcScore}/${calcTotal}이에요. 학년 권 반복으로 잔실수를 줄여요.`;
  } else if (g === '1') {
    calcReason = '계산이 아직 서툴러요. 기초 연산 책으로 감각부터 다시 잡아요.';
  } else if (Number(g) >= 4) {
    // 초4~6의 low 카드는 같은 학년 계산서(소마셈 D · 단계수 5-1 · 6-1)라서 '한 권 아래'가 아니다
    calcReason = '계산 점수가 낮아 이번 학년 계산 책으로 기초부터 다시 잡아요.';
  } else {
    calcReason = '계산 점수가 낮아 한 권 아래에서 다시 감각을 잡아요.';
  }
  if (need === 'calc') calcReason += ' 하루 5분 워밍업을 더해요.';
  const calcCard = mk('calc', bookById(data, g, 'calc', calcPlan[calcTier]), {
    companion: bookById(data, g, 'calc', calcPlan.comp[calcTier]),
    reason: calcReason,
    currentNote: 'short' // 연산 카드는 이유를 2줄로 유지하려고 책 이름을 빼고 '지금 책 다음으로'만
  });

  /* 2) 기본교과 — 종합 band (주 추천) */
  const litTotal = areaTotal(input?.areaScores, 'literacy') || 3;
  const litRate = litScore / litTotal;
  const litWeak = litRate <= 0.35;
  const basicKey = band === 3 && litWeak ? 'lit3' : band;
  const basicPlan = BASIC_PLAN[g][basicKey];
  // 쎈B는 초3에만 출간 → 초3 4단계에서 '응용·서술형' 고민일 때만 병행으로 (B단계 유형 반복)
  const useSenB = g === '3' && band === 4 && need === 'apply';
  let basicReason;
  if (band <= 1) {
    basicReason = litWeak
      ? '기초 개념을 그림으로 짚고, 문장제는 짧게 끊어 읽어요.'
      : '기초 개념을 그림으로 다시 짚고 시작해요.';
  } else if (band === 2) {
    basicReason = litWeak
      ? '개념을 잡은 뒤 문장제를 짧게 끊어 읽으며 확인해요.'
      : '개념을 잡고 기본 문제로 확인해요.';
  } else if (band === 3) {
    basicReason = litWeak
      ? '기본은 되어요. 긴 문장제를 짧게 끊어 읽으며 응용으로 가요.'
      : '기본은 되어요. 유형을 넓혀 응용으로 넘어가요.';
  } else if (g === '1') {
    basicReason = '4단계지만 초1 쎈은 무거워 보조로 두고 기본+응용을 풀어요.';
  } else if (useSenB) {
    basicReason = '4단계·응용이 고민이라 쎈 B단계만 모은 쎈B로 유형을 반복해요.';
  } else {
    basicReason = '4단계예요. 유형서 쎈으로 응용 문제를 넓혀요.';
  }
  if (band >= 4 && litWeak) {
    basicReason = useSenB
      ? '응용과 문장제가 고민이라 쎈B로 유형을 반복하고 짧게 끊어 읽어요.'
      : '문장제가 약점이라 긴 문제를 짧게 끊어 읽으며 풀어요.';
  }
  const basicCard = mk('basic', bookById(data, g, 'basic', basicPlan.main), {
    companion: bookById(data, g, 'basic', useSenB ? 'g3_basic_senB' : basicPlan.comp),
    reason: basicReason
  });

  /* 3) 심화·준심화 — band 4에서만 실제 교재, 그 아래는 준비 안내 */
  const deepPlan = DEEP_PLAN[g];
  let deepCard;
  if (band <= 2) {
    deepCard = guide(
      'deep',
      '기본교과 먼저',
      '기본교과가 안정된 뒤에 시작해요. 지금은 한 권에 집중해요.',
      { tags: ['준비 단계'] }
    );
  } else if (band === 3) {
    deepCard = guide(
      'deep',
      '지금은 기본교과 다지기 우선',
      '기본교과가 3단계예요. 최상위S는 1~2단원만 맛보기로 써 보세요.',
      { companion: bookById(data, g, 'deep', deepPlan.semi), companionTag: '선택 · 맛보기', tags: ['준비 단계'],
        // 최상위S를 이미 풀고 있으면 이유에서 바로 언급되므로 덧붙이지 않는다
        skipCurrentNote: currentInTrack('deep').some((b) => b.id === deepPlan.semi) }
    );
  } else {
    const thinkTotal = areaTotal(input?.areaScores, 'thinking') || 3;
    const goHard = thinkScore / thinkTotal >= 0.85 || need === 'harder';
    const main = bookById(data, g, 'deep', goHard ? deepPlan.hard : deepPlan.semi);
    const comp = bookById(data, g, 'deep', goHard ? deepPlan.challenge : deepPlan.hard);
    const reason = goHard
      ? (thinkScore / thinkTotal >= 0.85
        ? `종합 4단계에 사고력도 ${thinkScore}/${thinkTotal}이라 심화 최상위로 들어가요.`
        : '더 어려운 문제를 원해서 심화 최상위로 들어가요.')
      : '종합 4단계예요. 준심화 최상위S로 심화 문장제를 처음 열어요.';
    deepCard = mk('deep', main, {
      companion: comp,
      companionTag: goHard ? '도전' : '병행',
      reason
    });
  }

  /* 4) 사고력 — 학년이 아니라 교과 이수 기준 */
  const thinkPlan = THINK_PLAN[g];
  const thinkTotal2 = areaTotal(input?.areaScores, 'thinking') || 3;
  const thinkUp = thinkScore / thinkTotal2 >= 0.85;
  const thinkMain = bookById(data, g, 'thinking', thinkUp ? thinkPlan.up : thinkPlan.base);
  const thinkComp = bookById(data, g, 'thinking', thinkUp ? thinkPlan.upComp : thinkPlan.baseComp);
  const thinkReason = thinkUp
    ? `사고력 ${thinkScore}/${thinkTotal2}이라 한 단계 위 단계로 올려요.`
    : '지금 과정에 맞는 단계부터 시작해요.';
  const thinkCard = mk('thinking', thinkMain, { companion: thinkComp, reason: thinkReason });

  const cards = [calcCard, basicCard, deepCard, thinkCard];

  const totalQ = (input?.areaScores || []).reduce((n, a) => n + Number(a.total || 0), 0) || 12;
  const summary = `${totalQ}문항 ${band}단계 · 연산 ${calcScore}/${calcTotal} · 사고력 ${thinkScore}/${thinkTotal2} 기준으로 네 갈래를 골랐어요.`;

  return {
    version: 2,
    grade: g,
    currentBookIds,
    band: String(band),
    calcScore,
    thinkingScore: thinkScore,
    literacyScore: litScore,
    dailyMinutes: mins,
    need,
    cards,
    summary,
    studyPlan: studyPlanFor(mins),
    needAdvice: NEED_ADVICE[need] || NEED_ADVICE.concept
  };
}

/* ------------------------------------------------------------------
 * 7세(입학 전) 추천 — 학년 교과가 아니라 '학교 가기 전 준비' 트랙
 *   연산      : 기적의 계산법 P1/P2 → 예비초등 1권 (소마셈 K 병행)
 *   기본교과  : 기적의 유아수학 B/C → 팩토 키즈 기본A
 *   심화      : 준비 단계 안내 → 팩토 킨더 D → 팩토 키즈 응용A
 *   사고력    : 팩토 킨더 A/B/C (6~7세)
 * ------------------------------------------------------------------ */
function recommendK7(data, input) {
  const g = 'k7';
  const group = data.grades?.[g];
  if (!group) throw new Error('7세 교재 목록이 없습니다.');
  const band = Math.max(1, Math.min(4, Number(input?.band) || 2));
  const need = input?.need || 'concept';
  const mins = Number(input?.dailyMinutes) || 30;
  const withCompanion = mins >= 30;
  const currentBookIds = normalizeCurrentBookIds(input);
  const currentBooks = currentBookList(group, currentBookIds);
  const pick = (track, id) => bookById(data, g, track, id);
  const ref = (b) => (b ? { title: b.title, publisher: b.publisher } : null);

  const card = (track, primaryId, opts = {}) => {
    const primary = pick(track, primaryId);
    const checked = currentBooks.filter((b) => b.track === track);
    const same = !!(primary && checked.some((b) => b.id === primary.id));
    let reason = opts.reason || '';
    if (same) reason = `지금 풀고 있는 책이에요. 끝까지 마무리해요. ${reason}`;
    return {
      track,
      label: TRACK_LABELS[track],
      mode: 'book',
      tags: [track === 'basic' ? '주 추천' : '', same ? '지금 책 이어 풀기' : ''].filter(Boolean),
      primary: ref(primary),
      companion: withCompanion && opts.companion ? ref(pick(track, opts.companion)) : null,
      companionTag: opts.companionTag || '병행',
      reason
    };
  };
  const guide = (track, headline, reason) => ({
    track, label: TRACK_LABELS[track], mode: 'guide', tags: ['준비 단계'],
    primary: null, headline, companion: null, companionTag: '선택', reason
  });

  const calcCard = band <= 1
    ? card('calc', 'k7_calc_giP1', { companion: 'k7_calc_somaK', reason: '10까지의 수와 수의 순서부터 놀이처럼 시작해요.' })
    : band === 2
      ? card('calc', 'k7_calc_giP2', { companion: 'k7_calc_somaK', reason: '5까지의 더하기·빼기를 손으로 만지며 익혀요.' })
      : card('calc', 'k7_calc_preGijeok1', { companion: 'k7_calc_somaK', reason: '수직선과 +, - 기호까지 입학 전에 한 번 짚어요.' });

  const basicCard = band <= 1
    ? card('basic', 'k7_basic_yuaB', { reason: '그림으로 구조적 수 세기를 먼저 다져요.' })
    : band === 2
      ? card('basic', 'k7_basic_yuaC', { reason: '10~50까지 수와 덧셈·뺄셈의 원리를 그림으로 익혀요.' })
      : card('basic', 'k7_basic_factoKidsA', { companion: 'k7_basic_yuaC', reason: '7세~초1 개념 기본서로 수·퍼즐·측정을 넓혀요.' });

  const deepCard = band <= 2
    ? guide('deep', '지금은 기본교과 먼저', '그림으로 수 감각이 잡힌 뒤에 응용 문제를 시작해요.')
    : band === 3
      ? guide('deep', '팩토 킨더 D 맛보기', '연산·공간 영역만 골라 하루 1~2장 맛보기로 써 보세요.')
      : card('deep', 'k7_deep_factoKidsRespA', { companion: 'k7_deep_factoKinderD', reason: '7세~초1 응용으로 생각을 조금 더 길게 써요.' });

  const thinkCard = band <= 1
    ? card('thinking', 'k7_think_factoKinderA', { reason: '측정·수 영역부터 그림 퍼즐처럼 풀어요.' })
    : band === 2
      ? card('thinking', 'k7_think_factoKinderB', { reason: '퍼즐·기하 영역으로 도형 감각을 키워요.' })
      : card('thinking', 'k7_think_factoKinderC', { reason: '규칙·문제해결력 영역으로 학교 준비를 마무리해요.' });

  const countRate = areaRate(input?.areaScores, 'count');
  const summary = `7세 그림 15문항 ${band}단계 · 수 세기 ${Math.round(countRate * 100)}% 기준으로 네 갈래를 골랐어요.`;
  return {
    version: 2,
    grade: g,
    currentBookIds,
    band: String(band),
    calcScore: 0,
    thinkingScore: 0,
    literacyScore: 0,
    dailyMinutes: mins,
    need,
    cards: [calcCard, basicCard, deepCard, thinkCard],
    summary,
    studyPlan: studyPlanFor(mins),
    needAdvice: NEED_ADVICE[need] || NEED_ADVICE.concept
  };
}

/* 예전 이름 호환 (테스트/외부 호출용) */
function recommend(data, opts) {
  return recommendTracks(data, opts);
}
