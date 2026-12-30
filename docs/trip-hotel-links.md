# 트립닷컴 호텔 검색 링크 (투어체크 · 네코체크)

## 링크 형식

```
https://kr.trip.com/hotels/list?city=<도시ID>&display=<도시명>&optionId=<도시ID>&optionType=City
  &optionName=<도시명>&Allianceid=11658718&SID=338011997&trip_sub1=<라벨>
```

- `Allianceid`/`SID`는 트립닷컴 제휴 계정 값입니다. 링크 빌더가 만든 짧은 링크(`www.trip.com/t/...`)도 같은 값으로 이동합니다.
- `trip_sub1`은 위치별 클릭을 나눠 보기 위한 라벨입니다. 네코체크는 기존 `neko` 라벨을 유지하고 도시는 `trip_sub2`로 나눕니다.
- 도시 ID(2026-12-30 기준 kr.trip.com 호텔 목록에서 확인): 도쿄 228, 오사카 219, 교토 734, 후쿠오카 248.

## 붙어 있는 위치

- **투어체크** (`tourcheck/index.html`)
  - `#stayAffiliate`: 여행 설정의 숙소 칸 아래 작은 링크. 데스크톱에서만 보입니다(모바일은 설정이 시트로 바뀜). 숙소를 하나라도 고르면 숨깁니다.
  - `#stayCard`: 일정 아래 숙소 카드(교통패스 카드와 같은 구조, 배경만 다름). 도시를 바꾸면 제목·버튼 문구·링크가 같이 바뀝니다.
  - 라벨: `tour-tokyo`, `tour-osaka`, `tour-fukuoka`.
- **네코체크** (`nekocheck/index.html`)
  - `#stayBooking`: 결과 카드 안, 오사카 주유패스 제휴 패널 아래. 네 도시 모두 표시합니다.
  - 라벨: `trip_sub1=neko`, `trip_sub2=tokyo|osaka|kyoto|fukuoka`.

두 파일 모두 `TRIP_HOTEL` 표 하나로 도시·ID·라벨을 관리합니다. 도시를 추가하거나 라벨을 바꿀 때는 그 표만 고치면 됩니다.

## 끄기

- 투어체크: `TRIP_HOTEL`에서 해당 도시를 빼면 카드와 칸 링크가 그 도시에서 숨습니다. 전체를 끄려면 표를 비웁니다.
- 네코체크: 같은 방식으로 `TRIP_HOTEL`을 비우면 `#stayBooking`이 숨습니다.
- 제휴 표시 문구(`제휴 링크로 예약하면 수수료를 받을 수 있어요`)는 링크와 함께 있어야 합니다. 링크를 되살릴 때 문구도 같이 두세요.

## 검증

1. `node --test tests/tourcheck-osaka-affiliate.cjs` — 도시별 `city`/`Allianceid`/`SID`/`trip_sub1`과 표시 조건(숙소 지정 시 숨김)을 확인합니다.
2. `node --test tests/nekocheck.test.mjs` — 결과 카드 패널의 도시별 링크와 라벨을 확인합니다.
3. 두 테스트 모두 링크를 실제로 누르지 않고 DOM의 `href`만 봅니다. 집계를 오염시키지 않기 위해서입니다.
4. 2026-12-30 확인 범위: 링크를 열면 각 도시 호텔 목록이 뜨고 `Allianceid`/`SID`/`trip_sub` 값이 페이지에 유지됩니다. 클릭이 대시보드에 잡히는지는 트립닷컴 제휴 대시보드에서 라벨별로 확인해야 합니다.
