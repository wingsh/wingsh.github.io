#!/usr/bin/env python3
"""츄츄몽 원본 시트(2720×1530 RGBA, 포즈 5개 가로 배열)에서 캐릭터별 포즈를 잘라 낸다.

    python3 tools/extract_gemlings.py <원본폴더> <출력폴더>

원본 폴더 = wingsh/chuchumong-assets 저장소 (1-kangchongchu.png … 12-horangchu.png)
시트의 포즈 순서 = 기본 / 기쁨 / 생각 / 응원 / 얼굴(프로필)
출력 = k01-base.webp, k01-happy.webp, k01-think.webp, k01-cheer.webp, k01-face.webp …
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SRC = [
    ("k01", "1-kangchongchu.png"),
    ("k02", "2-meongmeongchu.png"),
    ("k03", "3-nyaongchu.png"),
    ("k04", "4-yeouchu.png"),
    ("k05", "5-gomgomchu.png"),
    ("k06", "6-daramchu.png"),
    ("k07", "7-yangyangchu.png"),
    ("k08", "8-saseumchu.png"),
    ("k09", "9-ppiyakchu.png"),
    ("k10", "10-haemchu.png"),
    ("k11", "11-pandachu.png"),
    ("k12", "12-horangchu.png"),
]
POSE_ORDER = ["base", "happy", "think", "cheer", "face"]
BODY_TOP = 340      # 캐릭터 위쪽 여유
SIZE = 384
CELL_W = 544


def captions_top(im: Image.Image) -> int:
    """캡션 글자(어두운 작은 글씨)가 시작되는 y. 글자 줄 위에서 자른다."""
    a = np.asarray(im.convert("RGBA")).astype(np.int16)
    dark = ((a[:, :, :3].max(axis=2) < 150) & (a[:, :, 3] > 80))
    rows = dark.sum(axis=1)
    for y in range(1030, im.height):
        if rows[y] > 300:      # 캡션 글자는 한 줄에 400~700px, 그림은 200px 아래
            return y - 8
    return im.height


def dividers(alpha: np.ndarray, bottom: int) -> list[int]:
    """포즈 사이 빈 열(알파가 가장 적은 x)을 찾아 4개의 경계를 정한다."""
    colsum = (alpha[:bottom] > 8).sum(axis=0)
    w = alpha.shape[1]
    out = []
    for k in range(1, 5):
        expect = int(round(k * w / 5))
        lo, hi = max(1, expect - 100), min(w - 2, expect + 100)
        out.append(lo + int(np.argmin(colsum[lo:hi])))
    return out


def main_run(mask: np.ndarray) -> tuple[int, int]:
    """가운데 덩어리가 있는 열 구간(작은 틈은 메움) — 옆 포즈 조각을 떼어 낸다."""
    n = mask.shape[1]
    counts = mask.sum(axis=0)
    on = counts > 3
    center = n // 2
    while center < n and not on[center]:
        center += 1
    if center >= n:
        return 0, n - 1
    left = center
    while left > 0 and (on[left - 1] or on[max(0, left - 16):left].any()):
        left -= 1
    right = center
    while right < n - 1 and (on[right + 1] or on[right + 1:min(n, right + 17)].any()):
        right += 1
    return left, right


def crop_pose(im: Image.Image, x0: int, x1: int, bottom: int) -> Image.Image:
    cell = im.crop((x0, BODY_TOP, x1, bottom))
    alpha = np.asarray(cell.getchannel("A")) > 8
    if alpha.any():
        ys, xs = np.where(alpha)
        l, r = xs.min(), xs.max()
        t, b = ys.min(), ys.max()
        pad = 10
        cell = cell.crop((max(0, l - pad), max(0, t - pad),
                          min(cell.width, r + pad), min(cell.height, b + pad)))
    return cell


def to_canvas(im: Image.Image, size: int) -> Image.Image:
    """폭·높이 비율을 지키며 512 정사각에 담는다(캐릭터끼리 크기 비율 유지)."""
    scale = size / im.height
    w = int(round(im.width * scale))
    if w > size:
        scale = size / im.width
        w = size
    resized = im.resize((w, int(round(im.height * scale))), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(resized, ((size - w) // 2, (size - resized.height) // 2), resized)
    return out


def face_canvas(im: Image.Image, size: int) -> Image.Image:
    """프로필(얼굴 원)은 원 테두리까지 꽉 차게."""
    alpha = im.getchannel("A").point(lambda v: 255 if v > 8 else 0)
    bbox = alpha.getbbox()
    if bbox:
        l, t, r, b = bbox
        side = max(r - l, b - t)
        cx, cy = (l + r) / 2, (t + b) / 2
        out = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        out.paste(im.crop((int(cx - side / 2), int(cy - side / 2),
                           int(cx + side / 2), int(cy + side / 2))), (0, 0))
        im = out
    return im.resize((size, size), Image.LANCZOS)


def main(src_dir: Path, out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    total = 0
    for cid, fname in SRC:
        im = Image.open(src_dir / fname).convert("RGBA")
        bottom = captions_top(im)
        alpha = np.asarray(im.getchannel("A"))
        edges = [0] + dividers(alpha, bottom) + [im.width]
        for i, pose in enumerate(POSE_ORDER):
            x0, x1 = edges[i], edges[i + 1]
            cell = im.crop((x0, BODY_TOP, x1, bottom))
            mask = np.asarray(cell.getchannel("A")) > 8
            l, r = main_run(mask)
            cell = crop_pose(im, x0 + l, x0 + r + 1, bottom)
            img = face_canvas(cell, SIZE) if pose == "face" else to_canvas(cell, SIZE)
            path = out_dir / f"{cid}-{pose}.webp"
            img.save(path, "WEBP", quality=92, method=6)
            total += path.stat().st_size
        print(f"{cid} 완료 (캡션 위 {bottom})")
    print(f"합계 {total/1024/1024:.2f} MB")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
