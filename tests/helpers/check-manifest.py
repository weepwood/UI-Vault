"""从与 Node 相同的公开夹具核对 Python 解码结果，不通过管道传输清单。"""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from manifest_decode import (  # noqa: E402
    INTERN_FIELDS, INTERN_VERSION_FIELDS, MANIFEST_FORMAT, decode_asset_manifest,
)


def check(case):
    expected = case.get("python", case)
    try:
        actual = decode_asset_manifest(case["input"])
    except (ValueError, TypeError) as error:
        detail = "TypeError" if isinstance(error, TypeError) else str(error)
        want = expected.get("error")
        if want == "format":
            want = "未知的资产清单格式：应为资产数组或 ui-vault-assets/2 信封"
        if detail != want:
            raise AssertionError(f'{case["name"]} 预期 {want!r}，实际 {detail!r}') from error
    else:
        # Python 的 False == 0，按 JSON 类型比较以免误把布尔值当作下标。
        if "expected" not in expected or json.dumps(actual, sort_keys=True) != json.dumps(expected["expected"], sort_keys=True):
            raise AssertionError(f'{case["name"]} 解码结果与夹具不一致，实际 {actual!r}')


if __name__ == "__main__":
    if sys.argv[1:] != [MANIFEST_FORMAT, ",".join(INTERN_FIELDS), ",".join(INTERN_VERSION_FIELDS)]:
        raise AssertionError("TS 与 Python 清单格式或驻留字段不一致")
    with (ROOT / "tests/fixtures/catalog-manifest.json").open(encoding="utf-8") as source:
        for fixture in json.load(source):
            check(fixture)
