#!/usr/bin/env python3
"""正式验收：主站 axe 扫描及 WebKit 基础交互（Firefox 可选）；不将第三方 iframe 算作主站通过。"""
import json
import argparse
from pathlib import Path
from visual_search import detail_only_query
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from contextlib import closing,contextmanager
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

@contextmanager
def collect_failure(blockers,name):
    """保留当前环境的故障，继续运行其他独立环境，收尾时统一阻断。"""
    try:
        yield
    except Exception as exc:
        failure=f"{name}: {type(exc).__name__}: {exc}"
        blockers.append(failure)
        print(failure,flush=True)

@contextmanager
def local_page(browser,origin,width,scheme="light"):
    with browser.new_context(viewport={"width":width,"height":900},color_scheme=scheme,
                             reduced_motion="reduce",locale="zh-CN",service_workers="block") as context:
        context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin) else route.abort())
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        yield page
        if errors:
            raise AssertionError("页面脚本异常："+"；".join(errors))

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

def vocabulary_workflow(page,origin):
    """Exercise the registered, sandboxed vocabulary demo and its actual controls."""
    page.goto(origin+"?asset=design-vocabulary",wait_until="domcontentloaded")
    frame=page.frame_locator(SELECTOR)
    expect(frame.locator("#count")).to_have_text("85 / 85 个词汇")
    frame.locator("#search").fill("同心圆角")
    expect(frame.locator("#count")).to_have_text("1 / 85 个词汇")
    expect(frame.locator("#term-name")).to_have_text("Concentric Radius")
    frame.locator("#demo-range").focus()
    page.keyboard.press("End")
    assert frame.locator(".radius-outer").evaluate("e=>e.style.getPropertyValue('--r')")=="36px"
    frame.locator("#search").fill("不存在的词汇")
    expect(frame.locator("#content")).to_be_hidden()
    frame.locator("#search").fill("")
    frame.locator("#source").select_option("ui-vault-extension")
    expect(frame.locator("#count")).to_have_text("5 / 85 个词汇")
    frame.locator("#source").select_option("")
    frame.locator("#theme").click()
    assert frame.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")

def design_workflow(page,origin):
    """Cross-browser reference export without relying on clipboard permission support."""
    page.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
    page.locator("#preview-info").click()
    expect(page.get_by_role("button",name="仅复制提示词",exact=True)).to_be_enabled()
    page.get_by_text("查看资料与下载",exact=True).click()
    with page.expect_download() as download:
        page.get_by_role("button",name="PROMPT.md",exact=True).click()
    prompt=download.value.path().read_text("utf-8")
    assert "- ID：command-palette" in prompt
    assert "## 参考文件：demos/curated/command-palette/index.html" not in prompt
    with page.expect_download() as download:
        page.get_by_role("button",name="下载参考资料",exact=True).click()
    text=download.value.path().read_text("utf-8")
    assert "## 参考文件：demos/curated/command-palette/index.html" in text
    assert text.startswith(prompt)
    assert page.locator(".ai-context-panel").evaluate("e=>e.scrollWidth<=e.clientWidth+1")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--include-firefox",action="store_true",help="可选 Firefox 专项，不属于当前发布门禁")
    args=parser.parse_args()
    OUTPUT.mkdir(exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(DIST)))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}/"
    blockers=[]
    smoke=[]
    try:
        with sync_playwright() as p:
            with collect_failure(blockers,"Chromium"), closing(p.chromium.launch()) as browser:
                for scheme in ("light","dark"):
                    for width in (1440,390):
                        with collect_failure(blockers,f"{scheme}-{width}"), local_page(browser,origin,width,scheme) as page:
                            vocabulary_workflow(page,origin)
                            ready(page,origin)
                            blockers+=scan(page,f"{scheme}-{width}-workbench")
                            page.locator("#preview-search").click()
                            search=page.locator("#compact-search-input")
                            search.fill("type:界面组件 玻璃")
                            expect(search).not_to_have_attribute("aria-busy","true")
                            page.locator(".compact-search-result").first.wait_for()
                            blockers+=scan(page,f"{scheme}-{width}-search-results")
                            search.fill("玻璃材制")
                            expect(search).not_to_have_attribute("aria-busy","true")
                            page.locator(".command-palette-suggestion").first.wait_for()
                            blockers+=scan(page,f"{scheme}-{width}-search-empty")
                            search.press("Escape")
                            search.press("Escape")
                            search.wait_for(state="detached")
                            open_parameters(page)
                            blockers+=scan(page,f"{scheme}-{width}-parameters")
                            design_workflow(page,origin)
                            blockers+=scan(page,f"{scheme}-{width}-design-workflow")
                            page.goto(origin+"?view=settings",wait_until="domcontentloaded")
                            page.locator('[data-settings-section="data"]').click()
                            expect(page.locator("#favorites-import")).to_be_enabled()
                            blockers+=scan(page,f"{scheme}-{width}-favorites")
                            # 仅在说明中命中的查询，覆盖浅色与深色下的失败提示和重试按钮。
                            page.context.route(origin+"content/assets.json*",lambda route:route.fulfill(status=503,body="unavailable"),times=1)
                            page.goto(origin+"?q="+detail_only_query(DIST),wait_until="domcontentloaded")
                            expect(page.locator("#preview-stage")).to_contain_text("仅检索索引")
                            expect(page.get_by_role("button",name="重新加载全文")).to_be_enabled()
                            blockers+=scan(page,f"{scheme}-{width}-directory-retry")
            for name in (("firefox","webkit") if args.include_firefox else ("webkit",)):
                try:
                    with closing(getattr(p,name).launch()) as browser:
                        with local_page(browser,origin,1440) as page:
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
                except Exception as exc:
                    smoke.append({"browser":name,"passed":False,"error":str(exc)})
                else:
                    smoke.append({"browser":name,"passed":True,"designWorkflow":True})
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
