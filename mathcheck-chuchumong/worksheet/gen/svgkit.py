"""진단·문제집에 넣는 인라인 SVG 그림 도구.

- 모든 함수는 XML 조각(str) 하나를 돌려준다 (viewBox 기준, 폭은 CSS가 100%로 늘린다).
- 바깥 참조·스크립트·폰트 파일 없이 어디서든 그려지도록 도형만 쓴다.
- 글자는 svg 안 <text>로 넣되 크기는 viewBox 단위(작게)로 잡는다.
"""

import math

PAL = {
    "ink": "#2f3542",
    "soft": "#8a94a6",
    "line": "#ffb03a",
    "blue": "#4a90e2",
    "green": "#3fbf7f",
    "red": "#ff6b6b",
    "purple": "#9b7ede",
    "yellow": "#ffd166",
    "sky": "#bfe3ff",
    "cream": "#fff4d6",
    "leaf": "#5bc48b",
    "brown": "#b07d4a",
    "pink": "#ff9fc3",
    "gray": "#dfe4ec",
}


def _attrs(**kw):
    out = []
    for k, v in kw.items():
        if v is None:
            continue
        out.append(f'{k.replace("_", "-")}="{v}"')
    return " ".join(out)


def svg(w, h, body, label=""):
    aria = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return (
        f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" {aria} '
        f'preserveAspectRatio="xMidYMid meet">{body}</svg>'
    )


def text(x, y, s, size=13, color=None, anchor="middle", weight="700"):
    return (
        f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
        f'font-weight="{weight}" fill="{color or PAL["ink"]}">{s}</text>'
    )


# ---------------------------------------------------------------- 기본 도형
def circle(cx, cy, r, fill, stroke=None, sw=2):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"' + (
        f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    ) + "/>"


def star(cx, cy, r, fill, stroke=None, sw=None):
    """별 — 테두리를 함께 그린다(테두리 없으면 배경에 묻혀 모양이 안 보인다)."""
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append(f"{cx + rr * math.cos(ang):.1f},{cy + rr * math.sin(ang):.1f}")
    stroke = stroke if stroke is not None else "#c88200"
    sw = sw if sw is not None else max(1.8, r * 0.17)
    return (
        f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="{stroke}" '
        f'stroke-width="{sw:.1f}" stroke-linejoin="round"/>'
    )


def apple(cx, cy, r=9):
    return (
        circle(cx, cy, r, PAL["red"])
        + f'<path d="M{cx} {cy - r} q2 -5 6 -6" stroke="{PAL["brown"]}" stroke-width="2" fill="none" stroke-linecap="round"/>'
        + f'<ellipse cx="{cx + 6}" cy="{cy - r - 2}" rx="4.5" ry="2.6" fill="{PAL["leaf"]}" transform="rotate(-25 {cx + 6} {cy - r - 2})"/>'
    )


def egg(cx, cy, r=9):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{r * 0.8}" ry="{r}" fill="{PAL["cream"]}" stroke="{PAL["brown"]}" stroke-width="1.4"/>'


def balloon(cx, cy, r=9):
    return (
        f'<ellipse cx="{cx}" cy="{cy}" rx="{r * 0.85}" ry="{r}" fill="{PAL["pink"]}"/>'
        + f'<path d="M{cx} {cy + r} q0 7 -3 12" stroke="{PAL["soft"]}" stroke-width="1.6" fill="none"/>'
    )


def block(cx, cy, s=16, fill=None):
    fill = fill or PAL["blue"]
    return f'<rect x="{cx - s / 2}" y="{cy - s / 2}" width="{s}" height="{s}" rx="3" fill="{fill}"/>'


def fish(cx, cy, r=9, fill=None):
    fill = fill or PAL["sky"]
    return (
        f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{r * 0.62}" fill="{fill}" stroke="{PAL["blue"]}" stroke-width="1.4"/>'
        + f'<polygon points="{cx - r},{cy} {cx - r - 6},{cy - 5} {cx - r - 6},{cy + 5}" fill="{fill}" stroke="{PAL["blue"]}" stroke-width="1.4"/>'
        + circle(cx + r * 0.45, cy - 1.5, 1.6, PAL["ink"])
    )


def flower(cx, cy, r=7, fill=None):
    fill = fill or PAL["purple"]
    petals = "".join(
        circle(cx + 5.2 * math.cos(i * math.pi / 2.5), cy + 5.2 * math.sin(i * math.pi / 2.5), r * 0.6, fill)
        for i in range(5)
    )
    return petals + circle(cx, cy, 3.4, PAL["yellow"])


def crown(cx, cy, s=9):
    return f'<polygon points="{cx - s},{cy + s * 0.6} {cx - s},{cy - s * 0.5} {cx - s / 2},{cy} {cx},{cy - s} {cx + s / 2},{cy} {cx + s},{cy - s * 0.5} {cx + s},{cy + s * 0.6}" fill="{PAL["yellow"]}" stroke="{PAL["line"]}" stroke-width="1.2"/>'


SHAPE_PATHS = {
    "circle": lambda cx, cy, r, fill, stroke: circle(cx, cy, r, fill, stroke, 2),
    "triangle": lambda cx, cy, r, fill, stroke: f'<polygon points="{cx},{cy - r} {cx + r * 0.95},{cy + r * 0.75} {cx - r * 0.95},{cy + r * 0.75}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>',
    "square": lambda cx, cy, r, fill, stroke: f'<rect x="{cx - r * 0.86}" y="{cy - r * 0.86}" width="{r * 1.72}" height="{r * 1.72}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="2"/>',
    "rect": lambda cx, cy, r, fill, stroke: f'<rect x="{cx - r}" y="{cy - r * 0.62}" width="{r * 2}" height="{r * 1.24}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="2"/>',
    "pentagon": lambda cx, cy, r, fill, stroke: '<polygon points="%s" fill="%s" stroke="%s" stroke-width="2"/>'
    % (
        " ".join(
            f"{cx + r * math.cos(-math.pi / 2 + i * 2 * math.pi / 5):.1f},{cy + r * math.sin(-math.pi / 2 + i * 2 * math.pi / 5):.1f}"
            for i in range(5)
        ),
        fill,
        stroke,
    ),
    "hexagon": lambda cx, cy, r, fill, stroke: '<polygon points="%s" fill="%s" stroke="%s" stroke-width="2"/>'
    % (
        " ".join(
            f"{cx + r * math.cos(i * math.pi / 3):.1f},{cy + r * math.sin(i * math.pi / 3):.1f}"
            for i in range(6)
        ),
        fill,
        stroke,
    ),
    "star": lambda cx, cy, r, fill, stroke: star(cx, cy, r, fill, stroke, 2),
}


def shape(name, cx, cy, r=16, fill="none", stroke=None):
    stroke = stroke or PAL["ink"]
    return SHAPE_PATHS[name](cx, cy, r, fill, stroke)


# ---------------------------------------------------------------- 1. 세기
def count_row(n, kind="apple", per_row=5, cell=34, label=""):
    """같은 그림 n개를 줄 맞춰 늘어놓는다 (세기 문제).

    젬링즈('gem')는 비율이 다른 그림이라 칸을 좀 더 넓혀 캐릭터가 크게 보이게 한다.
    """
    if kind == "gem":
        cell = max(cell, 46)
    rows = max(1, math.ceil(n / per_row))
    cols = min(n, per_row)
    w = cols * cell + 24
    h = rows * cell + 16
    body = ""
    for i in range(n):
        r, c = divmod(i, per_row)
        body += _glyph(kind, 24 + cell * c + cell / 2 - 6, 20 + cell * r + cell / 2 - 4, 10)
    return svg(w, h, body, label or f"그림 {n}개")


def compare_pan(scales):
    """양팔저울: 왼쪽/오른쪽 접시에 든 개수. 기울어진 모양으로 많고 적음을 묻는다.

    scales = (left_count, right_count, kind) — 많은 쪽이 아래로 내려간다.
    """
    L, R, kind = scales
    tilt = 8 if L > R else (-8 if R > L else 0)
    w, h = 260, 128
    cx, cy = 130, 34
    body = (
        f'<line x1="{cx}" y1="{cy}" x2="{cx - 70}" y2="{cy + tilt}" stroke="{PAL["ink"]}" stroke-width="3"/>'
        f'<line x1="{cx}" y1="{cy}" x2="{cx + 70}" y2="{cy - tilt}" stroke="{PAL["ink"]}" stroke-width="3"/>'
        f'<line x1="{cx}" y1="{cy - 2}" x2="{cx}" y2="{h - 14}" stroke="{PAL["ink"]}" stroke-width="3"/>'
        f'<rect x="{cx - 34}" y="{h - 16}" width="68" height="8" rx="4" fill="{PAL["gray"]}"/>'
        + circle(cx, cy, 4, PAL["ink"])
    )
    draws = {"apple": apple, "egg": egg, "balloon": balloon, "fish": fish}
    draw = draws.get(kind, apple)
    for side, (n, x0, y0) in {"L": (L, cx - 70, cy + tilt), "R": (R, cx + 70, cy - tilt)}.items():
        body += f'<line x1="{x0}" y1="{y0}" x2="{x0}" y2="{y0 + 14}" stroke="{PAL["soft"]}" stroke-width="1.5"/>'
        body += f'<path d="M{x0 - 26} {y0 + 14} q26 12 52 0" fill="none" stroke="{PAL["soft"]}" stroke-width="2"/>'
        for i in range(n):
            body += draw(x0 - 16 + (i % 4) * 10, y0 + 28 + (i // 4) * 9, 5)
    return svg(w, h, body, "양팔저울")


def more_less_row(a, b, kind="apple"):
    """위/아래 두 줄로 개수를 비교하는 그림."""
    draws = {"apple": apple, "fish": fish, "star": star, "balloon": balloon}
    draw = draws.get(kind, apple)
    cell = 26
    w = max(a, b) * cell + 40
    h = 4 * cell + 18
    body = ""
    for row, n in enumerate((a, b)):
        y = 20 + row * (2 * cell)
        body += f'<rect x="6" y="{y - 14}" width="{w - 12}" height="{2 * cell - 4}" rx="10" fill="{"#f4f8ff" if row == 0 else "#fff8ec"}"/>'
        for i in range(n):
            body += draw(26 + i * cell, y + 8, 9)
    return svg(w, h, body, "두 줄 비교")


# ---------------------------------------------------------------- 2. 규칙 (패턴)
def pattern_row(items, tail="?", cell=40):
    """items: 그리기 함수 이름 목록. 끝에 ? 칸을 붙인다 (tail=None 이면 붙이지 않음)."""
    seq = list(items) + ([] if tail is None else [tail])
    w = len(seq) * cell + 20
    h = cell + 26
    body = ""
    for i, name in enumerate(seq):
        x = 20 + i * cell + cell / 2 - 6
        if name in SHAPE_PATHS:
            body += f'<g data-k="{name}">' + shape(name, x, h / 2 - 2, 14, fill=PAL["sky"]) + "</g>"
        elif name == "?":
            body += f'<rect x="{x - 15}" y="{h / 2 - 17}" width="30" height="30" rx="7" fill="#fff" stroke="{PAL["line"]}" stroke-width="2" stroke-dasharray="4 3"/>'
            body += text(x, h / 2 + 6, "?", 18, PAL["line"])
        else:
            body += _glyph(name, x, h / 2 - 2, 9)
    return svg(w, h, body, "규칙 그림")


def _glyph(name, cx, cy, r):
    return f'<g data-k="{name}">' + _glyph_inner(name, cx, cy, r) + "</g>"


# 젬링즈 12명 — '젬링즈가 몇 마리' 문제에 한 마리씩 다른 친구가 나오게 돌려 쓴다.
# 캐릭터 id(g01~g12) → assets/gemlings/ 의 공식 PNG 파일 (gemlings.js 의 GEMLINGS 와 같은 그림)
GEM_FILES = {
    "g01": "2-g01.png",   # 10월 깡총링 (홀랜드 롭이어)
    "g02": "3-g02.png",   # 3월 멍멍링 (허스키)
    "g03": "4-g03.png",   # 2월 냐옹링 (카라칼)
    "g04": "5-g04.png",   # 7월 여우링 (사막여우)
    "g05": "6-g05.png",   # 11월 곰곰링 (반달가슴곰)
    "g06": "7-g06.png",   # 8월 다람링 (하늘다람쥐)
    "g07": "8-g07.png",   # 4월 양양링 (발레 블랙노즈)
    "g08": "9-g08.png",   # 6월 사슴링 (백사슴)
    "g09": "10-g09.png",  # 12월 삐약링 (흰올빼미)
    "g10": "11-g10.png",  # 9월 햄찌링 (친칠라)
    "g11": "12-g11.png",  # 5월 판다링 (레서판다)
    "g12": "13-g12.png",  # 1월 호랑링 (백호)
}
GEM_CHARS = list(GEM_FILES)   # 돌아가며 나오는 순서 (12명 전부 한 번씩)
GEM_BASE = "assets/gemlings/"   # index.html(진단) 기준. 문제집은 set_gem_base 로 바꾼다.
_gem_index = 0
_fixed_gem = None   # 규칙(패턴) 문제에서는 같은 친구가 되풀이되어야 한다


def use_gem(cid=None):
    """패턴 그림에서 되풀이할 캐릭터를 고정한다. None 이면 다시 돌아가며 쓴다.

    cid 는 'g07' 같은 캐릭터 id 또는 '8-g07.png' 같은 파일 이름 둘 다 받는다.
    """
    global _fixed_gem
    if cid and cid not in GEM_FILES:
        for key, name in GEM_FILES.items():
            if name == cid:
                cid = key
                break
    _fixed_gem = cid


def set_gem_base(base):
    global GEM_BASE
    GEM_BASE = base


def reset_gem_cycle():
    global _gem_index
    _gem_index = 0


def gem(cx, cy, r=10):
    """젬링즈 한 마리 — 12명이 순서대로 돌아가며 나온다.

    7세 세기·비교·규칙 문제에서 '젬링즈가 몇 마리일까'로 쓸 때만 넣는다.
    """
    global _gem_index
    if _fixed_gem:
        cid = _fixed_gem
    else:
        cid = GEM_CHARS[_gem_index % len(GEM_CHARS)]
        _gem_index += 1
    fname = GEM_FILES.get(cid) or GEM_FILES[GEM_CHARS[0]]
    s = r * 3.6
    return (
        f'<image href="{GEM_BASE}{fname}" x="{cx - s / 2:.1f}" y="{cy - s / 2:.1f}" '
        f'width="{s:.1f}" height="{s:.1f}" preserveAspectRatio="xMidYMid meet"/>'
    )


def _glyph_inner(name, cx, cy, r):
    if name == "gem":
        return gem(cx, cy, r)
    if name == "apple":
        return apple(cx, cy, r)
    if name == "star":
        return star(cx, cy, r + 1, PAL["yellow"], "#c88200", 2.0)
    if name == "balloon":
        return balloon(cx, cy, r)
    if name == "fish":
        return fish(cx, cy, r)
    if name == "flower":
        return flower(cx, cy, r)
    if name == "crown":
        return crown(cx, cy, r)
    if name == "dot":
        return circle(cx, cy, r * 0.55, PAL["purple"])
    return block(cx, cy, r * 1.6, PAL["green"])


# ---------------------------------------------------------------- 3. 순서
def line_up(names, marked=None, cell=46):
    """동물/아이콘이 한 줄로 서 있고, marked 번째(0부터)에 표시."""
    w = len(names) * cell + 24
    h = 92
    body = f'<rect x="8" y="{h - 24}" width="{w - 16}" height="10" rx="5" fill="{PAL["gray"]}"/>'
    for i, name in enumerate(names):
        cx = 8 + cell / 2 + i * cell
        body += _glyph(name, cx, h - 44, 11)
        if marked is not None and i == marked:
            body += f'<path d="M{cx} 14 l-8 -8 h16 z" fill="{PAL["red"]}"/>'
            body += circle(cx, h - 44, 20, "none", PAL["red"], 2)
    return svg(w, h, body, "줄 서기")


def ordinal_row(n, target=3, kind="dot"):
    """n칸 중 target번째(1부터)만 색칠한 띠 — '몇째' 묻기."""
    w = n * 26 + 20
    h = 50
    body = ""
    for i in range(1, n + 1):
        fill = PAL["line"] if i == target else "#f1f4f9"
        body += f'<rect x="{10 + (i - 1) * 26}" y="12" width="22" height="22" rx="6" fill="{fill}" stroke="{PAL["soft"]}" stroke-width="1.2"/>'
    return svg(w, h, body, "순서 띠")


# ---------------------------------------------------------------- 4. 수직선
def number_line(lo, hi, step=1, point=None, jump=None, w=None, marks=True):
    w = w or max(220, (hi - lo) * 14 + 60)
    h = 96
    x0, x1 = 34, w - 26
    body = f'<line x1="{x0}" y1="58" x2="{x1}" y2="58" stroke="{PAL["ink"]}" stroke-width="2.5"/>'
    body += f'<polygon points="{x1 + 6},58 {x1 - 4},53 {x1 - 4},63" fill="{PAL["ink"]}"/>'
    for v in range(lo, hi + 1, step):
        x = x0 + (x1 - x0) * (v - lo) / max(1, (hi - lo))
        body += f'<line x1="{x:.1f}" y1="53" x2="{x:.1f}" y2="63" stroke="{PAL["ink"]}" stroke-width="2"/>'
        if marks:
            body += text(f"{x:.1f}", 76, str(v), 12)
    if point is not None:
        x = x0 + (x1 - x0) * (point - lo) / max(1, (hi - lo))
        body += f'<path d="M{x:.1f} 24 l-7 10 h14 z" fill="{PAL["red"]}"/>'
        body += text(f"{x:.1f}", 18, str(point), 12, PAL["red"])
    if jump is not None:
        a, b = jump
        xa = x0 + (x1 - x0) * (a - lo) / max(1, (hi - lo))
        xb = x0 + (x1 - x0) * (b - lo) / max(1, (hi - lo))
        body += (
            f'<path d="M{xa:.1f} 44 q{(xb - xa) / 2:.1f} -26 {xb - xa:.1f} 0" fill="none" stroke="{PAL["blue"]}" stroke-width="2" stroke-dasharray="5 4"/>'
        )
    return svg(w, h, body, "수직선")


# ---------------------------------------------------------------- 5. 시계
def clock(h, m, size=140, label=None):
    w = hgt = size
    cx = cy = size / 2
    r = size / 2 - 8
    body = circle(cx, cy, r, "#fff", PAL["ink"], 3)
    for i in range(1, 13):
        ang = math.pi / 2 - i * 2 * math.pi / 12
        x1 = cx + math.cos(ang) * (r - 6)
        y1 = cy - math.sin(ang) * (r - 6)
        x2 = cx + math.cos(ang) * (r - 13)
        y2 = cy - math.sin(ang) * (r - 13)
        body += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{PAL["ink"]}" stroke-width="3"/>'
        body += text(cx + math.cos(ang) * (r - 24), cy - math.sin(ang) * (r - 24) + 4, str(i), 12)
    ha = math.pi / 2 - ((h % 12) + m / 60) * 2 * math.pi / 12
    ma = math.pi / 2 - m * 2 * math.pi / 60
    body += f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ha) * r * 0.5:.1f}" y2="{cy - math.sin(ha) * r * 0.5:.1f}" stroke="{PAL["ink"]}" stroke-width="5" stroke-linecap="round"/>'
    body += f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ma) * r * 0.78:.1f}" y2="{cy - math.sin(ma) * r * 0.78:.1f}" stroke="{PAL["blue"]}" stroke-width="3.4" stroke-linecap="round"/>'
    body += circle(cx, cy, 4, PAL["ink"])
    return svg(w, hgt, body, label or f"{h}시 {m}분 시계")


# ---------------------------------------------------------------- 6. 분수
def fraction_bar(parts, filled, w=210, h=54, label=""):
    body = ""
    for i in range(parts):
        x = 10 + i * ((w - 20) / parts)
        body += f'<rect x="{x:.1f}" y="10" width="{(w - 20) / parts:.1f}" height="{h - 20}" fill="{PAL["line"] if i < filled else "#fff"}" stroke="{PAL["ink"]}" stroke-width="1.6"/>'
    return svg(w, h, body, label or f"{parts}조각 중 {filled}조각")


def fraction_circle(parts, filled, size=140, label=""):
    cx = cy = size / 2
    r = size / 2 - 8
    body = ""
    for i in range(parts):
        a0 = -math.pi / 2 + i * 2 * math.pi / parts
        a1 = a0 + 2 * math.pi / parts
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        large = 1 if 2 * math.pi / parts > math.pi else 0
        fill = PAL["line"] if i < filled else "#fff"
        body += f'<path d="M{cx} {cy} L{x0:.1f} {y0:.1f} A{r} {r} 0 {large} 1 {x1:.1f} {y1:.1f} Z" fill="{fill}" stroke="{PAL["ink"]}" stroke-width="1.6"/>'
    return svg(size, size, body, label or f"{parts}조각 중 {filled}조각")


# ---------------------------------------------------------------- 7. 도형 각도
def triangle_angles(a=None, b=None, c=None, labels=True, size=190):
    """세 각 중 두 개만 숫자로 적고 나머지를 ? 로 (삼각형 세 각의 합)."""
    pts = [(size * 0.12, size * 0.86), (size * 0.92, size * 0.86), (size * 0.42, size * 0.14)]
    body = f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{PAL["sky"]}" fill-opacity="0.55" stroke="{PAL["ink"]}" stroke-width="2.5"/>'
    vals = [a, b, c]
    for (x, y), v, anchor in zip(pts, vals, ["start", "end", "middle"]):
        if v is None:
            body += text(x + (14 if anchor == "start" else -14 if anchor == "end" else 0), y + (18 if anchor != "middle" else -12), "?", 17, PAL["red"])
        elif labels:
            body += text(x + (16 if anchor == "start" else -16 if anchor == "end" else 0), y + (16 if anchor != "middle" else -14), f"{v}°", 14)
    return svg(size, size, body, "삼각형 각도")


def angle_pair(deg_a, deg_b, size=210):
    """두 각을 나란히 그려 크기를 비교한다 (각도기 없이 눈으로)."""
    h = size * 0.7
    body = ""
    for i, deg in enumerate((deg_a, deg_b)):
        ox = 18 + i * (size / 2)
        oy = h - 22
        L = size / 2 - 40
        body += f'<line x1="{ox}" y1="{oy}" x2="{ox + L}" y2="{oy}" stroke="{PAL["soft"]}" stroke-width="2"/>'
        rad = math.radians(deg)
        body += f'<line x1="{ox}" y1="{oy}" x2="{ox + L * math.cos(rad):.1f}" y2="{oy - L * math.sin(rad):.1f}" stroke="{PAL["blue"]}" stroke-width="3"/>'
        ar = 26
        a1x, a1y = ox + ar, oy
        a2x, a2y = ox + ar * math.cos(rad), oy - ar * math.sin(rad)
        body += f'<path d="M{a1x} {a1y} A{ar} {ar} 0 0 0 {a2x:.1f} {a2y:.1f}" fill="none" stroke="{PAL["red"]}" stroke-width="2"/>'
        body += text(ox + 10, h - 6, "가" if i == 0 else "나", 13)
    return svg(size, h, body, "두 각 비교")


def right_triangle_legs(base=None, height=None, size=200, hyp="?"):
    pts = [(size * 0.12, size * 0.84), (size * 0.92, size * 0.84), (size * 0.12, size * 0.18)]
    body = f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="#eaf4ff" stroke="{PAL["ink"]}" stroke-width="2.4"/>'
    body += f'<rect x="{pts[0][0]}" y="{pts[0][1] - 16}" width="16" height="16" fill="none" stroke="{PAL["soft"]}" stroke-width="1.6"/>'
    if base is not None:
        body += text((pts[0][0] + pts[1][0]) / 2, pts[1][1] + 20, f"{base}", 14)
    if height is not None:
        body += text(pts[0][0] - 10, (pts[0][1] + pts[2][1]) / 2, f"{height}", 14, PAL["ink"], "end")
    body += text((pts[1][0] + pts[2][0]) / 2 + 12, (pts[1][1] + pts[2][1]) / 2 - 6, hyp, 14, PAL["red"])
    return svg(size, size, body, "직각삼각형")


# ---------------------------------------------------------------- 8. 자릿값·블록
def place_value_blocks(hundreds=0, tens=0, ones=0):
    """백 모형(100)·십 모형(10)·낱개(1) — 자릿값 문제."""
    w, h = 300, 118
    body = ""
    x = 12
    for i in range(hundreds):
        body += f'<rect x="{x}" y="16" width="34" height="34" fill="{PAL["blue"]}" opacity="0.85" rx="3"/>'
        body += text(x + 17, 38, "100", 11, "#fff")
        x += 40
    x += 4 if hundreds else 0
    for i in range(tens):
        body += f'<rect x="{x}" y="16" width="8" height="76" rx="3" fill="{PAL["green"]}"/>'
        x += 12
    x += 6 if tens else 0
    for i in range(ones):
        body += f'<rect x="{x}" y="76" width="9" height="9" rx="2" fill="{PAL["line"]}"/>'
        x += 12
    return svg(w, h, body, "자릿값 블록")


def ten_frames(n, frames=2, kind="dot"):
    """10칸 상자(텐프레임)에 점 n개 — 수 감각·받아올림. kind로 그림을 바꿀 수 있다."""
    cell = 26
    w = frames * (cell * 5 + 12) + 8
    h = cell * 2 + 14
    body = ""
    k = 0
    for f in range(frames):
        ox = 8 + f * (cell * 5 + 12)
        body += f'<rect x="{ox}" y="6" width="{cell * 5}" height="{cell * 2}" rx="6" fill="#fff" stroke="{PAL["ink"]}" stroke-width="1.6"/>'
        for r in range(2):
            for c in range(5):
                cx = ox + cell / 2 + c * cell
                cy = 6 + cell / 2 + r * cell
                if k < n:
                    if kind == "dot":
                        body += f'<g data-k="dot">{circle(cx, cy, 8, PAL["blue"])}</g>'
                    else:
                        body += _glyph(kind, cx, cy, 8)
                k += 1
    return svg(w, h, body, f"10칸 상자 {n}개")


def base10_swap(tens=3, ones=6):
    """'십 모형 1개 = 낱개 10개' 비교 그림."""
    w, h = 240, 96
    body = (
        f'<rect x="14" y="22" width="9" height="64" rx="3" fill="{PAL["green"]}"/>'
        + text(42, 58, "=", 22)
    )
    for i in range(10):
        body += f'<rect x="{74 + (i % 5) * 14}" y="{34 + (i // 5) * 14}" width="10" height="10" rx="2" fill="{PAL["line"]}"/>'
    body += text(18, 100, "10", 11)
    return svg(w, h, body, "십 모형과 낱개")


def cube_stack(layers, unit=18):
    """쌓기나무: layers = 각 층의 가로·세로·높이 개수 목록(간단히 3D 상자 겹치기)."""
    w, h = 190, 150
    body = ""
    ox, oy = 26, 116
    for i in range(layers):
        for j in range(layers - i):
            x = ox + i * unit * 0.7 + j * unit * 0.55
            y = oy - i * unit * 0.5 + j * unit * 0.25
            body += f'<rect x="{x:.1f}" y="{y:.1f}" width="{unit}" height="{unit}" fill="{PAL["sky"]}" stroke="{PAL["blue"]}" stroke-width="1.2"/>'
    return svg(w, h, body, "쌓기나무")


# ---------------------------------------------------------------- 9. 그래프
def bar_graph(labels, values, unit="명", w=None, h=170, highlight=None):
    w = w or max(210, len(labels) * 52 + 40)
    body = f'<line x1="34" y1="{h - 34}" x2="{w - 10}" y2="{h - 34}" stroke="{PAL["ink"]}" stroke-width="2"/>'
    body += f'<line x1="34" y1="16" x2="34" y2="{h - 34}" stroke="{PAL["ink"]}" stroke-width="2"/>'
    top = max(values)
    for i, (lab, v) in enumerate(zip(labels, values)):
        bh = (h - 62) * v / max(1, top)
        x = 46 + i * ((w - 66) / len(labels))
        body += f'<rect x="{x:.1f}" y="{h - 34 - bh:.1f}" width="{(w - 66) / len(labels) * 0.6:.1f}" height="{bh:.1f}" rx="4" fill="{PAL["blue"] if highlight != i else PAL["line"]}"/>'
        body += text(x + (w - 66) / len(labels) * 0.3, h - 34 - bh - 6, str(v), 11)
        body += text(x + (w - 66) / len(labels) * 0.3, h - 18, str(lab), 11)
    return svg(w, h, body, "막대그래프")


def line_graph(labels, values, w=None, h=170):
    w = w or max(220, len(labels) * 44 + 40)
    top, bot = max(values), min(values)
    span = max(1, top - bot)
    pts = []
    body = ""
    for i, v in enumerate(values):
        x = 40 + i * ((w - 60) / max(1, len(labels) - 1))
        y = (h - 46) - (h - 76) * (v - bot) / span
        pts.append(f"{x:.1f},{y:.1f}")
        body += circle(x, y, 4, PAL["red"])
        body += text(x, h - 22, str(labels[i]), 11)
        body += text(x, y - 10, str(v), 11)
    body = (
        f'<line x1="34" y1="{h - 36}" x2="{w - 10}" y2="{h - 36}" stroke="{PAL["ink"]}" stroke-width="2"/>'
        f'<line x1="34" y1="16" x2="34" y2="{h - 36}" stroke="{PAL["ink"]}" stroke-width="2"/>'
        + f'<polyline points="{" ".join(pts)}" fill="none" stroke="{PAL["blue"]}" stroke-width="2.4"/>'
        + body
    )
    return svg(w, h, body, "꺾은선그래프")


def pie_chart(slices, size=170, labels=None):
    """slices = [(이름, 값)] — 비율·중심각 문제."""
    total = sum(v for _, v in slices)
    cx = cy = size / 2
    r = size / 2 - 10
    colors = [PAL["blue"], PAL["line"], PAL["green"], PAL["purple"], PAL["pink"]]
    body = ""
    a0 = -math.pi / 2
    for i, (name, v) in enumerate(slices):
        a1 = a0 + 2 * math.pi * v / total
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        large = 1 if (a1 - a0) > math.pi else 0
        body += f'<path d="M{cx} {cy} L{x0:.1f} {y0:.1f} A{r} {r} 0 {large} 1 {x1:.1f} {y1:.1f} Z" fill="{colors[i % len(colors)]}" stroke="#fff" stroke-width="1.6"/>'
        mid = (a0 + a1) / 2
        if v / total >= 0.12:
            body += text(cx + math.cos(mid) * r * 0.62, cy + math.sin(mid) * r * 0.62 + 4, name, 11, "#fff")
        a0 = a1
    return svg(size, size, body, "원그래프")


# ---------------------------------------------------------------- 10. 기타
def money_bills(counts, w=250, h=90):
    """지폐/동전 묶음: counts = [(액면, 장수)]."""
    body = ""
    x = 12
    colors = {1000: "#d8f0d8", 5000: "#ffe1b3", 10000: "#cfe3ff", 500: "#f0e0ff", 100: "#ffe8a3"}
    for value, n in counts:
        for _ in range(n):
            body += f'<rect x="{x}" y="20" width="44" height="26" rx="4" fill="{colors.get(value, PAL["gray"])}" stroke="{PAL["soft"]}" stroke-width="1"/>'
            body += text(x + 22, 38, f"{value:,}", 10)
            x += 50
    body += text(x + 10, 60, "", 10)
    return svg(max(w, x + 16), h, body, "돈 그림")


def grid_shaded(rows, cols, shaded, w=180, h=180, label=""):
    """가로 rows × 세로 cols 격자에서 shaded 칸 칠하기 (넓이·분수)."""
    cw, ch = (w - 16) / cols, (h - 16) / rows
    body = ""
    k = 0
    for r in range(rows):
        for c in range(cols):
            fill = PAL["line"] if k < shaded else "#fff"
            body += f'<rect x="{8 + c * cw:.1f}" y="{8 + r * ch:.1f}" width="{cw:.1f}" height="{ch:.1f}" fill="{fill}" stroke="{PAL["soft"]}" stroke-width="0.8"/>'
            k += 1
    return svg(w, h, body, label or f"{rows}×{cols} 격자")


def rectangle(box_w, box_h, unit_w, unit_h, w=240, h=150):
    """직사각형 가로·세로 길이 표시 (넓이)."""
    body = f'<rect x="30" y="30" width="{w - 70}" height="{h - 70}" fill="#eef6ff" stroke="{PAL["ink"]}" stroke-width="2.4"/>'
    body += text((30 + w - 40) / 2, h - 26, f"{box_w}{unit_w}", 13)
    body += text(18, (30 + h - 40) / 2, f"{box_h}{unit_h}", 13)
    return svg(w, h, body, "직사각형 넓이")


def protractor_angle(deg, size=210):
    """각도기 위 각 하나 — 각도 읽기."""
    cx, cy = size / 2, size * 0.78
    r = size * 0.4
    body = f'<path d="M{cx - r} {cy} A{r} {r} 0 0 1 {cx + r} {cy} Z" fill="#f7fbff" stroke="{PAL["soft"]}" stroke-width="1.6"/>'
    for d in range(0, 181, 10):
        rad = math.radians(d)
        x1, y1 = cx + math.cos(rad) * r, cy - math.sin(rad) * r
        x2, y2 = cx + math.cos(rad) * (r - (7 if d % 30 == 0 else 4)), cy - math.sin(rad) * (r - (7 if d % 30 == 0 else 4))
        body += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{PAL["soft"]}" stroke-width="1"/>'
    body += f'<line x1="{cx}" y1="{cy}" x2="{cx + r}" y2="{cy}" stroke="{PAL["ink"]}" stroke-width="2.4"/>'
    rad = math.radians(deg)
    body += f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(rad) * r:.1f}" y2="{cy - math.sin(rad) * r:.1f}" stroke="{PAL["blue"]}" stroke-width="3"/>'
    body += f'<path d="M{cx + 30} {cy} A30 30 0 0 0 {cx + 30 * math.cos(rad):.1f} {cy - 30 * math.sin(rad):.1f}" fill="none" stroke="{PAL["red"]}" stroke-width="2"/>'
    return svg(size, size * 0.86, body, "각도")


def sequence_blocks(values, op="→"):
    """수의 규칙: 칸에 숫자, 칸 사이는 화살표, 다음 칸은 ?

    예전에는 칸 사이에 연산 기호(op='+' 또는 '×')를 글자로 넣어서
    '1 + 2 + 3 + 4' 처럼 더하기 문제로 보였다. 다음 수를 묻는 그림이니까
    기호 대신 누가 봐도 또렷한 화살표(→)를 도형으로 그린다.
    op 인자는 옛 호출부 호환용으로만 남겨 둔다(그리지 않음).
    """
    step = 68     # 칸 44 + 화살표 자리 24
    w = (len(values) + 1) * step + 14
    h = 74
    body = ""
    for i, v in enumerate(values + ["?"]):
        x = 14 + i * step
        body += f'<rect x="{x}" y="14" width="44" height="40" rx="8" fill="{"#fff" if v == "?" else "#eef4ff"}" stroke="{PAL["blue"] if v != "?" else PAL["line"]}" stroke-width="1.8"/>'
        body += text(x + 22, 41, str(v), 15, PAL["line"] if v == "?" else PAL["ink"])
        if i < len(values):
            # 화살표: 꼬리(x+46) → 머리(x+66), 굵은 선 + 삼각형 머리
            ax = x + 46
            body += f'<line x1="{ax}" y1="34" x2="{ax + 14}" y2="34" stroke="{PAL["blue"]}" stroke-width="3.2" stroke-linecap="round"/>'
            body += f'<polygon points="{ax + 20},34 {ax + 11},28.6 {ax + 11},39.4" fill="{PAL["blue"]}"/>'
    return svg(w, h, body, "수 배열 규칙")


def bar_model(total, parts, labels=None):
    """막대 모형: 전체를 몇 부분으로 나눈 그림 (비·비율)."""
    w, h = 250, 62
    body = ""
    for i, p in enumerate(parts):
        x = 12 + i * ((w - 24) / len(parts))
        body += f'<rect x="{x:.1f}" y="14" width="{(w - 24) / len(parts):.1f}" height="26" fill="{PAL["line"] if i % 2 == 0 else PAL["sky"]}" stroke="{PAL["ink"]}" stroke-width="1.2"/>'
        body += text(x + (w - 24) / len(parts) / 2, 32, str(p), 11)
    body += text(w / 2, 56, f"전체 {total}", 11, PAL["soft"])
    return svg(w, h, body, "막대 모형")


def set_group(count, per, kind="apple"):
    """'n개씩 묶음' — 묶음 세기 (그림은 count개를 per개씩 줄 맞춰 그린다)."""
    rows = max(1, -(-count // per))
    cell = 30
    w = per * cell + 30
    h = rows * (cell + 8) + 14
    body = ""
    for r in range(rows):
        body += f'<rect x="8" y="{8 + r * (cell + 8)}" width="{per * cell + 14}" height="{cell + 2}" rx="8" fill="#f4f8ff" stroke="{PAL["sky"]}" stroke-width="1.2"/>'
        for c in range(per):
            if r * per + c >= count:
                break
            body += _glyph(kind, 24 + c * cell, 22 + r * (cell + 8), 9)
    return svg(w, h, body, "묶음 그림")


def clock_pair(h1, m1, h2, m2, size=140):
    """두 시계 — 걸린 시간 구하기."""
    a = clock(h1, m1, size)
    b = clock(h2, m2, size)
    return (
        f'<svg viewBox="0 0 {size * 2 + 20} {size}" xmlns="http://www.w3.org/2000/svg" aria-label="두 시계" preserveAspectRatio="xMidYMid meet">'
        f'<g transform="translate(0,0)">{_inner(a)}</g>'
        f'<g transform="translate({size + 20},0)">{_inner(b)}</g>'
        f"</svg>"
    )


def _inner(s):
    """svg(...) 결과에서 안쪽만 다시 쓰기 (중첩 svg 대신 g로 합칠 때)."""
    start = s.index(">") + 1
    end = s.rindex("</svg>")
    return s[start:end]


def compare_two(a, kind_a, b, kind_b):
    """서로 다른 그림 두 줄 (사과 4개 / 별 3개) — 많고 적음 비교."""
    cell = 40 if "gem" in (kind_a, kind_b) else 30
    w = max(a, b) * cell + 44
    h = 96
    body = ""
    for row, (n, kind) in enumerate(((a, kind_a), (b, kind_b))):
        y = 16 + row * 42
        body += f'<rect x="6" y="{y}" width="{w - 12}" height="34" rx="10" fill="{"#f4f8ff" if row == 0 else "#fff8ec"}"/>'
        for i in range(n):
            body += _glyph(kind, 26 + i * cell, y + 17, 10)
    return svg(w, h, body, "두 줄 비교")


def three_rows(rows):
    """rows = [(label, count, kind)] 세 줄 (가/나/다) — 같은 수 찾기."""
    cell = 34 if any(k == "gem" for _, _, k in rows) else 28
    # '젬링즈'처럼 긴 줄 이름이 첫 그림과 겹치지 않게 이름 칸을 넓힌다
    label_pad = 20 if any(len(str(lab)) > 2 for lab, _, _ in rows) else 0
    w = max(c for _, c, _ in rows) * cell + 60 + label_pad
    h = len(rows) * 38 + 12
    body = ""
    for row, (label, n, kind) in enumerate(rows):
        y = 8 + row * 38
        body += f'<rect x="6" y="{y}" width="{w - 12}" height="32" rx="9" fill="{["#f4f8ff", "#fff8ec", "#f2fff6"][row % 3]}"/>'
        body += text(24, y + 22, label, 14, PAL["soft"])
        for i in range(n):
            body += _glyph(kind, 48 + label_pad + i * cell, y + 16, 9)
    return svg(w, h, body, "세 줄 비교")


def size_three(radii=(10, 16, 24), fills=None):
    """크기가 다른 세 도형 가/나/다 (가장 작은 것 찾기)."""
    fills = fills or [PAL["sky"], PAL["yellow"], PAL["pink"]]
    w = sum(r * 2 for r in radii) + 80
    h = 2 * max(radii) + 34
    body = ""
    x = 20
    for i, r in enumerate(radii):
        cx = x + r
        body += f'<g data-k="shape">{circle(cx, h - 22 - r, r, fills[i], PAL["ink"], 1.6)}</g>' 
        body += text(cx, h - 6, ["가", "나", "다"][i], 13)
        x += 2 * r + 18
    return svg(w, h, body, "크기가 다른 세 도형")


def shape_choices(entries):
    """[(보기 이름, 도형)] 네 개를 나란히 — 보기 그림 카드."""
    cell = 56
    w = len(entries) * cell + 16
    h = 78
    body = ""
    for i, (label, key) in enumerate(entries):
        cx = 16 + i * cell + cell / 2 - 8
        body += f'<g data-k="{key}">' + shape(key, cx, 30, 19, fill="#eef6ff") + "</g>"
        body += text(cx, h - 12, label, 13, PAL["soft"])
    return svg(w, h, body, "보기 그림")
