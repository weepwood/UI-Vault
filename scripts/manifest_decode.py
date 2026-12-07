"""content/assets.json 清单解码（Python 侧镜像）。

清单格式 v2 起为 {"format":"ui-vault-assets/2","strings":[...],"assets":[...]}
信封，高重复长字符串以 strings 下标表示。本模块与
assets/core/catalog-manifest.js 的 decodeAssetManifest 语义一致：
v1 裸数组原样返回，v2 信封还原为资产数组，其余格式报错。
字段清单必须与 JS 侧 INTERN_FIELDS / INTERN_VERSION_FIELDS 保持一致。
"""
from __future__ import annotations

MANIFEST_FORMAT = "ui-vault-assets/2"
INTERN_FIELDS = ("license", "originRepo", "originDemoUrl", "originName", "projectId", "sourceUrl", "siteUrl")
INTERN_VERSION_FIELDS = ("license", "originRepo", "sourceUrl", "projectId")


def _resolve(item, strings, fields):
    item = dict(item)
    for key in fields:
        value = item.get(key)
        if isinstance(value, int) and not isinstance(value, bool):
            if value < 0 or value >= len(strings):
                raise ValueError(f"资产清单驻留下标无效：{key}")
            item[key] = strings[value]
    return item


def decode_asset_manifest(parsed):
    if isinstance(parsed, list):
        return parsed
    if (
        isinstance(parsed, dict)
        and parsed.get("format") == MANIFEST_FORMAT
        and isinstance(parsed.get("strings"), list)
        and all(isinstance(value, str) for value in parsed["strings"])
        and isinstance(parsed.get("assets"), list)
    ):
        strings = parsed["strings"]
        assets = []
        for raw in parsed["assets"]:
            item = _resolve(raw, strings, INTERN_FIELDS)
            if isinstance(item.get("versions"), list):
                item["versions"] = [_resolve(version, strings, INTERN_VERSION_FIELDS) for version in item["versions"]]
            assets.append(item)
        return assets
    raise ValueError("未知的资产清单格式：应为资产数组或 " + MANIFEST_FORMAT + " 信封")
