#!/usr/bin/env python3
"""正式验收：主站 axe 扫描及 Firefox/WebKit 基础交互；不将第三方 iframe 算作主站通过。"""
import json
from subprocess import check_output
from tempfile import TemporaryDirectory
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from contextlib import closing
from threading import Thread
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/"dist"
OUTPUT=ROOT/"visual-output"
AXE=ROOT/"node_modules/axe-core/axe.min.js"
SELECTOR='#preview-stage iframe[data-preview-frame="local"]'
# 广泛扫描报告保留全部结果，首轮硬门禁为明确的主站语义缺陷。
BLOCKING={"button-name","label","select-name","aria-valid-attr","aria-valid-attr-value","aria-required-attr","aria-required-children","aria-required-parent","aria-hidden-focus","duplicate-id-aria","frame-title","document-title","html-has-lang"}

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def scan(page,name):
    if not page.evaluate("() => typeof window.axe !== 'undefined'"):
        page.add_script_tag(path=str(AXE))
    result=page.evaluate("""async () => await axe.run(document, {
        iframes: false, runOnly: {type: 'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
    })""")
    (OUTPUT/f"axe-{name}.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    violations=[{"id":v["id"],"impact":v["impact"],"nodes":len(v["nodes"])} for v in result["violations"]]
    print("AXE "+name+": "+json.dumps(violations,ensure_ascii=False),flush=True)
    return [f"{name}: {v['id']} ({len(v['nodes'])})" for v in result["violations"] if v["id"] in BLOCKING]

def ready(page,origin):
    page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
    page.frame_locator(SELECTOR).locator("#token-editor").wait_for(state="attached",timeout=30000)
    page.get_by_role("button",name="项目说明 / 源码",exact=True).wait_for(state="visible")

def open_parameters(page):
    page.get_by_role("button",name="项目说明 / 源码",exact=True).click()
    page.locator("#tab-page-info").click()
    panel=page.locator(".demo-parameter-panel")
    panel.get_by_role("button",name="读取当前参数",exact=True).click()
    panel.get_by_label("基础圆角",exact=True).wait_for(state="visible",timeout=10000)
    return panel

def design_workflow(page,origin):
    """Release smoke of the new actual knowledge-to-delivery UI, not a mock."""
    page.goto(origin+"?asset=workbench-components",wait_until="domcontentloaded")
    page.locator("#preview-info").click()
    page.locator("#tab-page-info").click()
    page.get_by_role("button",name="查看 AI 复用证据").click()
    page.locator(".knowledge-composition > summary").click()
    plan=page.locator(".design-plan")
    plan.locator(":scope > summary").click()
    spacing=plan.get_by_label("规范基础间距",exact=True)
    expect(spacing).to_have_value("12")
    spacing.fill("22")
    plan.get_by_label("规范表面颜色",exact=True).fill("#e3e5eb")
    plan.get_by_role("button",name="同步尺寸至另一主题").click()
    theme=plan.get_by_label("规范基准主题")
    theme.select_option("dark")
    expect(spacing).to_have_value("22")
    expect(plan.get_by_label("规范表面颜色",exact=True)).to_have_value("#191e27")
    theme.select_option("light")
    expect(plan.get_by_label("规范表面颜色",exact=True)).to_have_value("#e3e5eb")
    plan.get_by_role("button",name="工程交付",exact=True).click()
    delivery=plan.locator(".design-registry-delivery")
    delivery.get_by_label("规范 Registry 组合").select_option("react")
    expect(delivery.get_by_text("已锁定",exact=False)).to_be_visible()
    with page.expect_download() as download:
        delivery.get_by_role("button",name="下载 Registry 设计交付 JSON",exact=True).click()
    doc=json.loads(download.value.path().read_text("utf-8"))
    assert doc["version"]==2 and doc["profile"]=="react" and doc["design"]["proposal"]["spacing"]==22
    # Verify the downloaded lock against the actual installer, not a stale
    # literal file count or a closure reconstructed from the download itself.
    requested=["foundation-react-button","foundation-react-input","foundation-react-switch","foundation-react-primitives"]
    assert doc["requested"]==requested
    with TemporaryDirectory(prefix="ui-vault-release-plan-") as host:
        expected=json.loads(check_output(["node",str(ROOT/"scripts/install-registry.mjs"),"--plan",str(DIST/"registry"),host,*requested],cwd=ROOT,text=True))
    assert doc["registryVersion"]==expected["registryVersion"]
    assert [m["id"] for m in doc["modules"]]==[m["id"] for m in expected["modules"]]
    assert doc["runtime"]==expected["runtime"]
    assert len(doc["files"])==len(expected["files"])>0
    assert {f["path"]:f["sha256"] for f in doc["files"]}=={f["path"]:f["sha256"] for f in expected["files"]}
    assert page.locator(".knowledge-record").evaluate("e=>e.scrollWidth<=e.clientWidth+1")

def ai_reference_workflow(page,origin):
    """Verify actual prompt download and the original source delivery boundary."""
    page.goto(origin+"?asset=workbench-components",wait_until="domcontentloaded")
    page.locator("#preview-info").click()
    page.locator("#tab-ai").click()
    prompt=page.get_by_role("button",name="PROMPT.md",exact=True)
    expect(prompt).to_be_enabled(timeout=20000)
    with page.expect_download() as download:
        prompt.click()
    value=download.value.path().read_text("utf-8")
    assert download.value.suggested_filename=="PROMPT.md"
    assert "# PROMPT.md" in value and "- ID：workbench-components" in value
    assert "## 参考文件：src/components/SearchField.jsx" not in value
    full=page.get_by_role("button",name="下载完整资料",exact=True)
    with page.expect_download() as download:
        full.click()
    text=download.value.path().read_text("utf-8")
    assert "## 参考文件：src/components/SearchField.jsx" in text
    assert "export function SearchField" in text
    assert len(text.encode("utf-8"))<=192*1024

def main():
    OUTPUT.mkdir(exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(DIST)))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}/"
    blockers=[]
    smoke=[]
    try:
        with sync_playwright() as p:
            with closing(p.chromium.launch()) as browser:
                for scheme in ("light","dark"):
                    for width in (1440,390):
                        context=browser.new_context(viewport={"width":width,"height":900},color_scheme=scheme,reduced_motion="reduce",locale="zh-CN")
                        try:
                            page=context.new_page()
                            ready(page,origin)
                            blockers+=scan(page,f"{scheme}-{width}-workbench")
                            open_parameters(page)
                            blockers+=scan(page,f"{scheme}-{width}-parameters")
                            design_workflow(page,origin)
                            blockers+=scan(page,f"{scheme}-{width}-design-workflow")
                            ai_reference_workflow(page,origin)
                            blockers+=scan(page,f"{scheme}-{width}-ai-reference")
                        finally:
                            context.close()
            for name in ("firefox","webkit"):
                try:
                    with closing(getattr(p,name).launch()) as browser:
                        context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
                        try:
                            page=context.new_page()
                            ready(page,origin)
                            page.evaluate("() => {window.__smokeFrame=document.querySelector('#preview-stage iframe')}")
                            panel=open_parameters(page)
                            radius=panel.get_by_label("基础圆角",exact=True)
                            radius.fill("24")
                            panel.get_by_role("button",name="应用参数",exact=True).click()
                            panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for(state="visible")
                            assert page.frame_locator(SELECTOR).locator("html").evaluate("(el)=>el.style.getPropertyValue('--ui-radius-md')")=="24px"
                            page.keyboard.press("Escape")
                            page.locator("#project-dialog").wait_for(state="hidden")
                            assert page.evaluate("() => window.__smokeFrame===document.querySelector('#preview-stage iframe')")
                            design_workflow(page,origin)
                            smoke.append({"browser":name,"passed":True,"designWorkflow":True})
                        finally:
                            context.close()
                except Exception as exc:
                    smoke.append({"browser":name,"passed":False,"error":str(exc)})
            (OUTPUT/"release-browser-smoke.json").write_text(json.dumps(smoke,ensure_ascii=False,indent=2),encoding="utf-8")
            print("跨浏览器冒烟："+json.dumps(smoke,ensure_ascii=False),flush=True)
            failures=blockers+[item["browser"]+": "+item["error"] for item in smoke if not item["passed"]]
            if failures:
                raise AssertionError("发布专项失败：\n"+"\n".join(failures))
    finally:
        server.shutdown()
        server.server_close()

if __name__=="__main__":
    main()
