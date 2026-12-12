"""7세 5일 문제집 4세트(k7_b1~k7_b4, 각 100문항)를 만든다.

하루 20문항: 수 세기 5 · 많고 적음 4 · 모양 4 · 순서 3 · 규칙 4
그림(SVG) 위주, 문장은 한 줄, 정답은 파이썬이 계산한다.
"""
import random
from hashlib import md5

import svgkit as S

KINDS = [
    ("사과", "apple", "개"),
    ("달걀", "egg", "개"),
    ("풍선", "balloon", "개"),
    ("물고기", "fish", "마리"),
    ("꽃", "flower", "송이"),
    ("별", "star", "개"),
    ("블록", "block", "개"),
    ("도토리", "dot", "개"),
]
KIND_NAME = {k: n for n, k, _ in KINDS}
COUNTER = {k: unit for _, k, unit in KINDS}
ORDER_WORDS = ["첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째"]
SHAPES = [("동그라미", "circle"), ("세모", "triangle"), ("네모", "square"), ("별", "star")]

BAND = {
    1: {"max_count": 5, "lineup": 4, "pattern_len": 3, "diff": 2},
    2: {"max_count": 9, "lineup": 5, "pattern_len": 4, "diff": 2},
    3: {"max_count": 13, "lineup": 5, "pattern_len": 5, "diff": 3},
    4: {"max_count": 18, "lineup": 6, "pattern_len": 6, "diff": 3},
}


def has_batchim(word):
    ch = word.strip()[-1]
    if not ("가" <= ch <= "힣"):
        return False
    return (ord(ch) - 0xAC00) % 28 != 0


def eun(word):
    return "은" if has_batchim(word) else "는"


def iga(word):
    return "이" if has_batchim(word) else "가"


def gwa(word):
    return "과" if has_batchim(word) else "와"


def rng(*parts):
    return random.Random(int(md5("|".join(str(p) for p in parts).encode()).hexdigest()[:12], 16))


def item(area, prompt, correct, wrongs, exp, visual="", marks=None):
    it = {"area": area, "prompt": prompt, "correct": str(correct),
          "distractors": [str(w) for w in wrongs], "exp": exp, "visual": visual}
    if marks:
        it["marks"] = marks  # 그림에 실제로 몇 개가 그려졌는지 build가 세어 검산한다
    return it


def num_wrongs(n, spread=2, lo=0):
    out = []
    for d in (1, -1, 2, -2, 3, -3):
        v = n + d
        if v < lo or v == n or str(v) in out:
            continue
        out.append(str(v))
        if len(out) == 3:
            break
    return out


# ---------------------------------------------------------------- 수 세기
def gem_count_item(band, day, idx):
    """젬링즈가 몇 마리인지 세기 — 12명이 문제마다 다른 친구로 나온다."""
    conf = BAND[band]
    r = rng(band, day, idx, "gemcount")
    n = r.randint(2, conf["max_count"])
    form = (band + day + idx) % 3
    prompts = [
        "젬링즈는 모두 몇 마리일까요?",
        "여기 있는 젬링즈는 몇 마리일까요?",
        "젬링즈가 몇 마리인지 세어 보세요.",
    ]
    visual = S.count_row(n, "gem", per_row=5 if n <= 10 else 6)
    exp = f"젬링즈를 하나씩 짚어 세면 {n}마리예요."
    return item("count", prompts[form], n, num_wrongs(n), exp, visual, {"kind": "gem", "count": n})


def count_item(band, day, idx):
    if (band + day) % 2 == 1:
        return gem_count_item(band, day, idx)
    conf = BAND[band]
    r = rng(band, day, idx, "count")
    n = r.randint(2, conf["max_count"])
    name, kind, unit = r.choice(KINDS)
    form = (day + idx) % 4
    prompts = [
        f"{name}{eun(name)} 모두 몇 {unit}일까요?",
        f"{name}{iga(name)} 몇 {unit} 있을까요?",
        f"{name}{eun(name)} 몇 {unit}인지 세어 보세요.",
        f"여기 있는 {name}{eun(name)} 몇 {unit}일까요?",
    ]
    prompt = prompts[form]
    visual = S.count_row(n, kind, per_row=5 if n <= 10 else 6)
    exp = f"{name}를 하나씩 짚어 세면 {n}{unit}예요."
    return item("count", prompt, n, num_wrongs(n), exp, visual, {"kind": kind, "count": n})


def ten_frame_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "ten")
    n = r.randint(3, min(9, conf["max_count"]))
    name, kind, unit = r.choice(KINDS)
    prompt = f"10칸 중에 {name}{iga(name)} 몇 {unit} 있을까요?"
    visual = S.ten_frames(n, frames=1)
    exp = f"찬 칸을 세면 {n}칸이에요."
    wrongs = [v for v in num_wrongs(n, lo=0) if int(v) <= 10]
    for v in (n + 1, n - 1, n + 2, n - 2):
        if 0 <= v <= 10 and v != n and str(v) not in wrongs and len(wrongs) < 3:
            wrongs.append(str(v))
    return item("count", prompt, n, wrongs[:3], exp, visual, {"kind": "dot", "count": n})


def merge_item(band, day, idx):
    """두 묶음을 합쳐 세기 (받아올림 없는 작은 수)."""
    conf = BAND[band]
    r = rng(band, day, idx, "merge")
    a = r.randint(1, max(2, conf["max_count"] // 2))
    b = r.randint(1, max(2, conf["max_count"] // 2))
    name, kind, unit = r.choice([k for k in KINDS if k[1] in ("apple", "fish", "balloon", "star")])
    prompt = f"{name} {a}{unit}{gwa(str(a))} {b}{unit}를 합하면 모두 몇 {unit}일까요?"
    visual = S.set_group(a + b, a, kind) if kind in ("apple", "fish", "balloon") else S.count_row(a + b, kind)
    exp = f"{a}개에서 이어 세면 {a + b}{unit}예요."
    marks = {"kind": kind, "count": a + b} if kind != "block" else {"total": a + b}
    return item("count", prompt, a + b, num_wrongs(a + b), exp, visual, marks)


def make_ten_item(band, day, idx):
    """몇 개 더 있으면 10개가 되는지 (수 감각)."""
    r = rng(band, day, idx, "make10")
    n = r.randint(2, 8)
    name, kind, unit = r.choice(KINDS)
    prompt = f"{name}{iga(name)} {n}{unit} 있어요. 10{unit}{iga(str(10))} 되려면 몇 {unit} 더 필요할까요?"
    visual = S.ten_frames(n, frames=1)
    exp = f"빈 칸이 {10 - n}칸이라서 {10 - n}{unit} 더 필요해요."
    return item("count", prompt, 10 - n, num_wrongs(10 - n, lo=0), exp, visual, {"kind": "dot", "count": n})


# ---------------------------------------------------------------- 많고 적음
def pan_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "pan")
    a = r.randint(2, conf["max_count"])
    b = a
    while b == a:
        b = r.randint(1, conf["max_count"])
    name, kind, unit = r.choice([k for k in KINDS if k[1] in ("apple", "fish", "balloon")])
    prompt = "저울이 내려간 쪽은 어느 쪽일까요?"
    visual = S.compare_pan((a, b, kind))
    correct = "왼쪽" if a > b else "오른쪽"
    exp = "더 많은 쪽이 아래로 내려가요."
    return item("compare", prompt, correct, ["오른쪽" if correct == "왼쪽" else "왼쪽", "둘이 같아요", "가만히 있어요"], exp, visual)


def gem_more_item(band, day, idx):
    """젬링즈 줄과 사물 줄을 견주기 — 한쪽은 꼭 캐릭터 그림."""
    conf = BAND[band]
    r = rng(band, day, idx, "gemmore")
    a = r.randint(2, conf["max_count"])
    b = a
    while b == a:
        b = r.randint(1, conf["max_count"])
    nb, kb, _ = r.choice([k for k in KINDS if k[1] in ("apple", "star", "fish", "balloon", "flower")])
    prompt = f"젬링즈와 {nb} 중에서 더 많은 것은 어느 것일까요?"
    visual = S.compare_two(a, "gem", b, kb)
    correct = "젬링즈" if a > b else nb
    exp = f"젬링즈 {a}마리, {nb} {b}{COUNTER[kb]}라서 {correct}가 더 많아요."
    wrongs = [nb if correct == "젬링즈" else "젬링즈", "둘이 같아요", "알 수 없어요"]
    return item("compare", prompt, correct, wrongs, exp, visual)


def more_item(band, day, idx):
    if (band + day) % 2 == 0:
        return gem_more_item(band, day, idx)
    conf = BAND[band]
    r = rng(band, day, idx, "more")
    a = r.randint(2, conf["max_count"])
    b = a
    while b == a:
        b = r.randint(1, conf["max_count"])
    (na, ka, _), (nb, kb, _) = r.sample(KINDS, 2)
    prompt = f"{na}{gwa(na)} {nb} 중에서 더 많은 것은 어느 것일까요?"
    visual = S.compare_two(a, ka, b, kb)
    correct = na if a > b else nb
    exp = f"{na} {a}개, {nb} {b}개라서 {correct}가 더 많아요."
    return item("compare", prompt, correct, [nb if correct == na else na, "둘이 같아요", "알 수 없어요"], exp, visual)


def same_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "same")
    base = r.randint(2, conf["max_count"])
    d1 = r.choice([-1, 1, -2, 2])
    d2 = d1 if r.random() < 0.5 else -d1
    (na, ka, _), (nb, kb, _), (nc, kc, _) = r.sample(KINDS, 3)
    rows = [("가", base, ka), ("나", base + d1, kb), ("다", max(1, base + d2), kc)]
    if base + d1 == base:
        rows[1] = ("나", base + 2, kb)
    r.shuffle(rows)
    base_label = next(lab for lab, n, kind in rows if kind == ka)
    prompt = f"{na}{iga(na)} {base}개인 줄과 개수가 같은 줄은 어느 것일까요?"
    visual = S.three_rows([(lab, n, kind) for lab, n, kind in rows])
    correct = base_label
    wrongs = [lab for lab, n, _ in rows if lab != correct]
    return item("compare", prompt, correct, wrongs[:2] + ["같은 줄이 없어요"], "세어 보면 개수가 같은 줄이 하나 있어요.", visual)


def diff_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "diff")
    a = r.randint(3, conf["max_count"])
    b = max(1, a - r.randint(1, conf["diff"]))
    (na, ka, _), (nb, kb, _) = r.sample(KINDS, 2)
    prompt = f"{na}{eun(na)} {nb}보다 몇 개 더 많을까요?"
    visual = S.compare_two(a, ka, b, kb)
    exp = f"{a}개에서 {b}개를 빼면 {a - b}개 더 많아요."
    return item("compare", prompt, a - b, num_wrongs(a - b, lo=0), exp, visual)


# ---------------------------------------------------------------- 모양
def shape_count_item(band, day, idx):
    r = rng(band, day, idx, "shape_count")
    target_name, target_key = SHAPES[(day + idx) % len(SHAPES)]
    others = [k for _, k in SHAPES if k != target_key]
    seq = []
    for i in range(r.randint(3, 6)):
        seq.append(target_key if r.random() < 0.45 else r.choice(others))
    if target_key not in seq:
        seq[0] = target_key
    n = seq.count(target_key)
    prompt = f"{target_name}는 몇 개일까요?"
    visual = S.pattern_row(seq, tail=None)
    exp = f"{target_name}을 하나씩 짚어 세면 {n}개예요."
    return item("shape", prompt, n, num_wrongs(n, lo=0), exp, visual, {"kind": target_key, "count": n})


def shape_name_item(band, day, idx):
    r = rng(band, day, idx, "shape_name")
    pick = list(SHAPES)
    r.shuffle(pick)
    key = pick[0][1]
    seq = [k for _, k in pick]
    seq += r.sample(seq, r.randint(1, 3))
    r.shuffle(seq)
    visual = S.pattern_row(seq, tail=None)
    hints = {
        "circle": "어디도 뾰족하지 않고 둥글어요.",
        "triangle": "변이 3개, 각이 3개예요.",
        "square": "변이 4개이고 네 각이 모두 같아요.",
        "star": "뾰족한 곳이 다섯 개예요.",
    }
    questions = {
        "circle": "동그라미 모양은 어느 것일까요?",
        "triangle": "각이 3개인 모양은 어느 것일까요?",
        "square": "변이 4개인 모양은 어느 것일까요?",
        "star": "뾰족한 곳이 5개인 모양은 어느 것일까요?",
    }
    prompt = questions[key]
    correct = next(name for name, k in SHAPES if k == key)
    wrongs = [name for name, k in SHAPES if k != key][:3]
    return item("shape", prompt, correct, wrongs, hints[key], visual)


def shape_double_item(band, day, idx):
    r = rng(band, day, idx, "shape_double")
    (a_name, a_key), (b_name, b_key) = r.sample(SHAPES, 2)
    a = r.randint(1, 4)
    b = r.randint(1, 4)
    seq = [a_key] * a + [b_key] * b
    r.shuffle(seq)
    prompt = f"{a_name}{gwa(a_name)} {b_name}{eun(b_name)} 모두 몇 개일까요?"
    visual = S.pattern_row(seq, tail=None)
    total = len(seq)
    exp = f"{a_name} {a}개, {b_name} {b}개라서 모두 {total}개예요."
    return item("shape", prompt, total, num_wrongs(total, lo=0), exp, visual, {"total": total})


def many_shape_item(band, day, idx):
    r = rng(band, day, idx, "many_shape")
    counts = {}
    for name, key in SHAPES[:3]:
        counts[name] = r.randint(1, 4)
    counts = dict(sorted(counts.items(), key=lambda kv: -kv[1]))
    if counts[list(counts)[0]] == counts[list(counts)[1]]:
        first = list(counts)[0]
        counts[first] += 1
    seq = []
    for name, key in SHAPES[:3]:
        seq += [key] * counts[name]
    r.shuffle(seq)
    prompt = "가장 많은 모양은 무엇일까요?"
    visual = S.pattern_row(seq, tail=None)
    correct = max(counts, key=counts.get)
    exp = f"{correct}가 {counts[correct]}개로 가장 많아요."
    wrongs = [n for n in counts if n != correct] + ["별"]
    key = next(key for name, key in SHAPES[:3] if name == correct)
    return item("shape", prompt, correct, wrongs[:3], exp, visual, {"kind": key, "count": counts[correct]})


# ---------------------------------------------------------------- 순서
def order_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "order")
    size = conf["lineup"]
    kinds = [k for _, k, _ in r.sample(KINDS, size)]
    pos = r.randint(1, size)
    prompt = "빨간 표시가 된 것은 앞에서 몇 번째일까요?"
    visual = S.line_up(kinds, marked=pos - 1)
    correct = ORDER_WORDS[pos - 1]
    wrongs = [w for w in ORDER_WORDS[:size] if w != correct][:3]
    exp = f"앞에서부터 세면 {correct}예요."
    return item("order", prompt, correct, wrongs, exp, visual)


def order_kind_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "order_kind")
    size = conf["lineup"]
    picks = r.sample(list(range(len(KINDS))), size)
    kinds = [KINDS[i][1] for i in picks]
    target_i = r.randrange(size)
    name = KIND_NAME[kinds[target_i]]
    prompt = f"‘{name}’{eun(name)} 앞에서 몇 번째일까요?"
    visual = S.line_up(kinds)
    correct = ORDER_WORDS[target_i]
    wrongs = []
    for d in (1, -1, 2, -2, 3, -3):
        j = target_i + d
        if 0 <= j < size and ORDER_WORDS[j] != correct and ORDER_WORDS[j] not in wrongs:
            wrongs.append(ORDER_WORDS[j])
        if len(wrongs) == 3:
            break
    exp = f"‘{name}’까지 앞에서부터 세면 {correct}예요."
    return item("order", prompt, correct, wrongs, exp, visual)


def first_last_item(band, day, idx):
    conf = BAND[band]
    r = rng(band, day, idx, "first_last")
    size = conf["lineup"]
    picks = r.sample(list(range(len(KINDS))), size)
    kinds = [KINDS[i][1] for i in picks]
    which = "맨 앞" if idx % 2 == 0 else "맨 뒤"
    name = KIND_NAME[kinds[0] if which == "맨 앞" else kinds[-1]]
    prompt = f"{which}에 있는 것은 무엇일까요?"
    visual = S.line_up(kinds)
    others = [KIND_NAME[k] for k in kinds if KIND_NAME[k] != name][:3]
    exp = f"{which}은 줄의 {'처음' if which == '맨 앞' else '끝'} 자리예요."
    return item("order", prompt, name, others, exp, visual)


def size_item(band, day, idx):
    r = rng(band, day, idx, "size")
    radii = r.sample([9, 13, 17, 21, 25], 3)
    biggest = r.random() < 0.5
    prompt = "가장 큰 것은 어느 것일까요?" if biggest else "가장 작은 것은 어느 것일까요?"
    visual = S.size_three(tuple(radii))
    order = sorted(range(3), key=lambda i: radii[i])
    idx_correct = order[-1] if biggest else order[0]
    correct = ["가", "나", "다"][idx_correct]
    wrongs = [w for w in ["가", "나", "다"] if w != correct] + ["모두 같아요"]
    return item("order", prompt, correct, wrongs, "크기를 서로 견주어 보세요.", visual)


# ---------------------------------------------------------------- 규칙
def gem_pattern_item(band, day, idx):
    """젬링즈와 사물이 번갈아 나오는 규칙 — 캐릭터가 규칙 문제에도 나온다."""
    conf = BAND[band]
    r = rng(band, day, idx, "gempat")
    nb, kb, _ = r.choice([k for k in KINDS if k[1] in ("star", "apple", "fish", "flower")])
    seq = (["gem", kb] * 4)[: conf["pattern_len"]]
    nxt = "gem" if len(seq) % 2 == 0 else kb
    correct = "젬링즈" if nxt == "gem" else nb
    prompt = f"젬링즈 · {nb}{iga(nb)} 되풀이돼요. 다음에 올 것은 무엇일까요?"
    S.use_gem("k" + format((band + day) % 12 + 1, "02d"))
    visual = S.pattern_row(seq, tail="?")
    S.use_gem(None)
    wrongs = [nb if correct == "젬링즈" else "젬링즈"]
    for _, k, _ in KINDS:
        name = KIND_NAME[k]
        if name != correct and name not in wrongs:
            wrongs.append(name)
        if len(wrongs) == 3:
            break
    exp = f"젬링즈, {nb}{iga(nb)} 번갈아 나와요. 그래서 다음은 {correct}예요."
    return item("pattern", prompt, correct, wrongs, exp, visual)


def pattern_item(band, day, idx):
    if (band + day) % 3 == 0:
        return gem_pattern_item(band, day, idx)
    conf = BAND[band]
    r = rng(band, day, idx, "pattern")
    period = 2 if band <= 2 else 3
    kinds = r.sample([k for _, k, _ in KINDS], period)
    seq = (kinds * 4)[: conf["pattern_len"]]
    nxt = kinds[len(seq) % period]
    names = " · ".join(KIND_NAME[k] for k in kinds)
    prompt = f"{names}이 되풀이돼요. 다음에 올 것은 무엇일까요?"
    visual = S.pattern_row(seq, tail="?")
    correct = KIND_NAME[nxt]
    wrongs = [KIND_NAME[k] for k in kinds if KIND_NAME[k] != correct][:2]
    for _, k, _ in KINDS:
        if KIND_NAME[k] not in wrongs and KIND_NAME[k] != correct:
            wrongs.append(KIND_NAME[k])
        if len(wrongs) == 3:
            break
    exp = f"{names} 순서가 되풀이돼서 다음은 {correct}예요."
    return item("pattern", prompt, correct, wrongs, exp, visual)


def number_pattern_item(band, day, idx):
    r = rng(band, day, idx, "numpat")
    start = r.randint(1, 5)
    step = 1 if band <= 2 else r.choice([1, 2])
    seq = [start + step * i for i in range(4)]
    prompt = ", ".join(map(str, seq)) + " 다음에 오는 수는 무엇일까요?"
    visual = S.sequence_blocks(seq, "+")
    nxt = seq[-1] + step
    exp = f"{step}씩 커지는 규칙이라서 다음은 {nxt}예요."
    return item("pattern", prompt, nxt, num_wrongs(nxt, lo=0), exp, visual)


def pattern_shape_item(band, day, idx):
    r = rng(band, day, idx, "patshape")
    period = r.choice([2, 3])
    keys = r.sample([k for _, k in SHAPES], period)
    seq = (keys * 4)[: BAND[band]["pattern_len"]]
    nxt = keys[len(seq) % period]
    prompt = "모양이 규칙대로 이어져요. ?에 올 모양은 무엇일까요?"
    visual = S.pattern_row(seq, tail="?")
    correct = next(name for name, k in SHAPES if k == nxt)
    wrongs = [name for name, k in SHAPES if k != nxt][:3]
    exp = f"{' · '.join(next(name for name, k in SHAPES if k == x) for x in keys)} 순서가 되풀이돼요."
    return item("pattern", prompt, correct, wrongs, exp, visual)


def repeat_count_item(band, day, idx):
    """규칙에서 되풀이되는 한 묶음의 길이 (ABAB → 2)."""
    r = rng(band, day, idx, "repeat")
    period = 2 if band <= 2 else 3
    kinds = r.sample([k for _, k, _ in KINDS], period)
    seq = (kinds * 4)[: period * 2]
    prompt = "같은 모양이 몇 개씩 되풀이될까요?"
    visual = S.pattern_row(seq, tail=None)
    exp = f"{period}개씩 되풀이돼요."
    return item("pattern", prompt, period, num_wrongs(period, lo=1), exp, visual)


# ---------------------------------------------------------------- 세트
DAY_TITLES = {
    1: ["그림을 세어 봐요", "많고 적음을 견주어요", "모양을 찾아요", "줄을 세어 봐요", "규칙을 찾아요"],
    2: ["수를 세고 모아요", "저울로 견주어요", "같은 모양끼리", "앞에서 몇 번째", "되풀이되는 규칙"],
    3: ["10칸으로 세어요", "몇 개 더 많을까", "각을 세어 봐요", "처음과 끝", "모양 규칙"],
    4: ["큰 수까지 세어요", "개수 차이를 찾아요", "가장 많은 모양", "크기를 견주어요", "수 규칙"],
}


def make_day(band, day, seen=None):
    seen = seen if seen is not None else set()
    items = []
    plans = [("count", 5), ("compare", 4), ("shape", 4), ("order", 3), ("pattern", 4)]
    count_fns = [count_item, ten_frame_item, merge_item, make_ten_item]
    compare_fns = [pan_item, more_item, same_item, diff_item]
    shape_fns = [shape_count_item, shape_name_item, shape_double_item, many_shape_item]
    order_fns = [order_item, order_kind_item, first_last_item, size_item]
    pattern_fns = [pattern_item, number_pattern_item, pattern_shape_item, repeat_count_item]
    table = {"count": count_fns, "compare": compare_fns, "shape": shape_fns,
             "order": order_fns, "pattern": pattern_fns}
    for area, n in plans:
        fns = table[area]
        for i in range(n):
            fn = fns[(day + i) % len(fns)]
            it = fn(band, day, i)
            salt = 1
            while (it["prompt"], it["visual"]) in seen and salt < 40:
                it = fn(band, day + 31 * salt, i)
                salt += 1
            seen.add((it["prompt"], it["visual"]))
            items.append(it)
    return items


def set_doc(band):
    # 문제집(days.html)은 한 단계 아래 폴더에서 열리므로 그림 경로를 맞춰 준다
    S.set_gem_base("../assets/gemlings/")
    S.use_gem(None)
    S.reset_gem_cycle()
    days = []
    seen = set()
    for day in range(1, 6):
        items = make_day(band, day, seen)
        for i, it in enumerate(items, 1):
            it["id"] = f"k7b{band}d{day}q{i:02d}"
        days.append({"day": day, "title": DAY_TITLES[band][day - 1], "items": items})
    return {
        "grade": "k7",
        "band": band,
        "levelName": ["준비 시작", "감각 자람", "학교 준비", "입학 준비 완료"][band - 1],
        "range": ["1~5까지 세기·비교·모양·순서·규칙", "1~10까지 세기·비교·모양·순서·규칙",
                  "1~15까지 세기·10칸 상자·모양 세기·규칙", "1~20까지 세기·개수 차이·수 규칙"][band - 1],
        "days": days,
    }
