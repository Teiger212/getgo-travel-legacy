#!/usr/bin/env python3
"""
Generate minimal OG image fonts for zh/ko/ja locales.

Extracts every CJK character used in messages/{zh,ko,ja}.json, downloads
subsetted woff2 chunks from Google Fonts (text= API), merges them with
fonttools, then runs pyftsubset to strip to the exact character set.

Saves a single woff2 per locale to public/fonts/og/.
Rerun whenever translations change:
  python3 scripts/subset-og-fonts.py

Requires: pip install fonttools brotli
"""

import io
import re
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

from fontTools import subset as ft_subset
from fontTools import ttLib
from fontTools.merge import Merger

ROOT = Path(__file__).parent.parent
OUT_DIR = ROOT / "public" / "fonts" / "og"

LOCALES = {
    "zh": {
        "family": "Noto Sans SC",
        "weight": "400",
        "output": "noto-sans-sc.woff2",
        "ranges": [("一", "鿿"), ("㐀", "䶿"), ("　", "〿")],
    },
    "ko": {
        "family": "Noto Sans KR",
        "weight": "400",
        "output": "noto-sans-kr.woff2",
        "ranges": [("가", "힣"), ("ᄀ", "ᇿ"), ("㄰", "㆏")],
    },
    "ja": {
        "family": "Noto Sans JP",
        "weight": "400",
        "output": "noto-sans-jp.woff2",
        "ranges": [
            ("぀", "ゟ"),  # hiragana
            ("゠", "ヿ"),  # katakana
            ("一", "鿿"),  # CJK unified
            ("㐀", "䶿"),  # CJK extension A
            ("　", "〿"),  # CJK symbols
        ],
    },
}

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}


def extract_chars(locale: str, ranges: list) -> str:
    path = ROOT / "messages" / f"{locale}.json"
    text = path.read_text(encoding="utf-8")
    chars = set()
    for ch in text:
        for lo, hi in ranges:
            if lo <= ch <= hi:
                chars.add(ch)
                break
    return "".join(sorted(chars))


def fetch_css(family: str, weight: str, chars: str) -> str:
    text_param = urllib.parse.quote(chars)
    family_param = family.replace(" ", "+")
    url = (
        f"https://fonts.googleapis.com/css2"
        f"?family={family_param}:wght@{weight}"
        f"&text={text_param}"
        f"&display=block"
    )
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8")


def extract_font_urls(css: str) -> list[str]:
    return re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css)


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def merge_chunks(chunks: list[bytes], tmp: str) -> ttLib.TTFont:
    if len(chunks) == 1:
        return ttLib.TTFont(io.BytesIO(chunks[0]))
    paths = []
    for i, chunk in enumerate(chunks):
        p = Path(tmp) / f"chunk_{i}.woff2"
        p.write_bytes(chunk)
        paths.append(str(p))
    merger = Merger()
    return merger.merge(paths)


def pyftsubset(font: ttLib.TTFont, unicodes: str) -> bytes:
    opts = ft_subset.Options()
    opts.flavor = "woff2"
    opts.desubroutinize = True
    opts.name_IDs = ["*"]
    subsetter = ft_subset.Subsetter(options=opts)
    subsetter.populate(unicodes=ft_subset.parse_unicodes(",".join(f"U+{ord(c):04X}" for c in unicodes)))
    subsetter.subset(font)
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue()


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for locale, cfg in LOCALES.items():
        print(f"\n[{locale}] {cfg['family']}")
        chars = extract_chars(locale, cfg["ranges"])
        print(f"  {len(chars)} unique chars")

        if not chars:
            print("  No chars found — skipping")
            continue

        css = fetch_css(cfg["family"], cfg["weight"], chars)
        urls = extract_font_urls(css)
        if not urls:
            print(f"  CSS:\n{css[:400]}", file=sys.stderr)
            print("  ERROR: no font URLs in CSS response", file=sys.stderr)
            sys.exit(1)

        print(f"  {len(urls)} chunk(s) to fetch")
        chunks = []
        for i, url in enumerate(urls, 1):
            print(f"  [{i}/{len(urls)}] fetching…")
            chunks.append(fetch_bytes(url))

        with tempfile.TemporaryDirectory() as tmp:
            print("  Merging…")
            merged = merge_chunks(chunks, tmp)
            print("  Subsetting to exact chars…")
            data = pyftsubset(merged, chars)

        out_path = OUT_DIR / cfg["output"]
        out_path.write_bytes(data)
        print(f"  Saved {out_path.relative_to(ROOT)} ({len(data) / 1024:.0f} KB)")

    print("\nDone. Commit public/fonts/og/ and rerun when translations change.")


if __name__ == "__main__":
    main()
