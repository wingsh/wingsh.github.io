# 젬링즈(Gemlings) 이미지 넣는 곳

새 젬링즈 디자인이 나오면 **이 폴더에 파일만 넣으면** 화면에 반영됩니다.

## 1. 파일 이름만 맞춰 덮어쓰기 (코드 수정 없음)

| 파일 | 쓰이는 곳 | 비고 |
| --- | --- | --- |
| `g01.svg` ~ `g12.svg` | 문제 풀이 한 마리씩(문제마다 다른 친구), 5일 문제집 응원 줄 | 캐릭터 한 마리 그림 |
| `2-g01.png` ~ `13-g12.png` | 실제 젬링즈 12명 낱개 그림(384×384 투명 PNG) — `gemlings.js`가 이 파일을 쓴다 | |
| `group.svg` | (예비) 단체 그림 SVG | 지금 화면은 `14-group.png`를 쓴다 |
| `14-group.png` | 메인 히어로·리포트 끝 공유 카드 | 12마리 단체 1440×756 |
| `18-og-gemlings-main-trio.png` | 공유 미리보기 og:image | 1200×630 |
| `cheer.svg` | 중간 쉬기 · 진단 결과 · 최종 결과의 응원 그림 | 4마리 가로형 |
| `badge.svg` | 상단 브랜드 아이콘, 5일 문제집 오늘/끝 화면 | 작은 정사각(96×96) |
| `flag.svg` | 진단 결과 '지금 위치' 막대 위 깃발 | 46px 원 안에 들어감 |
| `og-gemlings-group.png` | 공유 미리보기(og:image), 리포트 끝 공유 카드 | **1200×630 PNG** |

- 파일 이름을 그대로 쓰면 `gemlings.js`도, `index.html`도 고칠 필요가 없습니다.
- 확장자를 바꾸려면(예: `g01.png`) `gemlings.js`의 `GEMLINGS[].img`와 `GEMLINGS_GROUP` 값만 바꾸면 됩니다.
- 캐릭터 이름·강조색은 `gemlings.js`의 `GEMLINGS` 배열에서 바꿉니다(지금 이름은 보석 이름을 쓴 임시값).

## 2. 공유 미리보기(og:image)는 PNG로

카카오톡·페이스북 등은 og:image로 svg를 쓰지 못합니다. 그래서 `og-gemlings-group.svg`를
1200×630으로 캡처해 `og-gemlings-group.png`로 저장해 둡니다.

```
python3 assets/gemlings/make_og.py     # playwright(chromium) 필요
```

## 3. 플레이스홀더 다시 만들기

지금 들어 있는 보석 그림은 임시 플레이스홀더입니다.

```
python3 assets/gemlings/make_placeholders.py
```

## 4. 예전 츄츄몽 그림

`characters.js`(5MB base64 스프라이트)와 `assets/chuchumong-group.png`,
`assets/og-chuchumong-group.png`, `worksheet/img/chu_*.png`는 젬링즈 전환과 함께
저장소에서 지웠습니다. 필요하면 git 기록에서 되살릴 수 있습니다.

```
git show 241c0e5:mathcheck-chuchumong/characters.js > characters.js
git show 241c0e5:mathcheck-chuchumong/assets/og-chuchumong-group.png > og-chuchumong-group.png
```

## 5. 저장 키는 그대로 둡니다

`localStorage` 키(`chuchumong-mathcheck-results`, `chuchumong-practice-v1-*`)는
이미 진단을 본 사람의 '최근 기록'과 5일 문제집 별 기록을 잃지 않으려고 이름을 바꾸지
않았습니다. 화면에 보이지 않는 값입니다.
