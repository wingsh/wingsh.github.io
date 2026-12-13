/* 젬링즈(Gemlings) — 캐릭터·이미지 매니페스트
 *
 * 12명 = 12달 탄생 수호석 라인업. Joe님이 #1155에 준 공식 이름·종과 그림이 1:1로 맞습니다.
 *   1월 가넷 · 호랑링(백호)        = 13-g12.png
 *   2월 자수정 · 냐옹링(카라칼)    = 4-g03.png
 *   3월 아쿠아마린 · 멍멍링(허스키) = 3-g02.png
 *   4월 다이아몬드 · 양양링(발레 블랙노즈) = 8-g07.png
 *   5월 에메랄드 · 판다링(레서판다) = 12-g11.png
 *   6월 진주 · 사슴링(백사슴)      = 9-g08.png
 *   7월 루비 · 여우링(사막여우)    = 5-g04.png
 *   8월 페리도트 · 다람링(하늘다람쥐) = 7-g06.png
 *   9월 사파이어 · 햄찌링(친칠라)  = 11-g10.png
 *  10월 핑크 투어말린 · 깡총링(홀랜드 롭이어) = 2-g01.png
 *  11월 토파즈 · 곰곰링(반달가슴곰) = 6-g05.png
 *  12월 터키석 · 삐약링(흰올빼미) = 10-g09.png
 *
 * 그림은 assets/gemlings/ 의 젬링즈 공식 PNG 입니다 (2026-12-12 PR #1 'Deploy Gemlings artwork'로 올라온 원본).
 * 이름과 그림의 종이 어긋나면 이 파일에서 바꾸지 말고 Joe님께 확인합니다.
 *
 * 포즈 키(base·happy·think·cheer·face)는 화면 코드가 그대로 쓰는 이름이라 남겨 두었고,
 * 지금은 캐릭터마다 공식 그림이 한 장씩이라 다섯 키가 같은 PNG를 가리킵니다.
 * 새 포즈 그림이 오면 그 키만 새 파일 이름으로 바꾸면 코드는 고치지 않아도 됩니다.
 *
 * 단체·공용 그림
 *   14-group.png 12명 단체 (메인 히어로·공유 카드)
 *   15-cheer.png 4명 응원 (중간 쉬기·진단 결과·최종 결과)
 *   16-badge.png 깡총링 얼굴 (상단 브랜드 아이콘)
 *   17-flag.png  멍멍링 얼굴 (진단 결과 위치 막대 깃발)
 *   2-og-group-castle-rainbow.png 공유 미리보기 1200×630 (index.html <meta> 경로도 함께 바꿀 것)
 */
const GEMLING_ASSET_BASE = 'assets/gemlings/';

/* 화면 전체 강조색 — 젬링즈 보석 테마 (--accent, --tint) */
const GEMLING_THEME = { accent: '#7c5cd6', tint: '#f2eeff' };

const GEMLINGS = [
  {
    id: 'g12', name: '호랑링', month: 1, stone: '가넷', animal: '백호',
    role: '1월 · 가넷', accent: '#B3243F',
    poses: { base: '13-g12.png', happy: '13-g12.png', think: '13-g12.png', cheer: '13-g12.png', face: '13-g12.png' },
    lines: {
      idle: '북을 울리며 시작!',
      think: '한 칸씩 쳐 가며 생각하자!',
      happy: '꽝! 정답이야!',
      encourage: '아쉬워! 다음 문제는 맞힐 수 있어!'
    }
  },
  {
    id: 'g03', name: '냐옹링', month: 2, stone: '자수정', animal: '카라칼',
    role: '2월 · 자수정', accent: '#8A5BD6',
    poses: { base: '4-g03.png', happy: '4-g03.png', think: '4-g03.png', cheer: '4-g03.png', face: '4-g03.png' },
    lines: {
      idle: '반가워! 같이 시작해 볼까?',
      think: '조건을 하나씩 짚어 보자!',
      happy: '반짝! 정답이야!',
      encourage: '아쉬워! 다음엔 맞힐 수 있어!'
    }
  },
  {
    id: 'g02', name: '멍멍링', month: 3, stone: '아쿠아마린', animal: '허스키',
    role: '3월 · 아쿠아마린', accent: '#35B3C8',
    poses: { base: '3-g02.png', happy: '3-g02.png', think: '3-g02.png', cheer: '3-g02.png', face: '3-g02.png' },
    lines: {
      idle: '한 문제씩 가 보자!',
      think: '문제를 끝까지 읽어 보자!',
      happy: '좋았어! 그대로 가자!',
      encourage: '넘어져도 괜찮아, 계속 가자!'
    }
  },
  {
    id: 'g07', name: '양양링', month: 4, stone: '다이아몬드', animal: '발레 블랙노즈',
    role: '4월 · 다이아몬드', accent: '#86B7E8',
    poses: { base: '8-g07.png', happy: '8-g07.png', think: '8-g07.png', cheer: '8-g07.png', face: '8-g07.png' },
    lines: {
      idle: '집중해서 가 보자!',
      think: '무엇을 구하는지 먼저 보자!',
      happy: '완벽해! 그 집중이야!',
      encourage: '실수도 연습이야, 힘내!'
    }
  },
  {
    id: 'g11', name: '판다링', month: 5, stone: '에메랄드', animal: '레서판다',
    role: '5월 · 에메랄드', accent: '#2E9E6B',
    poses: { base: '12-g11.png', happy: '12-g11.png', think: '12-g11.png', cheer: '12-g11.png', face: '12-g11.png' },
    lines: {
      idle: '차 한 잔 하듯 여유롭게!',
      think: '한 줄씩 따라가 보자!',
      happy: '좋아, 정답이야!',
      encourage: '넘어지면 다시 일어나면 돼!'
    }
  },
  {
    id: 'g08', name: '사슴링', month: 6, stone: '진주', animal: '백사슴',
    role: '6월 · 진주', accent: '#C9A3B4',
    poses: { base: '9-g08.png', happy: '9-g08.png', think: '9-g08.png', cheer: '9-g08.png', face: '9-g08.png' },
    lines: {
      idle: '차분히 풀어 보자!',
      think: '어려운 문제일수록 천천히!',
      happy: '정확해! 대단한데?',
      encourage: '괜찮아, 다시 보면 돼!'
    }
  },
  {
    id: 'g04', name: '여우링', month: 7, stone: '루비', animal: '사막여우',
    role: '7월 · 루비', accent: '#D62B4A',
    poses: { base: '5-g04.png', happy: '5-g04.png', think: '5-g04.png', cheer: '5-g04.png', face: '5-g04.png' },
    lines: {
      idle: '천천히, 정확하게!',
      think: '식을 세우기 전에 한 번 더 읽자!',
      happy: '깔끔해! 잘했어!',
      encourage: '괜찮아, 한 번 더 보면 보여!'
    }
  },
  {
    id: 'g06', name: '다람링', month: 8, stone: '페리도트', animal: '하늘다람쥐',
    role: '8월 · 페리도트', accent: '#9BC02E',
    poses: { base: '7-g06.png', happy: '7-g06.png', think: '7-g06.png', cheer: '7-g06.png', face: '7-g06.png' },
    lines: {
      idle: '도토리처럼 차곡차곡 모아 보자!',
      think: '식이 맞는지 한 번 더!',
      happy: '좋아! 아주 정확해!',
      encourage: '괜찮아, 다음 문제 가자!'
    }
  },
  {
    id: 'g10', name: '햄찌링', month: 9, stone: '사파이어', animal: '친칠라',
    role: '9월 · 사파이어', accent: '#2D5BC4',
    poses: { base: '11-g10.png', happy: '11-g10.png', think: '11-g10.png', cheer: '11-g10.png', face: '11-g10.png' },
    lines: {
      idle: '편하게 풀어 보자!',
      think: '서두르지 않아도 돼!',
      happy: '멋져! 정말 잘했어!',
      encourage: '괜찮아, 마음 편히 다음 문제!'
    }
  },
  {
    id: 'g01', name: '깡총링', month: 10, stone: '핑크 투어말린', animal: '홀랜드 롭이어',
    role: '10월 · 핑크 투어말린', accent: '#E0609C',
    poses: { base: '2-g01.png', happy: '2-g01.png', think: '2-g01.png', cheer: '2-g01.png', face: '2-g01.png' },
    lines: {
      idle: '같이 풀어 보자!',
      think: '천천히 생각해도 괜찮아!',
      happy: '정확해! 멋졌어!',
      encourage: '괜찮아, 다음 문제로 가자!'
    }
  },
  {
    id: 'g05', name: '곰곰링', month: 11, stone: '토파즈', animal: '반달가슴곰',
    role: '11월 · 토파즈', accent: '#D08A2E',
    poses: { base: '6-g05.png', happy: '6-g05.png', think: '6-g05.png', cheer: '6-g05.png', face: '6-g05.png' },
    lines: {
      idle: '끝까지 가면 다 이겨!',
      think: '숫자부터 찾아볼까?',
      happy: '정답! 멋진 판단이야!',
      encourage: '모르면 넘어가도 돼!'
    }
  },
  {
    id: 'g09', name: '삐약링', month: 12, stone: '터키석', animal: '흰올빼미',
    role: '12월 · 터키석', accent: '#2AA7A0',
    poses: { base: '10-g09.png', happy: '10-g09.png', think: '10-g09.png', cheer: '10-g09.png', face: '10-g09.png' },
    lines: {
      idle: '같이 있으니까 든든하지?',
      think: '생각이 길어져도 괜찮아!',
      happy: '최고야! 잘 풀었어!',
      encourage: '넘어가도 괜찮아, 다음에 보자!'
    }
  }
];

/* 단체 그림·공용 그림 — 새 디자인 파일명으로 바꾸면 화면 전체에 반영된다 */
const GEMLINGS_GROUP = {
  hero: '1-group-castle-rainbow.png',
  banner: '14-group.png',
  cheer: '15-cheer.png',
  badge: '16-badge.png',
  flag: '17-flag.png',
  og: '2-og-group-castle-rainbow.png'
};

/** 캐릭터 그림 경로 — pose 를 주지 않으면 기본(인사) 자세 */
function gemlingImg(gemling, pose) {
  const poses = (gemling && gemling.poses) || {};
  return GEMLING_ASSET_BASE + (poses[pose] || poses.base || '');
}

function gemlingsGroupImg(key) {
  return GEMLING_ASSET_BASE + (GEMLINGS_GROUP[key] || '');
}

/** 12친구 카드 라벨 — '1월 가넷' (소개 화면에는 ~링 이름을 쓰지 않는다) */
function gemlingLabel(gemling) {
  return `${gemling.month}월 ${gemling.stone}`;
}

/** 응원 바에 돌아가며 세울 캐릭터 (인덱스가 커져도 안전하게 순환) */
function gemlingAt(index) {
  const n = GEMLINGS.length;
  return GEMLINGS[((index % n) + n) % n];
}

/** 여러 캐릭터가 번갈아 쓰는 응원 대사 — 캐릭터별 대사와 섞어 쓴다 */
const GEMLING_CHEERS = {
  idle: ['같이 풀어 보자!', '준비됐지? 시작!', '한 문제씩 가자!'],
  think: ['천천히 생각해도 괜찮아!', '무엇을 구하는지 먼저 보자!', '끝까지 읽어 보자!'],
  praise: ['잘했어! 다음 문제로 가자!', '좋아, 그대로 가자!', '정확해! 멋졌어!'],
  dunno: ['괜찮아요, 다음 문제로 가요!', '모르면 넘어가도 돼!'],
  break: ['절반 넘게 왔어! 물 한 모금 마시고 이어가자!', '여기까지 잘 왔어! 조금만 더!'],
  result: ['끝까지 해냈어! 결과를 같이 보자!', '완주했어! 네 자리를 찾았어!'],
  final: ['딱 맞는 책을 찾았어!', '이 책으로 5일만 풀어 보자!']
};

/** 응원 대사 하나 고르기 (캐릭터 대사 + 공용 대사) */
function gemlingCheer(kind, gemling) {
  const pool = GEMLING_CHEERS[kind] || [];
  if (kind === 'dunno') return pool[Math.floor(Math.random() * pool.length)] || '';
  if (gemling && gemling.lines && gemling.lines[kind === 'praise' ? 'happy' : kind]) {
    return gemling.lines[kind === 'praise' ? 'happy' : kind];
  }
  return pool[Math.floor(Math.random() * pool.length)] || '';
}
