#!/usr/bin/env python3
"""공유 미리보기 PNG 만들기 — assets/gemlings/og-gemlings-group.svg → og-gemlings-group.png (1200x630).

og:image 는 카카오톡·페이스북 등에서 png/jpg 만 써서 svg 를 png 로 한 번 구워 둔다.
디자인(og-gemlings-group.svg)을 고치면 이 스크립트를 다시 돌린다.

    python3 assets/gemlings/make_og.py

필요: playwright (chromium). 없으면 브라우저로 svg 를 열어 1200x630 캡처해도 된다.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
SVG = HERE / "og-gemlings-group.svg"
PNG = HERE / "og-gemlings-group.png"


def main():
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.goto(SVG.as_uri())
        page.wait_for_timeout(400)
        page.screenshot(path=str(PNG))
        browser.close()
    print("wrote:", PNG.name, PNG.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
