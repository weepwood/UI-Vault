"""Check preview registrations without installing Playwright in the Node test job."""
import ast
import json
from pathlib import Path


scripts = Path(__file__).resolve().parents[2] / "scripts"
checks = scripts / "preview_checks"
modules = {p.stem: ast.parse(p.read_text(encoding="utf-8"), filename=str(p))
           for p in [scripts / "audit-demo-previews.py", *checks.glob("*.py")]}


def registration(module, name):
    mapping = next(node.value for node in modules[module].body
                   if isinstance(node, ast.Assign) and any(
                       isinstance(target, ast.Name) and target.id == name for target in node.targets))
    keys = [ast.literal_eval(key) for key in mapping.keys]
    seen = set()
    for key in keys:
        if key in seen:
            raise ValueError(f"Duplicate {name} entry: {key}")
        seen.add(key)
    return dict(zip(keys, mapping.values))


actions = registration("__init__", "CHECKS")
grids = registration("boards", "GRID_ROWS")
defined = {(module, node.name) for module, tree in modules.items() for node in tree.body
           if isinstance(node, ast.AsyncFunctionDef) and node.name.startswith("verify_")}
registered = {(ref.value.id, ref.attr) for ref in actions.values()} | {("boards", "verify_grid")}
if defined != registered:
    raise ValueError(f"Undefined or unregistered interactions: {sorted(defined ^ registered)}")
# Board navigation and a specific interaction can both apply to the same asset.
print(json.dumps(sorted(actions.keys() | grids.keys())))
