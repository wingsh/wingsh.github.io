#!/usr/bin/env python3
"""젬링즈 낱개 그림으로 단체 배너·응원 그림·배지·og 이미지를 만든다.

    python3 tools/compose_gemlings.py <낱개폴더> <출력폴더>

낱개폴더 = extract_gemlings.py 결과 (k01-base.webp …)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ORDER = ["k01", "k02", "k03", "k04", "k05", "k06",
         "k07", "k08", "k09", "k10", "k11", "k12"]
FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"
FONT_BOLD = FONT


def load(src: Path, cid: str, pose: str) -> Image.Image:
    return Image.open(src / f"{cid}-{pose}.webp").convert("RGBA")


def trim(im: Image.Image) -> Image.Image:
    bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(bbox) if bbox else im


def background(w: int, h: int, top=(253, 246, 251), bottom=(240, 236, 255)) -> Image.Image:
    bg = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(bg)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,))
    # 부드러운 원형 빛
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for cx, cy, r, col in [(w * 0.18, h * 0.22, h * 0.55, (255, 226, 240, 110)),
                           (w * 0.52, h * 0.15, h * 0.5, (255, 246, 214, 90)),
                           (w * 0.84, h * 0.3, h * 0.55, (226, 232, 255, 110))]:
        gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(h * 0.06))
    bg.alpha_composite(glow)
    return bg


def place(canvas: Image.Image, im: Image.Image, cx: float, bottom: float, height: float) -> None:
    scale = height / im.height
    w = int(round(im.width * scale))
    h = int(round(height))
    resized = im.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(resized, (int(cx - w / 2), int(bottom - h)))


def group_banner(src: Path, out: Path, w: int = 1440, h: int = 780) -> None:
    canvas = background(w, h)
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    back = ORDER[:6]
    front = ORDER[6:]
    rows = [(back, h * 0.60, h * 0.35, 6), (front, h * 0.96, h * 0.40, 6)]

    def cx_of(i, count, inset=44):
        span = w - inset * 2
        return inset + span * (i + 0.5) / count

    for ids, bottom, height, count in rows:
        for i, cid in enumerate(ids):
            cx = cx_of(i, count)
            im = trim(load(src, cid, "base"))
            scale = height / im.height
            sd.ellipse([cx - im.width * scale * 0.42, bottom - height * 0.10,
                        cx + im.width * scale * 0.42, bottom + height * 0.02],
                       fill=(120, 96, 160, 40))
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    canvas.alpha_composite(shadow)
    for ids, bottom, height, count in rows:
        for i, cid in enumerate(ids):
            cx = cx_of(i, count)
            place(canvas, trim(load(src, cid, "base")), cx, bottom, height)
    canvas.convert("RGB").save(out, "WEBP", quality=90, method=6)
    print(out.name, out.stat().st_size // 1024, "KB")


def hero_banner(banner: Path, out: Path, top: int = 165, bottom: int = 765) -> None:
    """메인 히어로용 — 단체 배너에서 위아래 빈 여백만 잘라 12명을 크게 보여 준다."""
    im = Image.open(banner).convert("RGB")
    im.crop((0, top, im.width, min(bottom, im.height))).save(out, "WEBP", quality=90, method=6)
    print(out.name, out.stat().st_size // 1024, "KB")


def cheer_strip(src: Path, out: Path, ids, w: int = 1200, h: int = 360) -> None:
    canvas = background(w, h, (255, 253, 250), (246, 241, 255))
    for i, cid in enumerate(ids):
        span = w - 60
        place(canvas, trim(load(src, cid, "cheer")), 30 + span * (i + 0.5) / len(ids), h * 0.95, h * 0.85)
    canvas.convert("RGB").save(out, "WEBP", quality=90, method=6)
    print(out.name, out.stat().st_size // 1024, "KB")


def badge(src: Path, out_webp: Path, out_png: Path, size: int = 192) -> None:
    im = load(src, "k01", "face").resize((size, size), Image.LANCZOS)
    im.save(out_webp, "WEBP", quality=92, method=6)
    im.save(out_png, "PNG", optimize=True)
    print(out_webp.name, out_webp.stat().st_size // 1024, "KB")


def og_image(src: Path, banner: Path, out: Path) -> None:
    w, h = 1200, 630
    base = Image.open(banner).convert("RGB").resize((w, h), Image.LANCZOS)
    canvas = base.convert("RGBA")
    veil = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    vd = ImageDraw.Draw(veil)
    vd.rectangle([0, 0, w, 120], fill=(255, 255, 255, 205))
    canvas.alpha_composite(veil)
    d = ImageDraw.Draw(canvas)
    f1 = ImageFont.truetype(FONT_BOLD, 52)
    f2 = ImageFont.truetype(FONT, 26)
    d.text((48, 30), "젬링즈 MathCheck", font=f1, fill=(74, 58, 112, 255))
    d.text((50, 92), "7세~초6 수학 난이도 진단 · 딱 맞는 교재 추천", font=f2, fill=(110, 98, 140, 255))
    canvas.convert("RGB").save(out, "JPEG", quality=86, optimize=True, progressive=True)
    print(out.name, out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    ImageFilter = __import__("PIL.ImageFilter", fromlist=["ImageFilter"])
    src = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    group_banner(src, out_dir / "grp-main.webp")
    hero_banner(out_dir / "grp-main.webp", out_dir / "grp-hero.webp")
    cheer_strip(src, out_dir / "grp-cheer.webp", ["k02", "k01", "k03", "k12"])
    badge(src, out_dir / "badge-face.webp", out_dir / "badge-face.png")
    og_image(src, out_dir / "grp-main.webp", out_dir / "og-main.jpg")
