/* 젬링즈(Gemlings) — 캐릭터·이미지 매니페스트
 *
 * 새 젬링즈 디자인이 나오면 이 파일의 경로만 바꾸면 됩니다(코드 수정 없이 반영).
 *   1) 개별 캐릭터 : assets/gemlings/ 폴더에 파일을 넣고 아래 GEMLINGS[].img 를 그 파일명으로.
 *      - 같은 파일명(g01.svg ... g12.svg)으로 덮어쓰면 이 파일도 고칠 필요가 없습니다.
 *   2) 단체 배너   : GEMLINGS_GROUP.banner  (index.html 히어로 오른쪽 큰 그림)
 *   3) 응원 그림   : GEMLINGS_GROUP.cheer    (중간 쉬기·진단 결과·최종 결과)
 *   4) 로고 배지   : GEMLINGS_GROUP.badge    (상단 브랜드 아이콘)
 *   5) 깃발        : GEMLINGS_GROUP.flag     (진단 결과 위치 막대 위 깃발)
 *   6) 공유 미리보기: GEMLINGS_GROUP.og      (og:image — index.html <meta> 경로도 함께 바꿀 것)
 *
 * 임시 그림은 assets/gemlings/make_placeholders.py 가 만든 보석 테마 플레이스홀더입니다.
 * 이름·색(accent)은 임시값이니 실제 설정이 나오면 GEMLINGS 배열에서 바꾸면 됩니다.
 */
const GEMLING_ASSET_BASE = 'assets/gemlings/';

/* 화면 전체 강조색 — 젬링즈 보석 테마 (--accent, --tint) */
const GEMLING_THEME = { accent: '#7c5cd6', tint: '#f2eeff' };

const GEMLINGS = [
  {
    id: 'g01', name: '루비', accent: '#E0435F', img: '2-g01.png',
    lines: {
      idle: '같이 풀어 보자!',
      think: '천천히 생각해도 괜찮아!',
      happy: '정확해! 멋졌어!',
      encourage: '괜찮아, 다음 문제로 가자!'
    }
  },
  {
    id: 'g02', name: '카넬리안', accent: '#F0714E', img: '3-g02.png',
    lines: {
      idle: '한 문제씩 가 보자!',
      think: '문제를 끝까지 읽어 보자!',
      happy: '좋았어! 그대로 가자!',
      encourage: '넘어져도 괜찮아, 계속 가자!'
    }
  },
  {
    id: 'g03', name: '토파즈', accent: '#E5A61C', img: '4-g03.png',
    lines: {
      idle: '반가워! 같이 시작해 볼까?',
      think: '조건을 하나씩 짚어 보자!',
      happy: '반짝! 정답이야!',
      encourage: '아쉬워! 다음엔 맞힐 수 있어!'
    }
  },
  {
    id: 'g04', name: '페리도트', accent: '#77B02E', img: '5-g04.png',
    lines: {
      idle: '천천히, 정확하게!',
      think: '식을 세우기 전에 한 번 더 읽자!',
      happy: '깔끔해! 잘했어!',
      encourage: '괜찮아, 한 번 더 보면 보여!'
    }
  },
  {
    id: 'g05', name: '에메랄드', accent: '#2E9E6B', img: '6-g05.png',
    lines: {
      idle: '끝까지 가면 다 이겨!',
      think: '숫자부터 찾아볼까?',
      happy: '정답! 멋진 판단이야!',
      encourage: '모르면 넘어가도 돼!'
    }
  },
  {
    id: 'g06', name: '아쿠아마린', accent: '#2FA8B8', img: '7-g06.png',
    lines: {
      idle: '물처럼 차분하게 풀어 보자!',
      think: '식이 맞는지 한 번 더!',
      happy: '좋아! 아주 정확해!',
      encourage: '괜찮아, 다음 문제 가자!'
    }
  },
  {
    id: 'g07', name: '사파이어', accent: '#3E6FD9', img: '8-g07.png',
    lines: {
      idle: '집중해서 가 보자!',
      think: '무엇을 구하는지 먼저 보자!',
      happy: '완벽해! 그 집중이야!',
      encourage: '실수도 연습이야, 힘내!'
    }
  },
  {
    id: 'g08', name: '라피스', accent: '#4B4FC0', img: '9-g08.png',
    lines: {
      idle: '차분히 풀어 보자!',
      think: '어려운 문제일수록 천천히!',
      happy: '정확해! 대단한데?',
      encourage: '괜찮아, 다시 보면 돼!'
    }
  },
  {
    id: 'g09', name: '아메지스트', accent: '#8B5CD6', img: '10-g09.png',
    lines: {
      idle: '같이 있으니까 든든하지?',
      think: '생각이 길어져도 괜찮아!',
      happy: '최고야! 잘 풀었어!',
      encourage: '넘어가도 괜찮아, 다음에 보자!'
    }
  },
  {
    id: 'g10', name: '로즈쿼츠', accent: '#DE7BA6', img: '11-g10.png',
    lines: {
      idle: '편하게 풀어 보자!',
      think: '서두르지 않아도 돼!',
      happy: '멋져! 정말 잘했어!',
      encourage: '괜찮아, 마음 편히 다음 문제!'
    }
  },
  {
    id: 'g11', name: '오닉스', accent: '#5C5670', img: '12-g11.png',
    lines: {
      idle: '집중 모드 시작!',
      think: '한 줄씩 따라가 보자!',
      happy: '좋아, 정답이야!',
      encourage: '넘어지면 다시 일어나면 돼!'
    }
  },
  {
    id: 'g12', name: '오팔', accent: '#B98BC9', img: '13-g12.png',
    lines: {
      idle: '반짝이는 답을 찾아보자!',
      think: '힌트가 숨어 있을지도!',
      happy: '반짝! 맞았어!',
      encourage: '아쉬워! 다음 문제는 맞힐 수 있어!'
    }
  }
];

/* 단체 그림·공용 그림 — 새 디자인 파일명으로 바꾸면 화면 전체에 반영된다 */
const GEMLINGS_GROUP = {
  banner: '14-group.png',
  cheer: '15-cheer.png',
  badge: '16-badge.png',
  flag: '17-flag.png',
  og: '18-og-gemlings-main-trio.png'
};

function gemlingImg(gemling) {
  return GEMLING_ASSET_BASE + gemling.img;
}

function gemlingsGroupImg(key) {
  return GEMLING_ASSET_BASE + (GEMLINGS_GROUP[key] || '');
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
