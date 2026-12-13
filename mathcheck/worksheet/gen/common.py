"""문제은행 생성 공용 도구.

각 세트 파일(g1_b2.py ... g3_b4.py)이 day()/item()으로 문항을 만들고,
gen_sets.py가 worksheet/data_src/<key>.json 으로 저장한다.
정답·보기는 가능한 한 파이썬이 계산해서 넣는다(사람이 암산하지 않게).
"""

WRONG_STEPS = [1, -1, 2, -2, 10, -10, 9, -9, 11, -11, 20, -20]


def w(correct, *extra):
    """정답 하나에 대한 그럴듯한 오답 3개 (자릿수·받아올림 실수에서 흔한 값)."""
    correct = int(round(correct)) if isinstance(correct, float) else int(correct)
    out = []
    for v in list(extra) + [correct + s for s in WRONG_STEPS]:
        v = int(round(v)) if isinstance(v, float) else int(v)
        if v == correct or v in out or v < 0:
            continue
        out.append(v)
        if len(out) == 3:
            break
    if len(out) < 3:
        raise ValueError(f"오답 3개를 만들 수 없음: {correct}")
    return out


def item(prompt, correct, wrongs, exp, check=None, check_div=None):
    """문항 한 개. check는 자동 검산용 수식(숫자와 + - × ÷ 괄호만).

    check_div='47/5' 는 몫과 나머지를 함께 검산한다(정답은 '몫 9, 나머지 2' 꼴).
    """
    d = {
        "prompt": prompt,
        "correct": str(correct),
        "distractors": [str(x) for x in wrongs],
        "exp": exp,
    }
    if check:
        d["check"] = check
    if check_div:
        d["check_div"] = check_div
    return d


def q(area, prompt, correct, wrongs, exp, check=None):
    it = item(prompt, correct, wrongs, exp, check)
    it["area"] = area
    return it


def day(title, items):
    return {"title": title, "items": items}


def set_doc(grade, band, level_name, range_text, days):
    doc = {
        "grade": grade,
        "band": band,
        "levelName": level_name,
        "range": range_text,
        "days": [],
    }
    for i, d in enumerate(days, 1):
        doc["days"].append({"day": i, "title": d["title"], "items": d["items"]})
    return doc


def finish(doc, prefix):
    """문항 id 부여: {prefix}d{day}q{번호:02d} — 순서·영역 틀리면 build가 잡는다."""
    for d in doc["days"]:
        for n, it in enumerate(d["items"], 1):
            it["id"] = f"{prefix}d{d['day']}q{n:02d}"
    return doc


def area_ok(items, want=(6, 5, 5, 4)):
    got = {"calc": 0, "concept": 0, "literacy": 0, "thinking": 0}
    for it in items:
        got[it["area"]] += 1
    return tuple(got[k] for k in ("calc", "concept", "literacy", "thinking")) == want


CONSONANT_END = {0, 1, 3, 6, 7, 8}  # 영·일·삼·육·칠·팔 → 받침 있음


def kor_jo(num):
    """숫자 뒤에 붙는 '과/와'를 맞춰 준다 (2·4·5·9 → 와)."""
    return "과" if int(str(num)[-1]) in CONSONANT_END else "와"


def eul(num):
    """숫자 뒤 '을/를' (받침 있으면 을)."""
    return "을" if int(str(num)[-1]) in CONSONANT_END else "를"


def eun(num):
    """숫자 뒤 '은/는'."""
    return "은" if int(str(num)[-1]) in CONSONANT_END else "는"
