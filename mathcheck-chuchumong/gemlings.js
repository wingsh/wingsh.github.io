/* 젬링즈(Gemlings) — 캐릭터·이미지 매니페스트
 *
 * 12명 = 12달 탄생 수호석 라인업. 이름과 그림의 동물이 1:1로 맞습니다.
 *   1월 가넷 · 호랑링(호랑이)      = k12
 *   2월 자수정 · 냐옹링(고양이)    = k03
 *   3월 아쿠아마린 · 멍멍링(강아지) = k02
 *   4월 다이아몬드 · 양양링(양)     = k07
 *   5월 에메랄드 · 판다링(판다)     = k11
 *   6월 진주 · 사슴링(사슴)         = k08
 *   7월 루비 · 여우링(여우)         = k04
 *   8월 페리도트 · 다람링(다람쥐)   = k06
 *   9월 사파이어 · 햄찌링(햄스터)   = k10
 *  10월 핑크 투어말린 · 깡총링(토끼) = k01
 *  11월 토파즈 · 곰곰링(곰)         = k05
 *  12월 터키석 · 삐약링(병아리)     = k09
 *
 * 원본은 wingsh/chuchumong-assets 저장소의 츄츄몽 시트(12명, 2720×1530)입니다.
 * 시트에서 포즈를 잘라 이 폴더에 넣습니다(tools/extract_gemlings.py, tools/compose_gemlings.py).
 * 파일 이름(kNN)은 그림과 묶여 있으므로 바꾸지 않습니다. 이름·달·탄생석만 이 파일에서 고칩니다.
 *
 * 파일 이름 규칙
 *   kNN-base.webp   기본(인사)     문제 시작·쉬는 화면
 *   kNN-happy.webp  기쁨(정답)     정답·격려
 *   kNN-think.webp  생각(힌트)     문제를 푸는 동안
 *   kNN-cheer.webp  응원(안내)     모르겠어요·응원
 *   kNN-face.webp   얼굴(프로필)   상단 아이콘·작은 표시
 *
 * 단체·공용 그림
 *   grp-main.webp  12명 단체 (리포트 끝 공유 카드·og 원본)
 *   grp-hero.webp  같은 단체를 위아래 여백만 잘라낸 메인 히어로용 (1440×600)
 *   grp-cheer.webp 4명 응원 (중간 쉬기·진단 결과·최종 결과)
 *   badge-face.webp 깡총링 얼굴 (상단 브랜드 아이콘·5일 문제집 오늘/끝 화면)
 *   og-main.jpg    공유 미리보기 1200×630 (index.html <meta> 경로도 함께 바꿀 것)
 *
 * 새 디자인이 나오면 같은 파일 이름으로 덮어쓰면 코드는 고치지 않아도 됩니다.
 */
const GEMLING_ASSET_BASE = 'assets/gemlings/';

/* 화면 전체 강조색 — 젬링즈 보석 테마 (--accent, --tint) */
const GEMLING_THEME = { accent: '#7c5cd6', tint: '#f2eeff' };

const GEMLINGS = [
  {
    id: 'k12', name: '호랑링', month: 1, stone: '가넷', animal: '호랑이',
    role: '1월 · 가넷', accent: '#B3243F',
    poses: { base: 'k12-base.webp', happy: 'k12-happy.webp', think: 'k12-think.webp', cheer: 'k12-cheer.webp', face: 'k12-face.webp' },
    lines: {
      idle: '북을 울리며 시작!',
      think: '한 칸씩 쳐 가며 생각하자!',
      happy: '꽝! 정답이야!',
      encourage: '아쉬워! 다음 문제는 맞힐 수 있어!'
    }
  },
  {
    id: 'k03', name: '냐옹링', month: 2, stone: '자수정', animal: '고양이',
    role: '2월 · 자수정', accent: '#8A5BD6',
    poses: { base: 'k03-base.webp', happy: 'k03-happy.webp', think: 'k03-think.webp', cheer: 'k03-cheer.webp', face: 'k03-face.webp' },
    lines: {
      idle: '반가워! 같이 시작해 볼까?',
      think: '조건을 하나씩 짚어 보자!',
      happy: '반짝! 정답이야!',
      encourage: '아쉬워! 다음엔 맞힐 수 있어!'
    }
  },
  {
    id: 'k02', name: '멍멍링', month: 3, stone: '아쿠아마린', animal: '강아지',
    role: '3월 · 아쿠아마린', accent: '#35B3C8',
    poses: { base: 'k02-base.webp', happy: 'k02-happy.webp', think: 'k02-think.webp', cheer: 'k02-cheer.webp', face: 'k02-face.webp' },
    lines: {
      idle: '한 문제씩 가 보자!',
      think: '문제를 끝까지 읽어 보자!',
      happy: '좋았어! 그대로 가자!',
      encourage: '넘어져도 괜찮아, 계속 가자!'
    }
  },
  {
    id: 'k07', name: '양양링', month: 4, stone: '다이아몬드', animal: '양',
    role: '4월 · 다이아몬드', accent: '#86B7E8',
    poses: { base: 'k07-base.webp', happy: 'k07-happy.webp', think: 'k07-think.webp', cheer: 'k07-cheer.webp', face: 'k07-face.webp' },
    lines: {
      idle: '집중해서 가 보자!',
      think: '무엇을 구하는지 먼저 보자!',
      happy: '완벽해! 그 집중이야!',
      encourage: '실수도 연습이야, 힘내!'
    }
  },
  {
    id: 'k11', name: '판다링', month: 5, stone: '에메랄드', animal: '판다',
    role: '5월 · 에메랄드', accent: '#2E9E6B',
    poses: { base: 'k11-base.webp', happy: 'k11-happy.webp', think: 'k11-think.webp', cheer: 'k11-cheer.webp', face: 'k11-face.webp' },
    lines: {
      idle: '차 한 잔 하듯 여유롭게!',
      think: '한 줄씩 따라가 보자!',
      happy: '좋아, 정답이야!',
      encourage: '넘어지면 다시 일어나면 돼!'
    }
  },
  {
    id: 'k08', name: '사슴링', month: 6, stone: '진주', animal: '사슴',
    role: '6월 · 진주', accent: '#C9A3B4',
    poses: { base: 'k08-base.webp', happy: 'k08-happy.webp', think: 'k08-think.webp', cheer: 'k08-cheer.webp', face: 'k08-face.webp' },
    lines: {
      idle: '차분히 풀어 보자!',
      think: '어려운 문제일수록 천천히!',
      happy: '정확해! 대단한데?',
      encourage: '괜찮아, 다시 보면 돼!'
    }
  },
  {
    id: 'k04', name: '여우링', month: 7, stone: '루비', animal: '여우',
    role: '7월 · 루비', accent: '#D62B4A',
    poses: { base: 'k04-base.webp', happy: 'k04-happy.webp', think: 'k04-think.webp', cheer: 'k04-cheer.webp', face: 'k04-face.webp' },
    lines: {
      idle: '천천히, 정확하게!',
      think: '식을 세우기 전에 한 번 더 읽자!',
      happy: '깔끔해! 잘했어!',
      encourage: '괜찮아, 한 번 더 보면 보여!'
    }
  },
  {
    id: 'k06', name: '다람링', month: 8, stone: '페리도트', animal: '다람쥐',
    role: '8월 · 페리도트', accent: '#9BC02E',
    poses: { base: 'k06-base.webp', happy: 'k06-happy.webp', think: 'k06-think.webp', cheer: 'k06-cheer.webp', face: 'k06-face.webp' },
    lines: {
      idle: '도토리처럼 차곡차곡 모아 보자!',
      think: '식이 맞는지 한 번 더!',
      happy: '좋아! 아주 정확해!',
      encourage: '괜찮아, 다음 문제 가자!'
    }
  },
  {
    id: 'k10', name: '햄찌링', month: 9, stone: '사파이어', animal: '햄스터',
    role: '9월 · 사파이어', accent: '#2D5BC4',
    poses: { base: 'k10-base.webp', happy: 'k10-happy.webp', think: 'k10-think.webp', cheer: 'k10-cheer.webp', face: 'k10-face.webp' },
    lines: {
      idle: '편하게 풀어 보자!',
      think: '서두르지 않아도 돼!',
      happy: '멋져! 정말 잘했어!',
      encourage: '괜찮아, 마음 편히 다음 문제!'
    }
  },
  {
    id: 'k01', name: '깡총링', month: 10, stone: '핑크 투어말린', animal: '토끼',
    role: '10월 · 핑크 투어말린', accent: '#E0609C',
    poses: { base: 'k01-base.webp', happy: 'k01-happy.webp', think: 'k01-think.webp', cheer: 'k01-cheer.webp', face: 'k01-face.webp' },
    lines: {
      idle: '같이 풀어 보자!',
      think: '천천히 생각해도 괜찮아!',
      happy: '정확해! 멋졌어!',
      encourage: '괜찮아, 다음 문제로 가자!'
    }
  },
  {
    id: 'k05', name: '곰곰링', month: 11, stone: '토파즈', animal: '곰',
    role: '11월 · 토파즈', accent: '#D08A2E',
    poses: { base: 'k05-base.webp', happy: 'k05-happy.webp', think: 'k05-think.webp', cheer: 'k05-cheer.webp', face: 'k05-face.webp' },
    lines: {
      idle: '끝까지 가면 다 이겨!',
      think: '숫자부터 찾아볼까?',
      happy: '정답! 멋진 판단이야!',
      encourage: '모르면 넘어가도 돼!'
    }
  },
  {
    id: 'k09', name: '삐약링', month: 12, stone: '터키석', animal: '병아리',
    role: '12월 · 터키석', accent: '#2AA7A0',
    poses: { base: 'k09-base.webp', happy: 'k09-happy.webp', think: 'k09-think.webp', cheer: 'k09-cheer.webp', face: 'k09-face.webp' },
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
  hero: 'grp-hero.webp',
  banner: 'grp-main.webp',
  cheer: 'grp-cheer.webp',
  badge: 'badge-face.webp',
  flag: 'k02-face.webp',
  og: 'og-main.jpg'
};

/** 캐릭터 그림 경로 — pose 를 주지 않으면 기본(인사) 자세 */
function gemlingImg(gemling, pose) {
  const poses = (gemling && gemling.poses) || {};
  return GEMLING_ASSET_BASE + (poses[pose] || poses.base || '');
}

function gemlingsGroupImg(key) {
  return GEMLING_ASSET_BASE + (GEMLINGS_GROUP[key] || '');
}

/** 12친구 카드 라벨 — '1월 가넷 · 호랑링' */
function gemlingLabel(gemling) {
  return `${gemling.month}월 ${gemling.stone} · ${gemling.name}`;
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
