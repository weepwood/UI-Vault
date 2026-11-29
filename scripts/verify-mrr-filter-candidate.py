"""Build a new isolated MRR filter experiment, never register it or modify its origin."""
import os, json, shutil, re, hashlib, difflib, subprocess
from pathlib import Path
from private_preview_build import copy_closure, build_bundle

root=Path(__file__).resolve().parent.parent
data=Path(os.environ["UI_VAULT_DATA"]).resolve()
repo=Path(os.environ["UI_VAULT_MRR_REPO"]).resolve()
commit=os.environ["UI_VAULT_MRR_COMMIT"]
name=os.environ["UI_VAULT_FILTER_TRIAL"]
if not re.fullmatch(r"[a-f0-9]{40}",commit) or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}",name):raise ValueError("fixed source and new trial required")
if any(p==data or p in data.parents or data in p.parents for p in [root,repo]):raise ValueError("private data outside worktrees required")
if subprocess.run(["git","-C",str(data),"rev-parse","--is-inside-work-tree"],capture_output=True).returncode==0:raise ValueError("private data cannot be Git")
out=data/"reuse-trial"/name
out.mkdir(mode=0o700,exist_ok=False)
template=data/"rc-v011/maintenance/mrr-filter-trial"
source_path="components/MrrFilterBar/index.vue"
rows={}
for kind in ("baseline","candidate"):
    target=out/kind
    shutil.copytree(template,target,symlinks=True,ignore=shutil.ignore_patterns("dist",".vite-cache","bundle-*.html"))
    # The old fixture is only a harness; replace the actual source component and its
    # local import closure using the exact latest Git commit.
    files,edges=copy_closure(str(repo),commit,"frontend-fantastic-admin/src/",target/"src",[source_path])
    if any(edge[1].startswith("unresolved:") for edge in edges):raise ValueError("unresolved source closure")
    path=target/"src"/source_path
    before=path.read_text()
    if kind=="candidate":
        after=before.replace("onMounted, ref, useId }","onMounted, ref, useId, watch }")
        old="const { width: rootWidth } = useElementSize(root)"
        assert after.count(old)==1
        after=after.replace(old,"""const { width: measuredRootWidth } = useElementSize(root)
const rootWidth = ref(0)
let widthFrame: number | undefined
watch(measuredRootWidth, (width) => {
  if (widthFrame !== undefined) cancelAnimationFrame(widthFrame)
  widthFrame = requestAnimationFrame(() => { widthFrame = undefined; rootWidth.value = width })
}, { immediate: true })
onBeforeUnmount(() => { if (widthFrame !== undefined) cancelAnimationFrame(widthFrame) })""")
        assert before!=after
        path.write_text(after)
        (out/"candidate.patch").write_text("".join(difflib.unified_diff(before.splitlines(True),after.splitlines(True),fromfile="source/"+source_path,tofile="candidate/"+source_path)))
    bundle,sha,script_hash=build_bundle(target,target)
    rows[kind]={"sourceCommit":commit,"sourceFiles":files,"sourceEdges":edges,"candidateFileSha256":hashlib.sha256(path.read_bytes()).hexdigest(),"bundle":str(bundle.relative_to(out)),"sha256":sha,"scriptHash":script_hash}
(out/"build.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:{"sourceFiles":len(v["sourceFiles"]),"sha256":v["sha256"]} for k,v in rows.items()}))
