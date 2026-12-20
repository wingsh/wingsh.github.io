#!/usr/bin/env python3
"""mathcheck-chuchumong 5일 문제집 빌더 + 전수 검산 (28세트 · 2,800문항).

입력: worksheet/data_src/<key>.json   (문항 원본 — 정답은 '보기 글자'로 적는다)
출력: worksheet/data/<key>.js         (보기 순서를 문항별로 고정 셔플하고 정답 인덱스를 붙인 실행 파일)
      window.PRACTICE_SETS['g1_b1'] = {...}

검산 항목
  1) 세트 12개(g1_b1 ~ g3_b4) · 세트마다 Day 1~5 × 20문항 = 100문항
  2) id/문제 중복 없음, 하루 구성: 연산 6 / 개념 5 / 문해 5 / 사고력 4
  3) 보기 4개 · 보기끼리 중복 없음 · 정답이 보기에 포함 · 정답 인덱스 0~3 유효
  4) check 수식 계산 결과 = 적힌 정답 (나머지 나눗셈은 check_div)
  5) 학년·단계 범위: 수의 크기, 받아올림·받아내림 허용 범위
  6) 학년별 금지 개념(초1: 곱셈·나눗셈·분수·소수, 초2: 나눗셈·분수·소수 …)
  7) 숫자 뒤 조사 과/와 · 을/를 · 은/는 · 이/가 표기
"""
import ast
import json
import xml.etree.ElementTree as ET
import random
import re
import sys
from hashlib import md5
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC_DIR = HERE / "data_src"
OUT_DIR = HERE / "data"

AREA_TARGET = {"calc": 6, "concept": 5, "literacy": 5, "thinking": 4}
# 7세(입학 전)는 그림 영역 5가지 — 수 세기 5 · 많고 적음 4 · 모양 4 · 순서 3 · 규칙 4 = 20
AREA_TARGET_K7 = {"count": 5, "compare": 4, "shape": 4, "order": 3, "pattern": 4}
AREA_LABEL = {"calc": "연산", "concept": "개념", "literacy": "문해", "thinking": "사고력",
              "count": "수 세기", "compare": "많고 적음", "shape": "모양·도형", "order": "순서", "pattern": "규칙 찾기"}
AREAS = list(AREA_TARGET)

SETS = ([(f"k7_b{b}", "k7", b) for b in (1, 2, 3, 4)]
        + [(f"g{g}_b{b}", g, b) for g in (1, 2, 3, 4, 5, 6) for b in (1, 2, 3, 4)])


def area_target(grade):
    return AREA_TARGET_K7 if str(grade) == "k7" else AREA_TARGET

FORBIDDEN = {
    # 7세: 학교 가기 전 — 받아올림·나눗셈·분수 같은 교과 기호를 쓰지 않는다
    "k7": ["×", "÷", "+", "-", "=", "곱셈", "나눗셈", "분수", "소수", "몫", "나머지"],
    1: ["×", "÷", "*", "/", "구구", "곱셈", "나눗셈", "나누기", "분수", "소수", "몫", "나머지"],
    2: ["÷", "나눗셈", "나누기", "분수", "소수", "몫", "나머지"],
    3: [],
    # 초4: 분모가 다른 분수·약분·통분·비와 비율·원주·입체도형·중학 개념 금지
    4: ["약분", "통분", "최대공약수", "최소공배수", "비율", "비례", "백분율", "원주", "원의 넓이",
        "각기둥", "각뿔", "원기둥", "원뿔", "음수", "방정식", "피타고라스", "분모가 다른"],
    # 초5: 원의 넓이·비와 비율·비례식·중학 개념 금지
    5: ["원의 넓이", "원주", "비례식", "비율", "백분율", "음수", "방정식", "피타고라스"],
    # 초6: 중학 개념(음수·문자식 방정식·피타고라스) 금지
    6: ["음수", "방정식", "피타고라스", "문자식", "제곱근"],
}
B1_EXTRA_FORBIDDEN = {2: ["×", "*", "곱셈", "구구"]}  # 초2 1단계는 곱셈 도입 전

# 학년별로 지문·풀이에 나와도 되는 수의 크기 (초4는 큰 수 단원이 있어 억·조까지)
LIMIT = {"k7": 20, 1: 100, 2: 1000, 3: 10000, 4: 10 ** 13, 5: 10 ** 9, 6: 10 ** 9}
# 학년별 곱의 상한 (초4 세 자리×두 자리, 초5·6은 자릿수 큰 곱셈까지)
PROD_CAP = {2: 1000, 3: 1000, 4: 100000, 5: 10 ** 7, 6: 10 ** 7}

NUM_RE = re.compile(r"-?\d+")
NUM_FLOAT_RE = re.compile(r"-?\d+(?:\.\d+)?")
JOSA = {
    "과": ("와",),
    "을": ("를",),
    "은": ("는",),
    "이": ("가",),
}
JOSA_RE = [
    (re.compile(r"(?<![/\d.])(\d+)\s*([과와])"), {"과", "와"}),
    (re.compile(r"(?<![/\d.])(\d+)\s*([을를])"), {"을", "를"}),
    (re.compile(r"(?<![/\d.])(\d+)\s*([은는])"), {"은", "는"}),
]
CONSONANT_END = {0, 1, 3, 6, 7, 8}


def josa_problems(text):
    """숫자 뒤 조사가 끝자리 받침에 맞는지 본다. (분수 '1/2과'는 건너뛴다)"""
    problems = []
    for rx, _ in JOSA_RE:
        for m in rx.finditer(text):
            num, josa = m.group(1), m.group(2)
            want = josa
            if num[-1].isdigit():
                consonant = int(num[-1]) in CONSONANT_END
                if josa in ("과", "와"):
                    want = "과" if consonant else "와"
                elif josa in ("을", "를"):
                    want = "을" if consonant else "를"
                elif josa in ("은", "는"):
                    want = "은" if consonant else "는"
                else:
                    want = "이" if consonant else "가"
            if josa != want:
                problems.append(f"'{num}{josa}' → '{num}{want}'")
    return problems


CHAIN_RE = re.compile(r"((?:\d+(?:\.\d+)?\s*(?:[+\-×÷x*]\s*))+)(\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)")


def eval_chain(expr):
    tokens = re.findall(r"\d+(?:\.\d+)?|[+\-×÷x*]", expr.replace(" ", ""))
    nums, ops = [], []
    for t in tokens:
        if t in "+-×÷x*":
            ops.append(t)
        else:
            nums.append(float(t))
    if len(nums) != len(ops) + 1:
        raise ValueError(expr)
    # 곱셈·나눗셈 먼저
    vals, ostack = [nums[0]], []
    for op, n in zip(ops, nums[1:]):
        if op in "×x*":
            vals[-1] *= n
        elif op == "÷":
            vals[-1] /= n
        else:
            ostack.append(op)
            vals.append(n)
    total = vals[0]
    for op, v in zip(ostack, vals[1:]):
        total = total + v if op == "+" else total - v
    return total


def eq_problems(text):
    """풀이·지문 안의 '3 + 4 = 7' 같은 식이 실제로 맞는지 본다(여러 항도 계산)."""
    out = []
    if "□" in text:
        return out  # □가 들어간 문제는 값이 정해지지 않은 식이라 검산하지 않는다
    for m in CHAIN_RE.finditer(text):
        before = text[m.start() - 1] if m.start() > 0 else ""
        after = text[m.end()] if m.end() < len(text) else ""
        if before in "+-×÷x*=□(/." or before.isdigit() or "□" in m.group(0):
            continue
        if after in "+-×÷x*=/." or after == "□":
            continue
        expr, stated = m.group(1) + m.group(2), float(m.group(3))
        try:
            val = eval_chain(expr)
        except Exception:  # noqa: BLE001
            continue
        if abs(val - stated) > 1e-9:
            out.append(f"식이 틀림: {m.group(0)} (실제 {round(val, 4)})")
    return out


DIVIDEND_RE = re.compile(r"(\d+)\s*÷\s*(\d+)")
QR_RE = re.compile(r"몫\s*(\d+)\s*,\s*나머지\s*(\d+)")


def division_problems(prompt, correct, choices):
    """'몫 q, 나머지 r' 문제: 몫·나머지가 맞는지, 보기의 나머지가 나누는 수보다 작은지."""
    out = []
    m = DIVIDEND_RE.search(prompt)
    if not m:
        return out
    a, b = int(m.group(1)), int(m.group(2))
    cm = QR_RE.search(str(correct))
    if not cm:
        return out
    q, r = int(cm.group(1)), int(cm.group(2))
    if q * b + r != a:
        out.append(f"몫·나머지 불일치: {a}÷{b} = 몫 {q}, 나머지 {r}")
    if r >= b:
        out.append(f"나머지 {r}가 나누는 수 {b}보다 크거나 같음")
    for ch in choices:
        om = QR_RE.search(str(ch))
        if om and int(om.group(2)) >= b:
            out.append(f"보기 '{ch}'의 나머지가 나누는 수 {b}보다 크거나 같음")
    return out


def num_of(text):
    """정답 글자에서 첫 수를 꺼낸다 (소수 포함: '2.1L' → 2.1)."""
    m = NUM_FLOAT_RE.search(str(text))
    if not m:
        return None
    v = float(m.group())
    return int(v) if v == int(v) else v


ALLOWED_CHARS = re.compile(r"^[\d\s+\-*/().]+$")


def eval_expr(expr):
    if not ALLOWED_CHARS.fullmatch(expr):
        raise ValueError(f"수식에 쓸 수 없는 글자: {expr}")
    node = ast.parse(expr.replace("×", "*").replace("÷", "/"), mode="eval")

    def walk(n):
        if isinstance(n, ast.Expression):
            return walk(n.body)
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return n.value
        if isinstance(n, ast.BinOp):
            a, b = walk(n.left), walk(n.right)
            if isinstance(n.op, ast.Add):
                return a + b
            if isinstance(n.op, ast.Sub):
                return a - b
            if isinstance(n.op, ast.Mult):
                return a * b
            if isinstance(n.op, ast.Div):
                return a / b
            raise ValueError(f"쓸 수 없는 연산: {expr}")
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub):
            return -walk(n.operand)
        raise ValueError(f"수식 해석 실패: {expr}")

    return walk(node)


def split_add(expr):
    return [int(p) for p in re.split(r"\+", expr.replace(" ", ""))]


def has_carry_add(a, b):
    """두 수를 더할 때 일의 자리 올림이 생기는지."""
    return (a % 10) + (b % 10) >= 10


def expr_problems(expr, grade, band):
    """학년·단계별 계산 범위(받아올림·받아내림·곱셈·나눗셈 범위) 검사."""
    problems = []
    e = expr.replace(" ", "")
    try:
        val = eval_expr(e)
    except Exception as err:  # noqa: BLE001
        return [f"수식 오류 {expr} ({err})"]
    if val < 0:
        problems.append(f"결과가 음수({val})")

    limit = LIMIT[grade]
    if val > limit:
        problems.append(f"결과 {val}가 {limit} 초과")

    if "*" in e or "×" in e:
        prod = re.split(r"[*×]", e)
        if len(prod) == 2 and prod[0].isdigit() and prod[1].isdigit():
            a, b = int(prod[0]), int(prod[1])
            if grade == 2 and band == 2 and (a > 9 or b > 9):
                problems.append(f"초2 2단계 곱셈은 구구단 범위({a}×{b})")
            if grade >= 2 and a * b > PROD_CAP[grade]:
                problems.append(f"곱 {a * b}가 {PROD_CAP[grade]} 초과")
            if grade == 4 and a >= 100 and b >= 100:
                problems.append(f"초4 곱셈은 세 자리×두 자리까지({a}×{b})")

    if "/" in e or "÷" in e:
        parts = re.split(r"[/÷]", e)
        if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
            a, b = int(parts[0]), int(parts[1])
            if grade == 3 and band == 1 and a % b != 0:
                problems.append(f"초3 1단계는 나머지 없는 나눗셈({a}÷{b})")
            if grade == 4 and b >= 1000:
                problems.append(f"초4 나눗셈은 나누는 수가 두 자리까지({a}÷{b})")

    if grade == 1:
        terms = re.findall(r"\d+", e)
        nums = [int(t) for t in terms]
        if nums and max(nums) > limit:
            problems.append(f"수 {max(nums)}가 {limit} 초과")
        if band == 1:
            if "+" in e:
                parts = [int(p) for p in re.split(r"[+\-]", e) if p]
                if sum(p % 10 for p in parts) >= 10:
                    problems.append("1단계에 받아올림이 있음")
            if "-" in e:
                a, b = [int(p) for p in e.split("-")]
                if a % 10 < b % 10 and a % 10 != 0:
                    problems.append("1단계에 받아내림이 있음")
        elif band == 2:
            if "+" in e and "-" not in e:
                parts = [int(p) for p in e.split("+")]
                if max(parts) > 19:
                    problems.append(f"2단계 덧셈 수 {max(parts)}가 20 초과")
                if len(parts) == 2 and min(parts) >= 10 and has_carry_add(*parts):
                    problems.append("2단계에 두 자리 받아올림이 있음")
            if "-" in e and "+" not in e:
                a, b = [int(p) for p in e.split("-")]
                if a > 19:
                    problems.append(f"2단계 뺄셈 수 {a}가 20 초과")
        else:
            nums = [int(t) for t in re.findall(r"\d+", e)]
            if nums and max(nums) > 100:
                problems.append(f"수 {max(nums)}가 100 초과")
    if grade == 2 and band == 1:
        if "+" in e and "-" not in e:
            parts = [int(p) for p in e.split("+")]
            if len(parts) == 2 and has_carry_add(*parts):
                problems.append("초2 1단계에 받아올림이 있음")
        if "-" in e and "+" not in e:
            a, b = [int(p) for p in e.split("-")]
            if a % 10 < b % 10 and a % 10 != 0:
                problems.append("초2 1단계에 받아내림이 있음")
    return problems


def range_problems(text, grade, band, scale=1.0):
    """지문·보기·풀이에 나오는 수의 크기와 금지 기호 (보기는 조금 넘어도 봐준다)."""
    problems = []
    limit = int(LIMIT[grade] * scale)
    for bad in FORBIDDEN[grade] + B1_EXTRA_FORBIDDEN.get(grade if band == 1 else 0, []):
        if bad in text:
            problems.append(f"금지 개념 '{bad}' 포함")
    for m in NUM_RE.finditer(text):
        v = int(m.group())
        # 반/시간·날짜·개수 표기는 그대로 두고 큰 수만 본다
        if abs(v) > limit:
            problems.append(f"수 {v}가 {limit} 초과")
    return problems


def build_set(key, grade, band, data):
    errors, warnings = [], []
    seen_ids, seen_prompts = set(), {}
    built_days = []

    if data.get("grade") != grade or data.get("band") != band:
        errors.append(f"{key}: 파일의 grade/band({data.get('grade')}, {data.get('band')})가 세트와 다름")
    if len(data["days"]) != 5:
        errors.append(f"{key}: Day 개수가 5가 아님({len(data['days'])})")

    target = area_target(grade)
    for day in data["days"]:
        items = day["items"]
        if len(items) != 20:
            errors.append(f"{key} Day {day['day']}: 문항 수 {len(items)} (20이어야 함)")
        counts = {k: 0 for k in target}
        out_items = []
        for it in items:
            qid = f"{key}_{it['id']}"
            if qid in seen_ids:
                errors.append(f"id 중복: {qid}")
            seen_ids.add(qid)
            prompt = it["prompt"].strip()
            # 7세는 같은 문장에 그림만 바뀌는 반복이 정상이라 '문장+그림'으로 중복을 본다
            dup_key = prompt + ("\u0001" + (it.get("visual") or "") if str(grade) == "k7" else "")
            if dup_key in seen_prompts:
                errors.append(f"문제 중복: {qid} == {seen_prompts[dup_key]}")
            seen_prompts[dup_key] = qid

            area = it["area"]
            if area not in target:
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

            # A reviewed import may pin the already tested option order.
            if "choiceOrder" in it:
                choices = it["choiceOrder"]
                if not isinstance(choices, list) or not all(isinstance(c, str) for c in choices) or sorted(choices) != sorted(choices_raw):
                    errors.append(f"{qid}: choiceOrder does not match correct and distractors")
                    choices = choices_raw
            else:
                order = list(range(4))
                random.Random(int(md5(qid.encode()).hexdigest()[:12], 16)).shuffle(order)
                choices = [choices_raw[i] for i in order]
            answer = choices.index(correct)
            if not (0 <= answer < 4):
                errors.append(f"{qid}: 정답 인덱스 무효")
            for text in [prompt] + [it["exp"].strip()]:
                for p in josa_problems(text):
                    errors.append(f"{qid}: 조사 표기 {p} — {text}")
                for p in range_problems(text, grade, band) + eq_problems(text):
                    errors.append(f"{qid}: {p} — {text}")
            for p in division_problems(prompt, correct, choices):
                errors.append(f"{qid}: {p}")
            for text in choices:
                for p in josa_problems(text):
                    errors.append(f"{qid}: 조사 표기 {p} — {text}")
                for p in range_problems(text, grade, band, scale=1.5):
                    errors.append(f"{qid}: {p} — {text}")

            expr = it.get("check")
            div = it.get("check_div")
            if expr:
                try:
                    val = eval_expr(expr)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{qid}: 수식 오류 {expr} ({e})")
                    val = None
                if val is not None:
                    stated = num_of(correct)
                    if stated is None or abs(stated - val) > 1e-6:
                        errors.append(f"{qid}: {expr} = {val} 인데 정답은 '{correct}'")
                    for p in expr_problems(expr, grade, band):
                        errors.append(f"{qid}: {expr} — {p}")
            elif div:
                try:
                    a, b = [int(x) for x in div.replace(" ", "").split("/")]
                    qv, rv = divmod(a, b)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{qid}: check_div 오류 {div} ({e})")
                else:
                    nums = [int(x) for x in re.findall(r"\d+", correct)]
                    if not nums or nums[0] != qv or (len(nums) > 1 and nums[1] != rv):
                        errors.append(f"{qid}: {a}÷{b} = 몫 {qv}, 나머지 {rv} 인데 정답은 '{correct}'")
            else:
                warnings.append(f"{qid}: 자동 수식 검산 없음 — {correct}")

            visual = (it.get("visual") or "").strip()
            if visual:
                try:
                    ET.fromstring(visual)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{qid}: 그림 SVG 오류 {e}")
            # 그림에 그려진 개수와 정답이 맞는지 (7세 그림 문제 검산)
            marks = it.get("marks")
            if marks and visual:
                if "kind" in marks:
                    drawn = len(re.findall(r'data-k="%s"' % re.escape(marks["kind"]), visual))
                    if drawn != int(marks["count"]):
                        errors.append(f"{qid}: 그림에 '{marks['kind']}' {drawn}개, 기대 {marks['count']}개")
                if "total" in marks:
                    drawn = len(re.findall(r'data-k="', visual))
                    if drawn != int(marks["total"]):
                        errors.append(f"{qid}: 그림에 표시 {drawn}개, 기대 {marks['total']}개")
            out_items.append({
                "id": qid,
                "area": area,
                "areaLabel": AREA_LABEL[area],
                "prompt": prompt,
                "visual": visual,
                "choices": choices,
                "answer": answer,
                "exp": it["exp"].strip(),
            })

        for k, want in target.items():
            if counts[k] != want:
                errors.append(f"{key} Day {day['day']}: {AREA_LABEL[k]} {counts[k]}문항 (목표 {want})")

        built_days.append({
            "day": day["day"],
            "title": day["title"],
            "areas": counts,
            "items": out_items,
        })

    total_items = sum(len(d["items"]) for d in built_days)
    if total_items != 100:
        errors.append(f"{key}: 전체 문항 수 {total_items} (100이어야 함)")

    payload = {
        "key": key,
        "grade": grade,
        "band": band,
        "levelName": data.get("levelName", ""),
        "range": data.get("range", ""),
        "areaLabel": {k: AREA_LABEL[k] for k in target},
        "total": total_items,
        "days": built_days,
    }
    return payload, errors, warnings


def write_js(payload):
    OUT_DIR.mkdir(exist_ok=True)
    key = payload["key"]
    body = json.dumps(payload, ensure_ascii=False, indent=1)
    text = (
        "/* 자동 생성 파일 — 직접 고치지 말고 worksheet/data_src/%s.json 을 고친 뒤\n"
        "   python3 worksheet/build_days.py 로 다시 만드세요. */\n"
        "window.PRACTICE_SETS = window.PRACTICE_SETS || {};\n"
        "window.PRACTICE_SETS['%s'] = %s;\n" % (key, key, body)
    )
    (OUT_DIR / f"{key}.js").write_text(text, encoding="utf-8")


def main():
    all_errors, total_items, total_warn = [], 0, 0
    for key, grade, band in SETS:
        path = SRC_DIR / f"{key}.json"
        if not path.exists():
            all_errors.append(f"{key}: 원본 {path.relative_to(HERE.parent)}이 없음")
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        payload, errors, warnings = build_set(key, grade, band, data)
        total_items += payload["total"]
        total_warn += len(warnings)
        all_errors.extend(errors)
        if not errors:
            write_js(payload)
        print(f"{key}: {payload['total']}문항 · 검산 {payload['total'] - len(warnings)} · 눈확인 {len(warnings)} · 오류 {len(errors)}")

    print(f"\n전체 {total_items}문항 / 목표 2,800문항")
    if all_errors:
        print(f"\n❌ 오류 {len(all_errors)}건")
        for e in all_errors[:400]:
            print("  -", e)
        if len(all_errors) > 400:
            print(f"  ... 그 밖에 {len(all_errors) - 400}건")
        return 1
    print("✅ 검산 통과: 구조·보기·정답 인덱스·수식·계산 범위·금지개념·조사·그림 위반 0건")
    return 0


if __name__ == "__main__":
    sys.exit(main())
