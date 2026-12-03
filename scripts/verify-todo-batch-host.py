"""Run the batch-selection reference against a separately built, synthetic TODO guest session."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
from threading import Thread

from playwright.sync_api import expect, sync_playwright

HOST = "49aa0885e76cb8edd4df7e026aaf54d72e1a36d9"
SEED = """
import {initialState,newTask,dayKey} from './src/domain.js';
const d=initialState();
d.theme='light';
d.lists.find(l=>l.id==='inbox').sections=[
  {id:'pilot-shown',name:'本轮处理',color:'#5276d6'},
  {id:'pilot-hidden',name:'暂不处理',color:'#5276d6'}];
d.tasks=[
  {...newTask('宿主验收甲','inbox',dayKey(),'pilot-a'),sectionId:'pilot-shown'},
  {...newTask('宿主验收乙','inbox',dayKey(),'pilot-b'),sectionId:'pilot-shown'},
  {...newTask('折叠保护项','inbox',dayKey(),'pilot-c'),sectionId:'pilot-hidden'},
  newTask('另一清单保护项','work',dayKey(),'pilot-d')];
console.log(JSON.stringify(d));
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def run(page, origin, seed):
    failures = []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.add_init_script("""
      if (location.origin === %s && !localStorage.getItem('todo-workbench-v1'))
        localStorage.setItem('todo-workbench-v1', %s);
    """ % (json.dumps(origin), json.dumps(json.dumps(seed, ensure_ascii=False))))
    page.goto(origin)
    view = lambda key: page.locator(f'[data-view-key="{key}"]')
    bulk = page.locator(".bulk-bar")
    checked = page.locator(".task-row.checked .task-body")
    task = lambda id_: page.locator(f'.task-body[data-task-id="{id_}"]')
    stored = """Object.fromEntries(JSON.parse(localStorage.getItem('todo-workbench-v1')).tasks
      .map(t=>[t.id,[t.listId,t.sectionId,t.status]]))"""
    pending = {t["id"]: [t["listId"], t["sectionId"], "pending"] for t in seed["tasks"]}
    completed = {**pending, "pilot-a": [*pending["pilot-a"][:2], "completed"],
                 "pilot-b": [*pending["pilot-b"][:2], "completed"]}
    matches = lambda ids: page.wait_for_function(
        "(ids)=>JSON.stringify([...document.querySelectorAll('.task-row.checked .task-body')]"
        ".map(e=>e.dataset.taskId).sort())===JSON.stringify(ids)", arg=ids)
    state_is = lambda expected: page.wait_for_function(
        "(want)=>{const actual=" + stored + ";"
        "return Object.keys(actual).length===Object.keys(want).length&&"
        "Object.entries(want).every(([k,v])=>JSON.stringify(actual[k])===JSON.stringify(v));}",
        arg=expected,
    )
    focus = """() => {
      const a=document.activeElement;
      return {tag:a.tagName, label:a.getAttribute('aria-label'), task:a.dataset.taskId||null};
    }"""

    view("inbox").click()
    task("pilot-a").focus()
    page.keyboard.press("Control+Space")
    expect(bulk).to_contain_text("已选 1 项")
    expect(task("pilot-a")).to_be_focused()
    view("work").click()
    expect(bulk).to_be_hidden()
    expect(checked).to_have_count(0)
    expect(task("pilot-d")).to_be_visible()
    view("inbox").click()
    expect(checked).to_have_count(0)

    page.get_by_role("button", name="折叠分组 暂不处理").click()
    expect(task("pilot-c")).to_have_count(0)
    rows = page.locator(".task-row .task-body")
    rows.first.focus()
    page.keyboard.press("Shift+ArrowDown")
    expect(rows.nth(1)).to_be_focused()
    expect(bulk).to_contain_text("已选 2 项")
    matches(["pilot-a", "pilot-b"])
    # Test select-all on the actual displayed scope, not just the initial range.
    bulk.get_by_role("button", name="取消全选", exact=True).press("Enter")
    expect(bulk).to_be_hidden()
    view("work").click()
    view("inbox").click()
    task("pilot-a").focus()
    page.keyboard.press("Control+Space")
    bulk.get_by_role("button", name="全选", exact=True).press("Enter")
    expect(bulk).to_contain_text("已选 2 项")
    matches(["pilot-a", "pilot-b"])
    action = bulk.get_by_role("button", name="完成", exact=True)
    action.press("Enter")
    state_is(completed)
    expect(bulk).to_be_hidden()
    focus_after = page.evaluate(focus)

    # Undo is the existing shared transaction, not a simulated storage reset.
    undo = page.locator(".toolbar").get_by_role("button", name="撤销", exact=True)
    expect(undo).to_be_enabled()
    undo.press("Enter")
    state_is(pending)
    expect(task("pilot-a")).to_be_visible()
    expect(task("pilot-b")).to_be_visible()
    focus_undo = page.evaluate(focus)

    # Commit again, then actually reload: the two excluded synthetic tasks stay untouched.
    view("work").click()
    view("inbox").click()
    task("pilot-a").focus()
    page.keyboard.press("Control+Space")
    bulk.get_by_role("button", name="全选", exact=True).press("Enter")
    action.press("Enter")
    state_is(completed)
    page.reload()
    view("inbox").click()
    state_is(completed)
    expect(bulk).to_be_hidden()
    expect(checked).to_have_count(0)
    view("completed").click()
    expect(page.get_by_role("button", name="取消完成 宿主验收甲", exact=True)).to_be_visible()
    expect(page.get_by_role("button", name="取消完成 宿主验收乙", exact=True)).to_be_visible()
    assert not failures, failures
    return {"scope": "passed", "batch_complete": "passed", "atomic_undo": "passed",
            "reload": "passed", "focus_after_action": focus_after, "focus_after_undo": focus_undo,
            "page_errors": failures}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkout", type=Path, required=True, help="clean, built TODO checkout at the recorded SHA")
    parser.add_argument("--chromium", type=Path, help="optional Chromium executable")
    args = parser.parse_args()
    root = args.checkout.resolve()
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
    if head != HOST or subprocess.check_output(["git", "status", "--porcelain"], cwd=root).strip():
        raise SystemExit("The TODO checkout must be clean and at " + HOST)
    if any((root / filename).exists() for filename in (".env", ".env.local", ".env.production", ".env.production.local")):
        raise SystemExit("Use a guest checkout without environment override files.")
    if not (root / "dist" / "index.html").is_file():
        raise SystemExit("Build the isolated checkout first (npm ci && npm run build; no .env or production data).")
    seed = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", SEED], cwd=root))
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(root / "dist")))
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=str(args.chromium.resolve()) if args.chromium else None)
            context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce",
                                          service_workers="block", locale="zh-CN")
            context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
            page = context.new_page()
            page.set_default_timeout(8000)
            result = run(page, origin, seed)
            print(json.dumps({"host_sha": head, "browser_version": browser.version, **result}, ensure_ascii=False))
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
