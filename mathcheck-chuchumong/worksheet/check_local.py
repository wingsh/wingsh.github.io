#!/usr/bin/env python3
"""로컬 file:// 에서 days.html / index.html 동작을 확인한다 (배포 전 점검).

사용: python3 worksheet/check_local.py
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent  # mathcheck-chuchumong
BASE = ROOT.as_uri()

CASES = [
    ("g1", 1, 1), ("g1", 1, 2), ("g1", 1, 3), ("g1", 1, 4),
    ("g2", 2, 1), ("g2", 2, 2), ("g2", 2, 3), ("g2", 2, 4),
    ("g3", 3, 1), ("g3", 3, 2), ("g3", 3, 3), ("g3", 3, 4),
]

WIDTHS = [(320, 720), (390, 844), (1280, 900)]


def main():
    fails = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for grade, gnum, band in CASES:
            ctx = browser.new_context(viewport={"width": 390, "height": 844})
            page = ctx.new_page()
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            url = f"{BASE}/worksheet/days.html?grade={grade}&band={band}"
            page.goto(url)
            page.wait_for_timeout(600)
            chip = page.inner_text("#setChip")
            title = page.title()
            start = page.inner_text("#btnStart")
            note = page.inner_text("#homeNote")
            if f"초{gnum}" not in chip or f"{band}단계" not in chip:
                fails.append(f"{grade} b{band}: 칩 표시 '{chip}'")
            if f"초{gnum} {band}단계" not in title:
                fails.append(f"{grade} b{band}: 제목 '{title}'")
            # 풀이 시작 → 첫 문제 보기
            page.click("#btnStart")
            page.wait_for_timeout(300)
            counter = page.inner_text("#quizCounter")
            prompt = page.inner_text("#qPrompt")
            if "/" not in counter or not prompt.strip():
                fails.append(f"{grade} b{band}: 문제 화면 '{counter}' '{prompt}'")
            # 보기 4개 클릭 → 다음
            choices = page.query_selector_all("#choicesGrid button")
            if len(choices) != 4:
                fails.append(f"{grade} b{band}: 보기 {len(choices)}개")
            else:
                choices[0].click()
                page.wait_for_timeout(120)
                page.click("#btnNext")
                page.wait_for_timeout(200)
                if page.inner_text("#quizCounter").startswith("1 /"):
                    fails.append(f"{grade} b{band}: 다음 문제로 안 넘어감")
            # 넘침 검사 (3폭)
            for w, h in WIDTHS:
                page.set_viewport_size({"width": w, "height": h})
                page.wait_for_timeout(150)
                over = page.evaluate(
                    "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                if over > 1:
                    fails.append(f"{grade} b{band}: {w}px 넘침 {over}px")
            if errors:
                fails.append(f"{grade} b{band}: 콘솔 에러 {errors[:3]}")
            ctx.close()
        browser.close()

    if fails:
        print(f"❌ {len(fails)}건")
        for f in fails:
            print("  -", f)
        return 1
    print(f"✅ days.html {len(CASES)}세트 × 3폭 통과")
    return 0


if __name__ == "__main__":
    sys.exit(main())
