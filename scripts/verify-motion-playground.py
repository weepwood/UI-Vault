"""构建后针对十二项组件执行隔离 Chromium 交互验收，不写视觉基线。"""
import argparse
import json
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(page, origin, output):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    dock = page.locator("#parameter-dock")
    frame = page.frame_locator("#preview-stage iframe")
    switch = dock.locator(".motion-switch")
    text = dock.locator(".parameter-text input")
    status = dock.locator(".parameter-status")

    def synced():
        expect(status).to_have_text("已连接 · 参数已同步")

    def verify_download(name):
        demo = page.frame(url=lambda url: f"/{name}/" in url)
        expected = demo.evaluate("settings")
        with page.expect_download() as download:
            dock.locator(".motion-download").click()
        filename = output / (name + "-custom.html")
        download.value.save_as(filename)
        standalone = page.context.new_page()
        standalone.on("pageerror", lambda error: errors.append(str(error)))
        try:
            standalone.set_content(filename.read_text(encoding="utf-8"))
            assert standalone.evaluate("settings") == expected
            assert standalone.evaluate("parent===window && !document.documentElement.classList.contains('embedded')")
            if name == "split-flap-display":
                expect(standalone.locator("#readout")).to_contain_text(expected["text"], timeout=12000)
        finally:
            standalone.close()

    page.add_init_script("""window.addEventListener('message',event=>{
      if(window.hold && event.data?.channel==='ui-vault:demo-parameters' && event.data.action==='state')
        event.stopImmediatePropagation();
    },true)""")
    for width, height in [(1440, 900), (900, 760), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        page.emulate_media(color_scheme="dark" if width == 390 else "light", reduced_motion="reduce")
        page.goto(origin + "?asset=split-flap-display")
        synced()
        expect(switch.locator("option")).to_have_count(12)
        expect(frame.locator("#readout")).to_contain_text("先看清")
        assert dock.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert frame.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        page.screenshot(path=output / f"flap-{width}.png")

    page.locator("#preview-search").click()
    page.locator(".playground-search").click()
    expect(page.locator("#compact-search-results [data-command-id]")).to_have_count(16)
    page.screenshot(path=output / "search-mobile.png")
    page.locator('[data-command-id="split-flap-display"]').click()
    expect(page.locator("#compact-search-dialog")).not_to_be_visible()
    page.evaluate("window.originalFrame=document.querySelector('#preview-stage iframe')")
    frame.locator("#toggle").click()
    text.fill("123456789")
    expect(text).to_have_attribute("aria-invalid", "true")
    text.press("Escape")
    expect(text).to_have_value("先看清，再动手")
    text.fill("<b>🚂")
    expect(frame.locator("#readout")).to_have_text("当前标语：<b>🚂")
    expect(frame.locator(".cell b")).to_have_count(0)
    verify_download("split-flap-display")
    dock.get_by_role("button", name="快讯").click()
    expect(dock.locator("input[aria-label='单片时长']")).to_have_value("42")
    dock.get_by_role("button", name="撤销").click()
    expect(dock.locator("input[aria-label='单片时长']")).to_have_value("118")
    dock.get_by_role("button", name="恢复默认").click()
    expect(frame.locator("#readout")).to_contain_text("先看清")
    dock.locator(".motion-source").click()
    expect(page.locator("#dialog-source .source-view")).to_contain_text("buildReel")
    page.keyboard.press("Escape")
    expect(dock.locator(".motion-source")).to_be_focused()
    dock.locator(".motion-files").click()
    data = {"format": "ui-vault-demo-parameters", "version": 1, "assetId": "split-flap-display",
            "values": {"text": "确认应用", "step": 80, "hold": 2500, "stagger": 40, "ink": "#ffffff"}}
    dock.locator('[aria-label="导入参数快照"]').set_input_files({
        "name": "demo.json", "mimeType": "application/json", "buffer": json.dumps(data).encode()})
    expect(text).to_have_value("确认应用")
    expect(frame.locator("#readout")).to_contain_text("先看清")
    dock.get_by_role("button", name="应用参数").click()
    expect(frame.locator("#readout")).to_contain_text("确认应用")
    page.evaluate("window.hold=true")
    text.fill("模拟超时")
    expect(status).to_contain_text("未收到 Demo 响应")
    page.evaluate("window.hold=false")
    dock.get_by_role("button", name="读取当前参数").click()
    synced()
    expect(text).to_have_value("模拟超时")
    assert page.evaluate("window.originalFrame===document.querySelector('#preview-stage iframe')")

    page.set_viewport_size({"width": 1280, "height": 850})
    page.emulate_media(reduced_motion="no-preference", color_scheme="light")
    # 连续输入触发多轮中断，等待实际落字，检查上下半片。
    dock.locator('[aria-label="实时应用"]').check()
    text.fill("反复切换")
    expect(frame.locator(".flap.f1:visible").first).to_be_visible()
    text.fill("末轮")
    expect(frame.locator("#readout")).to_have_text("当前标语：末轮", timeout=12000)
    for part in [".top", ".bottom"]:
        expect(frame.locator(".cell .half" + part + " span").first).to_have_text("末")

    for name, expected in [
        ("decrypted-text", "settings.perChar===32 && el.textContent===settings.text"),
        ("shine-text", "getComputedStyle(shine).animationDuration==='1.4s'"),
        ("split-text-reveal", "reveal.querySelectorAll('.ch')[1].style.transitionDelay==='22ms'"),
        ("circular-text", "base===32 && angle!==0"),
        ("animated-counter", "settings.duration===700 && nums[1].textContent==='12,580'"),
        ("magnetic-button", "settings.pull===20"),
        ("hold-to-confirm-button", "DURATION===650 && btn.style.borderRadius==='12px'"),
        ("like-particle-button", "settings.count===18"),
        ("dock-magnifier", "buttons[3].style.transform.includes('scale(1.28')"),
        ("glare-hover", "getComputedStyle(card).getPropertyValue('--angle')==='130deg'"),
        ("border-beam-card", "getComputedStyle(card,'::before').animationDuration==='4.5s'"),
    ]:
        switch.select_option(name)
        page.wait_for_url(lambda url: "asset=" + name in url)
        expect(dock.locator(".motion-examples")).to_be_visible()
        dock.locator(".motion-examples button").first.click()
        synced()
        demo = page.frame(url=lambda url: f"/{name}/" in url)
        assert demo, name
        demo.wait_for_function(expected)
        if name == "magnetic-button":
            button = demo.locator("#magnet")
            button.hover(position={"x": 10, "y": 10})
            demo.wait_for_function("Math.abs(x)>1")
            button.press("Enter")
            expect(demo.locator("#count")).to_contain_text("1 次")
        elif name == "hold-to-confirm-button":
            button = demo.locator("#holdBtn")
            button.press("Space")
            expect(demo.locator("#resetBtn")).to_be_hidden()
            button.focus()
            page.keyboard.down("Space")
            demo.wait_for_function("holding && progress>0")
            page.keyboard.up("Space")
            demo.wait_for_function("!holding && !done && progress===0")
            page.keyboard.down("Enter")
            expect(demo.locator("#resetBtn")).to_be_visible()
            page.keyboard.up("Enter")
            demo.locator("#resetBtn").click()
            expect(button).to_be_focused()
        elif name == "like-particle-button":
            expect(demo.locator("#likeCount")).to_have_text("128")
            demo.locator("#likeBtn").click()
            expect(demo.locator(".particle")).to_have_count(18)
            expect(demo.locator("#likeCount")).to_have_text("129")
            expect(demo.locator(".particle")).to_have_count(0)
        elif name == "dock-magnifier":
            demo.locator("#dock button").nth(2).focus()
            demo.wait_for_function("buttons[2].style.transform.includes('scale(1.28')")
        elif name == "glare-hover":
            demo.locator("#card").click()
            expect(demo.locator("#status")).to_contain_text("已触发")
        elif name == "border-beam-card":
            demo.locator("#pause").click()
            demo.wait_for_function("getComputedStyle(card,'::before').animationPlayState==='paused'")
        page.screenshot(path=output / (name + ".png"))
        verify_download(name)
        print(name, "通过")
    assert not errors, errors


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--profiles", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    dist = Path(__file__).resolve().parents[1] / "dist"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as pw, tempfile.TemporaryDirectory(dir=args.profiles) as profile:
                context = pw.chromium.launch_persistent_context(profile, headless=True, locale="zh-CN")
                try:
                    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                    verify(context.new_page(), base, args.output)
                finally:
                    context.close()
        finally:
            server.shutdown()
