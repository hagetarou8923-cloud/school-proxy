#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""school-proxy をアップロード用の平坦なZIPへ書き出す。

    python make_zip.py              -> ../school-proxy_MWS.zip
    python make_zip.py out.zip

server.js / package.json がルート直下に来る配置。node_modules は含めない。
"""
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent

FILES = (
    "server.js",
    "package.json",
    "package-lock.json",
    "mws.config",
    "README.md",
    "README_MWS.txt",
)
DIRS = ("public",)
SKIP_NAMES = {"make_zip.py", ".DS_Store", "server_test.log"}
SKIP_EXT = {".log", ".zip"}


def iter_targets():
    for name in FILES:
        path = ROOT / name
        if path.is_file():
            yield path, name
    for dirname in DIRS:
        base = ROOT / dirname
        if not base.is_dir():
            continue
        for path in sorted(base.rglob("*")):
            rel = path.relative_to(ROOT)
            if path.is_dir() or path.name in SKIP_NAMES:
                continue
            if path.suffix.lower() in SKIP_EXT:
                continue
            yield path, rel.as_posix()


def build(out_path):
    count = 0
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for path, arcname in iter_targets():
            zf.write(path, arcname)
            count += 1
    return count


def main(argv):
    out = pathlib.Path(argv[1]) if len(argv) > 1 else ROOT.parent / "school-proxy_MWS.zip"
    out = out.resolve()
    count = build(out)
    with zipfile.ZipFile(out) as zf:
        broken = zf.testzip()
        names = zf.namelist()
    print(f"書き出し: {out}")
    print(f"ファイル数: {count} / サイズ: {out.stat().st_size:,} bytes")
    print(f"先頭: {names[:6]}")
    if broken:
        print(f"[NG] 壊れているファイル: {broken}")
        return 1
    if "server.js" not in names:
        print("[NG] server.js がルートにありません")
        return 1
    print("[OK] server.js はルートにあります")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
