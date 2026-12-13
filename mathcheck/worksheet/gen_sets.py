#!/usr/bin/env python3
"""세트 생성 모듈(gen/*.py)을 돌려 worksheet/data_src/<key>.json 을 만든다.

    python3 worksheet/gen_sets.py            # 11개 세트 새로 쓰기
    python3 worksheet/gen_sets.py g1_b2      # 한 세트만
"""
import importlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "gen"))

SETS = ([(f"k7_b{b}", b) for b in (1, 2, 3, 4)]
        + [(f"g{g}_b{b}", b) for g in (1, 2, 3, 4, 5, 6) for b in (1, 2, 3, 4) if not (g == 1 and b == 1)])


def main(argv):
    only = set(argv[1:])
    out_dir = HERE / "data_src"
    out_dir.mkdir(exist_ok=True)
    for key, _ in SETS:
        if only and key not in only:
            continue
        mod = importlib.import_module(key)
        doc = mod.DOC
        n = sum(len(d["items"]) for d in doc["days"])
        assert n == 100, f"{key}: {n}문항"
        (out_dir / f"{key}.json").write_text(
            json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
        )
        print(f"{key}: {n}문항 → data_src/{key}.json")


if __name__ == "__main__":
    main(sys.argv)
