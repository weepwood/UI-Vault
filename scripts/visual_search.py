"""Real full-text probes for the directory and its offline retry path."""
import json

from manifest_decode import decode_asset_manifest


def detail_only_query(dist):
    """Pick an existing phrase with local results but no match in the public index."""
    index = (dist / "content/assets.index.json").read_text(encoding="utf-8")
    full = decode_asset_manifest(json.loads((dist / "content/assets.json").read_text(encoding="utf-8")))
    # If a new title mentions a previous probe, keep exercising the zero-index-result branch.
    for phrase in ("屏幕阅读器", "焦点环", "调整文字颜色", "边界条件", "键盘焦点"):
        if phrase in index:
            continue
        matches = [
            item for item in full
            if phrase in json.dumps([item.get(k) for k in ("description", "reuseNotes", "tuningPoints")],
                                    ensure_ascii=False)
        ]
        if matches and all(item["source"] == "local" for item in matches):
            return phrase
    raise AssertionError("找不到仅匹配本地正文的检索词，请更新测试样例")
