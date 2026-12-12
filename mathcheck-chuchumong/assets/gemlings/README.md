# 젬링즈(Gemlings) 이미지 — 츄츄몽 원본에서 잘라 씁니다

원본은 `wingsh/chuchumong-assets` 저장소의 츄츄몽 시트입니다.

| 원본 | 내용 |
| --- | --- |
| `1-chuchumong-guide.png` | 12명 전체 가이드 시트 (2336×1752) |
| `1-kangchongchu.png` ~ `12-horangchu.png` | 캐릭터별 표정 시트 (2720×1530, 포즈 5개 가로) |

표정 시트의 포즈 순서는 **기본 / 기쁨 / 생각 / 응원 / 얼굴(프로필)** 입니다.
시트에서 잘라 이 폴더에 넣는 스크립트는 `mathcheck-chuchumong/tools/extract_gemlings.py`,
단체·응원·배지·공유 미리보기를 만드는 스크립트는 `mathcheck-chuchumong/tools/compose_gemlings.py` 입니다.

```bash
git clone --depth 1 https://github.com/wingsh/chuchumong-assets.git /tmp/chuchumong-assets
python3 mathcheck-chuchumong/tools/extract_gemlings.py /tmp/chuchumong-assets mathcheck-chuchumong/assets/gemlings
python3 mathcheck-chuchumong/tools/compose_gemlings.py mathcheck-chuchumong/assets/gemlings mathcheck-chuchumong/assets/gemlings
```

## 파일 이름

| 파일 | 쓰이는 곳 |
| --- | --- |
| `k01`~`k12` `-base.webp` | 기본(인사) — 쉬는 화면, 5일 문제집 응원 줄 |
| `k01`~`k12` `-happy.webp` | 기쁨(정답) — 정답 격려, 문제집 끝 화면 |
| `k01`~`k12` `-think.webp` | 생각(힌트) — 문제를 푸는 동안 |
| `k01`~`k12` `-cheer.webp` | 응원(안내) — 모르겠어요·응원 |
| `k01`~`k12` `-face.webp` | 얼굴(프로필) — 12친구 소개, 갈래 카드, 상단 아이콘 |
| `grp-main.webp` | 12명 단체 — 메인 히어로·리포트 끝 공유 카드 (1440×780) |
| `grp-cheer.webp` | 4명 응원 — 중간 쉬기·진단 결과·최종 결과 (1200×360) |
| `badge-face.webp` / `.png` | 강총츄 얼굴 — 상단 브랜드 아이콘 |
| `og-main.jpg` | 공유 미리보기 og:image (1200×630) |

낱개 그림은 384×384 투명 WebP 입니다. 이름·역할·포즈 파일은 `gemlings.js`의
`GEMLINGS` 배열에서 바꿉니다(이름은 강총츄·명멍츄·나옹츄·여우츄·곰곰츄·다람츄·
양양츄·사슴츄·삐약츄·햄츄·판다츄·호랑츄).

## 7세 문제의 캐릭터

`worksheet/gen/svgkit.py`의 `gem()` 이 12명을 차례로 돌려 그립니다.
7세 진단(15문항)과 5일 문제집 k7 4세트에는 "젬링즈가 몇 마리일까요" 세기,
젬링즈와 사물 견주기, 젬링즈가 나오는 규칙 문제가 들어 있습니다.

## 이전 그림

AI로 만든 대체 그림(`2-g01.png`~`13-g12.png`, `14-group.png`, `15-cheer.png`,
`16-badge.png`, `17-flag.png`, `18-og-gemlings-main-trio.png`)과 SVG 플레이스홀더는
실제 츄츄몽 그림으로 바꾸면서 지웠습니다. 필요하면 git 기록에서 되살릴 수 있습니다.

```bash
git show bd63755:mathcheck-chuchumong/assets/gemlings/14-group.png > 14-group.png
```

`localStorage` 키(`chuchumong-mathcheck-results`, `chuchumong-practice-v1-*`)는
이미 진단을 본 사람의 '최근 기록'과 5일 문제집 별 기록을 잃지 않으려고 이름을 바꾸지
않았습니다. 화면에 보이지 않는 값입니다.
