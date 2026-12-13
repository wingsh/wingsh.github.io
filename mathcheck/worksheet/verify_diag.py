#!/usr/bin/env python3
"""진단 문항 전수 검산 (7세 15 + 초1~2 48 + 초3~6 120 = 183문항).

    python3 worksheet/verify_diag.py

검사 항목
 1) 구조: id·영역·난이도·보기 4개·보기 중복 없음·정답 인덱스 유효·오답 이유 3개
 2) bands: 0~총문항을 빈 구간·겹침 없이 4단계로 덮는지, 단계 라벨 존재
 3) 영역 문항 수(학년별 목표)와 난이도(하·중·상) 분포
 4) 계산: '식은 얼마일까요' 문제는 식을 직접 계산해 정답과 비교, 풀이(exp) 속 등식도 계산
 5) 숫자 뒤 조사(과/와·을/를·은/는) 표기
 6) 학년별 금지 개념(초1 곱셈·나눗셈 금지 등)과 수의 크기
 7) 그림: SVG 문법(XML 파싱) 통과, 학년별 그림 문항 비율(7세 12개 이상, 초등 35% 이상)
 8) 문항·보기 중복 없음, 정답 위치가 한쪽에 몰리지 않는지
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

from build_days import eq_problems, josa_problems, eval_expr  # noqa: E402

FORBIDDEN = {
    "1": ["×", "÷", "곱셈", "나눗셈", "나누기", "분수", "소수", "몫", "나머지", "구구"],
    # 초2: 나눗셈·분수·소수는 초3 과정이라 넣지 않는다
    "2": ["÷", "나눗셈", "나누기", "분수", "소수", "몫", "나머지"],
    "3": [],
    "4": ["약분", "통분", "최대공약수", "최소공배수", "비율", "비례", "백분율", "원주", "원의 넓이",
          "각기둥", "각뿔", "원기둥", "원뿔", "음수", "방정식", "피타고라스"],
    "5": ["원의 넓이", "원주", "비례식", "비율", "백분율", "음수", "방정식", "피타고라스"],
    "6": ["음수", "방정식", "피타고라스", "문자식", "제곱근"],
}
LIMIT = {"1": 100, "2": 10000, "3": 10000, "4": 10 ** 13, "5": 10 ** 9, "6": 10 ** 9}
AREA_COUNT = {
    "k7": {"count": 3, "compare": 3, "shape": 3, "order": 3, "pattern": 3},
    "1": {"calc": 6, "concept": 6, "literacy": 6, "thinking": 6},
    "2": {"calc": 6, "concept": 6, "literacy": 6, "thinking": 6},
    "3": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "4": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "5": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "6": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
}
EXPECT_TOTAL = {"k7": 15, "1": 24, "2": 24, "3": 30, "4": 30, "5": 30, "6": 30}
EXPR_Q = re.compile(r"^\s*([\d\s\+\-×÷]+)\s*(?:은|는)\s*얼마일까요")
NUM = re.compile(r"-?\d+(?:\.\d+)?")


def correct_text(q):
    return str(q["choices"][q["answer"]])


def num_of(s):
    m = NUM.search(str(s))
    if not m:
        return None
    v = float(m.group())
    return int(v) if v == int(v) else v


def main():
    data = json.loads((ROOT / "books.json").read_text(encoding="utf-8"))
    errs, warns = [], []
    seen_prompts = {}
    total = 0
    for g, want_total in EXPECT_TOTAL.items():
        check = data["level_check"].get(g)
        if not check:
            errs.append(f"{g}: level_check 없음")
            continue
        qs = check["questions"]
        total += len(qs)
        if len(qs) != want_total:
            errs.append(f"{g}: 문항 {len(qs)}개 (목표 {want_total})")
        # bands
        bands = check.get("bands") or []
        if len(bands) != 4:
            errs.append(f"{g}: bands {len(bands)}개")
        else:
            if bands[0]["min"] != 0 or bands[-1]["max"] != len(qs):
                errs.append(f"{g}: bands 범위 {bands[0]['min']}~{bands[-1]['max']} (문항 {len(qs)})")
            for a, b in zip(bands, bands[1:]):
                if a["max"] + 1 != b["min"]:
                    errs.append(f"{g}: bands 빈 구간/겹침 {a['max']}→{b['min']}")
            for b in bands:
                if not b.get("label") or not b.get("summary"):
                    errs.append(f"{g}: band {b['band']} 라벨/요약 없음")
        # areas
        counts = {}
        levels = {}
        for q in qs:
            counts[q["area"]] = counts.get(q["area"], 0) + 1
            levels[q["level"]] = levels.get(q["level"], 0) + 1
        if counts != AREA_COUNT[g]:
            errs.append(f"{g}: 영역 분포 {counts} (목표 {AREA_COUNT[g]})")
        if set(levels) - {"low", "mid", "high"}:
            errs.append(f"{g}: 알 수 없는 난이도 {levels}")
        area_keys = {a["key"] for a in check.get("areas", [])}
        if area_keys != set(counts):
            errs.append(f"{g}: areas 선언 {area_keys} ≠ 실제 {set(counts)}")
        for q in qs:
            qid = q["id"]
            if not qid.startswith(("k7_", f"g{g}_")):
                errs.append(f"{qid}: id 접두어가 학년과 다름")
            ch = q["choices"]
            if len(ch) != 4:
                errs.append(f"{qid}: 보기 {len(ch)}개")
            if len({str(c) for c in ch}) != len(ch):
                errs.append(f"{qid}: 보기 중복 {ch}")
            if not isinstance(q["answer"], int) or not (0 <= q["answer"] < len(ch)):
                errs.append(f"{qid}: 정답 인덱스 {q['answer']}")
            traps = q.get("trap") or []
            if len(traps) != len(ch):
                errs.append(f"{qid}: trap 길이 {len(traps)} ≠ 보기 {len(ch)}")
            elif traps[q["answer"]]:
                errs.append(f"{qid}: 정답 칸에 오답 이유가 있음")
            if not q.get("type"):
                errs.append(f"{qid}: 유형 이름 없음")
            if not q.get("exp"):
                warns.append(f"{qid}: 풀이 없음")
            # 본문·보기·풀이 텍스트 검사
            texts = [q["prompt"], q["exp"]] + [str(c) for c in ch]
            for t in texts:
                for p in josa_problems(str(t)):
                    errs.append(f"{qid}: 조사 {p} — {t}")
            for bad in FORBIDDEN.get(g, []):
                if bad in q["prompt"] or bad in q["exp"]:
                    errs.append(f"{qid}: 금지 개념 '{bad}' — {q['prompt'][:40]}")
            if g in LIMIT:
                for m in re.finditer(r"\d+", q["prompt"] + " " + q["exp"]):
                    v = int(m.group())
                    if v > LIMIT[g] and v not in (60, 100, 180, 360, 1000):
                        errs.append(f"{qid}: 수 {v}가 기준 {LIMIT[g]} 초과")
            # 계산 검산: '식은 얼마일까요' 형태는 직접 계산
            m = EXPR_Q.match(q["prompt"].replace(" ", ""))
            if m:
                expr = m.group(1)
                try:
                    val = eval_expr(expr.replace("×", "*").replace("÷", "/"))
                except Exception as e:  # noqa: BLE001
                    errs.append(f"{qid}: 식 해석 실패 {expr} ({e})")
                else:
                    stated = num_of(correct_text(q))
                    if stated is None or abs(float(stated) - val) > 1e-6:
                        errs.append(f"{qid}: {expr} = {val} 인데 정답 '{correct_text(q)}'")
            for p in eq_problems(q["exp"].replace(",", "")):
                errs.append(f"{qid}: 풀이 속 {p}")
            # 그림
            vis = q.get("visual") or ""
            if vis:
                try:
                    ET.fromstring(vis)
                except Exception as e:  # noqa: BLE001
                    errs.append(f"{qid}: 그림 SVG 오류 {e}")
            # 중복
            if q["prompt"] in seen_prompts:
                errs.append(f"{qid}: 문제 중복 ({seen_prompts[q['prompt']]})")
            seen_prompts[q["prompt"]] = qid
        withvis = sum(1 for q in qs if q.get("visual"))
        if g == "k7":
            if withvis < 12:
                errs.append(f"k7: 그림 문항 {withvis}개 (12개 이상 필요)")
            for q in qs:
                if len(q["prompt"]) > 32:
                    warns.append(f"{q['id']}: 7세 문장이 김({len(q['prompt'])}자) — {q['prompt']}")
        else:
            ratio = withvis / len(qs)
            if ratio < 0.35:
                errs.append(f"{g}: 그림 문항 {withvis}/{len(qs)} = {ratio:.0%} (35% 이상 필요)")
        # 정답 위치 분포
        dist = [0, 0, 0, 0]
        for q in qs:
            dist[q["answer"]] += 1
        if max(dist) > len(qs) * 0.45:
            warns.append(f"{g}: 정답 위치 분포가 치우침 {dist}")
        print(f"{g}: {len(qs)}문항 · 그림 {withvis}개 · 영역 {counts} · 난이도 {levels} · 정답위치 {dist}")

    print(f"\n전체 {total}문항 / 목표 183문항")
    if warns:
        print(f"참고 {len(warns)}건")
        for w in warns[:20]:
            print("  ·", w)
    if errs:
        print(f"\n❌ 오류 {len(errs)}건")
        for e in errs[:200]:
            print("  -", e)
        return 1
    print("✅ 진단 183문항 검산 통과: 구조·bands·영역·계산·조사·금지개념·SVG·중복 위반 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
