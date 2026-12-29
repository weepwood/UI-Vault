"""Exercise the published local catalog, including alternate versions, embedded or standalone.

Build first. No third-party requests are allowed. This checks initial layout, runtime
errors and continuous CSS motion, not the appearance of every interaction. Pass
--axe WIDTH for a separate WCAG scan at one of the requested widths. Use
--reveal to scroll through the website and landing-page examples before scanning.
Use --axe-after-actions with --axe to additionally scan the 320px interaction results.
"""
import argparse
import asyncio
import json
import subprocess
import traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright, expect

from preview_checks import INTERACTIVE_IDS, exercise

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
AXE = ROOT / "node_modules/axe-core/axe.min.js"
WIDTHS = (320, 390, 768, 1024, 1440)
MANIFEST = """
import {readFileSync} from 'node:fs';
import {decodeAssetManifest} from './assets/core/catalog-manifest.js';
const assets=decodeAssetManifest(JSON.parse(readFileSync('dist/content/assets.json','utf8')));
const entries=assets.filter(a=>a.source==='local').flatMap(a=>[
  [a.id,a.preview], ...(a.versions||[]).map(v=>[a.id+'/'+v.id,v.preview])
]);
console.log(JSON.stringify(entries));
"""
# Use the minimum public sandbox. Do not inject CSS or relax iframe permissions.
HOST = """<!doctype html><meta charset="utf-8">
<style>body{margin:0}iframe{width:100vw;height:100vh;display:block;border:0}</style>
<iframe sandbox="allow-scripts" title="本地预览"></iframe>"""
MEASURE = """() => {
  const root=document.documentElement;
  const loops=document.getAnimations().filter(a=>a.playState==='running'&&
    a.effect?.getTiming().iterations===Infinity);
  // The viewport includes a classic scrollbar. The content area does not.
  return {width:innerWidth,contentWidth:root.clientWidth,overflow:root.scrollWidth-root.clientWidth,
    loops:loops.slice(0,5).map(a=>a.animationName||a.id||'Web Animation')};
}"""
# A resize may precede a font load or a ResizeObserver-driven redraw inside the frame.
# Sample real geometry until four consecutive frames agree, including scroll extents.
SETTLE = """async width => {
  await document.fonts.ready;
  const root=document.documentElement;
  let previous='', stable=0;
  const deadline=performance.now()+4000;
  while(performance.now()<deadline){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const sample=[innerWidth,root.clientWidth,root.scrollWidth,root.scrollHeight,
      document.body?.getBoundingClientRect().width].join('/');
    if(width===innerWidth&&sample===previous&&document.fonts.status==='loaded'){
      if(++stable>=3)return;
    }else stable=0;
    previous=sample;
  }
  throw new Error('Layout did not settle at '+width+'px, last dimensions '+previous);
}"""
# Trigger real IntersectionObservers, including sections below the fold. Check
# the settled layout separately so a late reveal cannot mask an initial failure.
STYLE_ROOTS = ("demos/experiments/website-designs/examples/", "demos/experiments/landfolio/themes/")
REVEAL = """async () => {
  const tick = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const root = document.documentElement;
  const step = Math.max(1, Math.round(innerHeight * .75));
  const bottom = () => Math.max(0, root.scrollHeight - innerHeight);
  let visits = 0;
  for (let y = 0; visits < 120; y += step) {
    window.scrollTo({top: Math.min(y, bottom()), behavior: 'instant'});
    await tick();
    ++visits;
    if (scrollY >= bottom() - 1) break;
  }
  const reachedEnd = scrollY >= bottom() - 1;
  window.scrollTo({top: 0, behavior: 'instant'});
  await tick();
  // Some examples deliberately stagger several rows using setTimeout.
  const missingAnchors = [...document.querySelectorAll('a[href^="#"]')]
    .map(a => a.hash.slice(1)).filter(id => id && !document.getElementById(decodeURIComponent(id)));
  const sections = [...document.querySelectorAll('.reveal, .fade-in, .animate-in, .ws-section, .animate-on-scroll, [data-anim]')];
  const hidden = () => sections.filter(e =>
    e.getClientRects().length && e.innerText.trim() && Number(getComputedStyle(e).opacity) === 0);
  const moving = () => sections.some(e => e.getAnimations().some(a =>
    a.playState === 'running' && Number.isFinite(a.effect?.getTiming().iterations)));
  const deadline = performance.now() + 2000;
  while ((hidden().length || moving()) && performance.now() < deadline) await tick();
  const obscured = [];
  let anchors = 0;
  const selector = 'nav a[href^="#"], header a[href^="#"], [role=navigation] a[href^="#"]';
  for (const link of document.querySelectorAll(selector)) {
    if (!link.hash || !link.getClientRects().length) continue;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) continue;
    link.click();
    ++anchors;
    await tick();
    await tick();
    const nav = link.closest('nav, header, [role=navigation]').getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const heading = (target.querySelector('h1, h2, h3') || target).getBoundingClientRect();
    if (box.top >= innerHeight || box.bottom <= 0 ||
        (nav.top <= 10 && nav.bottom > 0 && heading.top < nav.bottom - 1)) {
      obscured.push({id: target.id, heading: Math.round(heading.top), nav: Math.round(nav.bottom)});
    }
  }
  window.scrollTo({top: 0, behavior: 'instant'});
  await tick();
  return {visits, reachedEnd, missingAnchors, anchors, obscured,
    hidden: hidden().slice(0, 3).map(e => e.className),
    overflow: root.scrollWidth - root.clientWidth, smooth: getComputedStyle(root).scrollBehavior === 'smooth'};
}"""
SCAN = """async () => {
  const result=await axe.run(document,{iframes:false,preload:false,resultTypes:['violations'],
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
  return result.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,
    examples:v.nodes.slice(0,4).map(n=>({target:n.target,reason:n.failureSummary}))}));
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def end_headers(self):
        # Match the public font responses for opaque frames on the published site.
        if self.path.startswith("/assets/fonts/") and self.path.endswith(".woff2"):
            self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()


def check_layout(layout, width, errors, phase):
    if (layout["width"] != width or not 0 < layout["contentWidth"] <= width
            or layout["overflow"] > 1 or layout["loops"]):
        errors.append(f"{width}px {phase} {layout}")


def failure(error):
    # Point to the failing assertion without logging the local directory or frame locals.
    frames = traceback.extract_tb(error.__traceback__)
    source = next((f for f in reversed(frames) if ROOT / "scripts" in Path(f.filename).parents), None)
    where = f" at {Path(source.filename).name}:{source.lineno}" if source else ""
    return f"{type(error).__name__}{where}: {error or 'check failed'}"


async def inspect(browser, origin, asset_id, path, args, axe):
    errors = []
    result = {"id": asset_id, "path": path, "errors": errors, "layouts": []}
    width = args.widths[0]
    async with await browser.new_context(
        viewport={"width": width, "height": 844}, reduced_motion="reduce",
        color_scheme=args.scheme, locale="zh-CN", service_workers="block"
    ) as context:
        async def route_local(route):
            if route.request.url == origin + "_demo-host":
                await route.fulfill(content_type="text/html; charset=utf-8", body=HOST)
            elif route.request.url.startswith(origin):
                await route.continue_()
            else:
                result["offlineRequests"] = result.get("offlineRequests", 0) + 1
                await route.abort()

        await context.route("**/*", route_local)
        page = await context.new_page()
        page.set_default_timeout(12000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
        page.on("console", lambda m: errors.append(m.text[:200]) if m.type == "error" and (
            m.text.startswith(("Error: <", "Blocked form submission")) or "lucide.svg" in m.text) else None)
        try:
            if args.standalone:
                frame = page.main_frame
            else:
                await page.goto(origin + "_demo-host")
                frame = page.frames[-1]
            response = await frame.goto(origin + path, wait_until="load")
            assert response and response.ok, "未加载入口"
            await frame.evaluate("()=>document.fonts.ready")
            await expect(frame.locator("body")).to_be_visible()
            for step, width in enumerate(args.widths):
                await page.set_viewport_size({"width": width, "height": 844})
                await frame.evaluate(SETTLE, width)
                layout = await frame.evaluate(MEASURE)
                result["layouts"].append(layout)
                check_layout(layout, width, errors, "initial")
                if args.reveal and path.startswith(STYLE_ROOTS):
                    scroll = await frame.evaluate(REVEAL)
                    layout["scroll"] = scroll
                    if (not scroll["reachedEnd"] or scroll["overflow"] > 1 or scroll["hidden"]
                            or scroll["smooth"] or scroll["missingAnchors"] or scroll["obscured"]):
                        errors.append(f"{width}px scroll {scroll}")
                if width == args.axe:
                    await frame.evaluate(axe)
                    result["violations"] = await frame.evaluate(SCAN)
                if args.standalone:
                    # The full pages have distinct controls and article layouts.
                    continue
                if width == 320 and await exercise(frame, asset_id):
                    await frame.evaluate(SETTLE, width)
                    result["actionLayout"] = await frame.evaluate(MEASURE)
                    check_layout(result["actionLayout"], width, errors, "after interaction")
                    result["interaction"] = True
                    if args.axe_after_actions:
                        if args.axe != width:
                            await frame.evaluate(axe)
                        result["actionViolations"] = await frame.evaluate(SCAN)
                    if step + 1 < len(args.widths):
                        # Checks can leave controls open. Scan the initial page at other sizes.
                        await frame.goto(origin + path, wait_until="load")
                        await frame.evaluate("()=>document.fonts.ready")
                if width == 1440 and asset_id in {
                    "website-style-brutalist-web-design", "website-style-frutiger-aero",
                    "website-style-cyberpunk", "website-style-skeuomorphism", "website-style-synthwave"
                }:
                    await expect(frame.locator("[data-scroll-table][tabindex]")).to_have_count(0)
                if width == 1440 and asset_id == "animated-breadcrumb":
                    await expect(frame.locator(".cfold")).to_have_count(0)
                    await frame.locator("#wrange").press("Home")
                    await expect(frame.locator(".cfold")).to_be_visible()
                    await frame.locator("#wrange").press("End")
                    await expect(frame.locator(".cfold")).to_have_count(0)
        except Exception as error:
            errors.append(failure(error))
    if errors:
        print(asset_id, *errors[:3], flush=True)
    return result


async def audit(entries, origin, args):
    axe = AXE.read_text(encoding="utf-8") if args.axe else ""
    async with async_playwright() as pw:
        async with await getattr(pw, args.browser).launch() as browser:
            slots = asyncio.Semaphore(args.jobs)

            async def run(entry):
                async with slots:
                    try:
                        return await asyncio.wait_for(inspect(browser, origin, *entry, args, axe), timeout=90)
                    except Exception as error:
                        return {"id": entry[0], "path": entry[1], "layouts": [],
                                "errors": [failure(error)]}

            return await asyncio.gather(*(run(entry) for entry in entries))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", help="asset-id or asset-id/version-id")
    parser.add_argument("--widths", type=int, nargs="+", help="viewport widths, in the order to check")
    parser.add_argument("--interactions-only", action="store_true", help="run only registered embedded interactions at 320px")
    parser.add_argument("--standalone", action="store_true", help="check top-level layout and axe, omit embedded-only actions")
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--scheme", choices=("light", "dark"), default="light")
    parser.add_argument("--jobs", type=int, choices=range(1, 9), default=3)
    parser.add_argument("--reveal", action="store_true", help="scroll style pages and check delayed content")
    parser.add_argument("--axe", type=int, metavar="WIDTH", help="report WCAG findings at WIDTH")
    parser.add_argument("--axe-after-actions", action="store_true", help="also scan embedded 320px action results")
    parser.add_argument("--strict-axe", action="store_true", help="fail for any axe violation")
    parser.add_argument("--output", type=Path, default=ROOT / "visual-output/demo-previews.json")
    args = parser.parse_args()
    if args.widths is None:
        args.widths = [320] if args.interactions_only else WIDTHS
    if len(args.widths) != len(set(args.widths)) or min(args.widths) < 1:
        parser.error("--widths must contain distinct positive widths")
    if args.interactions_only and args.standalone:
        parser.error("--interactions-only requires the embedded sandbox")
    if args.interactions_only:
        if 320 not in args.widths:
            parser.error("--interactions-only requires 320 in --widths")
        if missing := set(args.ids) - INTERACTIVE_IDS:
            parser.error(f"no registered interactions: {sorted(missing)}")
    if args.axe_after_actions and (args.standalone or 320 not in args.widths or not args.axe):
        parser.error("--axe-after-actions needs an embedded 320px check and --axe WIDTH")
    if (args.axe is not None and args.axe not in args.widths) or (args.strict_axe and not args.axe):
        parser.error("choose --axe from --widths when scanning WCAG")
    entries = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", MANIFEST], cwd=ROOT, encoding="utf-8"))
    if args.interactions_only:
        if missing := INTERACTIVE_IDS - {e[0] for e in entries}:
            parser.error(f"missing interaction targets in built catalog: {sorted(missing)}")
        entries = [e for e in entries if e[0] in INTERACTIVE_IDS]
    if args.ids:
        entries = [e for e in entries if e[0] in args.ids]
        if missing := set(args.ids) - {e[0] for e in entries}:
            parser.error(f"unknown local entries: {sorted(missing)}")
    if not entries:
        parser.error("empty catalog")
    handler = partial(QuietHandler, directory=str(DIST))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            results = asyncio.run(audit(entries, f"http://127.0.0.1:{server.server_port}/", args))
        finally:
            server.shutdown()
            thread.join()
    report = {
        "browser": args.browser, "scheme": args.scheme, "standalone": args.standalone, "widths": args.widths,
        "total": len(results), "layouts": sum(len(r["layouts"]) for r in results),
        "failed": [r["id"] for r in results if r["errors"]],
        "actionLayouts": sum("actionLayout" in r for r in results),
        "interactions": [r["id"] for r in results if r.get("interaction")],
        "scrolled": sum("scroll" in layout for r in results for layout in r["layouts"]),
        "anchors": sum(layout.get("scroll", {}).get("anchors", 0) for r in results for layout in r["layouts"]),
        "axeWidth": args.axe, "axeScanned": sum("violations" in r for r in results),
        "axeAffected": sum(bool(r.get("violations")) for r in results),
        "actionScanned": sum("actionViolations" in r for r in results),
        "actionAffected": sum(bool(r.get("actionViolations")) for r in results),
    }
    print(json.dumps(report, ensure_ascii=False))
    args.output.parent.mkdir(exist_ok=True, parents=True)
    args.output.write_text(json.dumps({**report, "results": results}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return int(bool(report["failed"] or args.strict_axe and (report["axeAffected"] or report["actionAffected"])))


if __name__ == "__main__":
    raise SystemExit(main())
