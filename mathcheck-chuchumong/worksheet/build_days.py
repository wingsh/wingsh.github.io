#!/usr/bin/env python3
"""mathcheck-chuchumong 초1·1단계 100문항 빌더 + 검산.

입력: worksheet/days_src.json  (문항 원본 — 정답은 '보기 글자'로 적는다)
출력: worksheet/days.js        (보기 순서를 문항별로 고정 셔플하고 정답 인덱스를 붙인 실행 파일)

검산 항목
  1) Day 1~5 각 20문항 = 100문항, id/문제 중복 없음
  2) 하루 구성: 연산 6 / 개념 5 / 문해 5 / 사고력 4
  3) 보기 4개 · 보기끼리 중복 없음 · 정답이 보기에 포함 · 정답 인덱스 0~3 유효
  4) check 수식이 있으면 계산 결과가 적힌 정답과 같은지
  5) 받아올림/받아내림(1학년 1학기 범위 밖) 없음, 수 범위 100 이하
  6) 금지 개념(곱셈·나눗셈·구구단) 문자열 없음
  7) 숫자 뒤 조사 '과/와' 표기 (2·4·5·9 → 와, 0·1·3·6·7·8 → 과)
"""
import json
import random
import re
import sys
from hashlib import md5
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "days_src.json"
OUT = HERE / "days.js"

AREA_TARGET = {"calc": 6, "concept": 5, "literacy": 5, "thinking": 4}
AREA_LABEL = {"calc": "연산", "concept": "개념", "literacy": "문해", "thinking": "사고력"}
FORBIDDEN = ["×", "÷", "*", "/", "구구", "곱셈", "나눗셈", "나누기"]
NUM_RE = re.compile(r"-?\d+")
JOSA_RE = re.compile(r"(?<![/\d.])(\d+)\s*([과와])")
JOSA_GA = {0, 1, 3, 6, 7, 8}  # 영·일·삼·육·칠·팔·십 → 과, 나머지(이·사·오·구) → 와


def josa_problems(text):
    """숫자 뒤 '과/와'가 끝자리 받침에 맞는지 본다. (분수 '1/2과'는 건너뛴다)"""
    problems = []
    for m in JOSA_RE.finditer(text):
        num, josa = m.group(1), m.group(2)
        want = "과" if int(num[-1]) in JOSA_GA else "와"
        if josa != want:
            problems.append(f"'{num}{josa}' → '{num}{want}'")
    return problems


def num_of(text):
    m = NUM_RE.search(text)
    return int(m.group()) if m else None


def eval_expr(expr):
    if not re.fullmatch(r"[\d\s+\-]+", expr):
        raise ValueError(f"수식에 쓸 수 없는 글자: {expr}")
    return eval(expr, {"__builtins__": {}}, {})  # 숫자와 +,- 만 허용


def carry_problems(expr):
    """1학년 1학기 범위(받아올림·받아내림 없음, 100 이하)를 벗어나는지 확인."""
    problems = []
    total = eval_expr(expr)
    if total < 0 or total > 100:
        problems.append(f"결과 {total} 가 0~100 범위 밖")
    if "+" in expr:
        parts = [int(p) for p in expr.split("+")]
        for p in parts:
            if p > 100:
                problems.append(f"수 {p} 가 100 초과")
        if sum(parts) != total:  # 방어
            problems.append("합 계산 불일치")
        if all(p < 10 for p in parts):
            if total > 9:
                problems.append(f"한 자리 덧셈 결과 {total} (받아올림)")
        else:
            # 두 자리 이상이 섞인 덧셈: 일의 자리·십의 자리 모두 올림 없어야 함
            ones = sum(p % 10 for p in parts if p >= 10)
            small = sum(p for p in parts if p < 10)
            if ones + small >= 10 and any(p >= 10 for p in parts):
                # 일의 자리 합이 10을 넘으면 받아올림
                if (ones + small) % 10 != total % 10:
                    problems.append("일의 자리 받아올림 발생")
            tens = sum(p // 10 for p in parts if p >= 10)
            if tens * 10 + (ones + small) % 10 != total:
                problems.append("십의 자리 올림 발생")
    else:
        a, b = [int(p) for p in expr.split("-")]
        if a < b:
            problems.append("음수 결과")
        # 10, 20, 100 처럼 일의 자리가 0인 수에서 빼는 것은 1학년 범위(10에서 빼기)
        if a >= 11 and (a % 10) != 0 and (a % 10) < (b % 10):
            problems.append(f"{a}-{b} 일의 자리 받아내림 발생")
    return problems


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    errors, warnings = [], []
    seen_ids, seen_prompts = set(), {}
    built_days = []

    if len(data["days"]) != 5:
        errors.append(f"Day 개수가 5가 아님: {len(data['days'])}")

    for day in data["days"]:
        items = day["items"]
        if len(items) != 20:
            errors.append(f"Day {day['day']} 문항 수 {len(items)} (20이어야 함)")
        counts = {k: 0 for k in AREA_TARGET}
        out_items = []
        for it in items:
            qid = it["id"]
            if qid in seen_ids:
                errors.append(f"id 중복: {qid}")
            seen_ids.add(qid)
            prompt = it["prompt"].strip()
            if prompt in seen_prompts:
                errors.append(f"문제 중복: {qid} == {seen_prompts[prompt]}")
            seen_prompts[prompt] = qid

            area = it["area"]
            if area not in AREA_TARGET:
                errors.append(f"{qid}: 알 수 없는 영역 {area}")
                continue
            counts[area] += 1

            correct = str(it["correct"]).strip()
            distractors = [str(d).strip() for d in it["distractors"]]
            choices_raw = [correct] + distractors
            if len(choices_raw) != 4:
                errors.append(f"{qid}: 보기 개수 {len(choices_raw)}")
            if len(set(choices_raw)) != len(choices_raw):
                errors.append(f"{qid}: 보기 중복 {choices_raw}")
            if len(set(distractors)) != len(distractors):
                errors.append(f"{qid}: 오답 보기끼리 중복 {distractors}")

            # 문항 id로 고정 셔플 (다시 빌드해도 순서 동일)
            order = list(range(4))
            random.Random(int(md5(qid.encode()).hexdigest()[:12], 16)).shuffle(order)
            choices = [choices_raw[i] for i in order]
            answer = choices.index(correct)
            if not (0 <= answer < len(choices)):
                errors.append(f"{qid}: 정답 인덱스 무효")

            for text in [prompt] + choices:
                for bad in FORBIDDEN:
                    if bad in text:
                        errors.append(f"{qid}: 금지 개념 '{bad}' 포함 — {text}")

            for text in [prompt] + choices + [it["exp"].strip()]:
                for p in josa_problems(text):
                    errors.append(f"{qid}: 조사 표기 {p} — {text}")

            expr = it.get("check")
            if expr:
                try:
                    val = eval_expr(expr)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{qid}: 수식 오류 {expr} ({e})")
                    val = None
                if val is not None:
                    stated = num_of(correct)
                    if stated is None or stated != val:
                        errors.append(f"{qid}: {expr} = {val} 인데 정답은 '{correct}'")
                    for p in carry_problems(expr):
                        errors.append(f"{qid}: {expr} — {p}")
            else:
                warnings.append(f"{qid}: 자동 수식 검산 없음 (눈으로 확인) — {correct}")

            out_items.append({
                "id": qid,
                "area": area,
                "areaLabel": AREA_LABEL[area],
                "prompt": prompt,
                "choices": choices,
                "answer": answer,
                "exp": it["exp"].strip(),
            })

        for k, want in AREA_TARGET.items():
            if counts[k] != want:
                errors.append(f"Day {day['day']} {AREA_LABEL[k]} {counts[k]}문항 (목표 {want})")

        built_days.append({
            "day": day["day"],
            "title": day["title"],
            "areas": {k: counts[k] for k in AREA_TARGET},
            "items": out_items,
        })

    total_items = sum(len(d["items"]) for d in built_days)
    if total_items != 100:
        errors.append(f"전체 문항 수 {total_items} (100이어야 함)")

    payload = {
        "grade": data["grade"],
        "level": data["level"],
        "levelName": data["levelName"],
        "range": data["range"],
        "areaLabel": AREA_LABEL,
        "total": total_items,
        "days": built_days,
    }
    OUT.write_text(
        "/* 자동 생성 파일 — 직접 고치지 말고 worksheet/days_src.json 을 고친 뒤\n"
        "   python3 worksheet/build_days.py 로 다시 만드세요. */\n"
        "window.PRACTICE_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=1)
        + ";\n",
        encoding="utf-8",
    )

    print(f"문항 {total_items}개 · Day {len(built_days)}일 · 출력 {OUT.relative_to(HERE.parent)}")
    for d in built_days:
        print(f"  Day {d['day']}: {len(d['items'])}문항 · " + " / ".join(f"{AREA_LABEL[k]} {v}" for k, v in d["areas"].items()))
    print(f"자동 수식 검산 {total_items - len(warnings)}문항, 눈 확인 대상 {len(warnings)}문항")
    if errors:
        print(f"\n❌ 오류 {len(errors)}건")
        for e in errors:
            print("  -", e)
        return 1
    print("\n✅ 검산 통과: 구조·보기·정답 인덱스·받아올림·금지개념·조사(과/와) 위반 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
