#!/usr/bin/env python3
"""Build self-hosted, unicode-ranged WOFF2 subsets of LXGW 975 Yuan for UI-Vault.

Dependencies: python -m pip install -r scripts/requirements-fonts.txt
Source is pinned to an immutable upstream Git commit; generated files are NOT committed.
"""
from __future__ import annotations

from tempfile import TemporaryDirectory
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
import fontTools

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "fonts"
CACHE = ROOT / ".cache" / "fonts" / "975yuan"
UPSTREAM = "37b753f408b25d3ab3d25cbddb5dd9dacca0289a"
BASE = f"https://raw.githubusercontent.com/lxgw/975Yuan/{UPSTREAM}/"
# Two weight tiers: regular (400) covers 400-599, bold (700) covers 600-900.
WEIGHTS = {400: "LXGW975YuanSC-400W.ttf", 700: "LXGW975YuanSC-700W.ttf"}
WEIGHT_RANGES = {400: (400, 599), 700: (600, 900)}
VERS = f"{fontTools.__version__}/{UPSTREAM}/v4"
GROUPS = ("latin", "ui-core", "ui-tail", "common")
INITIAL_GROUPS = {"latin", "ui-core"}
INITIAL_BUDGET = 500 * 1024
TOTAL_BUDGET = 3 * 1024 * 1024
LATIN_POINTS = set(range(0x20, 0x250)) | set(range(0x2000, 0x2070)) | set(range(0x20A0, 0x20D0)) | set(range(0x2190, 0x2200))
FILES = [
    ROOT / "index.html",
    ROOT / "settings.html",
    ROOT / "assets" / "app.js",
    *sorted((ROOT / "assets" / "core").glob("*.js")),
    *sorted((ROOT / "assets" / "design-resources").rglob("*.js")),
    *sorted((ROOT / "assets" / "style-atlas").rglob("*.js")),
    *sorted((ROOT / "src" / "typed").rglob("*.ts*")),
    *sorted((ROOT / "content").rglob("*.json")),
    *sorted((ROOT / "catalog" / "assets").glob("*.json")),
]
# Shell markup, React UI copy and directory metadata are needed on the first screen.
UI_SOURCES = [
    ROOT / "index.html",
    ROOT / "settings.html",
    ROOT / "content" / "categories.json",
    ROOT / "src" / "typed" / "react-workbench.tsx",
    ROOT / "src" / "typed" / "useWorkbench.ts",
    *sorted((ROOT / "src" / "typed" / "components").rglob("*.tsx")),
]
METADATA_FIELDS = ("title", "tags")


def text_points() -> set[int]:
    # Dynamic source-based coverage: adding a new project title automatically includes its glyphs.
    return {ord(ch) for path in FILES if path.is_file()
            for ch in path.read_text("utf-8") if ord(ch) > 127}


def metadata_points() -> set[int]:
    path = ROOT / "content" / "assets.json"
    if not path.is_file():
        raise RuntimeError("Missing content/assets.json for font core coverage")
    data = json.loads(path.read_text("utf-8"))
    items = data.get("assets", []) if isinstance(data, dict) else data
    points: set[int] = set()
    for item in items:
        if not isinstance(item, dict):
            continue
        for key in METADATA_FIELDS:
            value = item.get(key, "")
            for text in value if isinstance(value, list) else [value]:
                if isinstance(text, str):
                    points.update(ord(ch) for ch in text if ord(ch) > 127)
    return points


def core_points() -> set[int]:
    points = metadata_points()
    for path in UI_SOURCES:
        if path.is_file():
            points |= {ord(ch) for ch in path.read_text("utf-8") if ord(ch) > 127}
    return points


def common_han() -> set[int]:
    # GB2312 first level: 3,755 everyday Han glyphs, loaded only if needed.
    result = set()
    for lead in range(0xB0, 0xD8):
        for trail in range(0xA1, 0xFF):
            try:
                result.add(ord(bytes((lead, trail)).decode("gb2312")))
            except (UnicodeDecodeError, TypeError):
                continue
    return result


def download(relative: str, target: Path, max_bytes: int) -> bytes:
    if target.is_file() and 0 < target.stat().st_size <= max_bytes:
        return target.read_bytes()
    target.parent.mkdir(parents=True, exist_ok=True)
    url = BASE + relative
    req = urllib.request.Request(url, headers={"User-Agent": "UI-Vault font builder"})
    with urllib.request.urlopen(req, timeout=90) as response:
        payload = response.read(max_bytes + 1)
    if not payload or len(payload) > max_bytes:
        raise RuntimeError(f"Unexpected upstream download size: {relative}")
    target.write_bytes(payload)
    return payload


def ranges(points: set[int]) -> str:
    ordered = sorted(points)
    if not ordered:
        raise RuntimeError("Cannot create an empty unicode-range")
    spans = []
    start = previous = ordered[0]
    for cp in ordered[1:]:
        if cp == previous + 1:
            previous = cp
        else:
            spans.append((start, previous))
            start = previous = cp
    spans.append((start, previous))
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in spans)


def valid_cache(meta: Path, signature: str, expected: set[str]) -> bool:
    try:
        cached = json.loads(meta.read_text("utf-8"))
        fonts = cached["fonts"]
        if cached["signature"] != signature or {row["file"] for row in fonts} != expected or len(fonts) != len(expected):
            return False
        css = (OUTPUT / "975-yuan.css").read_bytes()
        if hashlib.sha256(css).hexdigest() != cached["cssSha256"]:
            return False
        for row in fonts:
            data = (OUTPUT / row["file"]).read_bytes()
            if len(data) != row["bytes"] or hashlib.sha256(data).hexdigest() != row["sha256"]:
                return False
        return True
    except (ValueError, OSError, KeyError, TypeError):
        return False


def build():
    # 先生成并验证全部分片，再切换清单；出错时保留上一次可用的字体。
    CACHE.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="subsets-", dir=CACHE) as temp:
        build_subsets(Path(temp))


def build_subsets(stage: Path):
    OUTPUT.mkdir(parents=True, exist_ok=True)
    expected = {f"975yuan-{weight}-{name}.woff2" for weight in WEIGHTS for name in GROUPS}
    license_text = download("OFL.txt", CACHE / "OFL.txt", 20000)
    if b"SIL OPEN FONT LICENSE" not in license_text.upper():
        raise RuntimeError("Upstream license is not the expected OFL text")
    (stage / "OFL.txt").write_bytes(license_text)

    corpus = text_points()
    core_all = core_points()
    latin = set(LATIN_POINTS)
    ui = corpus - latin
    core = core_all - latin
    tail = ui - core
    common = common_han() - latin - core - tail
    groups = {"latin": latin, "ui-core": core, "ui-tail": tail, "common": common}
    # 字符总集相同也可能有字从长尾迁到首屏，签名必须区分每个分组。
    signature = hashlib.sha256(json.dumps(
        [VERS, WEIGHT_RANGES, {name: sorted(points) for name, points in groups.items()}],
        sort_keys=True
    ).encode("utf-8")).hexdigest()[:20]
    if valid_cache(OUTPUT / "manifest.json", signature, expected):
        (stage / "OFL.txt").replace(OUTPUT / "OFL.txt")
        print("975 Yuan subsets cached locally; no rebuild necessary")
        return

    css = ["/* LXGW 975 Yuan SC · self-hosted WOFF2 subsets · OFL-1.1 (OFL.txt) */"]
    manifest = {"signature": signature, "upstream": UPSTREAM, "fonts": []}
    total = 0
    initial = 0
    for weight, filename in WEIGHTS.items():
        source = CACHE / filename
        data = download("TTF/" + filename, source, 20_000_000)
        if data[:4] not in (b"\x00\x01\x00\x00", b"true", b"OTTO"):
            raise RuntimeError("Unexpected TTF header for " + filename)
        with TTFont(source, lazy=True) as font:
            available = set(font.getBestCmap())
            modified = font["head"].modified
        low, high = WEIGHT_RANGES[weight]
        for name in GROUPS:
            chars = groups[name] & available
            if not chars:
                raise RuntimeError(f"Missing glyphs in {filename}/{name}")
            result_name = f"975yuan-{weight}-{name}.woff2"
            result_path = stage / result_name
            # 保存时 TTFont 自行决定是否更新时间戳。保留上游时间，避免同一输入刷新全站版本。
            with TTFont(source, recalcTimestamp=False) as original:
                subsetter = subset.Subsetter(options=subset.Options())
                subsetter.populate(unicodes=chars)
                subsetter.subset(original)
                original.flavor = "woff2"
                original.save(result_path)
            with TTFont(result_path) as verified:
                if verified["head"].modified != modified:
                    raise RuntimeError("Unexpected build timestamp in " + result_name)
                if verified.flavor != "woff2" or not chars.issubset(verified.getBestCmap()):
                    raise RuntimeError("Bad WOFF2 subset " + result_name)
            length = result_path.stat().st_size
            total += length
            if name in INITIAL_GROUPS:
                initial += length
            css.append(f'''@font-face {{
  font-family: "975 Yuan";
  src: url("./{result_name}") format("woff2");
  font-style: normal;
  font-weight: {low} {high};
  font-display: swap;
  unicode-range: {ranges(chars)};
}}''')
            manifest["fonts"].append({
                "file": result_name,
                "bytes": length,
                "sha256": hashlib.sha256(result_path.read_bytes()).hexdigest(),
                "glyphs": len(chars),
                "weight": weight,
                "group": name,
                "initial": name in INITIAL_GROUPS,
            })
            print(f"  {result_name}: {length / 1024:.1f} KiB / {len(chars)} codepoints")
    (stage / "975-yuan.css").write_text("\n".join(css) + "\n", "utf-8")
    manifest["cssSha256"] = hashlib.sha256((stage / "975-yuan.css").read_bytes()).hexdigest()
    (stage / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"975 Yuan WOFF2 total {total / (1024 * 1024):.2f} MiB across {len(expected)} subsets; first screen {initial / 1024:.1f} KiB; originals are excluded")
    if total > TOTAL_BUDGET:
        raise RuntimeError(f"Generated subsets exceed the {TOTAL_BUDGET} byte size safety limit")
    if initial > INITIAL_BUDGET:
        raise RuntimeError(f"First-screen WOFF2 subsets are {initial} bytes, over the {INITIAL_BUDGET} byte budget")

    for name in [*sorted(expected), "OFL.txt"]:
        (stage / name).replace(OUTPUT / name)
    (stage / "975-yuan.css").replace(OUTPUT / "975-yuan.css")
    (stage / "manifest.json").replace(OUTPUT / "manifest.json")
    # 只清理上一版生成的三字重分片，保留目录中其它文件供产物检查。
    previous = {f"975yuan-{weight}-{name}.woff2" for weight in (400, 500, 700) for name in ("latin", "ui", "common")}
    for name in previous - expected:
        (OUTPUT / name).unlink(missing_ok=True)


if __name__ == "__main__":
    try:
        build()
    except Exception as exc:
        print(f"Font build failed: {exc}", file=sys.stderr)
        sys.exit(1)
