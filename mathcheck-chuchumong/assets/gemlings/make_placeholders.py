#!/usr/bin/env python3
"""젬링즈(Gemlings) 임시 플레이스홀더 이미지 생성기.

실제 젬링즈 디자인이 나오기 전까지 쓰는 보석 테마 SVG 를 만든다.
같은 이름(g01.svg ... g12.svg, group.svg, cheer.svg, badge.svg, flag.svg)으로
파일만 바꿔 넣으면 코드 수정 없이 화면에 바로 반영된다.

    python3 assets/gemlings/make_placeholders.py

og-gemlings-group.png(1200x630 공유 미리보기)는 이 스크립트가 만들지 않는다.
svg 를 브라우저로 띄워 캡처한다: worksheet/make_og.py 참고.
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent

# 12마리 — 보석 이름을 임시 이름으로 쓴다. 실제 이름·색은 나중에 바꾸면 된다.
GEMS = [
    ("g01", "루비", "#E0435F"),
    ("g02", "카넬리안", "#F0714E"),
    ("g03", "토파즈", "#E5A61C"),
    ("g04", "페리도트", "#77B02E"),
    ("g05", "에메랄드", "#2E9E6B"),
    ("g06", "아쿠아마린", "#2FA8B8"),
    ("g07", "사파이어", "#3E6FD9"),
    ("g08", "라피스", "#4B4FC0"),
    ("g09", "아메지스트", "#8B5CD6"),
    ("g10", "로즈쿼츠", "#DE7BA6"),
    ("g11", "오닉스", "#5C5670"),
    ("g12", "오팔", "#B98BC9"),
]


def shade(hex_color, amount):
    """amount>0: 흰색 쪽으로, amount<0: 검은색 쪽으로 섞는다."""
    hex_color = hex_color.lstrip("#")
    r, g, b = (int(hex_color[i:i + 2], 16) for i in (0, 2, 4))
    if amount >= 0:
        r, g, b = (round(c + (255 - c) * amount) for c in (r, g, b))
    else:
        r, g, b = (round(c * (1 + amount)) for c in (r, g, b))
    return "#%02X%02X%02X" % (r, g, b)


def tint_of(hex_color):
    return shade(hex_color, 0.9)


# ---------- 보석 몸통 모양 (좌표는 -1~1 정규화) ----------
def poly(points):
    return ("poly", points)


def star_points(arms=5, outer=1.02, inner=0.46, rot=-math.pi / 2):
    pts = []
    for i in range(arms * 2):
        r = outer if i % 2 == 0 else inner
        a = rot + i * math.pi / arms
        pts.append((round(math.cos(a) * r, 4), round(math.sin(a) * r, 4)))
    return poly(pts)


SHAPES = [
    poly([(0, -1.0), (0.62, -0.42), (0.44, 0.95), (-0.44, 0.95), (-0.62, -0.42)]),  # 다이아몬드
    ("ellipse", (0.86, 0.96)),                                                     # 라운드
    poly([(0, -1.0), (0.56, -0.16), (0.34, 0.93), (-0.34, 0.93), (-0.56, -0.16)]),  # 페어
    poly([(0.5, -0.85), (0.72, -0.68), (0.72, 0.68), (0.5, 0.85),
          (-0.5, 0.85), (-0.72, 0.68), (-0.72, -0.68), (-0.5, -0.85)]),             # 에메랄드 컷
    poly([(0, -1.0), (0.95, 0.62), (-0.95, 0.62)]),                                # 트라이앵글
    star_points(),                                                                  # 스타
    poly([(0, -1.0), (0.8, -0.6), (0.66, 0.52), (0, 0.96),
          (-0.66, 0.52), (-0.8, -0.6)]),                                            # 실드
    poly([(0, -1.0), (0.62, 0.0), (0, 0.95), (-0.62, 0.0)]),                        # 마퀴즈
    poly([(0, -1.0), (0.62, -0.42), (0.44, 0.95), (-0.44, 0.95), (-0.62, -0.42)]),  # 다이아몬드 2
    ("ellipse", (0.78, 0.98)),                                                      # 오벌
    poly([(0, -1.0), (0.9, -0.2), (0.62, 0.9), (-0.62, 0.9), (-0.9, -0.2)]),        # 펜타곤
    poly([(0, -1.0), (0.68, -0.5), (0.5, 0.9), (-0.5, 0.9), (-0.68, -0.5)]),        # 카이트
]


def body_svg(shape, accent, cx, cy, radius, with_face=True, face_scale=1.0):
    """몸통 + 광택 + 얼굴 한 세트를 <g> 로 돌려준다. (viewBox 좌표계)"""
    dark = shade(accent, -0.28)
    light = shade(accent, 0.32)
    sx, sy = radius, radius
    out = [f'<g transform="translate({cx:.2f},{cy:.2f})">']

    kind, data = shape
    if kind == "ellipse":
        rx, ry = data
        out.append(
            f'<ellipse cx="0" cy="0" rx="{rx * sx:.2f}" ry="{ry * sy:.2f}" '
            f'fill="{accent}" stroke="{dark}" stroke-width="{radius * 0.055:.2f}"/>'
        )
        out.append(
            f'<ellipse cx="0" cy="{-ry * sy * 0.1:.2f}" rx="{rx * sx * 0.78:.2f}" ry="{ry * sy * 0.74:.2f}" '
            f'fill="#fff" opacity="0.16"/>'
        )
        out.append(
            f'<ellipse cx="{-rx * sx * 0.3:.2f}" cy="{-ry * sy * 0.38:.2f}" '
            f'rx="{rx * sx * 0.32:.2f}" ry="{ry * sy * 0.22:.2f}" fill="#fff" opacity="0.45"/>'
        )
        face_cy = sy * 0.22
    else:
        pts = " ".join(f"{x * sx:.2f},{y * sy:.2f}" for x, y in data)
        out.append(
            f'<polygon points="{pts}" fill="{accent}" stroke="{dark}" '
            f'stroke-width="{radius * 0.055:.2f}" stroke-linejoin="round"/>'
        )
        # 안쪽 면 — 살짝 줄여 위로 올린 같은 모양으로 보석 컷 느낌
        inner = " ".join(f"{x * sx * 0.8:.2f},{(y * sy * 0.8) - sy * 0.12:.2f}" for x, y in data)
        out.append(f'<polygon points="{inner}" fill="#fff" opacity="0.15"/>')
        # 광택
        glare = " ".join(f"{x * sx * 0.3 - sx * 0.24:.2f},{(y * sy * 0.3) - sy * 0.4:.2f}" for x, y in data)
        out.append(f'<polygon points="{glare}" fill="#fff" opacity="0.38"/>')
        out.append(
            f'<polygon points="{pts}" fill="none" stroke="{light}" stroke-width="1" opacity="0.45"/>'
        )
        face_cy = sy * 0.2

    if with_face:
        ex = sx * 0.3
        eye_r = sx * 0.082 * face_scale
        fy = face_cy
        out.append(
            f'<ellipse cx="{-ex:.2f}" cy="{fy:.2f}" rx="{eye_r:.2f}" ry="{eye_r * 1.15:.2f}" fill="#3A3346"/>'
        )
        out.append(
            f'<ellipse cx="{ex:.2f}" cy="{fy:.2f}" rx="{eye_r:.2f}" ry="{eye_r * 1.15:.2f}" fill="#3A3346"/>'
        )
        out.append(
            f'<circle cx="{-ex + eye_r * 0.35:.2f}" cy="{fy - eye_r * 0.4:.2f}" r="{eye_r * 0.32:.2f}" fill="#fff"/>'
        )
        out.append(
            f'<circle cx="{ex + eye_r * 0.35:.2f}" cy="{fy - eye_r * 0.4:.2f}" r="{eye_r * 0.32:.2f}" fill="#fff"/>'
        )
        # 웃는 입
        mx0, mx1 = -sx * 0.12, sx * 0.12
        my = fy + sx * 0.17
        out.append(
            f'<path d="M{mx0:.2f},{my:.2f} Q0,{my + sx * 0.14:.2f} {mx1:.2f},{my:.2f}" fill="none" '
            f'stroke="#3A3346" stroke-width="{sx * 0.045:.2f}" stroke-linecap="round"/>'
        )
        # 볼
        out.append(
            f'<ellipse cx="{-sx * 0.44:.2f}" cy="{fy + sx * 0.12:.2f}" rx="{sx * 0.1:.2f}" ry="{sx * 0.07:.2f}" '
            f'fill="{shade(accent, 0.45)}" opacity="0.85"/>'
        )
        out.append(
            f'<ellipse cx="{sx * 0.44:.2f}" cy="{fy + sx * 0.12:.2f}" rx="{sx * 0.1:.2f}" ry="{sx * 0.07:.2f}" '
            f'fill="{shade(accent, 0.45)}" opacity="0.85"/>'
        )

    out.append("</g>")
    return "".join(out)


def sparkle(cx, cy, size, color):
    return (
        f'<path d="M{cx},{cy - size} L{cx + size * 0.28},{cy - size * 0.28} L{cx + size},{cy} '
        f'L{cx + size * 0.28},{cy + size * 0.28} L{cx},{cy + size} '
        f'L{cx - size * 0.28},{cy + size * 0.28} L{cx - size},{cy} '
        f'L{cx - size * 0.28},{cy - size * 0.28} Z" fill="{color}"/>'
    )


def svg_open(w, h, extra=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
        f'role="img"{extra}>'
    )


def single(i):
    gid, name, accent = GEMS[i]
    w = h = 256
    parts = [svg_open(w, h)]
    parts.append(f"<title>{name}</title>")
    # 받침 원
    parts.append(f'<circle cx="128" cy="132" r="112" fill="{tint_of(accent)}"/>')
    parts.append(f'<circle cx="128" cy="132" r="112" fill="none" stroke="{shade(accent, 0.6)}" stroke-width="2"/>')
    parts.append(body_svg(SHAPES[i], accent, 128, 132, 74))
    parts.append(sparkle(38, 58, 12, shade(accent, 0.25)))
    parts.append(sparkle(214, 196, 10, shade(accent, 0.35)))
    parts.append("</svg>")
    return gid, "".join(parts)


def hero_group():
    """메인 히어로 단체 배너 — 12마리가 두 줄로 모여 응원."""
    w, h = 1200, 470
    parts = [svg_open(w, h)]
    parts.append("<title>젬링즈 친구들</title>")
    parts.append(f'<ellipse cx="600" cy="430" rx="580" ry="40" fill="#EFEAFB" opacity="0.8"/>')
    # 뒷줄 6마리
    for k in range(6):
        cx = 200 + k * 160
        cy = 190 + (16 if k % 2 else 0)
        parts.append(body_svg(SHAPES[k], GEMS[k][2], cx, cy, 56))
    # 앞줄 6마리 (사이로 비집고 나온 느낌)
    for k in range(6, 12):
        cx = 280 + (k - 6) * 160
        cy = 330 + (14 if k % 2 else 0)
        parts.append(body_svg(SHAPES[k], GEMS[k][2], cx, cy, 64))
    for cx, cy, s in ((90, 60, 13), (1120, 44, 11), (420, 40, 9), (820, 30, 11), (620, 16, 8)):
        parts.append(sparkle(cx, cy, s, "#D9CFF5"))
    parts.append("</svg>")
    return "group.svg", "".join(parts)


def cheer():
    """리포트·중간쉬기·끝 화면에 쓰는 4마리 응원 그림 (가로형)."""
    w, h = 480, 300
    parts = [svg_open(w, h)]
    parts.append("<title>젬링즈 응원</title>")
    parts.append(f'<ellipse cx="240" cy="262" rx="212" ry="30" fill="#EFEAFB" opacity="0.8"/>')
    spots = [(96, 178, 56, 0), (196, 152, 62, 4), (300, 152, 62, 8), (396, 178, 56, 2)]
    for cx, cy, r, idx in spots:
        parts.append(body_svg(SHAPES[idx], GEMS[idx][2], cx, cy, r))
    for cx, cy, s in ((44, 66, 11), (438, 62, 10), (250, 34, 9)):
        parts.append(sparkle(cx, cy, s, "#D9CFF5"))
    parts.append("</svg>")
    return "cheer.svg", "".join(parts)


def badge():
    """상단 로고 옆 작은 배지 (브랜드 아바타)."""
    w = h = 96
    parts = [svg_open(w, h)]
    parts.append("<title>젬링즈</title>")
    parts.append(f'<circle cx="48" cy="48" r="46" fill="#F1EEFF"/>')
    parts.append(body_svg(SHAPES[8], GEMS[8][2], 36, 38, 19, with_face=False))
    parts.append(body_svg(SHAPES[3], GEMS[3][2], 63, 43, 16, with_face=False))
    parts.append(body_svg(SHAPES[6], GEMS[6][2], 49, 64, 18, with_face=False))
    parts.append("</svg>")
    return "badge.svg", "".join(parts)


def flag():
    """진단 결과 막대 위 깃발."""
    w, h = 96, 112
    parts = [svg_open(w, h)]
    parts.append("<title>젬링즈 깃발</title>")
    parts.append(f'<rect x="27" y="16" width="6" height="84" rx="3" fill="#B9AEE6"/>')
    parts.append(f'<path d="M33,20 L86,36 L33,52 Z" fill="#7C5CD6"/>')
    parts.append(f'<path d="M33,30 L66,38 L33,44 Z" fill="#C7B4F2" opacity="0.8"/>')
    parts.append(body_svg(SHAPES[6], GEMS[6][2], 56, 74, 30, with_face=True, face_scale=1.05))
    parts.append("</svg>")
    return "flag.svg", "".join(parts)


def og_card():
    """공유 미리보기(og:image) 원본 SVG — 1200x630, PNG 로 캡처해서 쓴다."""
    w, h = 1200, 630
    parts = [svg_open(w, h)]
    parts.append("<title>젬링즈 수학 난이도 체크</title>")
    parts.append(
        '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#FBFAFF"/><stop offset="1" stop-color="#EFEAFB"/>'
        "</linearGradient></defs>"
    )
    parts.append(f'<rect width="{w}" height="{h}" fill="url(#bg)"/>')
    parts.append(f'<circle cx="1010" cy="118" r="190" fill="#E6DEFA" opacity="0.55"/>')
    parts.append(f'<circle cx="120" cy="560" r="150" fill="#EAF3FB" opacity="0.7"/>')
    # 왼쪽 글자
    parts.append(
        '<g font-family="Pretendard, &quot;Apple SD Gothic Neo&quot;, &quot;Noto Sans KR&quot;, '
        '&quot;Malgun Gothic&quot;, sans-serif">'
        '<text x="76" y="228" font-size="34" font-weight="700" fill="#8B5CD6">젬링즈 MathCheck</text>'
        '<text x="76" y="300" font-size="62" font-weight="800" fill="#24212B">수학 난이도 체크</text>'
        '<text x="76" y="366" font-size="30" fill="#656072">7세~초6 학년별 15·24·30문항 진단</text>'
        '<text x="76" y="414" font-size="30" fill="#656072">맞춤 교재 추천 · 5일 문제집 100문제</text>'
        '<text x="76" y="500" font-size="27" font-weight="700" fill="#8B5CD6">젬링즈 친구들이 함께 응원해요</text>'
        "</g>"
    )
    spots = [(790, 300, 60, 8), (930, 252, 58, 6), (1046, 322, 56, 3), (846, 424, 50, 9), (990, 430, 52, 5), (1052, 176, 46, 11)]
    for cx, cy, r, idx in spots:
        parts.append(body_svg(SHAPES[idx], GEMS[idx][2], cx, cy, r))
    for cx, cy, s in ((700, 120, 16), (1140, 470, 14), (660, 480, 11)):
        parts.append(sparkle(cx, cy, s, "#D2C5F2"))
    parts.append("</svg>")
    return "og-gemlings-group.svg", "".join(parts)


def main():
    made = []
    for i in range(len(GEMS)):
        name, content = single(i)
        (OUT / f"{name}.svg").write_text(content, encoding="utf-8")
        made.append(f"{name}.svg")
    for maker in (hero_group, cheer, badge, flag, og_card):
        name, content = maker()
        (OUT / name).write_text(content, encoding="utf-8")
        made.append(name)
    print("wrote:", ", ".join(made))


if __name__ == "__main__":
    main()
