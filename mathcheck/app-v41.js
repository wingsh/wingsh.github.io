/* 젬링즈 수학 모험 (Gemlings Math Adventure) — static (no-server) client.
   Ported from public/app.js. All API calls replaced by local calls:
   - /api/bootstrap  -> window.BOOKS_DATA + GEMLINGS (gemlings.js manifest)
   - /api/questions -> BOOKS_DATA.level_check[grade], answer stripped
   - /api/check-answer -> NEVER called (Joy rule: no instant correct/wrong
     during diagnosis; neutral encouragement only, same as the fixed server app)
   - /api/evaluate  -> evaluateLevelCheck() (rules.js)
   - /api/recommend -> recommendTracks() (rules.js, 4갈래) + localStorage save + optional name-free share link
   - /api/results   -> localStorage (key chuchumong-mathcheck-results, max 20)
*/
const LS_KEY = 'chuchumong-mathcheck-results';
const CHECKPOINT_KEY = 'gemlings-diagnosis-checkpoint-v1';
const CHECKPOINT_MAX_AGE = 24 * 60 * 60 * 1000;

const state = {
  grades: {},
  cheerOffset: 0, // 문제마다 옆에 세울 젬링즈(한 마리) 위치
  grade: '1',
  studentName: '',
  currentBookIds: [],
  bookIndex: {},
  questions: [],
  qIndex: 0,
  qStartedAt: 0,
  answers: [],
  levelResult: null,
  dailyMinutes: 30
};

const $ = (id) => document.getElementById(id);

/* ---------- 젬링즈: 캐릭터 선택 없이, 여러 마리가 번갈아 응원 ---------- */
function applyGemlingTheme() {
  document.documentElement.style.setProperty('--accent', GEMLING_THEME.accent);
  document.documentElement.style.setProperty('--tint', GEMLING_THEME.tint);
  const badge = $('headerAvatar');
  if (badge) {
    badge.src = gemlingsGroupImg('badge');
    badge.alt = '젬링즈';
  }
  const banner = $('introGroupImg');
  if (banner) banner.src = gemlingsGroupImg('hero');
}

/** 인트로 아래 '젬링즈 12친구' — 12명 얼굴과 달·보석 이름만 한 번에 보여준다 */
function renderGemlingRoster() {
  const list = $('gemlingRoster');
  if (!list) return;
  list.innerHTML = GEMLINGS.map((g) => `
    <li class="gemling-chip" style="--chip:${g.accent}" title="${gemlingLabel(g)}">
      <img src="${gemlingImg(g, 'face')}" alt="" loading="lazy" width="384" height="384" />
      <span class="gemling-chip-month">${g.month}월 ${g.stone}</span>
    </li>`).join('');
}

/** 문제마다 젬링즈 한 마리만 세우고, 그 친구가 말풍선으로 응원한다 */
const POSE_BY_KIND = {
  idle: 'base',
  think: 'think',
  praise: 'happy',
  dunno: 'cheer',
  encourage: 'cheer',
  break: 'cheer',
  result: 'happy',
  final: 'happy'
};

function setCheer(kind, line, animClass) {
  const speaker = gemlingAt(state.cheerOffset);
  const img = $('quizMascot');
  if (img) {
    const next = gemlingImg(speaker, POSE_BY_KIND[kind] || 'base');
    if (img.getAttribute('src') !== next) img.src = next;
    img.alt = `젬링즈 ${speaker.name}`;
    img.classList.remove('is-pop', 'is-sway');
    void img.offsetWidth;
    if (animClass) img.classList.add(animClass);
  }
  const name = $('quizMascotName');
  if (name) name.textContent = speaker.name;
  const bubble = $('quizSpeech');
  if (bubble) bubble.textContent = line || gemlingCheer(kind, speaker);
}

const programmaticFocusBound = new WeakSet();

function focusHeading(id) {
  const heading = $(id);
  if (!heading) return;
  heading.tabIndex = -1;
  // 자동 포커스일 때만 시각 테두리를 끈다. 스크린리더용 포커스는 그대로 두고,
  // 사용자가 키보드 Tab으로 직접 들어올 때는 포커스 링이 보이도록 blur에서 표시를 지운다.
  heading.dataset.programmaticFocus = 'true';
  if (!programmaticFocusBound.has(heading)) {
    programmaticFocusBound.add(heading);
    heading.addEventListener('blur', () => { delete heading.dataset.programmaticFocus; });
  }
  heading.focus({ preventScroll: true });
}

function showPanel(name, focus = true) {
  if (name !== 'levelresult') $('privateWrongReview').replaceChildren();
  for (const el of document.querySelectorAll('[data-panel]')) {
    el.hidden = el.dataset.panel !== name;
  }
  if (name === 'intro') showCheckpointPrompt();
  if (name !== 'levelcheck' && name !== 'break') $('diagnosisSaveStatus').textContent = '';
  const heading = { intro: 'introTitle', levelcheck: 'qPrompt', break: 'breakSpeech', levelresult: 'stageHeadline', quiz: 'surveyTitle', result: 'finalHeadline' }[name];
  if (focus && heading) focusHeading(heading);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- localStorage (replaces server data/results.json) ---------- */
function loadSavedRecords() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveRecordLocal(record) {
  const list = loadSavedRecords();
  list.unshift(record);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 20)));
    return true;
  } catch {
    return false;
  }
}

function findSavedRecord(id) {
  return loadSavedRecords().find((r) => r.id === id) || null;
}

function newRecordId() {
  return 'mc_' + Math.random().toString(16).slice(2, 10);
}

/* ---------- share link: #r=<base64url JSON> (replaces ?result=<id>) ---------- */
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(b64) {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/* 공유 링크용으로 렌더링에 필요한 필드만 남긴 축소본 (URL이 너무 길어지지 않게) */
function compactRecord(r) {
  const lr = r.levelResult || {};
  const rec = r.recommendation || {};
  const book = (b) => (b ? { title: b.title, publisher: b.publisher } : null);
  const card = (c) => ({
    track: c.track,
    label: c.label,
    mode: c.mode || 'book',
    tags: c.tags || [],
    headline: c.headline || '',
    primary: book(c.primary),
    companion: book(c.companion),
    companionTag: c.companionTag || '',
    reason: c.reason || ''
  });
  // v1 기록(한 장짜리 추천)은 그 카드를 v2 형식으로 옮겨 담아, 재공유한 링크에서도 카드가 나오게
  const cards = Array.isArray(rec.cards) && rec.cards.length ? rec.cards : legacyCards(rec);
  return {
    v: 2,
    grade: r.grade,
    levelResult: {
      score: lr.score,
      total: lr.total,
      ...(Number.isInteger(lr.dunnoCount) ? { dunnoCount: lr.dunnoCount } : {}),
      band: lr.band,
      bandLabel: lr.bandLabel,
      areaScores: (lr.areaScores || []).map((a) => ({ area: a.area, label: a.label, correct: a.correct, total: a.total }))
    },
    recommendation: {
      summary: rec.summary || rec.clampNote || '',
      cards: cards.map(card),
      studyPlan: {
        volume: rec.studyPlan?.volume || defaultStudyPlan(r.dailyMinutes).volume,
        tip: rec.studyPlan?.tip || defaultStudyPlan(r.dailyMinutes).tip
      },
      needAdvice: rec.needAdvice || NEED_ADVICE[r.need] || NEED_ADVICE.concept
    }
  };
}

let reportForSharing = null;

function resetReportShare(record) {
  reportForSharing = compactRecord(record);
  const lr = reportForSharing.levelResult;
  const rec = reportForSharing.recommendation;
  $('reportShare').open = false;
  $('shareLinkActions').hidden = true;
  $('shareUrlInput').value = '';
  $('shareStatus').textContent = '';
  const items = [
    `학년·단계: ${gradeTag(reportForSharing.grade)} · ${lr.bandLabel}`,
    `점수: ${lr.score}/${lr.total}점`,
    `영역별 점수: ${lr.areaScores.map((a) => `${a.label} ${a.correct}/${a.total}`).join(', ')}`,
    `교재 추천과 추천 이유: ${rec.cards.flatMap((c) => [c.primary?.title, c.companion?.title].filter(Boolean)).join(', ') || '현재 단계에 맞는 학습 안내'}`,
    '권장 학습량·코칭 및 맞춤 문제집 단계'
  ];
  const evidence = assessEvidence(lr);
  if (evidence && lr.dunnoCount > 0) items.push(`응답 수: ${evidence.answered}/${lr.total}개` + (evidence.provisional ? ' · 참고용 추천 안내' : ''));
  $('sharePreview').replaceChildren(...items.map((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
}

function createReportShareUrl(record) {
  const url = new URL('./', window.location.href);
  url.hash = 'r=' + b64urlEncode(JSON.stringify(record));
  return url.href;
}

/** 예전 기록에 학습량 정보가 없을 때 쓰는 기본 루틴 (rules.js와 같은 규칙) */
function defaultStudyPlan(dailyMinutes) {
  return studyPlanFor(dailyMinutes);
}

function clearHashFromUrl() {
  window.history.replaceState({}, '', window.location.href.split('#')[0]);
}

/* ---------- 학년 선택에 따른 인트로 문구 ---------- */
const GRADE_INTRO = {
  k7: {
    pill: '그림 15문항 · 약 4~5분',
    title: '젬링즈 수학 모험',
    lead: '수 세기·많고 적음·모양·순서·규칙을 그림 15문항으로 확인하고, 7세에게 딱 맞는 교재 네 갈래를 골라 드려요.',
    start: '그림 15문항 준비 체크 시작하기',
    note: true
  },
  '1': {
    pill: '24문항 · 약 6~8분',
    title: '젬링즈 수학 모험',
    lead: '단순 연산·개념 이해·수학 문해력·응용 사고력 24문항을 풀면, 네 갈래로 지금 딱 맞는 교재를 골라 드려요.',
    start: '24문항 레벨 체크 시작하기',
    note: false
  },
  '2': {
    pill: '24문항 · 약 6~8분',
    title: '젬링즈 수학 모험',
    lead: '단순 연산·개념 이해·수학 문해력·응용 사고력 24문항으로 지금 단계를 확인하고 교재를 골라 드려요.',
    start: '24문항 레벨 체크 시작하기',
    note: false
  },
  '3': {
    pill: '30문항 · 약 8~10분',
    title: '젬링즈 수학 모험',
    lead: '단순 연산·개념 이해·수학 문해력·응용 사고력 30문항으로 지금 단계를 확인하고 교재를 골라 드려요.',
    start: '30문항 레벨 체크 시작하기',
    note: false
  }
};
GRADE_INTRO['4'] = { ...GRADE_INTRO['3'], start: '30문항 레벨 체크 시작하기' };
GRADE_INTRO['5'] = { ...GRADE_INTRO['3'] };
GRADE_INTRO['6'] = { ...GRADE_INTRO['3'] };

function applyGradeIntro() {
  const conf = GRADE_INTRO[String(state.grade)] || GRADE_INTRO['1'];
  const pill = $('introPill');
  const title = $('introTitle');
  const lead = $('introLead');
  const note = $('introNote');
  const start = $('btnStart');
  if (pill) pill.textContent = conf.pill;
  if (title) title.innerHTML = conf.title;
  if (lead) lead.textContent = conf.lead;
  if (note) note.hidden = !conf.note;
  if (start) start.textContent = conf.start;
}

/* ---------- level check flow ---------- */
function loadQuestions() {
  const check = window.BOOKS_DATA.level_check?.[state.grade];
  if (!check) {
    alert('문항을 불러오지 못했습니다.');
    return false;
  }
  // 정답(answer)은 UI로 내보내지 않음 — 서버 /api/questions와 동일하게 제거
  state.questions = check.questions.map(({ id, area, prompt, choices, visual, type, level }) => ({
    id,
    area,
    areaLabel: (check.areas || []).find((a) => a.key === area)?.label || AREA_LABELS[area],
    prompt,
    visual: visual || '',
    type: type || '',
    level: level || 'mid',
    choices
  }));
  state.breakAt = state.questions.length === 24 ? 12 : state.questions.length === 30 ? 15 : 0;
  $('qReadNote').hidden = String(state.grade) !== 'k7';
  return true;
}

function deleteCheckpoint() {
  try { localStorage.removeItem(CHECKPOINT_KEY); } catch {}
}

function saveCheckpoint() {
  if (!state.saveProgress) return;
  try {
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify({
      version: 1, savedAt: Date.now(), grade: state.grade, qIndex: state.qIndex,
      breakShown: !!state.breakShown, atBreak: !!state.atBreak,
      questionIds: state.questions.map((q) => q.id),
      answers: state.answers.map((a) => a ? { questionId: a.questionId, choiceIndex: a.choiceIndex, elapsedMs: a.elapsedMs } : null)
    }));
  } catch {
    state.saveProgress = false;
    $('diagnosisSaveStatus').textContent = '이 브라우저에 진단 진행을 저장하지 못했어요. 지금은 계속 풀 수 있지만, 새로고침하거나 나가면 방금 푼 답이 사라질 수 있어요.';
  }
}

function readCheckpoint() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHECKPOINT_KEY));
    if (!saved) return null;
    const questions = GRADES.includes(saved.grade) && window.BOOKS_DATA.level_check?.[saved.grade]?.questions;
    const limit = questions?.length === 24 ? 12 : questions?.length === 30 ? 15 : 0;
    if (saved.version === 1 && Number.isFinite(saved.savedAt) && Date.now() >= saved.savedAt && Date.now() - saved.savedAt < CHECKPOINT_MAX_AGE && Array.isArray(questions) &&
        Number.isInteger(saved.qIndex) && saved.qIndex >= 0 && saved.qIndex < questions.length &&
        Array.isArray(saved.questionIds) && saved.questionIds.length === questions.length && saved.questionIds.every((id, i) => id === questions[i].id) &&
        typeof saved.breakShown === 'boolean' && typeof saved.atBreak === 'boolean' && (!saved.atBreak || (limit > 0 && saved.qIndex === limit && saved.breakShown)) &&
        Array.isArray(saved.answers) && saved.answers.length <= questions.length && saved.answers.every((a, i) => a === null ||
          (a.questionId === questions[i].id && Number.isFinite(a.elapsedMs) && a.elapsedMs >= 0 &&
           (a.choiceIndex === 'dunno' || (Number.isInteger(a.choiceIndex) && a.choiceIndex >= 0 && a.choiceIndex < questions[i].choices.length))))) return saved;
  } catch {}
  deleteCheckpoint();
  return null;
}

function showCheckpointPrompt() {
  const saved = readCheckpoint();
  $('checkpointPrompt').hidden = !saved;
  $('newQuizActions').hidden = !!saved;
  $('checkpointOption').hidden = !!saved;
  if (saved) $('checkpointSummary').textContent = `${gradeTag(saved.grade)} · ${saved.qIndex + 1}/${saved.questionIds.length}번부터 이 기기에서 이어 풀 수 있어요.`;
}

function showQuestionPanel() {
  showPanel('levelcheck', false);
  renderCurrentQuestion();
}

function startLevelCheck() {
  if (readCheckpoint() || !loadQuestions()) return;
  state.studentName = $('studentName').value.trim();
  state.saveProgress = $('saveQuizProgress').checked;
  state.qIndex = 0;
  state.answers = [];
  state.breakShown = false;
  state.atBreak = false;
  state.cheerOffset = 0;
  saveCheckpoint();
  showQuestionPanel();
}

function resumeCheckpoint() {
  const saved = readCheckpoint();
  if (!saved) { showCheckpointPrompt(); $('btnStart').focus(); return; }
  setGrade(saved.grade);
  if (!loadQuestions()) return;
  state.studentName = '';
  $('studentName').value = '';
  state.saveProgress = true;
  state.qIndex = saved.qIndex;
  state.answers = saved.answers;
  state.breakShown = saved.breakShown;
  state.atBreak = saved.atBreak;
  if (state.atBreak) showBreakScreen();
  else showQuestionPanel();
}

function choiceText(c) {
  return c && typeof c === 'object' ? c.text : c;
}

function choiceVisual(c) {
  return c && typeof c === 'object' && c.svg ? c.svg : '';
}

// Keep the prompt as the name. Describe the evidence the learner must use,
// never the solved total, winning choice, or measured result. Visuals not
// listed here are support for a prompt that already supplies the premises.
const DIAGNOSIS_VISUAL_DESCRIPTION = {
  k7_q1: '왼쪽부터 젬링즈, 젬링즈, 젬링즈, 젬링즈, 젬링즈.',
  k7_q2: '윗줄 왼쪽부터 별, 별, 별, 별, 별. 아랫줄은 별, 별, 별, 빈칸, 빈칸.',
  k7_q3: '윗줄 왼쪽부터 물고기, 물고기, 물고기. 아랫줄은 물고기, 물고기, 물고기.',
  k7_q4: '윗줄 왼쪽부터 젬링즈, 젬링즈, 젬링즈, 젬링즈. 아랫줄은 별, 별, 별.',
  k7_q5: '저울 받침에서 위로 재면 왼쪽 접시까지 56칸, 오른쪽 접시까지 72칸이에요.',
  k7_q6: '기준 줄은 젬링즈, 젬링즈, 젬링즈, 젬링즈, 젬링즈. 가는 별, 별, 별, 별. 나는 별, 별, 별, 별, 별. 다는 별, 별, 별, 별, 별, 별.',
  k7_q7: '가는 곧은 변과 모서리가 네 개예요. 나는 곧은 변과 모서리가 세 개예요. 다는 가장자리가 매끈하게 휘고 모서리가 없어요. 라는 뾰족한 끝이 다섯 개예요.',
  k7_q8: '왼쪽부터 네모, 세모, 네모, 네모, 네모.',
  k7_q9: '왼쪽부터 세모, 네모, 동그라미, 세모, 네모, 세모, 동그라미.',
  k7_q10: '맨 앞부터 사과, 별, 빨간 표시가 붙은 젬링즈, 물고기, 꽃.',
  k7_q11: '동그라미의 가로 폭을 같은 자로 재었어요. 가는 20칸, 나는 36칸, 다는 52칸이에요.',
  k7_q12: '맨 앞에서부터 사과, 별, 물고기, 젬링즈 순서예요.',
  k7_q13: '왼쪽부터 젬링즈, 별, 젬링즈, 별, 물음표.',
  k7_q14: '왼쪽부터 세모, 네모, 네모, 세모, 네모, 물음표.',
  g1_q10: '짧은 바늘은 숫자 3에, 긴 바늘은 숫자 12에 있어요.',
  g1_q22: '왼쪽부터 네모, 세모, 네모, 세모, 네모, 동그라미.',
  g4_q11: '각도기의 오른쪽 0 눈금에 한 선이 놓여 있어요. 다른 선까지 10도 간격의 눈금 사이를 따라가면 칸, 칸, 칸, 칸, 칸, 칸이에요.'
};

function renderQuestionVisual(q) {
  const box = $('qVisual');
  const prompt = $('qPrompt');
  const description = DIAGNOSIS_VISUAL_DESCRIPTION[q.id] || '';
  $('qVisualDescription').textContent = description;
  if (description) prompt.setAttribute('aria-describedby', 'qVisualDescription');
  else prompt.removeAttribute('aria-describedby');
  box.innerHTML = q.visual;
  box.hidden = !q.visual;

  // Keep the two mismatched illustrations aligned with their existing keys.
  // Replace only the out-of-count shape, keeping its original position.
  const fix = q.id === 'k7_q8' ? ['circle', 'square'] : q.id === 'g1_q22' ? ['triangle', 'circle'] : null;
  if (fix) {
    const targets = box.querySelectorAll(`[data-k="${fix[0]}"]`);
    const group = targets[targets.length - 1];
    const original = group?.firstElementChild;
    if (original) {
      const bounds = original.getBBox();
      const shape = document.createElementNS('http://www.w3.org/2000/svg', fix[1] === 'square' ? 'rect' : 'circle');
      const attrs = fix[1] === 'square'
        ? { x: bounds.x + (bounds.width - 24) / 2, y: bounds.y + (bounds.height - 24) / 2, width: 24, height: 24, rx: 2 }
        : { cx: bounds.x + bounds.width / 2, cy: bounds.y + bounds.height / 2, r: 14 };
      for (const [name, value] of Object.entries(attrs)) shape.setAttribute(name, value);
      for (const name of ['fill', 'stroke', 'stroke-width']) shape.setAttribute(name, original.getAttribute(name));
      group.dataset.k = fix[1];
      original.replaceWith(shape);
    }
  }
}

function renderCurrentQuestion() {
  const q = state.questions[state.qIndex];
  state.qStartedAt = performance.now();
  state.cheerOffset = state.qIndex; // 문제마다 응원하는 젬링즈가 바뀐다

  $('qCounter').textContent = `${state.qIndex + 1} / ${state.questions.length}`;
  $('qNumChip').textContent = `Q${state.qIndex + 1}`;
  $('qAreaTag').textContent = q.areaLabel;
  $('qProgressFill').style.width = `${((state.qIndex + 1) / state.questions.length) * 100}%`;
  $('qPrompt').textContent = q.prompt;
  renderQuestionVisual(q);
  $('btnDunno').disabled = false;
  $('btnPrevQuestion').disabled = state.qIndex === 0;

  setCheer('think', gemlingCheer('think', gemlingAt(state.cheerOffset)), 'is-sway');

  const prev = state.answers[state.qIndex];
  const grid = $('choicesGrid');
  grid.innerHTML = '';
  const hasPictures = q.choices.some((c) => choiceVisual(c));
  grid.classList.toggle('has-pictures', hasPictures);
  grid.classList.toggle('is-k7', String(state.grade) === 'k7');
  q.choices.forEach((choice, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn' + (prev && prev.choiceIndex === idx ? ' is-selected' : '');
    const svg = choiceVisual(choice);
    btn.innerHTML = `
      <span class="choice-num">${idx + 1}</span>
      ${svg ? `<span class="choice-pic">${svg}</span>` : ''}
      <span class="choice-label">${choiceText(choice)}</span>
    `;
    btn.addEventListener('click', () => handleAnswer(idx, btn));
    grid.appendChild(btn);
  });

  // 이미 답한 문제로 돌아온 경우: 고른 보기 + 다음 버튼을 그대로 보여줌.
  // 답을 안 한 문제는 다음 버튼을 숨겨서, 답을 고르기 전에는 앞으로 못 넘어감.
  if (prev) {
    $('feedbackText').textContent = prev.choiceIndex === 'dunno' ? '괜찮아요, 다음 문제로 가요!' : '잘했어! 다음 문제로 가자!';
    $('btnNextQuestion').textContent = state.qIndex + 1 < state.questions.length ? '다음 문제 →' : '결과 확인';
    $('feedbackBar').hidden = false;
  } else {
    $('feedbackBar').hidden = true;
  }
  focusHeading('qPrompt');
  $('qPrompt').scrollIntoView({ block: 'nearest' });
}

function handleAnswer(choiceIndex, clickedBtn) {
  const elapsedMs = Math.round(performance.now() - state.qStartedAt);
  const q = state.questions[state.qIndex];

  // 고른 보기를 하이라이트로 표시 (정답/오답은 보여주지 않음).
  // 답을 고른 뒤에도 바꿀 수 있음 — 잘못 눌렀을 때 다른 보기를 누르면 교체됨.
  for (const b of $('choicesGrid').querySelectorAll('button')) b.classList.remove('is-selected');
  if (clickedBtn) clickedBtn.classList.add('is-selected');

  // 같은 문제에 다시 답하면 기존 답을 교체 (이전 문제로 돌아가서 고친 경우).
  state.answers[state.qIndex] = {
    questionId: q.id,
    choiceIndex,
    elapsedMs
  };
  saveCheckpoint();

  // 진단 중에는 정답/오답을 바로 보여주지 않음 (조이 규칙).
  // 정답 여부는 여기서 확인하지 않고, 12문항이 끝나면 evaluateLevelCheck에서 한 번에 채점.
  // 중립적인 응원만 보여주고 다음 문제로 넘어감. (서버의 /api/check-answer는 정적 버전에도 없음)
  setCheer(choiceIndex === 'dunno' ? 'dunno' : 'praise', choiceIndex === 'dunno' ? gemlingCheer('dunno') : gemlingCheer('praise', gemlingAt(state.cheerOffset)), 'is-pop');
  $('feedbackText').textContent = choiceIndex === 'dunno' ? '괜찮아요, 다음 문제로 가요!' : '잘했어! 다음 문제로 가자!';
  $('btnNextQuestion').textContent = state.qIndex + 1 < state.questions.length ? '다음 문제 →' : '결과 확인';
  $('feedbackBar').hidden = false;
}

function goNextQuestion() {
  if (state.qIndex + 1 < state.questions.length) {
    state.qIndex += 1;
    if (state.breakAt && state.qIndex === state.breakAt && !state.breakShown) {
      state.breakShown = true;
      state.atBreak = true;
      saveCheckpoint();
      showBreakScreen();
      return;
    }
    saveCheckpoint();
    renderCurrentQuestion();
  } else {
    finishLevelCheck();
  }
}

function showBreakScreen() {
  $('breakMascotImg').src = gemlingsGroupImg('cheer');
  $('breakMascotImg').alt = '젬링즈 친구들';
  $('breakSpeech').textContent = gemlingCheer('break', gemlingAt(state.qIndex));
  const done = state.qIndex;
  const left = state.questions.length - done;
  $('breakLine').textContent = `${done}문제를 풀었어요. ${left}문제 남았으니 물 한 모금 마시고 이어가요.`;
  showPanel('break');
}

function goPrevQuestion() {
  if (state.qIndex > 0) {
    state.qIndex -= 1;
    saveCheckpoint();
    renderCurrentQuestion();
  }
}

function renderAreaBars(container, areaScores) {
  if (!container) return;
  container.innerHTML = '';
  for (const item of areaScores || []) {
    const pct = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'area-row';
    row.innerHTML = `
      <span class="area-name">${item.label}</span>
      <div class="area-track"><div class="area-fill" style="width:${pct}%"></div></div>
      <span class="area-value">${item.correct} / ${item.total} <b>${pct}%</b></span>
    `;
    container.appendChild(row);
  }
}

/* ---------- 진단 결과: 전체 4단계 중 지금 위치 · 이유 · 다음 할 일 ---------- */
const STAGE_LABELS = ['1단계', '2단계', '3단계', '4단계'];

/* 흔들리는 영역도 모두 맞혔을 때: 다음에 넓혀 볼 곳 */
const AREA_NEXT = {
  calc: '다음은 받아올림·받아내림이 섞인 계산으로 넓혀 볼 차례예요.',
  concept: '다음은 개념을 말로 설명하고 도형·단위까지 넓혀 볼 차례예요.',
  literacy: '다음은 조건이 두세 개 겹치는 긴 문장제로 넓혀 볼 차례예요.',
  thinking: '다음은 규칙을 스스로 찾아야 하는 문제로 넓혀 볼 차례예요.'
};

/* 단계별 일상 비유 — 흔들리는 영역에 맞춰 한 줄 */
const STAGE_METAPHOR = {
  '1': {
    calc: '자전거 보조바퀴를 단 채로 앞으로는 잘 가는데, 페달을 끝까지 힘 있게 밟는 건 아직 익숙하지 않은 단계예요.',
    concept: '노래를 흥얼흥얼 따라 부르는데, 가사 뜻은 아직 하나씩 물어봐야 하는 단계예요.',
    literacy: '짧은 동화는 술술 읽는데, 몇 줄짜리 이야기에서 누가 몇 개인지 물으면 놓치는 단계예요.',
    thinking: '정해진 길은 잘 걷는데, “네가 알아서 찾아봐” 하면 잠깐 멈추는 단계예요.'
  },
  '2': {
    calc: '자전거는 혼자 타는데, 오르막에서 기어를 바꾸는 법은 이제 막 배우는 단계예요.',
    concept: '레시피대로는 잘 만드는데, 왜 그 재료를 넣는지는 아직 설명하기 어려운 단계예요.',
    literacy: '한 문장은 잘 읽는데, 두 문장을 이어서 따져야 할 때 한 번 더 읽게 되는 단계예요.',
    thinking: '그림 퍼즐은 잘 맞추는데, 규칙을 스스로 찾아야 하는 퍼즐에서 멈추는 단계예요.'
  },
  '3': {
    calc: '혼자 자전거는 타는데, 코너에서만 속도가 조금 느려지는 단계예요.',
    concept: '요리는 혼자 하는데, 손님이 바뀌면 양을 다시 재야 하는 단계예요.',
    literacy: '짧은 글은 바로 이해하는데, 길어진 이야기에서 조건을 두 개 동시에 챙길 때 흔들리는 단계예요.',
    thinking: '정답이 하나인 문제는 잘 푸는데, “왜 그런지 설명해 봐”에서 잠깐 멈추는 단계예요.'
  },
  '4': {
    calc: '자전거로 먼 길도 가는데, 가끔 속도를 내다 브레이크를 늦게 잡는 단계예요.',
    concept: '설명은 잘 하는데, 아주 가끔 용어를 헷갈려 되물어야 하는 단계예요.',
    literacy: '긴 이야기도 끝까지 읽는데, 조건이 세 개쯤 겹치면 한 번 다시 읽는 단계예요.',
    thinking: '어려운 퍼즐도 잘 푸는데, 새로운 규칙을 만나면 잠깐 생각을 고르는 단계예요.'
  }
};

const STAGE_METAPHOR_DEFAULT = {
  '1': '이제 첫걸음을 뗀 단계예요. 한 가지씩 손에 익히면 금방 다음 단계로 올라가요.',
  '2': '기본은 손에 익었어요. 문제로 한 번 더 확인하면 단단해지는 단계예요.',
  '3': '혼자서도 잘 해내요. 조금 꼬인 문제로 넓혀 볼 때인 단계예요.',
  '4': '쉬운 문제는 지루할 수 있어요. 생각을 길게 쓰는 문제가 잘 맞는 단계예요.'
};

function practicalBand(lr) {
  const n = Number(lr && lr.band);
  return n >= 1 && n <= 4 ? n : 2;
}

/* 단계 이름 — 응시 데이터가 없으므로 또래 비교 없이 '이번 체크' 기준으로만 말한다 */
const STAGE_HEADLINE_NAME = {
  1: '기초 다지기',
  2: '기본 탄탄',
  3: '실력 키우기',
  4: '응용·도전'
};

/* 단계 안에서 점수에 따라 막대 위 깃발을 조금씩 옮긴다 (구간 1~4 = 4등분) */
function stagePositionPct(grade, band, score) {
  const check = window.BOOKS_DATA && window.BOOKS_DATA.level_check && window.BOOKS_DATA.level_check[String(grade)];
  let ratio = 0.5;
  if (check && Array.isArray(check.bands)) {
    const info = check.bands.find((b) => Number(b.band) === Number(band));
    if (info && Number(info.max) > Number(info.min)) {
      ratio = (Number(score) - Number(info.min)) / (Number(info.max) - Number(info.min));
      ratio = Math.max(0, Math.min(1, ratio));
    }
  }
  const pct = (Number(band) - 1) * 25 + 7 + ratio * 18;
  return Math.max(4, Math.min(96, pct));
}

/* 맨 위: 큰 글씨 단계 문구 + 막대 위 젬링즈 깃발 + 작은 보조줄 */
function bandName(grade, band) {
  const check = window.BOOKS_DATA && window.BOOKS_DATA.level_check && window.BOOKS_DATA.level_check[String(grade)];
  const info = (check?.bands || []).find((b) => Number(b.band) === Number(band));
  const label = info?.label || '';
  const tail = label.includes('·') ? label.split('·').slice(1).join('·').trim() : '';
  return tail || STAGE_HEADLINE_NAME[band] || '';
}

/* 맨 위: 큰 글씨 단계 문구 + 막대 위 젬링즈 깃발 + 작은 보조줄 */
function renderStagePosition(grade, lr) {
  const band = practicalBand(lr);
  const score = Number(lr && lr.score) || 0;
  const tag = gradeTag(grade);
  const name = bandName(grade, band);

  const headline = $('stageHeadline');
  if (headline) {
    headline.textContent = `이번 체크에서는 ${tag} ${name} 단계예요`;
  }

  const track = $('stageTrack');
  const pct = stagePositionPct(grade, band, score);
  const fill = $('stageTrackFill');
  if (fill) fill.style.width = `${pct}%`;
  const flag = $('stageFlag');
  if (flag) flag.style.left = `${pct}%`;
  const flagImg = $('stageFlagImg');
  if (flagImg) {
    flagImg.src = gemlingsGroupImg('flag');
    flagImg.alt = '';
  }
  if (track) {
    track.setAttribute('aria-label', `이번 체크 위치: 전체 4단계 중 ${band}단계, 이제 시작과 아주 잘해요 사이 ${Math.round(pct)}퍼센트 지점`);
  }

  const line = $('stageLine');
  if (line) {
    line.innerHTML = `${tag} 전체 4단계 중 <b>${band}단계</b>`;
  }
  const scoreLine = $('stageScoreLine');
  if (scoreLine) {
    const dunno = Number(lr?.dunnoCount) || 0;
    scoreLine.textContent = `${lr.total}문항 중 ${score}개 정답` + (dunno ? ` · 모르겠어요 ${dunno}개` : '');
  }
}

/* ---------- 학부모 리포트: ②잘하는 것 ③흔들리는 것 ④집에서 할 것 ⑤5일 문제집 ---------- */
const LEVEL_LABEL = { low: '기본', mid: '보통', high: '어려운' };

const AREA_HOME = {
  calc: [
    ['10분 연산 워밍업', '저녁 식사 전 10분, 지금 학년 계산 문제를 10개만 시간 재지 말고 풀어요. 다 푼 뒤 한 줄씩 검산을 소리 내어 해 보세요.'],
    ['풀이를 줄 맞춰 쓰기', '답만 쓰지 말고 세로셈을 줄 맞춰 쓰게 해 주세요. 자리만 맞아도 받아올림·받아내림 실수가 절반으로 줄어요.']
  ],
  concept: [
    ['개념을 말로 설명하기', '오늘 배운 개념을 “네 말로 한 번 설명해 봐”라고 물어봐 주세요. 막히는 곳이 진짜 모르는 곳이에요.'],
    ['그림으로 다시 그리기', '교과서 예제를 그림이나 수직선으로 다시 그려 보게 해 주세요. 눈으로 보면 왜 그런지가 남아요.']
  ],
  literacy: [
    ['문제를 두 번 읽기', '첫 번째는 끝까지 읽기만, 두 번째에 구하는 것에 밑줄을 긋게 해 주세요. 숫자부터 식을 세우는 습관이 오답의 가장 큰 원인이에요.'],
    ['조건에 동그라미', '문장제에서 숫자와 조건(더 많다·나누어 갖는다)에 각각 다른 표시를 하게 해 주세요. 식을 세우기 전에 조건을 먼저 찾는 연습이에요.']
  ],
  thinking: [
    ['규칙 찾기를 말로', '규칙 문제는 답보다 “어떻게 알았어?”를 먼저 물어봐 주세요. 설명하다 보면 규칙이 자기 것이 돼요.'],
    ['한 문제 오래 붙잡기', '쉬운 문제는 빠르게 넘기고, 하루 한 문제만 5분 이상 고민하게 해 주세요. 포기하지 않는 시간이 사고력을 키워요.']
  ],
  count: [
    ['손가락으로 하나씩', '그림을 셀 때 손가락으로 하나씩 짚어 세게 해 주세요. 눈으로만 세면 두 번 세거나 건너뛰기 쉬워요.'],
    ['5개씩 묶어 세기', '장난감 10개를 5개씩 두 줄로 놓고 “몇 개야?” 하고 물어봐 주세요. 묶어 세는 감각이 곧 수 감각이에요.']
  ],
  compare: [
    ['하나씩 짝짓기', '두 그릇의 과일을 하나씩 짝지어 놓고 어느 쪽이 남는지 보게 해 주세요. 세지 않고도 많고 적음을 알 수 있어요.'],
    ['많다·적다 말놀이', '식탁에서 “네 접시가 엄마 접시보다 몇 개 더 많아?”처럼 생활 속에서 비교 말을 자주 해 주세요.']
  ],
  shape: [
    ['집 안에서 모양 찾기', '동그라미·네모·세모를 집 안 물건에서 찾아보게 해 주세요. “이건 왜 네모야?”라고 물으면 각을 세게 됩니다.'],
    ['모양 블록 놀이', '블록이나 도형 조각으로 같은 모양끼리 모으기 놀이를 해 주세요. 손으로 만지며 익히면 오래 남아요.']
  ],
  order: [
    ['줄 세우기 놀이', '인형이나 장난감을 줄 세우고 “앞에서 셋째는 뭐야?”를 번갈아 물어봐 주세요.'],
    ['처음·가운데·끝', '책장이나 그림에서 처음·가운데·끝을 짚어 말하게 해 주세요. 순서말이 익숙해져요.']
  ],
  pattern: [
    ['생활 속 규칙 찾기', '계단·신호등·바둑판 무늬처럼 되풀이되는 것을 함께 찾아보세요. “다음엔 뭐가 올까?”가 규칙 찾기의 시작이에요.'],
    ['색으로 규칙 만들기', '색연필 두세 가지로 “빨강, 파랑, 빨강, 파랑” 규칙을 만들고 아이가 이어 보게 해 주세요.']
  ]
};

const AREA_CHECK = {
  calc: '계산 문제 6문항에서 받아올림·받아내림에서 멈추는지 먼저 보세요.',
  concept: '개념 문제 5문항에서 “왜 그런지” 설명하는 문항을 맞히는지 확인해 주세요.',
  literacy: '문장제 5문항에서 조건 두 개가 나오는 문제를 끝까지 읽고 푸는지 보세요.',
  thinking: '사고력 4문항에서 규칙을 스스로 찾는 문제에 시간을 쓰는지 확인해 주세요.',
  count: '세기 문제 5문항에서 10이 넘는 수를 묶어 세는지 보세요.',
  compare: '많고 적음 4문항에서 세지 않고도 비교하는지 확인해 주세요.',
  shape: '모양 4문항에서 각이 몇 개인지 세어 보는지 확인해 주세요.',
  order: '순서 3문항에서 앞·뒤를 헷갈리지 않는지 보세요.',
  pattern: '규칙 4문항에서 “다음에 뭐가 올까?”를 스스로 말하는지 확인해 주세요.'
};

function questionOf(grade, id) {
  const check = window.BOOKS_DATA?.level_check?.[String(grade)];
  return (check?.questions || []).find((q) => q.id === id) || null;
}

function detailText(d, q) {
  const type = d.type || q?.type || '문제';
  const chosen = d.chosenText;
  const trap = d.trap;
  if (d.isDunno) return { type, text: '‘모르겠어요’로 넘어갔어요. 개념을 한 번 짚고 다시 만나면 풀 수 있어요.' };
  if (trap) return { type, text: `고른 답 ‘${chosen}’ — ${trap}` };
  return { type, text: chosen ? `고른 답 ‘${chosen}’이 정답과 달라요.` : '정답과 다른 답을 골랐어요.' };
}

function strongEvidenceList(grade, lr, strong) {
  const details = (lr.details || []).filter((d) => d.area === strong.area && d.correct);
  const uniq = [];
  for (const d of details) {
    const q = questionOf(grade, d.questionId);
    const type = d.type || q?.type;
    if (type && !uniq.some((u) => u.type === type)) uniq.push({ type, level: d.level || q?.level });
    if (uniq.length === 3) break;
  }
  return uniq;
}

function wrongEvidenceList(grade, lr, weak) {
  const out = [];
  for (const d of lr.details || []) {
    if (d.correct || d.isDunno) continue;
    if (weak && d.area !== weak.area) continue;
    const q = questionOf(grade, d.questionId);
    const t = detailText(d, q);
    out.push({ ...t, level: d.level || q?.level || 'mid', dunno: !!d.isDunno });
    if (out.length === 3) break;
  }
  return out;
}

function renderHomeTips(grade, lr, weak) {
  const list = $('homeTips');
  if (!list) return;
  const tips = [...(AREA_HOME[weak.area] || AREA_HOME.calc)].slice(0, 2);
  const band = practicalBand(lr);
  if (band <= 2) {
    tips.push(['매일 같은 시간 10분', '오늘부터 하루 10분, 같은 시간에 문제집 한 장을 풀게 해 주세요. 양보다 “매일”이 단계를 올려요.']);
  } else {
    tips.push(['틀린 문제만 다시', '틀린 문제만 모아 다음 날 한 번 더 풀게 해 주세요. 맞힌 문제를 반복하는 것보다 훨씬 빨라요.']);
  }
  list.innerHTML = '';
  for (const [title, body] of tips.slice(0, 3)) {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${title}</strong><span>${body}</span>`;
    list.appendChild(li);
  }
}

function renderPracticeChecks(grade, lr, weak) {
  const list = $('practiceChecks');
  if (!list) return;
  const band = practicalBand(lr);
  const items = [
    `1일차 20문항에서 ${AREA_CHECK[weak.area] || '지금 흔들리는 영역을 먼저 보세요.'}`,
    `2~3일차에서 ${weak.label} 문제가 절반 이상 맞으면 다음 단계로 올라가도 돼요.`,
    `5일차까지 다 풀면 이번 체크 결과와 비교해 단계를 한 번 더 조정해요.`
  ];
  list.innerHTML = '';
  for (const t of items) {
    const li = document.createElement('li');
    li.textContent = t;
    list.appendChild(li);
  }
  const desc = $('practiceDesc');
  if (desc) desc.textContent = `젬링즈 5일 문제집 · ${gradeTag(grade)} ${band}단계 · 100문제 무료`;
}

/* 하단: 그 단계 5일 문제집으로 */
function practicePlan(grade, lr) {
  const band = practicalBand(lr);
  const g = String(grade);
  const gradeKey = g === 'k7' ? 'k7' : `g${g}`;
  return {
    band,
    href: `worksheet/days.html?grade=${gradeKey}&band=${band}`,
    title: `그래서 5일 문제집은 ${band}단계부터 시작해요.`,
    desc: `젬링즈 5일 문제집 · ${gradeTag(g)} ${band}단계 · 100문제 무료`,
    label: `${band}단계 문제집 열기 →`
  };
}

function renderPracticeCta(prefix, grade, lr) {
  const plan = practicePlan(grade, lr);
  const title = $(prefix + 'Title');
  const desc = $(prefix + 'Desc');
  const go = $(prefix + 'Go');
  if (title) title.textContent = plan.title;
  if (desc) desc.textContent = plan.desc;
  if (go) {
    go.href = plan.href;
    go.textContent = plan.label;
  }
}

function assessEvidence(lr) {
  if (!Number.isInteger(lr?.total) || !Number.isInteger(lr.dunnoCount)) return null; // 오래된 공유 링크
  const answered = lr.total - lr.dunnoCount;
  const sampled = new Map();
  for (const row of lr.details || []) {
    if (row.isDunno) continue;
    const area = sampled.get(row.area) || { area: row.area, label: row.areaLabel, correct: 0, total: 0 };
    area.total++;
    if (row.correct) area.correct++;
    sampled.set(row.area, area);
  }
  const areas = [...sampled.values()].filter((a) => a.total >= 2);
  const enough = answered >= Math.ceil(lr.total / 2) && (!Array.isArray(lr.details) || areas.length >= 2);
  const ranked = areas.sort((a, b) => b.correct * a.total - a.correct * b.total);
  const first = ranked[0], second = ranked[1], last = ranked[ranked.length - 1], prior = ranked[ranked.length - 2];
  return {
    answered, enough,
    provisional: enough && lr.dunnoCount * 5 >= lr.total * 2,
    strong: enough && second && first.correct * second.total > second.correct * first.total ? first : null,
    weak: enough && prior && last.correct * prior.total < prior.correct * last.total ? last : null
  };
}

function provisionalAdvice(lr, evidence) {
  return `답을 고른 문항이 ${evidence.answered}/${lr.total}개라 추천은 참고용이에요. 건너뛴 문제도 다시 풀어 보고 교재나 연습 단계를 정해 주세요.`;
}

function observedAnswersText(lr, evidence) {
  return `답을 고른 문제 ${evidence.answered}/${lr.total}개 · ‘모르겠어요’ ${lr.dunnoCount}개`;
}

function renderReport(grade, lr, evidence) {
  const strong = evidence?.strong;
  const weak = evidence?.weak;
  for (const [id, show] of [['strongCard', strong], ['weakCard', weak], ['evidenceHome', weak], ['evidencePractice', weak]]) $(id).hidden = !show;
  $('tiedEvidence').hidden = !evidence?.enough || !!(strong && weak);
  $('tiedEvidence').textContent = '답을 고른 문항을 비교했지만, 근거가 충분히 차이 나지 않는 영역은 강점이나 약점으로 따로 표시하지 않았어요.';

  if (strong) {
    $('strongArea').textContent = strong.label;
    $('strongText').textContent = `답을 고른 ${strong.total}개 중 ${strong.correct}개를 맞혔어요.`;
    const list = $('strongEvidence');
    list.replaceChildren();
    for (const item of strongEvidenceList(grade, lr, strong)) {
      const li = document.createElement('li');
      li.textContent = `${item.type}: ${LEVEL_LABEL[item.level] || ''} 문제를 맞혔어요`;
      list.appendChild(li);
    }
  }
  if (weak) {
    $('weakArea').textContent = weak.label;
    $('weakText').textContent = `답을 고른 ${weak.total}개 중 ${weak.correct}개를 맞혔어요.`;
    const list = $('wrongEvidence');
    list.replaceChildren();
    for (const item of wrongEvidenceList(grade, lr, weak)) {
      const li = document.createElement('li');
      li.textContent = `${item.type}: ${item.text}`;
      list.appendChild(li);
    }
    const band = String(practicalBand(lr));
    $('stageMetaphor').textContent = (STAGE_METAPHOR[band] || {})[weak.area] || STAGE_METAPHOR_DEFAULT[band] || '';
    renderHomeTips(grade, lr, weak);
    renderPracticeChecks(grade, lr, weak);
  }
}

/* ---------- 분석 기준: 학부모가 '왜 이 단계·이 약점인지' 바로 확인하는 블록 ---------- */
function renderCriteria(grade, lr, evidence) {
  const list = $('criteriaList');
  if (!list) return;
  const check = window.BOOKS_DATA?.level_check?.[String(grade)];
  const bands = Array.isArray(check?.bands) ? check.bands : [];
  const total = Number(lr?.total) || 0;
  const score = Number(lr?.score) || 0;
  const band = String(practicalBand(lr));
  const bandInfo = bands.find((b) => String(b.band) === band);
  const bandName = bandInfo ? bandInfo.label : `${band}단계`;
  const ranges = bands.map((b) => `${b.band}단계 ${b.min}~${b.max}`).join(' · ');
  const strong = evidence?.strong;
  const weak = evidence?.weak;

  const items = [
    [
      '단계',
      `${total}문항 중 몇 개를 맞혔는지로 1~4단계를 나눠요. 이번 학년은 ${ranges}인데, ${total}문항 중 ${score}개를 맞혀 ${bandName}이에요.`
    ],
    [
      '영역',
      '그래프는 영역 전체 문항 중 맞힌 수를 보여 줘요. 강점·약점은 답을 2개 이상 고른 영역 사이의 정답률을 비교해, 공동 순위가 아닐 때만 표시해요.'
      + (strong && weak ? ` 이번엔 ${strong.label} ${strong.correct}/${strong.total}, ${weak.label} ${weak.correct}/${weak.total}였어요.` : '')
    ],
    [
      '난이도',
      '문항마다 기본·보통·어려운을 표시해 두고, 틀린 문제가 어느 난이도에 몰렸는지로 이유를 설명해요. 점수에 난이도 가중치는 두지 않았어요. 맞힌 개수가 더 분명하기 때문이에요.'
    ],
    [
      '모르겠어요·시간',
      '‘모르겠어요’는 맞힌 수에 넣지 않고 따로 세요. 건너뛴 답만으로 개념이나 읽기 습관을 판단하지 않아요. 모든 문항에 답했고 시간이 기록된 경우에만 평균 시간을 참고로 보여 줘요.'
    ],
    ['비교 기준', '또래 평균과 비교한 결과가 아니라, 이 학년 문항에서의 정답률만 본 결과예요.']
  ];

  list.innerHTML = '';
  for (const [title, body] of items) {
    const li = document.createElement('li');
    const b = document.createElement('strong');
    b.textContent = title;
    const span = document.createElement('span');
    span.textContent = body;
    li.appendChild(b);
    li.appendChild(span);
    list.appendChild(li);
  }
}

function renderPrivateWrongReview(grade, result) {
  const host = $('privateWrongReview');
  host.replaceChildren();
  if (!Array.isArray(result.details) || result.details.length !== result.total) return;
  const mistakes = result.details.map((row,i) => ({...row,n:i+1})).filter(row => !row.correct);
  const node = (tag, text, style) => {
    const el = document.createElement(tag);
    if (style) el.className = style;
    if (text) el.textContent = text;
    return el;
  };
  if (!mistakes.length) {host.append(node('p','틀리거나 건너뛴 문제가 없어요.','mc-review-perfect'));return;}
  const group = node('details','','mc-review-accordion');
  const skipped = mistakes.filter(row=>row.isDunno).length;
  group.append(node('summary',`틀린 문제(${mistakes.length-skipped}) · 모르겠어요(${skipped}) 다시 보기`));
  const list = node('div','','mc-review-list');
  for (const d of mistakes) {
    const q = questionOf(grade,d.questionId);
    if (!q) continue;
    const article = node('article','','mc-review-card');
    const meta = node('div','','mc-review-meta');
    meta.append(node('span',d.isDunno?'모르겠어요':'오답','mc-rev-badge '+(d.isDunno?'is-skip':'is-wrong')),node('span',d.areaLabel,'mc-rev-std'));
    article.append(meta,node('h4',`${d.n}. ${q.prompt}`,'mc-review-q'));
    const evidence = DIAGNOSIS_VISUAL_DESCRIPTION[q.id];
    if (evidence) article.append(node('p',`그림 설명: ${evidence}`,'mc-review-exp'));
    const answer = node('p','','mc-review-ans');
    answer.append('내 답: ',node('span',d.isDunno?'모르겠어요':d.chosenText || '답 없음','is-picked'),' · 정답: ',node('span',choiceText(q.choices[q.answer]),'is-correct'));
    article.append(answer);
    if (q.exp) article.append(node('p',q.exp,'mc-review-exp'));
    list.append(article);
  }
  group.append(list); host.append(group);
}

function finishLevelCheck() {
  const levelResult = evaluateLevelCheck(window.BOOKS_DATA, state.grade, state.answers);
  state.levelResult = levelResult;
  renderPrivateWrongReview(state.grade,levelResult);
  const evidence = assessEvidence(levelResult);
  const enough = !!evidence?.enough;
  for (const id of ['stageTrack', 'stageEnds', 'stageLine', 'stageAreas', 'criteriaCard', 'levelEvidenceSummary', 'recommendEvidence']) $(id).hidden = !enough;
  $('stageKicker').textContent = evidence?.provisional ? '참고용 결과 · 답변 일부만 있음' : enough ? '1 · 지금 위치' : '체크 결과';
  $('recommendEvidenceCaveat').hidden = !evidence?.provisional;
  $('recommendEvidenceCaveat').textContent = evidence?.provisional ? provisionalAdvice(levelResult, evidence) : '';
  $('btnToQuiz').textContent = evidence?.provisional ? '참고용 교재 추천 보기 →' : '맞춤 문제집 추천 받기 →';
  $('insufficientChoices').hidden = enough;
  $('generalLevelPractice').href = practicePlan(state.grade, { band: 1 }).href;
  if (!enough) {
    $('stageHeadline').textContent = '학습 단계를 판단할 답이 아직 부족해요';
    $('stageScoreLine').textContent = observedAnswersText(levelResult, evidence);
    renderReport(state.grade, levelResult, evidence);
    deleteCheckpoint();
    state.saveProgress = false;
    $('saveQuizProgress').checked = false;
    showPanel('levelresult');
    return;
  }

  $('levelMascotImg').src = gemlingsGroupImg('cheer');
  $('levelMascotImg').alt = '젬링즈 친구들';
  $('levelSpeech').textContent = gemlingCheer('result', gemlingAt(Number(levelResult.band) || 0));
  // 배지: 최종 리포트와 같은 기준(학년 / 무엇) 2개 알약 + 같은 간격
  const levelBadge = $('levelGradeBadge');
  levelBadge.textContent = '';
  [gradeTag(state.grade), String(state.grade) === 'k7' ? '준비 체크 결과' : '레벨 체크 결과'].forEach((text, idx) => {
    const span = document.createElement('span');
    span.className = 'pill' + (idx > 0 ? ' pill-soft' : '');
    span.textContent = text;
    levelBadge.appendChild(span);
  });
  $('levelBandTitle').textContent = evidence.provisional ? `참고 단계 · ${levelResult.bandLabel}` : levelResult.bandLabel;
  $('levelScoreNum').textContent = String(state.levelResult.score);
  $('levelScoreTotal').textContent = `/ ${state.levelResult.total}점`;
  $('levelBandSummary').textContent = evidence.provisional ? '점수는 전체 문항 기준이고, 건너뛴 문항은 정답에 넣지 않았어요.' : state.levelResult.bandSummary;
  const measured = levelResult.dunnoCount === 0 && levelResult.details.every((d) => Number.isFinite(d.elapsedMs) && d.elapsedMs > 0);
  $('levelPaceBox').hidden = !measured;
  $('levelPaceBox').textContent = measured ? `문항당 평균 시간: ${Math.max(0.1, Math.round(levelResult.avgMs / 100) / 10)}초 (참고용)` : '';

  renderAreaBars($('areaBars'), state.levelResult.areaScores);
  renderStagePosition(state.grade, state.levelResult);
  if (evidence.provisional) $('stageHeadline').textContent = `이번 점수로 본 참고 단계: ${gradeTag(state.grade)} ${bandName(state.grade, practicalBand(levelResult))}`;
  renderReport(state.grade, state.levelResult, evidence);
  renderCriteria(state.grade, state.levelResult, evidence);
  if (levelResult.dunnoCount) $('stageScoreLine').textContent += ` · 답을 고른 문제 ${evidence.answered}개`;
  deleteCheckpoint();
  state.saveProgress = false;
  $('saveQuizProgress').checked = false;
  showPanel('levelresult');
}

/* ---------- 설문 1번: 4갈래별 교재 체크박스 (여러 권 동시 선택) ---------- */

/** 학년이 이미 정해진 설문이라 제목에서 학년 표기를 빼 칩을 짧게 */
function chipTitle(title, grade) {
  const g = String(grade || '');
  const short = String(title || '')
    .replace(new RegExp(`\\s*${g}학년`), '')
    .replace(new RegExp(`\\s*\\(${g}-[12]\\)`), '')
    .trim();
  return short || String(title || '');
}

function makePickChip({ value, text, fullTitle, checked }) {
  const label = document.createElement('label');
  label.className = 'pick-chip' + (checked ? ' is-checked' : '');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'pick-input';
  input.value = value;
  input.checked = !!checked;
  const box = document.createElement('span');
  box.className = 'pick-box';
  box.setAttribute('aria-hidden', 'true');
  const span = document.createElement('span');
  span.className = 'pick-text';
  span.textContent = text;
  label.appendChild(input);
  label.appendChild(box);
  label.appendChild(span);
  label.title = fullTitle || text;
  return label;
}

function updatePickSummary() {
  const wrap = $('currentBookPicker');
  const summary = $('currentBookSummary');
  if (!wrap || !summary) return;
  const checked = [...wrap.querySelectorAll('input.pick-input')].filter((i) => i.checked);
  state.currentBookIds = checked.map((i) => i.value);

  // 갈래별로 체크한 권 수를 접힌 머리줄에 표시
  for (const group of wrap.querySelectorAll('.pick-group')) {
    const count = group.querySelectorAll('input.pick-input:checked').length;
    const badge = group.querySelector('.pick-count');
    if (badge) {
      badge.textContent = count ? `${count}권` : '';
      badge.hidden = count === 0;
    }
    group.classList.toggle('has-checked', count > 0);
  }

  if (!checked.length) {
    summary.textContent = '체크한 교재가 없으면 처음 시작하는 것으로 보고 추천해요.';
    return;
  }
  const counts = new Map();
  for (const input of checked) {
    const meta = state.bookIndex[input.value];
    const label = meta ? meta.label : '기타';
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const detail = [...counts.entries()].map(([label, n]) => `${label} ${n}권`).join(' · ');
  summary.textContent = `${checked.length}권 선택 · ${detail}`;
}

function renderCurrentBookPicker(grade) {
  const wrap = $('currentBookPicker');
  if (!wrap) return;
  const selected = new Set(state.currentBookIds || []);

  // 학년 교재 id → { track, label } (선택 요약·검증용)
  state.bookIndex = {};
  const tracks = state.grades[grade]?.tracks || {};
  for (const track of Object.keys(tracks)) {
    for (const book of tracks[track].books) {
      state.bookIndex[book.id] = { track, label: tracks[track].label };
    }
  }

  wrap.innerHTML = '';

  // '아직 없음' — 어떤 책도 체크하지 않은 상태와 같은 뜻
  const noneChip = makePickChip({
    value: '',
    text: '아직 없음 · 처음 시작해요',
    checked: selected.size === 0
  });
  noneChip.classList.add('pick-none');
  const noneInput = noneChip.querySelector('input');
  noneInput.classList.remove('pick-input');
  noneInput.classList.add('pick-none-input');
  wrap.appendChild(noneChip);

  // 4갈래별로 접어 두고, 체크된 책이 있는 갈래만 펼친다 (모바일에서 한꺼번에 쏟아지지 않게)
  for (const track of Object.keys(tracks)) {
    const books = tracks[track].books;
    const checkedHere = books.filter((b) => selected.has(b.id)).length;
    const group = document.createElement('details');
    group.className = 'pick-group';
    group.dataset.track = track;
    group.open = checkedHere > 0;

    const head = document.createElement('summary');
    const name = document.createElement('span');
    name.className = 'pick-group-name';
    name.textContent = tracks[track].label;
    const count = document.createElement('span');
    count.className = 'pick-count';
    count.hidden = checkedHere === 0;
    count.textContent = checkedHere ? `${checkedHere}권` : '';
    const chevron = document.createElement('span');
    chevron.className = 'pick-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    head.appendChild(name);
    head.appendChild(count);
    head.appendChild(chevron);
    group.appendChild(head);

    const chips = document.createElement('div');
    chips.className = 'pick-chips';
    for (const book of books) {
      chips.appendChild(
        makePickChip({
          value: book.id,
          text: chipTitle(book.title, grade),
          fullTitle: `${book.title} (${book.publisher})`,
          checked: selected.has(book.id)
        })
      );
    }
    group.appendChild(chips);
    wrap.appendChild(group);
  }

  // 체크 상태가 바뀔 때: 스타일·'아직 없음'·요약을 함께 갱신
  wrap.onchange = (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.classList.contains('pick-none-input')) {
      if (input.checked) {
        for (const other of wrap.querySelectorAll('input.pick-input')) other.checked = false;
      } else if (!wrap.querySelector('input.pick-input:checked')) {
        input.checked = true; // 아무것도 안 고른 상태는 '아직 없음'으로 본다
      }
    } else {
      const none = wrap.querySelector('input.pick-none-input');
      if (input.checked && none) none.checked = false;
      if (!wrap.querySelector('input.pick-input:checked') && none) none.checked = true;
    }
    for (const chip of wrap.querySelectorAll('.pick-chip')) {
      chip.classList.toggle('is-checked', !!chip.querySelector('input')?.checked);
    }
    updatePickSummary();
  };

  for (const chip of wrap.querySelectorAll('.pick-chip')) {
    chip.classList.toggle('is-checked', !!chip.querySelector('input')?.checked);
  }
  updatePickSummary();
}

/* 예전(v1) 공유 링크·저장 기록은 한 장 카드로만 풀어서 보여줌 */
function legacyCards(rec) {
  if (!rec || !rec.primary) return [];
  return [{
    track: 'basic',
    label: '기본교과',
    mode: 'book',
    tags: ['주 추천'],
    primary: rec.primary,
    companion: rec.secondary || null,
    companionTag: '병행',
    reason: rec.clampNote || ''
  }];
}

function renderTrackCards(cards) {
  const wrap = $('trackCards');
  wrap.innerHTML = '';
  // 갈래마다 다른 젬링즈가 옆에 서서 이유를 설명하는 느낌
  const TRACK_GEMLING = { calc: 'g10', basic: 'g01', deep: 'g08', thinking: 'g03' };
  for (const c of cards) {
    const card = document.createElement('article');
    card.className = `card track-card track-${c.track}${c.track === 'basic' ? ' is-main' : ''}${c.mode === 'guide' ? ' is-guide' : ''}`;

    const gem = GEMLINGS.find((g) => g.id === TRACK_GEMLING[c.track]) || GEMLINGS[0];
    const mascot = document.createElement('img');
    mascot.className = 'track-mascot';
    mascot.src = gemlingImg(gem, 'face');
    mascot.alt = '';
    mascot.loading = 'lazy';
    card.appendChild(mascot);

    const head = document.createElement('div');
    head.className = 'track-head';
    const name = document.createElement('span');
    name.className = 'track-name';
    name.textContent = c.label || '';
    head.appendChild(name);
    for (const tag of c.tags || []) {
      const pill = document.createElement('span');
      pill.className = `track-tag${tag === '주 추천' ? ' is-main' : ''}${tag === '지금 책 이어 풀기' ? ' is-current' : ''}`;
      pill.textContent = tag;
      head.appendChild(pill);
    }
    card.appendChild(head);

    const title = document.createElement('h3');
    title.className = 'track-book';
    title.textContent = c.primary ? c.primary.title : (c.headline || '준비 단계');
    card.appendChild(title);

    if (c.primary && c.primary.publisher) {
      const pub = document.createElement('p');
      pub.className = 'track-pub';
      pub.textContent = c.primary.publisher;
      card.appendChild(pub);
    }

    if (c.companion) {
      const comp = document.createElement('p');
      comp.className = 'track-comp';
      comp.textContent = `${c.companionTag || '병행'} · ${c.companion.title} (${c.companion.publisher})`;
      card.appendChild(comp);
    }

    if (c.reason) {
      const reason = document.createElement('p');
      reason.className = 'track-reason';
      reason.textContent = c.reason;
      card.appendChild(reason);
    }

    wrap.appendChild(card);
  }
}

/* 단계가 무슨 뜻인지 부모가 바로 읽는 한 줄 — 7세~초6 × 1~4단계 */
const STAGE_MEANING = {
  k7: [
    '그림 세기와 많고 적음부터 놀이처럼 시작하는 단계예요',
    '세기와 비교가 익숙해지고 모양·순서로 넓히는 단계예요',
    '그림을 보고 스스로 판단하는 힘이 붙은 단계예요',
    '규칙과 순서까지 잡혀 예비초등 연산으로 넘어가는 단계예요'
  ],
  '1': [
    '10 만들기와 받아올림 없는 계산부터 시작하는 단계예요',
    '받아올림·받아내림 계산을 문제로 확인하는 단계예요',
    '두 단계 문장제와 규칙 문제로 넓히는 단계예요',
    '조건이 두 개인 문장제와 사고력 문제로 가는 단계예요'
  ],
  '2': [
    '구구단과 두 자리 계산의 기초를 다지는 단계예요',
    '곱셈·두 자리 계산을 문제로 확인하는 단계예요',
    '여러 단계가 섞인 문장제로 넓히는 단계예요',
    '꼬인 문장제와 규칙·사고력 문제로 가는 단계예요'
  ],
  '3': [
    '곱셈·나눗셈과 분수의 기초부터 잡는 단계예요',
    '기본 계산은 되고 문장제로 확인하는 단계예요',
    '기본은 잡혔고 긴 문장제로 넓히는 단계예요',
    '응용·사고력 문제로 생각을 길게 쓰는 단계예요'
  ],
  '4': [
    '세 자리 계산과 큰 수의 기초를 다시 잡는 단계예요',
    '계산과 개념을 문제로 확인하는 단계예요',
    '각도·분수·소수를 응용 문제로 넓히는 단계예요',
    '조건이 여러 개인 서술형·사고력 단계예요'
  ],
  '5': [
    '약수·배수와 분수 계산의 기본을 잡는 단계예요',
    '혼합 계산과 개념을 문제로 확인하는 단계예요',
    '분수·소수 응용과 문장제로 넓히는 단계예요',
    '심화·경시 맛보기까지 가는 응용 단계예요'
  ],
  '6': [
    '분수·소수 나눗셈의 기초를 다시 잡는 단계예요',
    '비율·원의 넓이 개념을 문제로 확인하는 단계예요',
    '여러 개념이 섞인 문장제로 넓히는 단계예요',
    '중학 대비 심화·사고력까지 가는 단계예요'
  ]
};

function stageMeaning(grade, band) {
  const g = String(grade);
  const list = STAGE_MEANING[g] || STAGE_MEANING['1'];
  return list[Math.max(0, Math.min(3, Number(band) - 1))];
}

function renderStartCard(grade, lr) {
  const plan = practicePlan(grade, lr);
  const band = plan.band;
  const name = bandName(grade, band);
  const desc = $('startDesc');
  if (desc) {
    desc.innerHTML = `<b>${gradeTag(grade)} ${band}단계${name ? `(${name})` : ''}부터 시작해요</b> — ${stageMeaning(grade, band)}`;
  }
  const go = $('startGo');
  if (go) {
    go.href = plan.href;
    go.textContent = '5일 맞춤 문제집 시작하기';
  }
}

function renderFinalReport(record, saveFailed = false) {
  $('reportSaveStatus').textContent = '';
  applyGemlingTheme();

  const lr = record.levelResult;
  const rec = record.recommendation || {};
  const evidence = assessEvidence(lr);
  const insufficient = evidence && !evidence.enough;
  for (const id of ['reportShare', 'trackCards', 'finalCoaching']) $(id).hidden = !!insufficient;

  $('finalMascotImg').src = gemlingsGroupImg('cheer');
  $('finalMascotImg').alt = '젬링즈 친구들';
  $('finalSpeech').textContent = evidence?.provisional ? '건너뛴 문제도 다시 풀어 볼까?' : gemlingCheer('final', gemlingAt(Number(lr.band) || 0));
  // 상단 뱃지: 학년 / 단계만 짧게 (점수는 배지에서 빼 좁은 화면에서도 한 줄로 정렬)
  const meta = $('finalMetaBadge');
  meta.textContent = '';
  const bandBadge = evidence?.provisional ? `참고 단계 · ${lr.bandLabel}` : lr.bandLabel;
  const metaParts = [gradeTag(record.grade), insufficient ? null : bandBadge].filter(Boolean);
  metaParts.forEach((text, idx) => {
    const span = document.createElement('span');
    span.className = 'pill' + (idx > 0 ? ' pill-soft' : '');
    span.textContent = text;
    meta.appendChild(span);
  });
  if (insufficient) {
    $('finalHeadline').textContent = '학습 단계를 판단할 답이 아직 부족해요';
    $('finalSummaryNote').textContent = observedAnswersText(lr, evidence) + ' · 맞춤 교재와 풀이 습관은 판단하지 않았어요.';
    $('startDesc').textContent = '맞춤 추천이 아닌 이 학년의 첫 단계 연습이에요.';
    $('startGo').href = practicePlan(record.grade, { band: 1 }).href;
    $('startGo').textContent = '학년별 첫 단계 연습';
    reportForSharing = null;
    $('shareUrlInput').value = '';
    showPanel('result');
    return;
  }
  $('finalHeadline').textContent = `${record.studentName || '수학 탐험가'}님 교재 추천`;
  $('finalSummaryNote').textContent = evidence?.provisional ? provisionalAdvice(lr, evidence) : (rec.summary || rec.clampNote || '');
  resetReportShare(record);

  const cards = Array.isArray(rec.cards) && rec.cards.length ? rec.cards : legacyCards(rec);
  renderTrackCards(cards);

  const plan = rec.studyPlan || defaultStudyPlan(record.dailyMinutes);
  $('studyVolumeTitle').textContent = `권장 학습량: ${plan.volume}`;
  $('studyVolumeTip').textContent = plan.tip;
  $('needAdviceText').textContent = rec.needAdvice || NEED_ADVICE[record.need] || NEED_ADVICE.concept;
  renderAreaBars($('finalAreaBars'), lr.areaScores);
  renderStartCard(record.grade, lr);
  if (evidence?.provisional) $('startGo').textContent = '참고 단계 5일 문제집 열기';

  showPanel('result');
  if (saveFailed) $('reportSaveStatus').textContent = '이 브라우저에 리포트를 저장하지 못했어요. 지금은 볼 수 있지만 이 리포트는 최근 기록에 남지 않아요.';
}

function submitRecommendation(e) {
  e.preventDefault();
  const picker = $('currentBookPicker');
  const currentBookIds = picker
    ? [...picker.querySelectorAll('input.pick-input')].filter((i) => i.checked).map((i) => i.value)
    : [];
  state.currentBookIds = currentBookIds;
  const needEl = document.querySelector('input[name="need"]:checked');
  const need = needEl ? needEl.value : 'concept';
  const grade = String(state.grade || '1');
  const studentName = String(state.studentName || '').trim().slice(0, 20) || '수학 탐험가';

  // 서버와 동일하게 답안에서 다시 채점 (levelResult가 있으면 그걸 써도 되지만,
  // 답안이 있으면 답안 기준이 우선이라는 서버 동작을 그대로 따름)
  const levelResult = Array.isArray(state.answers) && state.answers.length > 0
    ? evaluateLevelCheck(window.BOOKS_DATA, grade, state.answers)
    : state.levelResult;
  if (!levelResult) {
    alert('진단 결과 또는 답안이 필요합니다.');
    return;
  }
  if (!assessEvidence(levelResult)?.enough) return;
  state.levelResult = levelResult;

  const recommendation = recommendTracks(window.BOOKS_DATA, {
    grade,
    band: levelResult.band,
    areaScores: levelResult.areaScores,
    currentBookIds,
    need: need || 'concept',
    dailyMinutes: state.dailyMinutes || 30
  });

  const record = {
    id: newRecordId(),
    createdAt: new Date().toISOString(),
    studentName,
    grade,
    characterId: 'gemlings',
    currentBookIds,
    currentBookId: currentBookIds[0] || '',
    need: need || 'concept',
    dailyMinutes: Number(state.dailyMinutes) || 30,
    levelResult,
    recommendation
  };
  const saved = saveRecordLocal(record);

  clearHashFromUrl();
  renderFinalReport(record, !saved);
}

function closeHistoryModal(restoreFocus = true) {
  $('historyModal').hidden = true;
  $('appHeader').inert = $('appMain').inert = false;
  if (restoreFocus) $('btnHistory').focus();
}

function openHistoryModal() {
  const modal = $('historyModal');
  const list = $('historyList');
  list.innerHTML = '<p class="muted">기록을 불러오는 중...</p>';
  modal.hidden = false;
  focusHeading('historyTitle');
  $('appHeader').inert = $('appMain').inert = true;
  $('historyStatus').textContent = '';

  const items = loadSavedRecords();
  $('btnDeleteHistory').hidden = items.length === 0;
  if (!items || items.length === 0) {
    list.innerHTML = '<p class="muted">아직 저장된 진단 기록이 없습니다.</p>';
    return;
  }

  list.innerHTML = '';
  items.forEach((item, idx) => {
    const g = gemlingAt(idx);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'history-item';
    const dt = new Date(item.createdAt).toLocaleString('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const score = item.levelResult?.score;
    const total = item.levelResult?.total;
    const bandLabel = item.levelResult?.bandLabel || '';
    const basicCard = (item.recommendation?.cards || []).find((c) => c.track === 'basic');
    const primaryBook = basicCard?.primary?.title || item.recommendation?.primary?.title || '';
    const left = document.createElement('div');
    left.className = 'history-left';
    const img = document.createElement('img');
    img.src = gemlingImg(g);
    img.alt = '';
    const copy = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = `${item.studentName} · ${gradeTag(item.grade)} (${score}/${total}점)`;
    const meta = document.createElement('div');
    meta.className = 'history-meta';
    meta.textContent = `${bandLabel} · 추천: ${primaryBook}`;
    const date = document.createElement('span');
    date.className = 'history-meta';
    date.textContent = dt;
    copy.append(name, meta);
    left.append(img, copy);
    row.append(left, date);
    row.addEventListener('click', () => {
      const rec = findSavedRecord(item.id);
      closeHistoryModal(!rec);
      if (!rec) {
        alert('저장된 진단 결과를 찾을 수 없습니다.');
        return;
      }
      clearHashFromUrl();
      renderFinalReport(rec);
    });
    list.appendChild(row);
  });
}

/* 공유 링크(#r=...)로 열린 결과 렌더링 */
function loadSharedRecordFromHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#r=')) return false;
  try {
    const record = JSON.parse(b64urlDecode(hash.slice(3)));
    if (!record || !record.levelResult || !record.recommendation) return false;
    // 예전에 발급된 링크도 열되, 이름을 재표시하거나 다시 공유하지 않는다.
    renderFinalReport({ ...record, studentName: undefined });
    if (record.studentName) clearHashFromUrl();
    return true;
  } catch {
    return false;
  }
}

function setGrade(grade) {
  state.grade = grade;
  for (const btn of $('gradeTabs').querySelectorAll('.grade-btn')) {
    const selected = btn.dataset.grade === grade;
    btn.classList.toggle('is-active', selected);
    btn.setAttribute('aria-checked', String(selected));
    btn.tabIndex = selected ? 0 : -1;
  }
  applyGradeIntro();
}

function bindEvents() {
  $('brandHome').addEventListener('click', () => {
    clearHashFromUrl();
    showPanel('intro');
  });

  const gradeTabs = $('gradeTabs');
  const gradeButtons = [...gradeTabs.querySelectorAll('.grade-btn')];
  for (const btn of gradeButtons) btn.addEventListener('click', () => setGrade(btn.dataset.grade));
  gradeTabs.addEventListener('keydown', (event) => {
    const index = gradeButtons.indexOf(event.target);
    if (index < 0) return;
    const offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const next = gradeButtons[(index + offset + gradeButtons.length) % gradeButtons.length];
    setGrade(next.dataset.grade);
    next.focus();
  });
  $('btnContinueSaved').addEventListener('click', resumeCheckpoint);
  $('btnDiscardSaved').addEventListener('click', () => {
    deleteCheckpoint();
    $('saveQuizProgress').checked = false;
    showCheckpointPrompt();
    $('btnStart').focus();
  });

  $('btnStart').addEventListener('click', startLevelCheck);
  $('btnDunno').addEventListener('click', () => handleAnswer('dunno', null));
  $('btnNextQuestion').addEventListener('click', goNextQuestion);
  $('btnPrevQuestion').addEventListener('click', goPrevQuestion);
  $('btnResume').addEventListener('click', () => {
    state.atBreak = false;
    saveCheckpoint();
    showQuestionPanel();
  });
  $('btnRetryEvidence').addEventListener('click', () => showPanel('intro'));
  $('btnToQuiz').addEventListener('click', () => {
    if (!assessEvidence(state.levelResult)?.enough) return;
    renderCurrentBookPicker(state.grade);
    showPanel('quiz');
  });
  $('btnBackToLevel').addEventListener('click', () => showPanel('levelresult'));

  for (const card of $('needOptions').querySelectorAll('.radio-card')) {
    card.addEventListener('click', () => {
      for (const c of $('needOptions').querySelectorAll('.radio-card')) c.classList.remove('is-selected');
      card.classList.add('is-selected');
      card.querySelector('input').checked = true;
    });
  }

  for (const btn of $('timeTabs').querySelectorAll('.time-btn')) {
    btn.addEventListener('click', () => {
      state.dailyMinutes = Number(btn.dataset.minutes) || 30;
      for (const b of $('timeTabs').querySelectorAll('.time-btn')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
  }

  $('surveyForm').addEventListener('submit', submitRecommendation);

  $('btnCreateShare').addEventListener('click', () => {
    if (!reportForSharing || !$('reportShare').open) return;
    $('shareUrlInput').value = createReportShareUrl(reportForSharing);
    $('shareLinkActions').hidden = false;
    $('shareStatus').textContent = '링크가 준비됐어요. 복사한 뒤 원하는 사람에게 전달하세요.';
    $('btnCopyShare').focus();
  });

  $('btnCopyShare').addEventListener('click', async () => {
    const val = $('shareUrlInput').value;
    if (!val || !$('reportShare').open) return;
    try {
      await navigator.clipboard.writeText(val);
      if ($('shareUrlInput').value === val) $('shareStatus').textContent = '링크를 복사했어요.';
    } catch {
      $('shareUrlInput').focus();
      $('shareUrlInput').select();
      $('shareStatus').textContent = '자동 복사가 안 됐어요. 선택된 주소를 직접 복사해 주세요.';
    }
  });

  $('btnRestartAll').addEventListener('click', () => {
    clearHashFromUrl();
    showPanel('intro');
  });

  $('btnHistory').addEventListener('click', openHistoryModal);
  $('btnDeleteHistory').addEventListener('click', () => {
    if (!window.confirm('이 기기의 저장된 진단 기록을 모두 삭제할까요? 삭제한 기록은 되돌릴 수 없어요. 이미 보낸 공유 링크는 삭제되지 않아요.')) return;
    try {
      localStorage.removeItem(LS_KEY);
      openHistoryModal();
      $('historyStatus').textContent = '이 기기의 진단 기록을 삭제했어요.';
    } catch {
      $('historyStatus').textContent = '기록을 삭제하지 못했어요. 브라우저 설정을 확인해 주세요.';
    }
  });
  $('btnCloseHistory').addEventListener('click', () => closeHistoryModal());
  $('historyModal').addEventListener('click', (e) => {
    if (e.target === $('historyModal')) closeHistoryModal();
  });
  $('historyModal').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeHistoryModal();
    } else if (e.key === 'Tab') {
      const buttons = [...$('historyModal').querySelectorAll('button:not([disabled])')]
        .filter((el) => el.getClientRects().length);
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && (document.activeElement === first || !buttons.includes(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

function init() {
  bindEvents();
  if (!window.BOOKS_DATA) {
    alert('진단 데이터를 불러오지 못했습니다.');
    return;
  }
  try {
    validateData(window.BOOKS_DATA);
  } catch (err) {
    alert('진단 데이터가 올바르지 않습니다: ' + err.message);
    return;
  }
  // /api/bootstrap과 동일하게 학년 라벨 + 교재 목록(정답 없음)만 state에 둠
  state.grades = Object.fromEntries(
    GRADES.map((g) => [
      g,
      {
        label: window.BOOKS_DATA.grades[g].label,
        ladder: window.BOOKS_DATA.grades[g].ladder.map(({ id, level, title, publisher }) => ({
          id,
          level,
          title,
          publisher
        })),
        tracks: Object.fromEntries(
          TRACKS.map((t) => [
            t,
            {
              label: window.BOOKS_DATA.grades[g].tracks[t].label,
              books: window.BOOKS_DATA.grades[g].tracks[t].books.map(({ id, title, publisher }) => ({
                id,
                title,
                publisher
              }))
            }
          ])
        )
      }
    ])
  );
  applyGemlingTheme();
  renderGemlingRoster();
  setGrade(state.grade);
  showCheckpointPrompt();

  // 공유 링크(#r=...)로 열렸으면 결과 화면을 바로 보여줌
  loadSharedRecordFromHash();
}

init();
