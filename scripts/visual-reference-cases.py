"""Real Chromium checks for the installed design-reference cases (build dist first)."""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def review(frame):
    edit = frame.get_by_role("button", name="修改素材名称", exact=True)
    edit.click()
    field = frame.get_by_role("textbox", name="素材名称", exact=True)
    expect(field).to_have_value("月度用量卡片")
    field.fill("")
    field.press("Enter")
    expect(frame.get_by_role("alert")).to_have_text("请填写素材名称。")
    expect(field).to_be_focused()
    field.fill("季度对照")
    field.press("Enter")
    expect(edit).to_be_focused()
    expect(frame.locator('[data-value="name"]')).to_have_text("季度对照")
    frame.get_by_role("button", name="修改发布范围", exact=True).click()
    scope = frame.get_by_role("combobox", name="发布范围", exact=True)
    scope.select_option("团队可见")
    scope.press("Escape")
    expect(frame.locator('[data-value="scope"]')).to_have_text("仅自己")
    frame.get_by_role("button", name="确认入库", exact=True).click()
    expect(frame.get_by_role("status")).to_contain_text("没有发送任何资料")
    frame.get_by_role("button", name="重新演示", exact=True).click()
    expect(frame.locator('[data-value="name"]')).to_have_text("月度用量卡片")


def batch(frame):
    frame.get_by_role("checkbox", name="选择 月度用量卡片", exact=True).check()
    all_rows = frame.get_by_role("checkbox", name="选择本页全部条目", exact=True)
    assert all_rows.evaluate("node => node.indeterminate")
    all_rows.press("Space")
    expect(frame.locator("#count")).to_have_text("本页已选 4 项")
    frame.get_by_role("button", name="下一页", exact=True).click()
    expect(frame.get_by_role("status")).to_have_text("已切换页面并清除上一页选择。")
    expect(all_rows).not_to_be_checked()
    expect(frame.get_by_role("checkbox", name="选择 月度用量卡片", exact=True)).to_have_count(0)
    item = frame.get_by_role("checkbox", name="选择 对照检查表", exact=True)
    item.check()
    frame.get_by_role("button", name="归档所选", exact=True).click()
    expect(item).to_have_count(0)
    undo = frame.get_by_role("button", name="撤销归档", exact=True)
    expect(undo).to_be_focused()
    undo.click()
    expect(item).to_be_visible()
    expect(frame.get_by_role("status")).to_have_text("已恢复 1 项。")
    frame.get_by_label("筛选状态").select_option("待复核")
    expect(frame.locator("#rows tr")).to_have_count(4)


def empty(frame):
    select = frame.get_by_label("模拟原因")
    for scenario, label, result in [
        ("first", "新增示例任务", "已显示 1 项示例任务。"),
        ("filter", "清除筛选", "已显示 2 项示例任务。"),
        ("failed", "重试加载", "已显示 2 项示例任务。"),
        ("denied", "查看访问方式", "演示不发送申请"),
    ]:
        select.select_option(scenario)
        frame.get_by_role("button", name=label, exact=True).click()
        expect(frame.get_by_role("status")).to_contain_text(result)
        if scenario == "denied":
            expect(frame.locator("#items")).to_be_hidden()
        else:
            expect(frame.get_by_role("heading", name="团队任务")).to_be_focused()


CASES = [
    ("review-before-submit", "提交前复核", review),
    ("batch-selection-table", "表格批量选择", batch),
    ("contextual-empty-states", "空态与解决路径", empty),
]


def verify(browser, origin, output):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        for slug, title, exercise in CASES:
            page.goto(origin+"?asset="+slug, wait_until="domcontentloaded")
            expect(page.locator("#preview-title")).to_have_text(title)
            iframe = page.locator('#preview-stage iframe[data-preview-frame="local"]')
            expect(iframe).to_have_attribute("src", re.compile("/"+slug+"/index[.]html"))
            assert "allow-same-origin" not in (iframe.get_attribute("sandbox") or "")
            frame = iframe.content_frame
            expect(frame.get_by_role("heading", name=title, exact=True)).to_be_visible()
            if output:
                iframe.screenshot(path=str(output/(slug+".png")))
            exercise(frame)
            page.locator("#preview-info").click()
            page.locator("#tab-design-guide").click()
            expect(page.locator("#dialog-design-guide")).to_contain_text("可复用方法")
            print("PASS", slug, "sandbox interaction and Design.md", flush=True)
        assert not errors, errors
    finally:
        context.close()
    context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    try:
        page = context.new_page()
        for slug, title, _ in CASES:
            page.goto(origin+"demos/experiments/"+slug+"/index.html", wait_until="domcontentloaded")
            expect(page.get_by_role("heading", name=title, exact=True)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), slug
        print("PASS standalone pages at 390px", flush=True)
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--executable-path", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    assert (ROOT/"dist/index.html").is_file(), "Build dist first"
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=args.executable_path)
            try:
                verify(browser, f"http://127.0.0.1:{server.server_port}/", args.output)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
