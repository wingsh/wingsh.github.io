#!/usr/bin/env python3
"""books.json / books.js 생성 — 진단 문항(7세 15 · 초1~2 24 · 초3~6 30)을 넣는다.

    python3 worksheet/build_books.py

- 문항 원본: worksheet/gen/diag_*.py (정답·보기·오답 이유를 파이썬이 만든다)
- 교재 카탈로그(grades)는 기존 books.json 값을 그대로 두고 7세(k7)만 새로 붙인다.
- bands 는 문항 수에 맞춰 다시 계산한다(빈 구간·겹침 없이 0~총문항을 4단계로).
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE / "gen"))

import diag_g12  # noqa: E402
import diag_g34  # noqa: E402
import diag_g56  # noqa: E402

BAND_LABELS = [
    ("1단계 · 기초 다지기", "계산 한 가지를 확실히 하는 게 먼저예요."),
    ("2단계 · 기본 탄탄", "개념은 잡혔어요. 문제로 확인하는 연습이 필요해요."),
    ("3단계 · 실력 키우기", "기본은 돼요. 긴 문제로 넓혀 볼 때예요."),
    ("4단계 · 응용·도전", "쉬운 문제는 지루해요, 생각을 길게 쓰는 문제로 가요."),
]
K7_BAND_LABELS = [
    ("1단계 · 준비 시작", "그림 세기부터 천천히 놀이처럼 시작해요."),
    ("2단계 · 감각 자람", "세기와 비교가 익숙해지고 있어요. 모양·순서로 넓혀요."),
    ("3단계 · 학교 준비", "그림을 보고 스스로 판단하는 힘이 붙었어요."),
    ("4단계 · 입학 준비 완료", "규칙과 순서까지 잘 잡혀요. 예비초등 연산으로 넘어가요."),
]

AREA_ORDER = ["calc", "concept", "literacy", "thinking"]
K7_AREA_ORDER = ["count", "compare", "shape", "order", "pattern"]
AREA_LABELS = {
    "calc": "단순 연산",
    "concept": "개념 이해",
    "literacy": "수학 문해력",
    "thinking": "응용·사고력",
    "count": "수 세기",
    "compare": "많고 적음",
    "shape": "모양·도형",
    "order": "순서",
    "pattern": "규칙 찾기",
}

TARGET = {
    "k7": {"count": 3, "compare": 3, "shape": 3, "order": 3, "pattern": 3},
    "1": {"calc": 6, "concept": 6, "literacy": 6, "thinking": 6},
    "2": {"calc": 6, "concept": 6, "literacy": 6, "thinking": 6},
    "3": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "4": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "5": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
    "6": {"calc": 8, "concept": 7, "literacy": 7, "thinking": 8},
}

INTRO = {
    "k7": "그림 15문제예요. 글을 읽기 어려우면 부모님이 문제를 읽어주셔도 좋아요. 모르는 문제는 ‘모르겠어요’를 눌러도 괜찮아요.",
    "1": "초1 24문제예요. 1학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
    "2": "초2 24문제예요. 2학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
    "3": "초3 30문제예요. 3학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
    "4": "초4 30문제예요. 4학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
    "5": "초5 30문제예요. 5학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
    "6": "초6 30문제예요. 6학년 때 배운 곳까지 풀어 보면 지금 단계를 알려 줄게요. 중간에 한 번 쉬어가요.",
}


def bands_for(total, k7=False):
    """0~total 을 4단계로 나눈다. 아래 단계일수록 폭이 넓고, 마지막은 total 까지."""
    cuts = [round(total * f) for f in (0.30, 0.55, 0.78)]
    edges = [0] + cuts + [total]
    labels = K7_BAND_LABELS if k7 else BAND_LABELS
    out = []
    for i in range(4):
        lo, hi = edges[i], edges[i + 1] - 1 if i < 3 else total
        if i == 3:
            hi = total
        out.append({
            "band": str(i + 1),
            "min": lo,
            "max": hi,
            "label": labels[i][0],
            "summary": labels[i][1],
        })
    # 단계 사이에 빈 구간·겹침이 없어야 한다
    for i in range(3):
        assert out[i]["max"] + 1 == out[i + 1]["min"], out
    assert out[0]["min"] == 0 and out[3]["max"] == total
    return out


K7_BOOKS = {
    "label": "7세 · 입학 전",
    "tracks": {
        "calc": {
            "label": "연산",
            "books": [
                {"id": "k7_calc_giP1", "title": "기적의 계산법 P1", "publisher": "길벗스쿨", "level": 0,
                 "focus": ["calc"], "desc": "5~7세 · 10까지의 수, 수의 순서와 크기 비교"},
                {"id": "k7_calc_giP2", "title": "기적의 계산법 P2", "publisher": "길벗스쿨", "level": 0,
                 "focus": ["calc"], "desc": "5~7세 · 5까지의 덧셈과 뺄셈"},
                {"id": "k7_calc_somaK", "title": "소마셈 K1~K8", "publisher": "소마", "level": 0,
                 "focus": ["calc"], "desc": "5·6·7세 · 구체물로 익히는 10~50까지 더하기·빼기"},
                {"id": "k7_calc_preGijeok1", "title": "기적의 계산법 예비초등 1권", "publisher": "길벗스쿨", "level": 1,
                 "focus": ["calc"], "desc": "예비초등 · 10까지의 수와 수직선, +, - 기호"},
            ],
        },
        "basic": {
            "label": "기본교과",
            "books": [
                {"id": "k7_basic_yuaB", "title": "기적의 유아수학 B단계", "publisher": "길벗스쿨", "level": 0,
                 "focus": ["concept"], "desc": "4~7세 · 구조적 수 세기와 수의 기초"},
                {"id": "k7_basic_yuaC", "title": "기적의 유아수학 C단계", "publisher": "길벗스쿨", "level": 1,
                 "focus": ["concept"], "desc": "4~7세 · 10~50까지 수와 덧셈·뺄셈의 원리"},
                {"id": "k7_basic_factoKidsA", "title": "팩토 키즈 기본A", "publisher": "매스티안", "level": 1,
                 "focus": ["concept"], "desc": "7세~초1 · 수·퍼즐·측정 개념 기본서"},
            ],
        },
        "deep": {
            "label": "심화·준심화",
            "books": [
                {"id": "k7_deep_factoKinderD", "title": "팩토 킨더 D", "publisher": "매스티안", "level": 1,
                 "focus": ["apply"], "desc": "6~7세 · 연산·공간 영역"},
                {"id": "k7_deep_factoKidsRespA", "title": "팩토 키즈 응용A", "publisher": "매스티안", "level": 2,
                 "focus": ["apply"], "desc": "7세~초1 · 수·퍼즐·측정 응용"},
            ],
        },
        "thinking": {
            "label": "사고력",
            "books": [
                {"id": "k7_think_factoKinderA", "title": "팩토 킨더 A", "publisher": "매스티안", "level": 0,
                 "focus": ["thinking"], "desc": "6~7세 · 측정·수"},
                {"id": "k7_think_factoKinderB", "title": "팩토 킨더 B", "publisher": "매스티안", "level": 0,
                 "focus": ["thinking"], "desc": "6~7세 · 퍼즐·기하"},
                {"id": "k7_think_factoKinderC", "title": "팩토 킨더 C", "publisher": "매스티안", "level": 1,
                 "focus": ["thinking"], "desc": "6~7세 · 규칙·문제해결력"},
            ],
        },
    },
}
LADDER_TRACKS = {"calc": "연산", "basic": "기본교과", "deep": "심화·준수", "thinking": "사고력"}


def add_k7_grade(data):
    g = K7_BOOKS
    ladder = []
    for track in ("calc", "basic", "deep", "thinking"):
        for b in g["tracks"][track]["books"]:
            ladder.append({**b, "track": track})
    ladder.sort(key=lambda b: (b["level"], b["id"]))
    data["grades"]["k7"] = {"label": g["label"], "tracks": g["tracks"], "ladder": ladder}


def build():
    data = json.loads((ROOT / "books.json").read_text(encoding="utf-8"))
    sets = {
        "k7": diag_g12.k7_questions(),
        "1": diag_g12.g1_questions(),
        "2": diag_g12.g2_questions(),
        "3": diag_g34.g3_questions(),
        "4": diag_g34.g4_questions(),
        "5": diag_g56.g5_questions(),
        "6": diag_g56.g6_questions(),
    }
    problems = []
    total = 0
    for g, qs in sets.items():
        want = TARGET[g]
        got = {}
        for q in qs:
            got[q["area"]] = got.get(q["area"], 0) + 1
        if got != want:
            problems.append(f"{g}: 영역 문항 수 {got} (목표 {want})")
        ids = [q["id"] for q in qs]
        if len(ids) != len(set(ids)):
            problems.append(f"{g}: 문항 id 중복")
        for q in qs:
            if len(q["choices"]) != 4:
                problems.append(f"{q['id']}: 보기 {len(q['choices'])}개")
            if not (0 <= q["answer"] < len(q["choices"])):
                problems.append(f"{q['id']}: 정답 인덱스 {q['answer']}")
            if len(q["trap"]) != len(q["choices"]):
                problems.append(f"{q['id']}: trap 길이 불일치")
        n = len(qs)
        check = data["level_check"].get(g)
        if check is None:
            data["level_check"][g] = {}
        data["level_check"][g] = {
            "intro": INTRO[g],
            "areas": [{"key": a, "label": AREA_LABELS[a]} for a in (K7_AREA_ORDER if g == "k7" else AREA_ORDER)],
            "bands": bands_for(n, k7=(g == "k7")),
            "questions": qs,
        }
        total += n
        vis = sum(1 for q in qs if q["visual"])
        print(f"{g}: {n}문항 (그림 {vis}개) · bands {[ (b['min'], b['max']) for b in data['level_check'][g]['bands'] ]}")
    add_k7_grade(data)
    data["meta"]["version"] = "4.0.0"
    data["meta"]["note"] = (
        "4갈래 교재 카탈로그 + 진단 문항 v4. 7세(15문항·그림 중심)와 초1~2(24문항)·초3~6(30문항). "
        "2026-12-12 확장: 7세 교재(기적의 계산법 P1/P2·예비초등 1권, 소마셈 K, 기적의 유아수학 B/C, 팩토 킨더·키즈) 실출간 확인."
    )
    if problems:
        print("\n❌", len(problems), "건")
        for p in problems:
            print(" -", p)
        return 1
    (ROOT / "books.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    js = (
        "/* Embedded books.json (v%s).\n"
        "   A plain books.json copy also ships next to this file; this embed exists so\n"
        "   the app works from file:// where fetch() of a local JSON is blocked. */\n"
        "window.BOOKS_DATA = %s;\n" % (data["meta"]["version"], json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    )
    (ROOT / "books.js").write_text(js, encoding="utf-8")
    print(f"\n✅ books.json / books.js 갱신 · 진단 {total}문항")
    return 0


if __name__ == "__main__":
    sys.exit(build())
