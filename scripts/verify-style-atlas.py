"""Check the Style Atlas pages on both sides of the workbench iframe boundary.

Build dist before running. The test uses a private clipboard stub even for
standalone pages. No external network or system clipboard access is needed.
"""
import argparse
import asyncio
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright, expect

from manifest_decode import decode_asset_manifest

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
HOST = """<!DOCTYPE html><meta charset="utf-8"><style>
body{margin:0}iframe{border:0;display:block;width:100vw;height:100vh}</style>
<iframe sandbox="allow-scripts" title="样例"></iframe>
<script>
const frame = document.querySelector("iframe");
window.messages = [];
addEventListener("message", e => {
  if (e.source === frame.contentWindow && e.data?.type === 'ui-vault:page-info') messages.push(e.data);
});
</script>"""
CLIPBOARD = """Object.defineProperty(navigator,'clipboard',{value:{async writeText(value){
  if(!window.allowCopy) throw new DOMException("Clipboard disabled","NotAllowedError");
  window.copiedText=value;
}}});"""
SCAN = """async (e) => {
    const result=await window.axe.run(e,{iframes:false,preload:false,resultTypes:['violations'],
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
    return result.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]);
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


async def check_bounds(element):
    out = await element.evaluate("""e=>{
      const b=e.getBoundingClientRect();
      return [b.left,b.right-document.documentElement.clientWidth,e.scrollWidth-e.clientWidth];
    }""")
    assert out[0] >= -1 and max(out[1:]) <= 1, (element, out)


async def check_axe(element):
    violations = await element.evaluate(SCAN)
    assert not violations, violations


async def check_study(page, name):
    """Check text and control bounds inside the clipped visual study itself."""
    study = page.locator(".mini-window")
    await page.wait_for_function("""() =>
        document.querySelector('.style-preview').style.getPropertyValue('--specimen-scale')""")
    clipped = await study.evaluate("""async root => {
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const frame=root.getBoundingClientRect();
      const leaves=[...root.querySelectorAll('*')].filter(el =>
        (el.innerText?.trim() || el.matches('input,button')) &&
        el.children.length===0 && el.offsetWidth && el.offsetHeight);
      return leaves.filter(el=>{
        const r=el.getBoundingClientRect();
        return r.left < frame.left-1 || r.right > frame.right+1 ||
          r.top < frame.top-1 || r.bottom > frame.bottom+1;
      }).map(el=>el.innerText || el.tagName);
    }""")
    assert not clipped, (name, page.viewport_size, clipped)

    if name == "atlas-material":
        await study.locator(".material-fab").press("Enter")
        await expect(study.locator("#sample-total")).to_have_text("09")
        await study.locator("#undo-task").press("Enter")
        await expect(study.locator("#sample-total")).to_have_text("08")
        await expect(study.locator(".material-fab")).to_be_focused()
    elif name == "atlas-neumorphism":
        clock = study.locator("[data-clock]")
        value = study.locator("output")
        await study.locator('[data-minute="1"]').click()
        await expect(value).to_have_text("73")
        await clock.press("Enter")
        await expect(study.locator("[data-minute]").first).to_be_disabled()
        await expect(value).not_to_have_text("73:00")
        await clock.press("Enter")
        await expect(study.get_by_role("status").filter(has_text="已暂停")).to_be_visible()
        await study.locator("[data-reset]").click()
        await expect(value).to_have_text("73")
        await study.locator('[data-minute="-1"]').click()
        await expect(value).to_have_text("72")
    elif name == "atlas-oled":
        slider = study.locator("input")
        clock = study.locator("[data-clock]")
        await slider.press("End")
        await expect(study.locator("output")).to_have_text("01:40")
        await clock.press("Enter")
        await expect(slider).not_to_have_value("100")
        await expect(slider).not_to_have_value("0")
        await clock.press("Enter")
        await expect(clock).to_have_attribute("aria-label", "开始静音演示")
        await slider.press("Home")
        await expect(study.locator("output")).to_have_text("00:00")
        await expect(study.locator("audio, video")).to_have_count(0)



async def check_frame_lab(page):
    tokens = page.locator("#tokens")
    original = json.loads(await tokens.text_content())
    nav = page.locator("[data-tab]")
    rows = page.locator("#rows")
    await expect(nav).to_have_count(3)
    count = await rows.locator(":scope > div:visible").count()
    await nav.nth(1).press("Enter")
    await expect(page.locator(".metrics")).to_be_hidden()
    await expect(rows.locator(":scope > div:visible")).to_have_count(count - 1)
    await page.locator("#add-row").press("Enter")
    await expect(page.locator("#total")).to_have_text("09")
    await expect(rows.locator(":scope > div:visible")).to_have_count(count)
    await expect(rows.locator(":scope > div").first).to_contain_text("待评审")
    await nav.nth(2).press("Enter")
    await expect(page.locator(".metrics")).to_be_visible()
    await expect(rows).to_be_hidden()
    settings = page.locator(".frame-settings")
    await check_bounds(settings)
    await check_axe(settings)
    color = settings.locator("#at-accent-value")
    radius = settings.locator("#radius")
    copy = settings.locator("#copy-frame")
    await color.fill("#z00")
    await expect(color).to_have_attribute("aria-invalid", "true")
    await expect(copy).to_be_disabled()
    await color.fill("#123456")
    await radius.press("End")
    await expect(settings.locator("output")).to_have_text("32 px")
    await expect(page.locator(".mock")).to_have_css("--frame-ink", "#fff")
    await expect(copy).to_be_enabled()
    await copy.click()
    field = settings.locator("#atlas-manual-copy textarea")
    actual = json.loads(await field.input_value())
    assert actual == {**original, "colors": [*original["colors"][:3], "#123456"], "radius": 32}, actual
    await check_bounds(settings)
    await check_axe(settings)
    await color.fill("#FFFFCC")
    await expect(field).to_have_count(0)
    await expect(page.locator(".mock")).to_have_css("--frame-ink", "#000")
    await page.evaluate("window.allowCopy=true")
    await copy.press("Enter")
    assert json.loads(await page.evaluate("window.copiedText"))["colors"][3] == "#FFFFCC"
    await settings.locator("#reset-frame").press("Enter")
    await expect(radius).to_have_value(str(original["radius"]))
    await expect(color).to_have_value(original["colors"][3].upper())
    assert json.loads(await tokens.text_content()) == original
    await nav.first.press("Enter")
    await expect(rows.locator(":scope > div:visible")).to_have_count(count + 1)
    await expect(settings).to_be_hidden()


async def check_client(page, name):
    """A hidden attribute alone does not hide rows with an explicit CSS display."""
    mock = page.locator(".ca-mock")
    button = mock.locator("#search-main")
    field = mock.locator("#sample-search")
    nav = mock.locator("[data-nav]")
    matches = mock.locator(":is([data-item], [data-tile], [data-track]):visible")
    total = await matches.count()
    assert total > 1
    await button.press("Enter")
    await expect(field).to_be_focused()
    await field.fill("无此记录 xyz")
    await expect(matches).to_have_count(0)
    await expect(mock.locator("#search-status")).to_contain_text("没有匹配")
    await check_axe(mock)
    await field.press("Escape")
    await expect(field).to_be_hidden()
    await expect(button).to_be_focused()
    await expect(matches).to_have_count(total)
    await mock.locator("#toggle-search").click()
    await expect(button).to_have_attribute("aria-expanded", "true")
    target = matches.nth(1)
    term = await target.evaluate("e=>(e.dataset.search || e.textContent).trim().slice(0, 12)")
    await field.fill(term)
    await field.press("Enter")
    await expect(matches.first).to_be_focused()
    await expect(matches.first).to_have_attribute("aria-pressed", "true")
    await page.keyboard.press("Escape")
    await expect(field).to_have_value("")
    await expect(matches).to_have_count(total)

    for index in (1, 2, 0):
        tab = nav.nth(index)
        await tab.press("Enter")
        await expect(tab).to_have_attribute("aria-pressed", "true")
        await expect(mock.locator("#active-title")).to_have_text(await tab.text_content())
        assert await matches.count() > 0
        await check_bounds(mock.locator(".ca-appmain"))
        if index:
            await check_axe(mock)

    key = name.removeprefix("atlas-client-")
    if key in ("apple", "fluent"):
        await matches.last.click()
        await expect(mock.locator("#native-title")).to_have_text(await matches.last.locator("strong").text_content())
        return
    if key == "spotify":
        await mock.locator("#play-toggle").press("Enter")
        await expect(mock.locator("#playing-title")).to_contain_text("播放中")
        steps = mock.locator("[data-track-step]")
        await mock.locator('[data-track="0"]').press("Enter")
        await steps.last.click()
        await expect(mock.locator('[data-track="1"]')).to_have_attribute("aria-pressed", "true")
        await button.press("Enter")
        await field.fill(await mock.locator('[data-track="2"] strong').text_content())
        await expect(steps.last).to_be_disabled()
        await field.press("Enter")
        await expect(mock.locator('[data-track="2"]')).to_have_attribute("aria-pressed", "true")
        return

    metrics = mock.locator(".ca-metrics strong")
    before = await metrics.all_text_contents()
    await button.press("Enter")
    await field.fill("无此记录 xyz")
    await mock.locator("#new-item").click()
    await expect(field).to_be_hidden()
    await expect(matches).to_have_count(total + (0 if key == "polaris" else 1))
    await expect(mock.locator('[data-item][aria-pressed="true"]')).to_be_focused()
    after = await metrics.all_text_contents()
    expected = before.copy()
    if key == "polaris":
        await expect(nav.nth(1)).to_have_attribute("aria-pressed", "true")
        assert before[0] == "¥18,420"
    elif key == "notion":
        expected[1] = "13"
    elif key in ("linear", "atlassian", "carbon"):
        expected[0] = {"linear": "10", "atlassian": "17", "carbon": "18 / 21"}[key]
    elif key == "figma":
        board = mock.locator(".ca-figma-artboard")
        await expect(board.locator("h4")).to_contain_text("Untitled")
        await board.locator("input").fill("保存并预览")
        await expect(board.locator("button")).to_have_text("保存并预览")
        await board.locator("button").press("Enter")
        await expect(board.locator("button")).to_have_attribute("aria-pressed", "true")
        await check_bounds(board)
    elif key == "vscode":
        await expect(mock.locator("#active-file-name")).to_contain_text("untitled-")
        await mock.locator("#toggle-terminal").click()
        await expect(mock.locator(".ca-terminal")).to_be_hidden()
        await nav.nth(1).click()
        await expect(field).to_be_focused()
        await field.fill("filterOrders")
        await field.press("Enter")
        await expect(mock.locator("#active-file-name")).to_have_text("client-demo.js")
    assert expected == after, (key, expected, after)
    await check_axe(mock)


async def check_menu(page):
    menu = page.locator("details.reference-menu")
    summary = menu.locator("summary")
    await summary.press("Enter")
    panel = menu.locator(".reference-panel")
    await expect(panel).to_be_visible()
    await page.wait_for_function("document.querySelector('.reference-panel').style.getPropertyValue('--info-top')")
    await check_bounds(panel)
    await check_axe(menu)
    swatch = menu.locator("[data-copy]").first
    await swatch.click()
    field = menu.locator("#atlas-manual-copy textarea")
    await expect(field).to_have_value(await swatch.get_attribute("data-copy"))
    assert await field.evaluate("e=>e.selectionStart===0&&e.selectionEnd===e.value.length")
    await menu.locator("#atlas-manual-copy button").press("Enter")
    await expect(swatch).to_be_focused()
    copy = menu.locator("#copy-tokens,#copy")
    if await copy.count():
        await copy.click()
        assert json.loads(await field.input_value())
    await page.keyboard.press("Escape")
    await expect(panel).to_be_hidden()
    await expect(summary).to_be_focused()


async def check_messages(page, url, path):
    host = url.removesuffix(path) + "_check-atlas"
    await page.route(host, lambda route: route.fulfill(content_type="text/html", body=HOST), times=1)
    await page.goto(host)
    await page.frames[-1].goto(url)
    await page.wait_for_function("window.messages?.length")
    first = await page.evaluate("messages[0]")
    assert first["path"].endswith("/" + path), first["path"]
    info = first["info"]
    assert info["summary"].strip() and info["links"], "missing description or sources"
    if "atlas-frame-" in path:
        assert any(s.get("code") for s in info["sections"]) and len(info["palette"]) == 4
    await page.evaluate("""() => {
      messages.length=0;
      frame.contentWindow.postMessage({type:'ui-vault:request-page-info'},'*');
    }""")
    await page.wait_for_function("messages.length")
    assert first == await page.evaluate("messages[0]"), "page information changed after a repeated request"


async def verify(context, name, url, path, axe, widths):
    async with await context.new_page() as page:
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        await check_messages(page, url, path)
        if name not in ("atlas-client-material", "atlas-client-ant"):
            for width in widths:
                await page.set_viewport_size({"width": width, "height": 844})
                await page.goto(url)
                await page.evaluate(axe)
                await check_menu(page)
                if name.startswith("atlas-frame-"):
                    await check_frame_lab(page)
                elif name.startswith("atlas-client-"):
                    await check_client(page, name)
                else:
                    await check_study(page, name)
                    if width == 1024:
                        await page.set_viewport_size({"width": 1024, "height": 460})
                        await check_study(page, name)
                await check_bounds(page.locator("html"))
        assert not errors, errors
    return name


async def check_workbench(context, origin, name):
    async with await context.new_page() as page:
        page.set_default_timeout(7000)
        await page.set_viewport_size({"width": 1280, "height": 900})
        await page.goto(origin + "?asset=" + name, wait_until="domcontentloaded")
        frame = page.locator('#preview-stage iframe[data-preview-frame="local"]')
        await expect(frame).to_be_visible()
        info = page.locator("#dialog-page-info")
        snapshots = []
        for _ in range(2):
            await page.locator("#preview-info").click()
            await page.locator("#tab-page-info").click()
            await expect(info.locator(".page-info-intro p")).to_be_visible()
            await expect(info.locator("a").first).to_be_visible()
            if not name.startswith("atlas-client-"):
                await expect(info.locator("pre code").first).to_be_visible()
            snapshots.append(await info.inner_text())
            await page.locator("#dialog-close").click()
            await expect(info).to_be_hidden()
        assert snapshots[0] == snapshots[1]



async def run(origin, args):
    entries = decode_asset_manifest(json.loads((DIST / "content/assets.json").read_text()))
    pages = [a for a in entries if a["id"].startswith("atlas-") and a["source"] == "local"]
    assert len(pages) >= 56
    pages = [a for a in pages if a["id"].startswith(args.prefix)]
    assert pages
    axe = (ROOT / "node_modules/axe-core/axe.min.js").read_text()
    report = {}
    dialogs = {}
    failures = []
    async with async_playwright() as pw:
        for engine in args.browser:
            async with await getattr(pw, engine).launch() as browser:
                context = await browser.new_context(reduced_motion="reduce", viewport={"width": 390, "height": 844})
                await context.add_init_script(CLIPBOARD)
                await context.route("**/*", lambda route: route.continue_()
                                    if route.request.url.startswith(origin) else route.abort())
                pool = asyncio.Semaphore(3)

                async def each(asset):
                    name = asset["id"]
                    path = asset["preview"]
                    async with pool:
                        try:
                            return await verify(context, name, origin + path, path, axe, args.widths)
                        except Exception as error:
                            failures.append([engine, name, repr(error)])
                            print(engine, name, repr(error)[:350], flush=True)

                results = await asyncio.gather(*(each(asset) for asset in pages))
                dialogs[engine] = []
                for name in ("atlas-glass", "atlas-frame-minimal", "atlas-client-linear"):
                    if name.startswith(args.prefix):
                        await check_workbench(context, origin, name)
                        dialogs[engine].append(name)
                report[engine] = sorted(filter(None, results))
                print(engine, len(report[engine]), "/", len(pages), flush=True)
    (args.output / "report.json").write_text(json.dumps(
        {"passed": report, "dialogs": dialogs, "failed": failures, "widths": args.widths}, indent=2, ensure_ascii=False))
    if failures:
        raise SystemExit(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", nargs="+", choices=["chromium", "webkit"], default=["chromium", "webkit"])
    parser.add_argument("--prefix", default="atlas-")
    parser.add_argument("--widths", nargs="+", type=int, default=[320, 1024])
    parser.add_argument("--output", type=Path, default=ROOT / "visual-output/style-atlas")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(DIST)))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        asyncio.run(run(f"http://127.0.0.1:{server.server_port}/", args))
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
