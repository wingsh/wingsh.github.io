/* Chuchumong MathCheck — static (no-server) client.
   Ported from public/app.js. All API calls replaced by local calls:
   - /api/bootstrap  -> window.BOOKS_DATA + CHARACTERS (embedded)
   - /api/questions -> BOOKS_DATA.level_check[grade], answer stripped
   - /api/check-answer -> NEVER called (Joy rule: no instant correct/wrong
     during diagnosis; neutral encouragement only, same as the fixed server app)
   - /api/evaluate  -> evaluateLevelCheck() (rules.js)
   - /api/recommend -> recommendTracks() (rules.js, 4갈래) + localStorage save + #r= share hash
   - /api/results   -> localStorage (key chuchumong-mathcheck-results, max 20)
*/
const LS_KEY = 'chuchumong-mathcheck-results';

const state = {
  characters: [],
  grades: {},
  selectedCharacterId: '01_rabbit',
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

function currentCharacter() {
  return state.characters.find((c) => c.id === state.selectedCharacterId) || state.characters[0];
}

function applyCharacterTheme(ch) {
  if (!ch) return;
  document.documentElement.style.setProperty('--accent', ch.accent);
  document.documentElement.style.setProperty('--tint', ch.tint);
  $('headerAvatar').src = ch.sprites.avatar;
  $('headerAvatar').alt = ch.name;
  $('introMascotImg').src = ch.sprites.idle;
  $('introMascotName').textContent = `${ch.number} ${ch.name}`;
  $('introMascotArtifact').textContent = ch.artifact;
  $('introSpeech').textContent = ch.lines.idle;
}

function showPanel(name) {
  for (const el of document.querySelectorAll('[data-panel]')) {
    el.hidden = el.dataset.panel !== name;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCharacterGrid() {
  const grid = $('charGrid');
  grid.innerHTML = '';
  for (const ch of state.characters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `char-card${ch.id === state.selectedCharacterId ? ' is-selected' : ''}`;
    btn.innerHTML = `
      <img src="${ch.sprites.avatar}" alt="${ch.name}" loading="lazy" />
      <strong>${ch.number} ${ch.name}</strong>
      <span>${ch.artifact}</span>
    `;
    btn.addEventListener('click', () => {
      state.selectedCharacterId = ch.id;
      applyCharacterTheme(ch);
      for (const card of grid.querySelectorAll('.char-card')) {
        card.classList.remove('is-selected');
      }
      btn.classList.add('is-selected');
    });
    grid.appendChild(btn);
  }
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
  } catch {
    // 저장 공간이 부족하면 무시 (진단 결과 화면은 그대로 보여줌)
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
    id: r.id,
    createdAt: r.createdAt,
    studentName: r.studentName,
    grade: r.grade,
    characterId: r.characterId,
    levelResult: {
      score: lr.score,
      total: lr.total,
      band: lr.band,
      bandLabel: lr.bandLabel,
      bandSummary: lr.bandSummary,
      pace: lr.pace,
      areaScores: (lr.areaScores || []).map((a) => ({ label: a.label, correct: a.correct, total: a.total }))
    },
    recommendation: {
      summary: rec.summary || rec.clampNote || '',
      cards: cards.map(card),
      studyPlan: {
        volume: rec.studyPlan?.volume || defaultStudyPlan(r.dailyMinutes).volume,
        tip: rec.studyPlan?.tip || defaultStudyPlan(r.dailyMinutes).tip
      },
      needAdvice: rec.needAdvice || NEED_ADVICE[r.need] || NEED_ADVICE.concept
    },
    currentBookIds: Array.isArray(r.currentBookIds)
      ? r.currentBookIds
      : (r.currentBookId ? [r.currentBookId] : [])
  };
}

function shareHashFor(record) {
  return '#r=' + b64urlEncode(JSON.stringify(compactRecord(record)));
}

/** 예전 기록에 학습량 정보가 없을 때 쓰는 기본 루틴 (rules.js와 같은 규칙) */
function defaultStudyPlan(dailyMinutes) {
  return studyPlanFor(dailyMinutes);
}

function clearHashFromUrl() {
  window.history.replaceState({}, '', window.location.href.split('#')[0]);
}

/* ---------- level check flow ---------- */
function startLevelCheck() {
  state.studentName = $('studentName').value.trim();
  const check = window.BOOKS_DATA.level_check?.[state.grade];
  if (!check) {
    alert('문항을 불러오지 못했습니다.');
    return;
  }
  // 정답(answer)은 UI로 내보내지 않음 — 서버 /api/questions와 동일하게 제거
  state.questions = check.questions.map(({ id, area, prompt, choices }) => ({
    id,
    area,
    areaLabel: AREA_LABELS[area],
    prompt,
    choices
  }));
  state.qIndex = 0;
  state.answers = [];

  const ch = currentCharacter();
  $('quizMascotName').textContent = `${ch.name} · ${ch.artifact}`;
  showPanel('levelcheck');
  renderCurrentQuestion();
}

function setQuizMascotPose(pose, line, animClass) {
  const ch = currentCharacter();
  const img = $('quizMascotImg');
  img.classList.remove('anim-pop', 'anim-sway', 'anim-float');
  img.src = ch.sprites[pose] || ch.sprites.idle;
  void img.offsetWidth;
  if (animClass) img.classList.add(animClass);
  $('quizSpeech').textContent = line;
}

function renderCurrentQuestion() {
  const q = state.questions[state.qIndex];
  const ch = currentCharacter();
  state.qStartedAt = performance.now();

  $('qCounter').textContent = `${state.qIndex + 1} / ${state.questions.length}`;
  $('qNumChip').textContent = `Q${state.qIndex + 1}`;
  $('qAreaTag').textContent = q.areaLabel;
  $('qProgressFill').style.width = `${((state.qIndex + 1) / state.questions.length) * 100}%`;
  $('qPrompt').textContent = q.prompt;
  $('btnDunno').disabled = false;
  $('btnPrevQuestion').disabled = state.qIndex === 0;

  setQuizMascotPose('think', ch.lines.think, 'anim-float');

  const prev = state.answers[state.qIndex];
  const grid = $('choicesGrid');
  grid.innerHTML = '';
  q.choices.forEach((choiceText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn' + (prev && prev.choiceIndex === idx ? ' is-selected' : '');
    btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${choiceText}</span>`;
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

  // 진단 중에는 정답/오답을 바로 보여주지 않음 (조이 규칙).
  // 정답 여부는 여기서 확인하지 않고, 12문항이 끝나면 evaluateLevelCheck에서 한 번에 채점.
  // 중립적인 응원만 보여주고 다음 문제로 넘어감. (서버의 /api/check-answer는 정적 버전에도 없음)
  setQuizMascotPose('idle', '잘했어! 다음 문제로 가자!', 'anim-pop');
  $('feedbackText').textContent = choiceIndex === 'dunno' ? '괜찮아요, 다음 문제로 가요!' : '잘했어! 다음 문제로 가자!';
  $('btnNextQuestion').textContent = state.qIndex + 1 < state.questions.length ? '다음 문제 →' : '결과 확인';
  $('feedbackBar').hidden = false;
}

function goNextQuestion() {
  if (state.qIndex + 1 < state.questions.length) {
    state.qIndex += 1;
    renderCurrentQuestion();
  } else {
    finishLevelCheck();
  }
}

function goPrevQuestion() {
  if (state.qIndex > 0) {
    state.qIndex -= 1;
    renderCurrentQuestion();
  }
}

function renderAreaBars(container, areaScores) {
  container.innerHTML = '';
  for (const item of areaScores || []) {
    const pct = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'area-row';
    row.innerHTML = `
      <span>${item.label}</span>
      <div class="area-track"><div class="area-fill" style="width:${pct}%"></div></div>
      <span>${item.correct} / ${item.total}</span>
    `;
    container.appendChild(row);
  }
}

/* 5일 문제집(초1·1단계) 진입 카드: 지금은 초1만 열려 있어 다른 학년은 준비 중 안내 */
function updatePracticeWait(grade) {
  const g = String(grade == null ? state.grade : grade);
  for (const el of document.querySelectorAll('.practice-wait')) el.hidden = g === '1';
}

function finishLevelCheck() {
  const levelResult = evaluateLevelCheck(window.BOOKS_DATA, state.grade, state.answers);
  state.levelResult = levelResult;
  const ch = currentCharacter();
  const reactionPose = Number(levelResult.band) >= 3 ? 'happy' : 'idle';

  $('levelMascotImg').src = ch.sprites[reactionPose] || ch.sprites.happy;
  $('levelSpeech').textContent = ch.lines.result;
  // 배지: 최종 리포트와 같은 기준(학년 / 무엇) 2개 알약 + 같은 간격
  const levelBadge = $('levelGradeBadge');
  levelBadge.textContent = '';
  [`초${state.grade}`, '레벨 체크 결과'].forEach((text, idx) => {
    const span = document.createElement('span');
    span.className = 'pill' + (idx > 0 ? ' pill-soft' : '');
    span.textContent = text;
    levelBadge.appendChild(span);
  });
  $('levelBandTitle').textContent = state.levelResult.bandLabel;
  $('levelScoreNum').textContent = String(state.levelResult.score);
  $('levelBandSummary').textContent = state.levelResult.bandSummary;
  $('levelPaceBox').textContent = `풀이 속도 참고: ${state.levelResult.pace}`;

  renderAreaBars($('areaBars'), state.levelResult.areaScores);
  renderCurrentBookPicker(state.grade);
  updatePracticeWait();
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
  for (const c of cards) {
    const card = document.createElement('article');
    card.className = `card track-card track-${c.track}${c.track === 'basic' ? ' is-main' : ''}${c.mode === 'guide' ? ' is-guide' : ''}`;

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

function renderFinalReport(record, shareUrl) {
  const ch = state.characters.find((c) => c.id === record.characterId) || currentCharacter();
  applyCharacterTheme(ch);

  const lr = record.levelResult;
  const rec = record.recommendation || {};

  $('finalMascotImg').src = ch.sprites.happy;
  $('finalSpeech').textContent = ch.lines.result;
  // 상단 뱃지: 학년 / 단계만 짧게 (점수는 배지에서 빼 좁은 화면에서도 한 줄로 정렬)
  const meta = $('finalMetaBadge');
  meta.textContent = '';
  const metaParts = [`초${record.grade}`, lr.bandLabel].filter(Boolean);
  metaParts.forEach((text, idx) => {
    const span = document.createElement('span');
    span.className = 'pill' + (idx > 0 ? ' pill-soft' : '');
    span.textContent = text;
    meta.appendChild(span);
  });
  $('finalHeadline').textContent = `${record.studentName || '수학 탐험가'}님 교재 추천`;
  $('finalSummaryNote').textContent = rec.summary || rec.clampNote || '';
  $('shareUrlInput').value = shareUrl;

  const cards = Array.isArray(rec.cards) && rec.cards.length ? rec.cards : legacyCards(rec);
  renderTrackCards(cards);

  const plan = rec.studyPlan || defaultStudyPlan(record.dailyMinutes);
  $('studyVolumeTitle').textContent = `권장 학습량: ${plan.volume}`;
  $('studyVolumeTip').textContent = plan.tip;
  $('needAdviceText').textContent = rec.needAdvice || NEED_ADVICE[record.need] || NEED_ADVICE.concept;
  renderAreaBars($('finalAreaBars'), lr.areaScores);
  updatePracticeWait(record.grade);

  showPanel('result');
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
    characterId: currentCharacter().id,
    currentBookIds,
    currentBookId: currentBookIds[0] || '',
    need: need || 'concept',
    dailyMinutes: Number(state.dailyMinutes) || 30,
    levelResult,
    recommendation
  };
  saveRecordLocal(record);

  const hash = shareHashFor(record);
  window.history.replaceState({}, '', hash);
  renderFinalReport(record, window.location.href);
}

function openHistoryModal() {
  const modal = $('historyModal');
  const list = $('historyList');
  list.innerHTML = '<p class="muted">기록을 불러오는 중...</p>';
  modal.hidden = false;

  const items = loadSavedRecords();
  if (!items || items.length === 0) {
    list.innerHTML = '<p class="muted">아직 저장된 진단 기록이 없습니다.</p>';
    return;
  }

  list.innerHTML = '';
  for (const item of items) {
    const ch = state.characters.find((c) => c.id === item.characterId) || state.characters[0];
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
    row.innerHTML = `
      <div class="history-left">
        <img src="${ch.sprites.avatar}" alt="${ch.name}" />
        <div>
          <strong>${item.studentName} · 초등 ${item.grade}학년 (${score}/${total}점)</strong>
          <div class="history-meta">${bandLabel} · 추천: ${primaryBook}</div>
        </div>
      </div>
      <span class="history-meta">${dt}</span>
    `;
    row.addEventListener('click', () => {
      modal.hidden = true;
      const rec = findSavedRecord(item.id);
      if (!rec) {
        alert('저장된 진단 결과를 찾을 수 없습니다.');
        return;
      }
      window.history.replaceState({}, '', shareHashFor(rec));
      renderFinalReport(rec, window.location.href);
    });
    list.appendChild(row);
  }
}

/* 공유 링크(#r=...)로 열린 결과 렌더링 */
function loadSharedRecordFromHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#r=')) return false;
  try {
    const record = JSON.parse(b64urlDecode(hash.slice(3)));
    if (!record || !record.levelResult || !record.recommendation) return false;
    renderFinalReport(record, window.location.href);
    return true;
  } catch {
    return false;
  }
}

function bindEvents() {
  $('brandHome').addEventListener('click', () => {
    clearHashFromUrl();
    showPanel('intro');
  });

  for (const btn of $('gradeTabs').querySelectorAll('.grade-btn')) {
    btn.addEventListener('click', () => {
      state.grade = btn.dataset.grade;
      for (const b of $('gradeTabs').querySelectorAll('.grade-btn')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
  }

  $('btnStart').addEventListener('click', startLevelCheck);
  $('btnDunno').addEventListener('click', () => handleAnswer('dunno', null));
  $('btnNextQuestion').addEventListener('click', goNextQuestion);
  $('btnPrevQuestion').addEventListener('click', goPrevQuestion);
  $('btnToQuiz').addEventListener('click', () => showPanel('quiz'));
  $('btnBackToLevel').addEventListener('click', () => showPanel('levelresult'));
  $('btnRetryFromLevel').addEventListener('click', () => showPanel('intro'));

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

  $('btnCopyShare').addEventListener('click', async () => {
    const val = $('shareUrlInput').value;
    try {
      await navigator.clipboard.writeText(val);
      $('btnCopyShare').textContent = '복사됨!';
      setTimeout(() => { $('btnCopyShare').textContent = '링크 복사'; }, 1500);
    } catch {
      $('shareUrlInput').select();
    }
  });

  $('btnRestartAll').addEventListener('click', () => {
    clearHashFromUrl();
    showPanel('intro');
  });

  $('btnHistory').addEventListener('click', openHistoryModal);
  $('btnCloseHistory').addEventListener('click', () => { $('historyModal').hidden = true; });
  $('historyModal').addEventListener('click', (e) => {
    if (e.target === $('historyModal')) $('historyModal').hidden = true;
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
  state.characters = CHARACTERS;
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
  renderCharacterGrid();
  applyCharacterTheme(currentCharacter());

  // 공유 링크(#r=...)로 열렸으면 결과 화면을 바로 보여줌
  loadSharedRecordFromHash();
}

init();
