"""Point the real workbench at six self-contained resources and exercise their controls.

Build dist first. A private in-memory clipboard captures the host's AI reference;
frames always encounter the denied-clipboard path. Never change OS clipboard data.
"""
import argparse
import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from xml.etree import ElementTree

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CLIPBOARD = """Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
    if(window!==window.top) throw new DOMException('Blocked in preview','NotAllowedError');
    window.referenceText=text;
}}});"""


def set_range(locator, value):
    locator.evaluate("""(input,n)=>{
      input.value=n;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }""", value)


def proof(f):
    ink, paper = f.locator("#ink"), f.locator("#paper")
    ratio = f.locator("#ratio")
    f.get_by_role("button", name="黑白").click()
    expect(ratio).to_have_text("21.00∶1")
    f.locator("#swap").press("Enter")
    expect(ratio).to_have_text("21.00∶1")
    expect(paper).to_have_value("#FFFFFF")
    ink.fill("777")
    expect(f.locator('[data-cut="4.5"]')).to_have_text("未通过")
    expect(f.locator('[data-cut="3"]')).to_have_text("通过")
    ink.fill("767676")
    expect(f.locator('[data-cut="4.5"]')).to_have_text("通过")
    ink.fill("ZZ!")
    expect(ink).to_have_attribute("aria-invalid", "true")
    expect(f.get_by_role("alert")).to_be_visible()
    ink.press("Tab")
    expect(ink).to_have_value("#767676")
    ink.fill("#fff")
    expect(ratio).to_have_text("1.00∶1")
    ink.press("Escape")
    expect(ink).to_have_value("#767676")
    f.locator("#undo").press("Enter")
    expect(ink).to_have_value("#000000")
    ink.fill("777")
    f.locator("#repair").press("Enter")
    expect(ink).to_have_value("#767676")
    expect(f.locator("#undo")).to_be_focused()
    f.locator("#undo").press("Enter")
    expect(ink).to_have_value("#777777")
    expect(paper).to_have_value("#FFFFFF")
    f.locator("#copy").click()
    expect(f.locator("#live")).to_contain_text("手动复制")
    assert "color: #777777" in f.evaluate("getSelection().toString()")


def zone(f):
    date, clock = f.locator("#date"), f.locator("#clock")
    expect(f.locator("#agenda")).to_be_hidden()
    f.locator("#best").press("Enter")
    expect(f.locator("#utc")).to_have_text("09:00")
    expect(f.locator("#summary")).to_contain_text("2 / 3")
    clock.press("ArrowRight")
    expect(f.locator("#summary")).to_contain_text("1 / 3")
    ny = f.locator('[data-zone="America/New_York"] .hours')
    f.locator("#duration").select_option("30")
    for day, start, expected in (
        ("2026-03-08", 405, "01:45 (UTC−05:00) – 03:15 (UTC−04:00)"),
        ("2026-11-01", 345, "01:45 (UTC−04:00) – 01:15 (UTC−05:00)"),
    ):
        date.fill(day)
        set_range(clock, start)
        expect(ny).to_have_text(expected)
    for name in ("上海", "伦敦", "纽约"):
        f.get_by_role("button", name=name).click()
    expect(f.locator("#status")).to_contain_text("至少保留一个城市")
    f.locator("#best").click()
    expect(f.locator("#status")).to_contain_text("没有城市")
    f.get_by_role("button", name="加德满都").click()
    date.fill("2026-12-31")
    clock.press("End")
    expect(f.locator('[data-zone="Asia/Kathmandu"] .hours')).to_have_text("05:30 – 06:00")
    expect(f.locator("#summary")).to_contain_text("跨 UTC 午夜")
    f.locator("#copy").click()
    expect(f.locator("#agenda")).to_be_visible()
    agenda = f.locator("#agenda").input_value()
    assert "2027-01-01 00:15 UTC" in agenda and "UTC+05:45" in agenda
    date.fill("2020-01-01")
    expect(f.locator("#prev")).to_be_disabled()
    date.fill("2035-12-31")
    expect(f.locator("#next")).to_be_disabled()


def transfer(f):
    left, right = f.locator("#available"), f.locator("#chosen")
    expect(right.locator('[value="01"]')).to_be_disabled()
    right.locator("input[type=search]").fill("山间")
    expect(right.locator(".all")).to_be_disabled()
    left.locator('[value="02"]').press("Space")
    assert left.locator(".all").evaluate("el=>el.indeterminate")
    query = left.locator("input[type=search]")
    query.fill("木刻")
    left.locator(".all").press("Space")
    expect(left.locator(".hint")).to_contain_text("已选 3，另有 1 件隐藏")
    left.locator(".action").press("Enter")
    expect(right.locator(".total")).to_have_text("7")
    expect(right.locator('[value="04"]')).to_be_focused()
    query.fill("")
    expect(left.locator('[value="02"]')).to_be_checked()
    f.locator("#undo").press("Enter")
    expect(right.locator(".total")).to_have_text("4")
    expect(query).to_have_value("木刻")
    expect(right.locator("input[type=search]")).to_have_value("山间")
    expect(left.locator(".action")).to_be_focused()
    expect(left.locator(".all")).to_be_checked()
    f.locator("#reset").click()
    left.locator(".all").check()
    left.locator(".action").click()
    expect(left.locator(".empty")).to_be_visible()
    right.locator(".all").check()
    right.locator(".action").click()
    expect(left.locator(".total")).to_have_text("11")
    expect(right.locator(".total")).to_have_text("1")
    expect(right.locator(".all")).to_be_disabled()


def flow(f):
    f.locator("summary").click()
    case = f.locator('[data-name="一厂"]')
    for index, total in enumerate((1000, 1250)):
        f.locator(".period button").nth(index).press("Enter")
        nodes = list(map(int, f.locator(".node strong").all_text_contents()))
        assert sum(nodes[:3]) == sum(nodes[3:5]) == sum(nodes[5:]) == total, nodes
        entries = f.locator("#values tr")
        expect(entries).to_have_count(13)
        assert sum(map(int, entries.locator("td:last-child").all_text_contents())) == total
        # The two ribbon segments must use the same scale and path values as the table.
        heights = f.locator("#water path").evaluate_all(
            "els=>els.map(el=>Number(el.getAttribute('d').split(' v ')[1].split(' ')[0]))")
        assert len(heights) == 26
        expected = sorted(int(n) for n in entries.locator("td:last-child").all_text_contents())
        for group in (heights[:13], heights[13:]):
            assert sorted(round(h * total / 328, 5) for h in group) == expected
        case.press("Space")
        expect(f.locator("#sum")).to_have_text(str(nodes[3]))
        assert all(n == "一厂" for n in entries.locator("td:nth-child(2)").all_text_contents())
        expect(f.locator("#water path:not([data-dim])")).to_have_count(2 * entries.count())
        case.press("Escape")
        expect(f.locator("#sum")).to_have_text(str(total))
    f.locator('[data-name="北湖"]').click()
    f.locator(".period button").first.click()
    expect(f.locator("#sum")).to_have_text("380")


def ruler(f):
    width, css = f.locator("#width"), f.locator("#css")
    for n, px in ((280, 24), (360, 24), (900, 48), (1440, 72), (2000, 72)):
        set_range(width, n)
        expect(f.locator("#size")).to_have_text(f"{px}.00")
        assert f.locator("#sample").evaluate("e=>parseFloat(getComputedStyle(e).fontSize)") == px
    assert "clamp(1.5rem, 0.5rem + 4.44444444vw, 4.5rem)" in css.inner_text()
    f.locator("#from").fill("1440")
    expect(f.locator("#error")).to_contain_text("终点")
    expect(f.locator("#copy")).to_be_disabled()
    expect(css).to_be_empty()
    f.locator("#from").fill("640")
    f.locator("#hi").fill("12")
    expect(f.locator("#error")).to_contain_text("最大字号")
    f.locator("#hi").fill("24")
    expect(css).to_have_text("font-size: 1.5rem;")
    f.locator("#hi").fill("120")
    assert "clamp(1.5rem, -3.3rem + 12vw, 7.5rem)" in css.inner_text()
    f.locator("#copy").click()
    expect(f.locator("#status")).to_contain_text("手动复制")
    assert f.evaluate("getSelection().toString()") == css.inner_text()
    f.locator("#text").fill("Form&A" * 5)
    width.press("End")
    f.locator("#reset").click()
    expect(width).to_have_value("920")


def poster(f):
    initial = f.locator("#paper").inner_html()
    for i, shape in enumerate(("circle", "path", "rect")):
        f.locator("#prints button").nth(i).press("Enter")
        f.locator("#inks button").nth(i+1).click()
        f.locator("#shift").press("Home")
        f.locator("#angle").press("End")
        f.locator("#count").press("End")
        f.locator("#copy").click()
        manual = f.locator("#manual")
        expect(manual).to_be_visible()
        svg = ElementTree.fromstring(manual.input_value())
        ns = "{http://www.w3.org/2000/svg}"
        assert svg.tag == ns + "svg" and svg.get("viewBox") == "0 0 560 720"
        assert not any(n.tag == ns+"script" or any(a.endswith("href") for a in n.attrib) for n in svg.iter())
        plates = svg.findall("./"+ns+"g[@clip-path]/"+ns+"g")
        assert len(plates) == 2 and plates[1].get("transform") == "translate(-70 0) rotate(45 280 360)"
        assert all(len(p.findall(ns+shape)) == (41 if not i else 40) for p in plates)
        f.locator("#count").press("Home")
        expect(manual).to_be_hidden()
        expect(manual).to_have_value("")
    f.locator("#reset").click()
    assert f.locator("#paper").inner_html() == initial


CASES = {
    "contrast-proof": proof, "zone-planner": zone, "transfer-picker": transfer,
    "flow-allocation": flow, "fluid-type-ruler": ruler, "overprint-studio": poster,
}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def verify(browser, origin, name, output):
    errors = []
    with browser.new_context(viewport={"width": 1440, "height": 920},
                             locale="zh-CN", reduced_motion="reduce") as context:
        context.add_init_script(CLIPBOARD)
        context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
        page = context.new_page()
        page.set_default_timeout(7000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        for slug, exercise in CASES.items():
            asset = json.loads((ROOT/"catalog/assets"/(slug+".json")).read_text(encoding="utf-8"))
            page.goto(origin+"?asset="+slug, wait_until="domcontentloaded")
            expect(page.locator("#preview-title")).to_have_text(asset["title"])
            frame = page.locator('#preview-stage iframe[data-preview-frame="local"]')
            expect(frame).to_have_attribute("src", re.compile(re.escape(asset["preview"])))
            assert "allow-same-origin" not in (frame.get_attribute("sandbox") or "")
            live = frame.element_handle().content_frame()
            expect(live.get_by_role("heading", level=1)).to_be_visible()
            if output:
                frame.screenshot(path=str(output/(slug+"-"+name+".png")))
            exercise(live)
            page.get_by_role("button", name="复制给 AI", exact=True).click()
            expect(page.locator("#toast")).to_have_text("AI 参考资料已复制", timeout=15000)
            data = page.evaluate("window.referenceText")
            assert "ID："+slug in data and data.count("## 参考文件：") == 2, slug
            for path in (asset["designGuidePath"], asset["preview"]):
                assert "## 参考文件："+path in data
            page.locator("#preview-info").click()
            page.locator("#tab-design-guide").click()
            expect(page.locator("#dialog-design-guide")).to_contain_text("复用与验收")
            assert not errors, errors
            print("PASS", name, slug, "interaction, AI copy and guide", flush=True)


def standalone(browser, origin, name, output):
    """Touch controls, exercise the successful copy path, and re-open the exported artwork."""
    errors = []
    with browser.new_context(viewport={"width": 320, "height": 800}, has_touch=True,
                             color_scheme="dark", reduced_motion="reduce", locale="zh-CN") as context:
        context.add_init_script(CLIPBOARD)
        page = context.new_page()
        page.set_default_timeout(7000)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
        page.on("pageerror", lambda error: errors.append(str(error)))
        for slug in CASES:
            page.set_viewport_size({"width": 320, "height": 800})
            asset = json.loads((ROOT/"catalog/assets"/(slug+".json")).read_text(encoding="utf-8"))
            page.goto(origin + asset["preview"])
            if output:
                page.screenshot(path=str(output/(slug+"-"+name+"-320.png")), full_page=True)
            if slug == "contrast-proof":
                page.get_by_role("button", name="浅珊瑚").tap()
                page.locator("#repair").tap()
                expect(page.locator('[data-cut="4.5"]')).to_have_text("通过")
                page.locator("#copy").tap()
                assert page.evaluate("window.referenceText") == page.locator("#css").text_content()
            elif slug == "zone-planner":
                page.locator("#next").tap()
                expect(page.locator("#date")).to_have_value("2026-10-31")
                page.locator(".track").first.tap()
                expect(page.locator("#utc")).to_have_text("12:00")
                page.locator("#copy").tap()
                assert "2026-10-31 12:00" in page.evaluate("window.referenceText")
            elif slug == "transfer-picker":
                page.locator("#available .item").first.tap()
                page.locator("#available .action").tap()
                expect(page.locator("#chosen .total")).to_have_text("5")
                page.locator("#undo").tap()
                expect(page.locator("#chosen .total")).to_have_text("4")
            elif slug == "flow-allocation":
                page.locator('[data-name="西江"]').tap()
                page.locator("summary").tap()
                expect(page.locator("#sum")).to_have_text("405")
                page.locator("#clear").tap()
                expect(page.locator("#sum")).to_have_text("1000")
            elif slug == "fluid-type-ruler":
                page.locator("#copy").tap()
                rule = page.evaluate("window.referenceText")
                assert rule == page.locator("#css").text_content()
                page.locator("#sample").evaluate("(el,rule)=>el.style.cssText=rule", rule)
                for width, px in ((320, 24), (900, 48), (1600, 72)):
                    page.set_viewport_size({"width": width, "height": 800})
                    size = page.locator("#sample").evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")
                    assert abs(size-px) < .01, (width, size)
                page.set_viewport_size({"width": 320, "height": 800})
            elif slug == "overprint-studio":
                page.locator("#prints button").last.tap()
                page.locator("#copy").tap()
                svg = page.evaluate("window.referenceText")
                assert "回声" in svg
                page.route(origin+"_proof.svg", lambda route: route.fulfill(content_type="image/svg+xml", body=svg))
                page.goto(origin+"_proof.svg")
                expect(page.locator("svg > g[clip-path] rect")).to_have_count(48)
                assert page.locator("svg > g[clip-path]").evaluate("e=>e.getBBox().width > 400")
                if output:
                    page.set_viewport_size({"width": 560, "height": 720})
                    page.screenshot(path=str(output/("exported-"+name+".png")))
                continue  # A standalone SVG has its own 560 × 720 intrinsic dimensions.
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), slug
        assert not errors, errors
        print("PASS", name, "320px touch, CSS and standalone SVG", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit", "both"), default="both")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    assert (ROOT/"dist/index.html").is_file(), "Build dist first"
    handler = partial(Quiet, directory=str(ROOT/"dist"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                for name in (("chromium", "webkit") if args.browser == "both" else (args.browser,)):
                    with getattr(pw, name).launch() as browser:
                        verify(browser, f"http://127.0.0.1:{server.server_port}/", name, args.output)
                        standalone(browser, f"http://127.0.0.1:{server.server_port}/", name, args.output)
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    main()
