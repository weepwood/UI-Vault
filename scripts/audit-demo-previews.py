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
import re
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright, expect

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


# Initial board dimensions, including rows with unequal lengths on the hex board.
GRID_ROWS = {
    "breakout-lab": [20]*28, "paddle-ball-lab": [20]*24, "falling-blocks-lab": [10]*20,
    "snake-lab": [20]*20, "sokoban-lab": [6]*5, "number-merge-lab": [4]*4,
    "chess-lab": [8]*8, "connect-four-lab": [7]*6, "gomoku-lab": [15]*15,
    "go-game-lab": [9]*9, "minesweeper-lab": [9]*9,
    "hex-minesweeper-lab": [4,5,6,7,6,5,4],
    "sudoku-lab": [9]*9, "sudoku-race-lab": [9]*9,
    "sliding-puzzle-lab": [4]*4, "whack-mole-lab": [3]*3,
    "link-match-lab": [8]*6, "memory-match-lab": [4]*3,
    "guitar-practice-lab": [0]+[6]*6,
    "nonogram-lab": [0]+[5]*5, "nonogram-race-lab": [0]+[5]*5,
}


async def verify_grid(frame, asset_id):
    """Use real focus and cell positions, including after DOM updates."""
    grid = frame.get_by_role("grid")
    expected = GRID_ROWS[asset_id]
    await expect(grid.get_by_role("row")).to_have_count(len(expected))
    rows = await grid.evaluate("""grid=>Array.from(grid.querySelectorAll('[role=row]'),row=>
      row.querySelectorAll(':scope > [role=gridcell]').length)""")
    assert rows == expected, (asset_id, rows)
    assert await grid.evaluate("""grid=>[grid,...grid.querySelectorAll('*')]
        .filter(el=>el.tabIndex===0&&!el.disabled).length===1""")
    if await grid.get_attribute("tabindex") == "0":
        await grid.press("ArrowLeft")
        await expect(grid).to_be_focused()
        return

    stop = grid.locator('[tabindex="0"]')
    await expect(stop).to_have_count(1)
    before = await stop.bounding_box()
    key = await stop.evaluate("""el=>el.closest('[role=gridcell]').nextElementSibling?'ArrowRight':'ArrowLeft'""")
    await stop.press(key)
    await expect(stop).to_be_focused()
    after = await stop.bounding_box()
    assert before and after
    assert (after["x"]-before["x"])*(1 if key == "ArrowRight" else -1) > 1, (key,before,after)
    await stop.press("ArrowLeft" if key == "ArrowRight" else "ArrowRight")
    await expect(stop).to_be_focused()
    returned = await stop.bounding_box()
    assert returned and abs(returned["x"]-before["x"])<1
    if asset_id == "whack-mole-lab":
        await frame.locator("#start").click()
        await stop.focus()
        await stop.evaluate("e=>window.heldHole=e")
        await frame.evaluate("advanceTimer(1500)")
        assert await stop.evaluate("e=>e===window.heldHole&&e===document.activeElement")
    elif asset_id in {"minesweeper-lab", "hex-minesweeper-lab"}:
        await stop.press("f")
        await expect(stop).to_be_focused()
        await expect(stop).to_have_attribute("aria-label", re.compile("旗"))
    elif asset_id in {"chess-lab", "go-game-lab", "gomoku-lab", "connect-four-lab"}:
        await stop.press("Enter")
        await expect(stop).to_be_focused()


async def exercise(frame, asset_id):
    """Verify real behavior along paths where a fitting page can still be broken."""
    if asset_id in GRID_ROWS:
        await verify_grid(frame, asset_id)
    if asset_id == "animated-breadcrumb":
        fold = frame.locator(".cfold")
        await fold.press("ArrowDown")
        await expect(frame.get_by_role("menuitem").first).to_be_focused()
        await frame.get_by_role("menuitem").first.press("End")
        await expect(frame.get_by_role("menuitem").last).to_be_focused()
        await frame.get_by_role("menuitem").last.press("Escape")
        await expect(fold).to_be_focused()
        await fold.press("Enter")
        await frame.get_by_role("menuitem").first.press("Enter")
        await expect(frame.locator("[aria-current=page]")).to_be_focused()
        await expect(frame.locator("#fullpath")).to_have_text("首页 / 项目")
        await frame.locator("#reset").click()
    elif asset_id == "atlas-client-material":
        buttons = frame.locator(".segmented-showcase md-outlined-segmented-button button")
        await expect(buttons).to_have_count(3)
        for i, label in enumerate(("概览", "列表", "代码")):
            await expect(buttons.nth(i)).to_have_accessible_name(label)
            await buttons.nth(i).press("Enter")
            await expect(buttons.nth(i)).to_have_attribute("aria-pressed", "true")
            await expect(frame.locator("#view-message")).to_contain_text(label)
        search = frame.locator("#component-search input")
        await search.fill("未匹配组件")
        await expect(frame.locator("#no-examples")).to_be_visible()
        await search.press("Escape")
        await expect(frame.locator("#no-examples")).to_be_hidden()
        theme = frame.locator("#theme-toggle input")
        await theme.press("Space")
        await expect(frame.locator("html")).to_have_attribute("data-theme", "dark")
        await search.fill("List")
        await expect(frame.locator("#component-buttons")).to_be_hidden()
        await frame.locator('[data-example="component-buttons"] button').press("Enter")
        await expect(search).to_have_value("")
        await expect(frame.locator("#component-buttons")).to_be_focused()
    elif asset_id == "atlas-client-ant":
        slider = frame.get_by_role("slider", name="完成百分比")
        await slider.press("ArrowRight")
        await expect(slider).to_have_attribute("aria-valuenow", "63")
        await expect(frame.get_by_role("progressbar", name="当前迭代进度")).to_have_attribute("aria-valuenow", "72")
        table = frame.get_by_role("region", name="项目状态表")
        await table.scroll_into_view_if_needed()
        await table.press("ArrowRight")
        assert await table.evaluate("el=>el.scrollLeft>0")
        await table.press("Home")
        assert await table.evaluate("el=>el.scrollLeft===0")
        form = frame.locator(".ant-demo-form")
        await form.get_by_text("提交表单").click()
        await expect(form.get_by_text("请输入项目名称")).to_be_visible()
        await form.locator('input[placeholder*="组件文档"]').fill("离线校验")
        await form.locator(".ant-select").click()
        option = frame.locator(".ant-select-item-option-content").filter(has_text="Web 应用")
        # The portalled list starts off-screen while its anchor is being measured.
        await expect(option).to_be_in_viewport(ratio=0.95)
        await option.click()
        await form.get_by_text("提交表单").click()
        await expect(frame.locator(".ant-message")).to_contain_text("已提交：离线校验")
    elif asset_id == "drop-upload-lab":
        await frame.evaluate("""()=>{
            window.picks=0;
            document.querySelector('#file-input').addEventListener('click', e=>{
                e.preventDefault();window.picks++;
            });
        }""")
        await frame.locator("#pick-btn").press("Enter")
        await frame.locator("#pick-btn").press("Space")
        await frame.locator(".dz-title").click()
        await frame.locator("#demo-btn").press("Space")
        await expect(frame.locator(".item").first).to_be_visible()
        assert await frame.evaluate("picks") == 3
    elif asset_id == "image-crop-lab":
        crop = frame.locator("#cropBox")
        await crop.press("Home")
        initial = await crop.get_attribute("aria-valuetext")
        await crop.press("Alt+ArrowRight")
        assert await crop.get_attribute("aria-valuetext") != initial
        await crop.press("Home")
        await expect(crop).to_have_attribute("aria-valuetext", initial)
        for aspect in ["1:1", "16:9", "3:4"]:
            await frame.get_by_role("button", name=aspect, exact=True).press("Enter")
            before = await crop.get_attribute("aria-valuetext")
            await crop.press("Shift+ArrowUp")
            assert await crop.get_attribute("aria-valuetext") != before
            await frame.locator("#confirmBtn").press("Enter")
            rect = await frame.locator("#previewFrame svg").get_attribute("viewBox")
            x, y, w, h = map(int, rect.split())
            a, b = map(int, aspect.split(":"))
            assert 0 <= x < x + w <= 1200 and 0 <= y < y + h <= 800
            assert abs(w - h * a / b) <= 1.5, (aspect, rect)
        await crop.scroll_into_view_if_needed()
        before = await crop.get_attribute("aria-valuetext")
        rect = await crop.bounding_box()
        x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
        await frame.page.mouse.move(x, y)
        await frame.page.mouse.down()
        await frame.page.mouse.move(x + 14, y, steps=4)
        assert await crop.get_attribute("aria-valuetext") != before
        await frame.page.keyboard.press("Escape")
        await frame.page.mouse.up()
        await expect(crop).to_have_attribute("aria-valuetext", before)
    elif asset_id == "pivot-table-lab":
        chip = frame.locator('[data-field="region"]')
        await chip.press("Enter")
        await expect(chip).to_have_attribute("aria-pressed", "true")
        await frame.locator('[data-remove="region"]').press("Space")
        await expect(frame.locator('[data-zone="pool"] [data-field="region"]')).to_be_focused()
        await chip.press("r")
        await expect(frame.locator('[data-zone="rows"] [data-field="region"]')).to_be_focused()
        await chip.click()
        await expect(chip).to_have_attribute("aria-pressed", "true")
        await frame.locator('[data-zone="cols"] h2').click()
        await expect(frame.locator('[data-zone="cols"] [data-field="region"]')).to_be_focused()
    elif asset_id == "frame-design-lab":
        favorite = frame.locator('[data-fav="bento"]')
        await favorite.press("Enter")
        await expect(favorite).to_have_attribute("aria-pressed", "true")
        await expect(favorite).to_be_focused()
        await frame.locator('[data-style-card="bento"] .inline-link').press("Enter")
        await expect(frame.locator("#workbench h2")).to_be_focused()
        await expect(frame.locator("#demo")).to_have_attribute("data-style", "bento")
        await frame.locator("#demo-density").select_option("compact")
        assert await frame.locator("#demo").evaluate("""node=>{
            const r=node.getBoundingClientRect(),parent=node.parentElement.getBoundingClientRect();
            const pane=node.querySelector('.d-main');
            return r.left>=parent.left && r.right<=parent.right && pane.scrollWidth<=pane.clientWidth+1;
        }""")
        await frame.locator("#demo-dark-btn").press("Enter")
        await expect(frame.locator("#token-code")).to_contain_text("--surface: #171925")
        await expect(frame.locator("#color-swatches button").first).to_have_attribute("data-copy-color", "#171925")
        await frame.locator("#demo-radius").press("End")
        await expect(frame.locator("#token-code")).to_contain_text("26px")
        # Force the denied path and never touch the OS clipboard.
        await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:undefined})""")
        await frame.locator("#copy-css").press("Enter")
        text = frame.locator("#manual-copy textarea")
        await expect(text).to_be_focused()
        assert "--radius: 26px" in await text.input_value()
        await frame.locator("#close-copy").click()
        await expect(frame.locator("#manual-copy")).to_be_hidden()
        await frame.locator("#copy-css").press("Enter")
        await text.press("Escape")
        await expect(frame.locator("#manual-copy")).to_be_hidden()
    elif asset_id == "flow-graph-lab":
        ports = frame.locator(".port")
        await expect(ports).to_have_count(14)
        assert await ports.evaluate_all("""els=>els.every(el=>{
            const r=el.getBoundingClientRect(), area=el.closest('#canvas').getBoundingClientRect();
            return r.width>=24&&r.height>=24&&r.left>=area.left&&r.right<=area.right
              &&r.top>=area.top&&r.bottom<=area.bottom;
        })""")
        start = frame.locator('.port.out[data-node-id="start"]')
        end = frame.locator('.port.in[data-node-id="manager"]')
        count = frame.locator("#edgeCount")
        await start.click()
        await end.click()
        await expect(count).to_have_text("8")
        await frame.locator("#undo").click()
        await expect(count).to_have_text("7")
        await start.press("Enter")
        await expect(start).to_be_focused()
        await end.press("Space")
        await expect(end).to_be_focused()
        await expect(count).to_have_text("8")
        await start.press("Enter")
        await end.press("Space")
        await expect(frame.locator("#status")).to_contain_text("重复边")
        await end.press("Escape")
        await expect(start).to_have_attribute("aria-pressed", "false")
        await end.press("Control+z")
        await expect(count).to_have_text("7")
        await start.drag_to(end)
        await expect(count).to_have_text("8")
    elif asset_id == "cylinder-carousel":
        scene = frame.locator("#scene")
        dots = frame.locator(".dot")
        readout = frame.get_by_role("status")
        for name in ("hours", "records"):
            await frame.locator(f'[data-theme="{name}"]').click()
            await expect(dots).to_have_count(6)
            for i in range(6):
                dot = dots.nth(i)
                await dot.click()
                await expect(dot).to_have_attribute("aria-current", "true")
                await expect(readout).to_contain_text((await dot.get_attribute("aria-label"))[2:])
                assert await frame.locator(".card").evaluate_all("""(cards,i)=>{
                    const p=cards[i].parentElement.getBoundingClientRect();
                    const face=document.elementFromPoint(p.left+p.width/2,p.top+p.height/2);
                    return face?.closest('.card')===cards[i] &&
                      cards.filter(c=>getComputedStyle(c).visibility==='visible').length===3 &&
                      cards.every(c=>c.scrollHeight<=c.clientHeight+1);
                }""", i)
            await dots.last.press("ArrowRight")
            await expect(dots.first).to_be_focused()
            await scene.press("End")
            await expect(dots.last).to_have_attribute("aria-current", "true")
            await frame.locator("#next").press("Space")
            await expect(dots.first).to_have_attribute("aria-current", "true")
            await frame.locator("#prev").press("Enter")
            await expect(dots.last).to_have_attribute("aria-current", "true")
        await scene.press("Home")
        box = await scene.bounding_box()
        x, y = box["x"] + box["width"]*.8, box["y"] + box["height"]*.5
        await frame.page.mouse.move(x, y)
        await frame.page.mouse.down()
        await frame.page.mouse.move(x - 130, y, steps=5)
        await frame.page.mouse.up()
        await expect(dots.nth(1)).to_have_attribute("aria-current", "true")
    elif asset_id == "piano-practice-lab":
        keys = frame.locator(".key[data-note]")
        await expect(keys).to_have_count(24)
        assert await keys.evaluate_all("""els=>els.every(e=>{
            const rect=e.getBoundingClientRect();
            return rect.width>=24&&rect.height>=24;
        })""")
        await keys.first.press("ArrowRight")
        await expect(keys.nth(1)).to_be_focused()
        await keys.nth(1).press("End")
        await expect(keys.last).to_be_focused()
        await keys.last.press("Home")
        await expect(keys.first).to_be_focused()
        await expect(frame.locator(".key[tabindex='0']")).to_have_count(1)
    elif asset_id in {"import-mapping-lab", "pricing-page-section", "dashboard-overview-page"}:
        areas = frame.locator(".table-scroll" if asset_id == "import-mapping-lab" else ".tablewrap")
        await expect(areas).to_have_count(2 if asset_id == "import-mapping-lab" else 1)
        for area in await areas.all():
            await area.press("ArrowRight")
            assert await area.evaluate("e=>e.scrollLeft>0")
            await area.press("End")
            assert await area.evaluate("e=>e.scrollWidth-e.clientWidth-e.scrollLeft<2")
            await area.press("Home")
            assert await area.evaluate("e=>e.scrollLeft===0")
    elif asset_id == "chart-brush-lab":
        area = frame.locator("#detail-list")
        await area.press("PageDown")
        assert await area.evaluate("e=>e.scrollTop>0")
        await area.press("End")
        assert await area.evaluate("e=>e.scrollHeight-e.clientHeight-e.scrollTop<2")
        await area.press("Home")
        assert await area.evaluate("e=>e.scrollTop===0")
    elif asset_id == "diff-viewer-lab":
        panes = frame.locator(".pane")
        await expect(panes).to_have_count(2)
        await panes.first.press("ArrowDown")
        await frame.wait_for_function("""()=>{
          const [a,b]=document.querySelectorAll('.pane');
          return a.scrollTop>0&&a.scrollTop===b.scrollTop;
        }""")
        await frame.locator("#viewUnified").press("Enter")
        await expect(panes).to_have_count(1)
        await panes.press("ArrowRight")
        assert await panes.evaluate("e=>e.scrollLeft>0")
    elif asset_id == "marquee-loop":
        region = frame.locator("#marquee")
        await expect(region.locator(".group:visible")).to_have_count(1)
        await region.press("End")
        assert await region.evaluate("e=>e.scrollLeft>0")
        await region.press("Home")
        assert await region.evaluate("e=>e.scrollLeft===0")
        toggle = frame.locator("#toggle")
        await toggle.press("Enter")
        await expect(region.locator(".group:visible")).to_have_count(2)
        await toggle.press("Enter")
        await expect(region.locator(".group:visible")).to_have_count(1)
    elif asset_id == "pinned-horizontal-scroll-lab":
        view = frame.locator("#viewport")
        await view.press("End")
        await expect(frame.locator("#counterNow")).to_have_text("06")
        await view.press("Home")
        await expect(frame.locator("#counterNow")).to_have_text("01")
    elif asset_id == "scroll-velocity-lab":
        stage = frame.locator("#velStage")
        await expect(frame.locator("#pauseBtn")).to_be_disabled()
        await stage.press("PageDown")
        assert await stage.evaluate("e=>e.scrollTop>0")
        await stage.press("Home")
        assert await stage.evaluate("e=>e.scrollTop===0")
        assert await frame.evaluate("frameId===null&&state.bandOffset===0&&state.velocity===0")
        await frame.page.emulate_media(reduced_motion="no-preference")
        await expect(frame.locator("#pauseBtn")).to_be_enabled()
        await frame.locator("#pauseBtn").focus()
        await frame.wait_for_function("state.bandOffset>0")
        await frame.locator("#pauseBtn").press("Enter")
        assert await frame.evaluate("frameId===null&&state.pauseManual")
        await frame.locator("#pauseBtn").press("Enter")
        await frame.wait_for_function("frameId!==null")
        await frame.page.emulate_media(reduced_motion="reduce")
        await frame.wait_for_function("frameId===null&&state.bandOffset===0")
    elif asset_id in {"one-stroke-lab", "two-way-stroke-lab"}:
        board = frame.locator('#board[role="group"]')
        nodes = board.get_by_role("button")
        await board.press("Tab")
        await expect(nodes.first).to_be_focused()
        await nodes.first.press("Shift+Tab")
        await expect(board).to_be_focused()
        if asset_id == "two-way-stroke-lab":
            head = await board.get_attribute("aria-label")
            await board.press("x")
            assert head != await board.get_attribute("aria-label")
            await board.press("x")
            await expect(board).to_have_attribute("aria-label", head)
        await nodes.first.press("Enter")
        await expect(nodes.first).to_be_focused()
        await nodes.last.press("Tab")
        assert not await board.evaluate("e=>e.contains(document.activeElement)")
    elif asset_id in {"nonogram-lab", "nonogram-race-lab"}:
        board = frame.get_by_role("grid")
        cells = board.get_by_role("gridcell")
        cols = await board.get_by_role("rowheader").count()
        assert cols > 0
        await expect(board.get_by_role("columnheader")).to_have_count(cols+1)
        await expect(cells).to_have_count(cols**2)
        await cells.first.press("ArrowRight")
        await expect(cells.nth(1)).to_be_focused()
        await cells.last.hover()
        await expect(cells.nth(1)).to_be_focused()
        await cells.nth(1).press("Home")
        await expect(cells.first).to_be_focused()
        await cells.first.press("ArrowDown")
        await expect(cells.nth(cols)).to_be_focused()
        await cells.nth(cols).press("Enter")
        await expect(cells.nth(cols)).to_be_focused()
        await expect(board.locator('button[tabindex="0"]')).to_have_count(1)
        await cells.nth(1).click()
        assert await frame.evaluate("state.focusIdx===1")
    elif asset_id == "link-match-lab":
        board = frame.get_by_role("grid")
        cells = board.get_by_role("gridcell")
        await cells.first.press("ArrowRight")
        await expect(cells.nth(1)).to_be_focused()
        await cells.nth(1).press("Enter")
        await expect(cells.nth(1)).to_be_focused()
        await expect(cells.nth(1)).to_have_attribute("aria-selected", "true")
        await cells.nth(1).press("ArrowDown")
        await expect(cells.nth(9)).to_be_focused()
        await expect(board.locator('[tabindex="0"]')).to_have_count(1)
    elif asset_id == "memory-match-lab":
        board = frame.get_by_role("grid")
        cells = board.get_by_role("gridcell")
        await cells.first.press("ArrowRight")
        await expect(cells.nth(1)).to_be_focused()
        await cells.nth(1).press("Home")
        await expect(cells.first).to_be_focused()
        mate = await frame.evaluate("state.deck.findIndex((card,i)=>i>0&&card.symbol===state.deck[0].symbol)")
        assert mate > 0
        await cells.first.press("Enter")
        await cells.nth(mate).press("Enter")
        await expect(cells.first).to_be_disabled()
        await expect(cells.nth(mate)).to_be_disabled()
        live = board.locator('[tabindex="0"]')
        await expect(live).to_have_count(1)
        await expect(live).to_be_enabled()
        await expect(live).to_be_focused()
    elif asset_id == "guitar-practice-lab":
        board = frame.locator("#fretboard")
        await expect(board.get_by_role("row")).to_have_count(7)
        await expect(board.get_by_role("gridcell")).to_have_count(36)
        await board.locator(".marker").first.press("ArrowRight")
        target = board.locator('[data-r="0"][data-c="1"]')
        await expect(target).to_be_focused()
        await target.press("Enter")
        await expect(target).to_have_attribute("aria-pressed", "true")
        await expect(target).to_be_focused()
        await target.press("ArrowDown")
        await expect(board.locator('[data-r="1"][data-c="1"]')).to_be_focused()
        await expect(board.locator('[tabindex="0"]')).to_have_count(1)
    elif asset_id in {"website-style-8-bit", "website-style-bento-grid", "website-style-glassmorphism",
                      "website-style-skeuomorphism", "website-style-cyberpunk", "website-style-dark-academia",
                      "website-style-claymorphism", "website-style-brutalist-web-design", "website-style-frutiger-aero",
                      "website-style-synthwave"}:
        if asset_id in {"website-style-skeuomorphism", "website-style-claymorphism"}:
            toggles = frame.get_by_role("switch")
            await expect(toggles).to_have_count(2 if asset_id.endswith("skeuomorphism") else 1)
            for toggle in await toggles.all():
                await expect(toggle).to_have_accessible_name(re.compile(r"\S"))
                state = await toggle.get_attribute("aria-checked")
                await toggle.press("Space")
                await expect(toggle).to_have_attribute("aria-checked", "false" if state=="true" else "true")
                await toggle.press("Enter")
                await expect(toggle).to_have_attribute("aria-checked", state)
        if asset_id in {"website-style-brutalist-web-design", "website-style-frutiger-aero", "website-style-cyberpunk",
                       "website-style-skeuomorphism", "website-style-synthwave"}:
            tables = frame.locator("[data-scroll-table]")
            await expect(tables).to_have_count(1 if asset_id.endswith(("cyberpunk", "skeuomorphism", "synthwave")) else 2)
            for table in await tables.all():
                await table.scroll_into_view_if_needed()
                if await table.evaluate("e=>e.scrollWidth>e.clientWidth+1"):
                    await expect(table).to_have_attribute("tabindex", "0")
                    await table.press("End")
                    assert await table.evaluate("e=>e.scrollLeft>0&&e.scrollWidth-e.clientWidth-e.scrollLeft<2")
                    await table.press("Home")
                    assert await table.evaluate("e=>e.scrollLeft===0")
                else:
                    assert await table.get_attribute("tabindex") is None
        code = frame.locator("pre, .code-block, .code-body, .code-card-code")
        assert await code.evaluate_all("els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)")
        if asset_id == "website-style-skeuomorphism":
            await frame.locator('.toolbar-nav a[href="#controls"]').click()
            await frame.wait_for_function("""() => {
              const toolbar=document.querySelector('.toolbar').getBoundingClientRect();
              const heading=document.querySelector('#controls h2').getBoundingClientRect();
              return heading.top >= toolbar.bottom && heading.bottom < innerHeight;
            }""")
            dial = frame.get_by_role("slider", name="Dial rotation")
            for key, value in [("Home", -130), ("ArrowLeft", -130), ("PageUp", -120), ("End", 130), ("ArrowDown", 129)]:
                await dial.press(key)
                await expect(dial).to_have_attribute("aria-valuenow", str(value))
                await expect(frame.locator("#dialValue")).to_have_text(f"{value}°")
            await dial.click()  # press the center cap to reset
            await expect(dial).to_have_attribute("aria-valuenow", "0")
            assert await dial.evaluate("""e => {
              const style = getComputedStyle(e, '::before');
              return style.transitionDuration === '0s' && new DOMMatrix(style.transform).a === 1;
            }""")
            level = frame.get_by_role("slider", name="Slider level")
            for key, value in [("Home", 0), ("End", 100), ("ArrowLeft", 99)]:
                await level.press(key)
                await expect(level).to_have_value(str(value))
                await expect(frame.locator("#levelValue")).to_have_text(f"{value}%")
        if asset_id == "website-style-8-bit":
            await expect(frame.locator("#hud-timer-val")).to_have_text("999")
            await frame.page.emulate_media(reduced_motion="no-preference")
            await expect(frame.locator("#hud-timer-val")).not_to_have_text("999")
            await frame.page.emulate_media(reduced_motion="reduce")
            current = await frame.locator("#hud-timer-val").text_content()
            await frame.page.wait_for_timeout(1100)
            assert await frame.locator("#hud-timer-val").text_content() == current
    elif asset_id == "website-style-memphis-design":
        menu = frame.locator(".mobile-toggle")
        await menu.press("Enter")
        await expect(menu).to_have_attribute("aria-expanded", "true")
        await frame.locator('#navLinks a[href="#playground"]').press("Escape")
        await expect(menu).to_be_focused()
        await expect(menu).to_have_attribute("aria-expanded", "false")
        canvas = frame.locator("#playgroundCanvas")
        count = frame.locator("#shapeCount")
        play = frame.locator("#autoplay")
        clear = frame.get_by_role("button", name="Clear Canvas")
        burst = frame.get_by_role("button", name="Shape Burst!")
        await canvas.scroll_into_view_if_needed()
        await canvas.press("Space")
        await expect(count).to_have_text("3")
        await burst.press("Enter")
        await expect(count).to_have_text("28")
        await play.press("Space")
        await expect(play).to_have_attribute("aria-pressed", "true")
        await expect(count).not_to_have_text("28")
        await clear.press("Enter")
        await expect(play).to_have_attribute("aria-pressed", "false")
        await frame.page.emulate_media(reduced_motion="no-preference")
        await burst.press("Enter")
        await expect(count).not_to_have_text("0")
        await clear.press("Enter")
        await frame.page.wait_for_timeout(350)
        await expect(count).to_have_text("0")
        await expect(canvas.locator("span")).to_have_count(0)
        await frame.page.emulate_media(reduced_motion="reduce")
    elif asset_id == "animated-color-selector":
        trigger, radio = frame.locator("#trigger"), frame.get_by_role("radio")
        await trigger.press("Tab")
        await expect(frame.locator(".fmt").first).to_be_focused()
        await trigger.press("Enter")
        await trigger.press("Tab")
        await expect(radio.first).to_be_focused()
        await expect(radio).to_have_count(10)
        for index in range(10):
            active = radio.nth(index)
            await expect(active).to_have_attribute("aria-checked", "true")
            assert await active.evaluate("""el=>{
              const rect=el.getBoundingClientRect(), m=document.querySelector('#marker').getBoundingClientRect();
              const clip=el.closest('.palclip').getBoundingClientRect();
              return m.left >= clip.left-1 && m.right <= clip.right+1 && m.bottom<=clip.bottom+1 &&
                Math.abs(m.left+m.width/2-rect.left-rect.width/2)<1 &&
                Math.abs(m.top+m.height/2-rect.top-rect.height/2)<1;
            }"""), index
            if index < 9:
                await active.press("ArrowRight")
        await radio.last.press("Escape")
        await expect(trigger).to_be_focused()
        await expect(radio).to_have_count(0)
        # Both paths stay in the sandbox and never use the system clipboard.
        await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
            async writeText(s){if(!window.allowed)throw Error('denied'); window.value=s}
        }})""")
        await frame.locator(".fmt").first.click()
        await expect(frame.locator("#manual")).to_have_value("#6E7180")
        await frame.evaluate("window.allowed=true")
        await frame.locator(".fmt").nth(1).click()
        assert await frame.evaluate("window.value") == "rgb(110, 113, 128)"
        await expect(frame.locator("#manual")).to_be_hidden()
    elif asset_id == "arc-picker":
        box = frame.get_by_role("listbox")
        await expect(box.get_by_role("option")).to_have_count(8)
        assert await box.evaluate("e=>[e,...e.children].filter(el=>el.tabIndex===0).length===1")
        for key, i, label in (("End", 7, "大风"), ("ArrowRight", 7, "大风"),
                              ("ArrowLeft", 6, "疾风"), ("Home", 0, "软风")):
            await box.press(key)
            await expect(box).to_be_focused()
            await expect(box).to_have_attribute("aria-activedescendant", "opt-" + str(i))
            await expect(box.locator('[aria-selected="true"]')).to_contain_text(label)
            await expect(frame.locator("#readout")).to_contain_text(label)
        await box.locator("#opt-1").click()
        await expect(box).to_have_attribute("aria-activedescendant", "opt-1")
    elif asset_id == "avatar-group-motion":
        more = frame.locator(".more")
        await more.press("Enter")
        await expect(frame.locator(".avatar:visible")).to_have_count(10)
        await expect(more).to_be_focused()
        await more.press("Tab")
        extra = frame.locator(".extra").first
        await expect(extra).to_be_focused()
        await extra.press("Space")
        await expect(extra).to_have_attribute("aria-pressed", "true")
        assert await frame.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        await extra.press("Escape")
        await expect(more).to_be_focused()
        await expect(more).to_have_attribute("aria-expanded", "false")
        await expect(frame.locator(".avatar:visible")).to_have_count(6)
    elif asset_id == "draggable-event-timeline":
        current = frame.locator('.card[aria-current="true"]')
        for key, i, year in (("End", 7, "2026"), ("Home", 0, "2025"), ("ArrowRight", 1, "2025")):
            await current.press(key)
            await expect(current).to_be_focused()
            await expect(current).to_have_attribute("data-i", str(i))
            await expect(frame.locator(".year.active")).to_have_text(year)
            assert await frame.evaluate("""()=>{
              const frame=document.querySelector('#viewport').getBoundingClientRect();
              const card=document.querySelector('.card[aria-current=true]').getBoundingClientRect();
              return Math.abs(card.x+card.width/2-frame.x-frame.width/2)<1&&
                [...document.querySelectorAll('.year')].every(el=>{
                  const r=el.getBoundingClientRect();return r.left>=frame.left&&r.right<=frame.right&&r.bottom<card.top;
                });
            }""")
    elif asset_id == "flight-seat-map":
        anchor = frame.locator('.seat[tabindex="0"]')
        await expect(anchor).to_have_attribute("data-id", "1A")
        await anchor.press("ArrowRight")
        await expect(anchor).to_have_attribute("data-id", "1C")
        await anchor.press("Control+End")
        await expect(anchor).to_have_attribute("data-id", "10F")
        for seat in ("10F", "1C", "3D", "6A", "9B"):
            await frame.locator('.seat[data-id="' + seat + '"]').click()
            await expect(anchor).to_have_attribute("data-id", seat)
        await expect(frame.locator("#status")).to_contain_text("最多选 4")
        await expect(frame.locator("#total")).to_have_text("¥360")
        await frame.locator(".chip").first.press("Enter")
        await expect(frame.locator("#total")).to_have_text("¥180")
        await expect(frame.locator(".chip").first).to_be_focused()
        await frame.locator("#clear").press("Enter")
        await expect(anchor).to_be_focused()
        await expect(frame.locator("#total")).to_have_text("¥0")
        await anchor.press("Enter")
        await frame.locator(".chip").press("Enter")
        await expect(anchor).to_be_focused()
        await expect(frame.locator(".chip")).to_have_count(0)
    elif asset_id == "hierarchy-resource-tree":
        brand = frame.locator('[data-id="brand"]')
        palette = frame.locator('[data-id="palette"]')
        await brand.press("ArrowLeft")
        await expect(brand).to_have_attribute("aria-expanded", "false")
        await expect(brand).to_have_accessible_name(re.compile("含 1 项已选资源"))
        await brand.press("ArrowRight")
        await frame.locator("#target").select_option("media")
        await frame.locator("#move").press("Enter")
        await expect(palette).to_be_focused()
        await expect(brand.locator('[data-id="palette"]')).to_have_count(0)
        await palette.press("Control+z")
        await expect(brand.locator('[data-id="palette"]')).to_have_count(1)
        await expect(frame.locator("#undo")).to_be_disabled()
    elif asset_id == "theme-studio-page":
        await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
          async writeText(s){if(!window.copyOK)throw Error('denied'); window.savedTokens=s}
        }})""")
        mode = frame.locator("#modeSeg [aria-checked=true]")
        await mode.press("End")
        await expect(mode).to_have_attribute("data-mode", "dark")
        await expect(mode).to_be_focused()
        await frame.locator('#swatches input[value="46"]').check()
        await frame.locator('input[name="preset"][value="sharp"]').check()
        token_field = frame.locator("#tokOut")
        original = await token_field.text_content()
        assert "--gap: 12px" in original and "--numeric-font: ui-monospace" in original
        for target in ("Home", "End"):
            await mode.press(target)
            hex_color = await frame.locator("#hexOut").text_content()
            await expect(token_field).to_contain_text("--primary: " + hex_color)
            assert await frame.locator("#ctaBtn").evaluate("""(el,hex)=>{
              const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
              ctx.fillStyle=getComputedStyle(el).backgroundColor;
              return ctx.fillStyle.toLowerCase()===hex.toLowerCase();
            }""", hex_color)
        await frame.locator("#saveDraft").click()
        await frame.locator("#resetBtn").click()
        assert await token_field.text_content() != original
        await frame.locator("#loadDraft").click()
        await expect(token_field).to_have_text(original)
        await frame.locator("#copyBtn").click()
        await expect(token_field).to_be_focused()
        assert await frame.evaluate("getSelection().toString()") == original
        await frame.evaluate("window.copyOK=true")
        await frame.locator("#copyBtn").click()
        assert await frame.evaluate("window.savedTokens") == original
        await frame.locator("#deleteDraft").click()
        await expect(frame.locator("#saveDraft")).to_be_focused()
    elif asset_id in {"liquid-orb", "liquid-orb-thinking-dialog"}:
        # No browser permission prompt or real media. Simulate a permission
        # request resolving after cancellation and a denied clipboard write.
        await frame.evaluate("""()=>{
          window.stops=0;
          Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){
            return new Promise(resolve=>{window.grant=()=>resolve({getTracks:()=>[{stop(){++window.stops}}]})});
          }}});
          Object.defineProperty(navigator,'clipboard',{value:{async writeText(){throw Error('denied')}}});
        }""")
        mic = frame.locator("#mic-toggle")
        await expect(frame.locator("#mic-gain")).to_be_disabled()
        await mic.click()
        await expect(mic).to_have_attribute("aria-busy", "true")
        await mic.press("Enter")
        await frame.evaluate("window.grant()")
        await frame.wait_for_function("window.stops === 1")
        await expect(mic).to_have_attribute("aria-pressed", "false")
        await expect(mic).to_have_attribute("aria-busy", "false")
        await frame.evaluate("""()=>{
          window.closes=0;
          navigator.mediaDevices.getUserMedia=async()=>{
            const track=new EventTarget();
            track.stop=()=>{++window.stops};
            window.ended=()=>track.dispatchEvent(new Event('ended'));
            return {getTracks:()=>[track], getAudioTracks:()=>[track]};
          };
          window.AudioContext=class {
            sampleRate=44100;
            createAnalyser(){return {frequencyBinCount:512,getByteFrequencyData(data){data.fill(0)}}}
            createMediaStreamSource(){return {connect(){}}}
            async close(){++window.closes}
          };
        }""")
        await mic.click()
        await expect(mic).to_have_attribute("aria-pressed", "true")
        await expect(frame.locator("#mic-gain")).to_be_enabled()
        await frame.evaluate("window.ended()")
        await expect(mic).to_have_attribute("aria-pressed", "false")
        await expect(frame.locator("#mic-gain")).to_be_disabled()
        assert await frame.evaluate("window.stops === 2 && window.closes === 1")
        await frame.evaluate("""()=>{
          navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')};
        }""")
        await mic.click()
        await expect(frame.locator("#mic-status")).to_have_text("权限被拒绝")
        await expect(mic).to_have_attribute("aria-busy", "false")
        await frame.locator('[data-theme-preset="sand"]').click()
        await frame.locator("#export-open").click()
        await frame.locator('[data-export="json"]').click()
        field = frame.locator("#export-text")
        value = json.loads(await field.input_value())
        assert value["theme"] == "sand"
        assert value["showcase"] == ("dialog" if asset_id.endswith("-dialog") else "orb")
        await frame.locator("#export-copy").click()
        await expect(frame.locator("#export-hint")).to_contain_text("手动复制")
        assert await field.evaluate("el=>el.selectionStart===0&&el.selectionEnd===el.value.length")
        await frame.locator('[data-export="page"]').click()
        assert await field.evaluate("""el=>{
          const root=new DOMParser().parseFromString(el.value,'text/html');
          return root.querySelector('#mic-toggle').getAttribute('aria-pressed')==='false' &&
            root.querySelector('#mic-gain').disabled && !root.querySelector('dialog[open]') &&
            root.querySelector('#export-copy').textContent==='复制';
        }""")
        await frame.locator("#export-close").click()
        await expect(frame.locator("#export-sheet")).to_be_hidden()
    elif asset_id == "continuous-progress-panel":
        head = frame.locator(".head")
        lessons = frame.locator(".natural input")
        await expect(frame.locator("#reverse")).to_have_attribute("aria-disabled", "true")
        await expect(frame.locator("#reset")).to_have_attribute("aria-disabled", "true")
        await lessons.first.check()
        await lessons.last.check()
        await expect(frame.locator(".track")).to_have_attribute("aria-valuenow", "7")
        await head.press("Enter")
        await expect(head).to_have_attribute("aria-expanded", "false")
        assert await frame.locator(".natural").evaluate("e=>e.inert")
        await frame.locator("#mode").select_option("spring")
        await head.press("Space")
        await expect(frame.locator("#total")).to_have_text("7 / 40")
        await frame.locator("#reset").click()
        await expect(frame.locator("#total")).to_have_text("0 / 40")
    elif asset_id == "design-resource-library":
        await frame.locator('[data-kind="book"]').click()
        favorites = frame.locator("[data-fav]")
        first = await favorites.first.get_attribute("data-fav")
        await favorites.first.press("Enter")
        await expect(favorites.first).to_be_focused()
        await frame.locator('[data-kind="favorite"]').click()
        await expect(favorites).to_have_count(1)
        await expect(favorites.first).to_have_attribute("data-fav", first)
        await favorites.first.press("Enter")
        await expect(frame.locator("#empty")).to_be_visible()
        await expect(frame.locator('[data-kind="favorite"]')).to_be_focused()
        await frame.locator("#clear").click()
        await expect(frame.locator("#query")).to_be_focused()
    elif asset_id in {"design-skill-handbook", "design-vocabulary", "browser-flags-guide"}:
        # Only test local UI. Never follow external links, run commands, or open settings.
        await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
          async writeText(value){if(!window.allowed)throw Error('denied');window.copied=value}
        }})""")
        if asset_id == "design-skill-handbook":
            for button in await frame.locator("[data-command]").all():
                text = await button.get_attribute("data-command")
                await button.click()
                await expect(button).to_contain_text("手动复制")
                assert await frame.evaluate("getSelection().toString()") == text
                await frame.evaluate("window.allowed=true")
                await button.click()
                await expect(button).to_have_text("已复制")
                assert await frame.evaluate("window.copied") == text
                await frame.evaluate("window.allowed=false")
        elif asset_id == "design-vocabulary":
            row = frame.locator('.term[tabindex="0"]')
            await expect(row).to_have_count(1)
            await row.press("End")
            await expect(frame.locator(".term").last).to_be_focused()
            await row.press("Home")
            await expect(frame.locator(".term").first).to_be_focused()
            await row.press("ArrowDown")
            await expect(frame.locator(".term").nth(1)).to_be_focused()
            await row.press("Enter")
            await expect(frame.locator("#term-name")).to_be_focused()
            await frame.locator("#search").fill("同心圆角")
            await expect(row).to_have_attribute("data-id", "concentric-radius")
            await frame.locator("#copy").click()
            field = frame.locator("#prompt")
            await expect(field).to_be_focused()
            assert await field.evaluate("e=>e.selectionStart===0&&e.selectionEnd===e.value.length")
            await frame.locator("#search").fill("no-such-term")
            await expect(field).to_have_value("")
            await expect(frame.locator("#content")).to_be_hidden()
            await frame.locator("#search").fill("Line Clamp")
            await expect(frame.locator("#demo-range")).to_be_visible()
        else:
            query = frame.locator("#search")
            # Simulate typing and clearing before the debounced update can run.
            await query.evaluate("""e=>{
              e.value='no-such-id';
              e.dispatchEvent(new Event('input'));
              document.querySelector('#clear-search').click();
            }""")
            await frame.wait_for_timeout(125)
            await expect(frame.locator(".item").first).to_be_visible()
            await expect(query).to_have_value("")
            menu = frame.locator("#recommendation-trigger")
            await menu.press("ArrowDown")
            await expect(menu).to_have_attribute("aria-expanded", "true")
            options = frame.locator("[data-rec-option]")
            await options.first.press("End")
            await expect(options.last).to_be_focused()
            await options.last.press("Escape")
            await expect(menu).to_be_focused()
            saved = frame.locator("[data-save]").first
            await saved.press("Enter")
            await expect(saved).to_be_focused()
            await expect(saved).to_have_attribute("aria-pressed", "true")
            await frame.locator("#saved-open").click()
            await frame.locator("#saved-copy").click()
            manual = frame.locator("#saved-dialog #manual-copy")
            await expect(manual).to_be_focused()
            assert await manual.evaluate("e=>e.value.length>10&&e.selectionEnd===e.value.length")
            await frame.locator("[data-saved-remove]").first.click()
            await expect(frame.locator("#saved-close")).to_be_focused()
            await expect(frame.locator("#saved-copy")).to_be_disabled()
            await frame.locator("#saved-close").press("Escape")
            await expect(saved).to_have_attribute("aria-pressed", "false")
            await frame.locator("[data-detail]").first.click()
            await frame.locator("#detail-copy").click()
            await expect(frame.locator("#detail-dialog #manual-copy")).to_be_focused()
            await frame.locator("#detail-close").click()
            await expect(frame.locator("#detail-dialog")).to_be_hidden()
    elif asset_id == "designed-to-scale-atlas":
        menu, search = frame.locator("#menu"), frame.locator("#search")
        await menu.click()
        await expect(search).to_be_focused()
        assert await frame.locator("main").evaluate("el=>el.inert")
        await search.fill("no-such-course")
        await expect(frame.locator("#nav .empty")).to_be_visible()
        await search.press("Escape")
        await expect(menu).to_be_focused()
        await menu.click()
        await search.fill("")
        await frame.locator("#nav button").nth(1).press("Enter")
        await expect(frame.locator("#title")).to_be_focused()
        await expect(menu).to_have_attribute("aria-expanded", "false")
        await expect(frame.locator("#counter")).to_have_text("01 / 05")
        await expect(frame.locator("#play")).to_be_disabled()
        await frame.locator("#auto").click()
        await frame.locator("#play").click()
        await expect(frame.locator("#play")).to_have_attribute("aria-label", "播放")
        await frame.locator("#next").click()
        await expect(frame.locator("#counter")).to_have_text("02 / 05")
        await frame.locator("#zoom").click()
        viewport = frame.locator("#drawing")
        await viewport.press("ArrowRight")
        assert await frame.locator("#diagram").evaluate("el=>el.viewBox.baseVal.x") > 240
        await expect(frame.locator("#counter")).to_have_text("02 / 05")
        await viewport.press("Home")
        await expect(frame.locator("#diagram")).to_have_attribute("viewBox", "0 0 960 440")
        await expect(frame.locator("#zoom")).to_be_focused()
        await frame.locator(".step").nth(3).click()
        await frame.locator("#next").press("Enter")
        await expect(frame.locator(".step").last).to_be_focused()
        await expect(frame.locator("#progressText")).to_contain_text("1 / 3")
    elif asset_id in {"alert-dialog-lab", "modal-dialog-lab", "video-dialog-lab"}:
        opener, panel = {
            "alert-dialog-lab": ("#btn-clear-log", "#alert-dialog"),
            "modal-dialog-lab": ("#triggerDelete", "#confirmDialog"),
            "video-dialog-lab": ("#openBtn2", "#videoDialog"),
        }[asset_id]
        trigger, box = frame.locator(opener), frame.locator(panel)
        await trigger.press("Enter")
        await expect(box).to_be_visible()
        bounds = await box.bounding_box()
        inside = (bounds["x"] + 18, bounds["y"] + 18)
        outside = (5, 5)
        mouse = frame.page.mouse
        for start, end in [(inside, outside), (outside, inside)]:
            await mouse.move(*start)
            await mouse.down()
            await mouse.move(*end, steps=5)
            await mouse.up()
            await expect(box).to_be_visible()
        await mouse.click(*outside)
        await expect(box).to_be_hidden()
        await expect(trigger).to_be_focused()
        if asset_id == "video-dialog-lab":
            assert await frame.evaluate("frameId===0&&!state.playing")
            thumb = frame.locator("#videoStage")
            await thumb.press("Space")
            await expect(frame.locator("#playBtn")).to_have_text("暂停")
            assert await box.evaluate("node=>node.scrollWidth<=node.clientWidth+1"), "播放器控制栏溢出"
            # Preserve the label node during an ordinary press across several animation frames.
            await frame.locator("#playBtn").click(delay=100)
            await expect(frame.locator("#playBtn")).to_have_text("播放")
            assert await frame.evaluate("frameId===0&&!state.playing"), "暂停后仍在绘制"
            await frame.locator("#playBtn").click()
            assert await frame.evaluate("frameId!==0&&state.playing"), "恢复播放后没有调度绘制"
            await frame.locator("#playBtn").press("Escape")
            await expect(thumb).to_be_focused()
            assert await frame.evaluate("frameId===0&&!state.playing")
        elif asset_id == "alert-dialog-lab":
            await frame.locator("#esc-block").click()
            await frame.locator("#btn-delete-record").press("Enter")
            await frame.locator("#ad-cancel").press("Escape")
            await expect(box).to_be_visible()
            await frame.locator("#ad-confirm").click()
            await expect(frame.locator("#btn-delete-record")).to_have_count(0)
            await expect(frame.locator("#result-title")).to_be_focused()
        else:
            edit = frame.locator("#triggerEdit")
            name = frame.locator("#nameInput")
            await edit.press("Enter")
            await name.fill(" ")
            await frame.locator("#formSave").click()
            await expect(name).to_have_attribute("aria-invalid", "true")
            await name.fill("样例设计师")
            await name.press("Enter")
            await expect(edit).to_be_focused()
            await edit.press("Enter")
            await name.fill("放弃的修改")
            await frame.locator("#openNested").click()
            await frame.locator("#nestedDiscard").click()
            await edit.press("Enter")
            await expect(name).to_have_value("样例设计师")
            await name.press("Escape")
    elif asset_id == "anchor-nav-lab":
        entries = frame.locator("#navlist .navitem")
        await entries.nth(2).press("Enter")
        await expect(entries.nth(2)).to_be_focused()
        await expect(entries.nth(2)).to_have_attribute("aria-current", "true")
        await entries.last.press("Enter")
        await expect(entries.last).to_be_focused()
        await expect(entries.last).to_have_attribute("aria-current", "true")
        await frame.locator("#pos-slider").press("End")
        await expect(frame.locator("#progressbar")).to_have_attribute("aria-valuenow", "100")
    elif asset_id == "angle-slider-lab":
        stage = frame.locator("#angleSliderStage")
        for key, value in [("Home", 0), ("ArrowLeft", 359), ("Shift+ArrowRight", 14), ("End", 359)]:
            await stage.press(key)
            await expect(stage).to_have_attribute("aria-valuenow", str(value))
        await stage.click(button="right")
        await expect(stage).to_have_attribute("aria-valuenow", "359")
    elif asset_id == "cascade-tree-lab":
        first = frame.locator("#treeRoot [role=treeitem]").first
        await first.press("Space")
        remove = frame.locator("#chipBox button")
        assert await remove.count() > 1
        await remove.first.press("Enter")
        await expect(remove.first).to_be_focused()
        await expect(first).to_have_attribute("aria-checked", "mixed")
    elif asset_id == "clipboard-lab":
        await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
          writeText(value){return new Promise(resolve=>{window.done=()=>{window.saved=value;resolve()}})}
        }})""")
        button = frame.locator(".copy-btn").first
        await button.press("Enter")
        await expect(button).to_have_attribute("aria-busy", "true")
        await expect(button).to_be_focused()
        await frame.evaluate("window.done()")
        await expect(button).to_have_attribute("aria-busy", "false")
        await expect(button).to_be_focused()
        await frame.locator("#forceFallbackBtn").click()
        await button.press("Enter")
        field = frame.locator(".value-input").first
        await expect(field).to_be_focused()
        assert await field.evaluate("e=>e.value===window.saved&&e.selectionEnd===e.value.length")
    elif asset_id == "color-picker-lab":
        field = frame.locator("#hex-input")
        raw = frame.locator("#raw-samples")
        await field.fill("#fff")
        await field.press("Enter")
        await expect(frame.locator("#big-hex")).to_have_text("#FFFFFF")
        sample = frame.locator(".banner .small").first
        await expect(sample).to_have_css("color", "rgb(0, 0, 0)")
        table = frame.locator("#contrast-table")
        before = await table.inner_text()
        await raw.check()
        await expect(sample).to_have_css("color", "rgb(255, 255, 255)")
        assert before == await table.inner_text() and "1.00" in before
        await frame.locator("#reset-all").click()
        await expect(raw).not_to_be_checked()
        await expect(field).to_have_value("")
    elif asset_id in {"date-input-lab", "time-input-lab"}:
        date = asset_id == "date-input-lab"
        field = frame.locator("#date-input" if date else "#time-input")
        start, end = frame.locator("#range-start"), frame.locator("#range-end")
        await field.fill("2026-02-29" if date else "24:60")
        await field.press("Enter")
        await expect(field).to_have_attribute("aria-invalid", "true")
        await start.fill("2024-02-28" if date else "22:00")
        await start.press("Enter")
        await end.fill("2024-02-27" if date else "25:00")
        await end.press("Enter")
        await expect(end).to_have_attribute("aria-invalid", "true")
        await expect(frame.locator("#range-end-error")).not_to_be_empty()
        await end.fill("2024-03-01" if date else "06:00")
        await end.press("Enter")
        await expect(end).to_have_attribute("aria-invalid", "false")
        await field.fill("2024/2/29" if date else "12:15 AM")
        await field.press("Enter")
        await expect(field).to_have_value("2024-02-29" if date else "00:15")
        await expect(field).to_have_attribute("aria-invalid", "false")
        await field.fill("2026-01-01" if date else "11:30")
        await field.press("Enter")
        await expect(field).to_have_attribute("aria-invalid", "true")
        await frame.locator("#reset-all").click()
        await expect(frame.locator('[aria-invalid="true"]')).to_have_count(0)
    elif asset_id == "number-input-lab":
        field = frame.locator("#numField")
        for key, value in [("End", "1000"), ("Home", "0"), ("ArrowUp", "1")]:
            await field.press(key)
            await expect(field).to_have_attribute("aria-valuenow", value)
            await expect(field).to_have_value(value)
            await field.press("Tab")
            await expect(field).to_have_attribute("aria-valuenow", value)
        await field.fill("1e999")
        await field.press("Enter")
        await expect(frame.locator("#roInvalid")).to_have_text("1 次")
        await frame.locator("#incBtn").click()
        await expect(field).to_have_attribute("aria-valuenow", "2")
        await frame.locator("#incBtn").press("Enter")
        await expect(field).to_have_attribute("aria-valuenow", "3")
    elif asset_id == "multi-step-form-lab":
        go = frame.locator("#nextBtn")
        await go.click()
        await expect(frame.locator("#f-name")).to_be_focused()
        await frame.locator("#f-name").fill("样例")
        await frame.locator("#f-email").fill("sample@example.com")
        await go.click()
        await expect(frame.locator("#h-step-1")).to_be_focused()
        await frame.locator('[name="plan"]').first.check()
        await frame.locator('[name="interests"]').last.check()
        await go.click()
        await expect(frame.locator("#h-step-2")).to_be_focused()
        await go.click()
        await expect(frame.locator("#f-agree")).to_be_focused()
        await frame.locator("#f-agree").check()
        await go.click()
        await expect(frame.locator("#success")).to_be_focused()
        await frame.locator("#restartBtn").click()
        await expect(frame.locator("#f-name")).to_have_value("")
        await expect(frame.locator("#h-step-0")).to_be_focused()
    elif asset_id == "radio-group-lab":
        options = frame.locator('#radioGroupStage [role="radio"]')
        await options.first.press("End")
        await expect(options.nth(4)).to_be_focused()
        await expect(options.nth(4)).to_have_attribute("aria-checked", "true")
        await options.nth(4).press("ArrowRight")
        await expect(options.first).to_be_focused()
        await frame.locator("#modeChips button").last.click()
        await options.first.press("ArrowLeft")
        await expect(options.first).to_have_attribute("aria-checked", "true")
        await options.nth(4).press("Space")
        await expect(options.nth(4)).to_have_attribute("aria-checked", "true")
    elif asset_id == "slider-lab":
        thumb = frame.locator("#thumb-temp")
        for key, value in [("Home", "-10"), ("PageUp", "-5"), ("ArrowRight", "-4.5"), ("End", "40")]:
            await thumb.press(key)
            await expect(thumb).to_have_attribute("aria-valuenow", value)
    elif asset_id == "price-range-lab":
        low, high = frame.locator("#thumbLow"), frame.locator("#thumbHigh")
        await frame.locator("#snapSel").select_option("50")
        gap = frame.locator("#gapRange")
        await gap.press("ArrowLeft")
        await gap.press("ArrowLeft")
        await low.press("End")
        await expect(low).to_have_attribute("aria-valuenow", "550")
        await expect(low).to_have_attribute("aria-valuemax", "550")
        await expect(high).to_have_attribute("aria-valuemin", "600")
        await gap.press("Home")
        await high.press("Home")
        await expect(high).to_have_attribute("aria-valuenow", "550")
        for selectors in [("#thumbLow", "#thumbHigh"), ("#tagLow", "#tagHigh")]:
            a, b = [await frame.locator(s).bounding_box() for s in selectors]
            assert a["y"] + a["height"] <= b["y"], "Overlapping price handles or labels"
        await frame.locator("#inputLow").fill("abc")
        await frame.locator("#inputLow").press("Enter")
        await expect(frame.locator("#inputErr")).not_to_be_empty()
        await frame.locator("#clearBtn").click()
        await expect(frame.locator("#inputErr")).to_be_empty()
        await expect(low).to_have_attribute("aria-valuenow", "0")
    elif asset_id == "mega-footer-section":
        field = frame.locator("#email")
        await field.fill("invalid")
        await frame.locator("#subForm button").click()
        await expect(field).to_be_focused()
        await expect(field).to_have_attribute("aria-invalid", "true")
        await field.fill("demo@example.com")
        await field.press("Enter")
        await expect(frame.locator("#subMsg")).to_contain_text("模拟订阅成功")
        await expect(field).to_have_value("")
    elif asset_id == "morphing-modal":
        trigger = frame.locator("#trigger")
        await trigger.press("Enter")
        await frame.locator("#name").fill("预览示例")
        await frame.locator('#form button[type="submit"]').click()
        await expect(frame.locator("#status")).to_contain_text("预览示例")
        await expect(trigger).to_be_focused()
        await trigger.press("Enter")
        await expect(frame.locator("#name")).to_have_value("")
        await frame.locator("#name").press("Escape")
    elif asset_id == "signature-pad-lab":
        canvas = frame.locator("#signaturePadStage")
        await frame.locator("#submitBtn").click()
        await expect(canvas).to_be_focused()
        await canvas.scroll_into_view_if_needed()
        r = await canvas.bounding_box()
        mouse = frame.page.mouse
        for cancel in [False, True]:
            await mouse.move(r["x"] + 10, r["y"] + 10)
            await mouse.down()
            await mouse.move(r["x"] + 75, r["y"] + 35, steps=7)
            if cancel:
                await frame.page.keyboard.press("Escape")
            await mouse.up()
            if not cancel:
                await frame.locator("#undoBtn").click()
                await canvas.scroll_into_view_if_needed()
                r = await canvas.bounding_box()
        await expect(frame.locator("#undoBtn")).to_be_disabled()
        await frame.locator("#redoBtn").click()
        await frame.locator("#submitBtn").click()
        await expect(frame.locator("#submitBtn")).to_be_disabled()
        await expect(canvas).to_have_attribute("aria-label", re.compile("共 1 笔"))
    elif asset_id == "field-lab":
        first = frame.locator("#fieldList .field-input").first
        await frame.locator("#submitButton").click()
        await expect(first).to_be_focused()
        await expect(first).to_have_attribute("aria-invalid", "true")
        await first.fill("测试用户")
        await first.press("Enter")
        await expect(frame.locator("#submitBanner")).to_be_visible()
    elif asset_id == "fitness-live-lab":
        message = frame.locator("#danmaku-input")
        await frame.locator("#send-btn").click()
        await expect(frame.locator("#send-feedback")).to_contain_text("不能为空")
        await message.fill("加油")
        await frame.locator("#send-btn").click()
        await expect(message).to_have_value("")
        await expect(message).to_be_focused()
    elif asset_id == "message-motion-lab":
        field = frame.locator("#message-input")
        await field.fill("周末展览")
        await field.press("Shift+Enter")
        await expect(field).to_have_value("周末展览\n")
        await frame.locator('#composer button[type="submit"]').click()
        await expect(frame.locator("#messages").get_by_text("周末展览", exact=True)).to_have_count(1)
        await expect(field).to_have_value("")
    elif asset_id == "online-meeting-lab":
        await frame.locator("#joinBtn").click()
        for _ in range(3):
            await frame.locator("#waitTickBtn").click()
        await frame.locator("#ctlChat").click()
        await frame.locator("#chatInput").fill("讨论日程")
        await frame.locator("#chatForm button").click()
        await expect(frame.locator("#msgs")).to_contain_text("讨论日程")
        await expect(frame.locator("#chatInput")).to_be_focused()
    elif asset_id == "telehealth-lab":
        await frame.locator("#doctorList button:enabled").first.click()
        await frame.locator("#startQueueBtn").click()
        for _ in range(20):
            if not await frame.locator("#advanceQueueBtn").is_visible():
                break
            await frame.locator("#advanceQueueBtn").click()
        await frame.locator("#chatInput").fill("演示消息")
        await frame.locator("#sendBtn").click()
        await expect(frame.locator("#chatLog")).to_contain_text("演示消息")
        await expect(frame.locator("#chatInput")).to_have_value("")
    elif asset_id == "rare-interactions":
        await frame.locator("#taskInput").fill("校验示例")
        await frame.locator("#taskForm button").click()
        await expect(frame.locator("#taskList").get_by_text("校验示例")).to_have_count(1)
        for word, action in [("演示消息", "Enter"), ("第二次演示", "click")]:
            await frame.locator("#promptText").fill(word)
            if action == "click":
                await frame.locator("#sendPrompt").click()
            else:
                await frame.locator("#promptText").press(action)
            await expect(frame.locator("#promptResult")).to_contain_text(word)
    elif asset_id == "gr8r-task-workbench":
        await frame.locator("#task-search").fill("未匹配的条件")
        await frame.locator("#new-task").click()
        await frame.locator("#task-title").fill(" ")
        await frame.locator('#task-form [type="submit"]').click()
        await expect(frame.locator("#task-title")).to_have_attribute("aria-invalid", "true")
        await frame.locator("#task-title").fill("校验示例")
        await frame.locator("#task-title").press("Enter")
        await expect(frame.locator("#create-dialog")).to_be_hidden()
        task = frame.locator("#task-list").get_by_role("checkbox", name="完成：校验示例")
        await task.press("Space")
        await expect(task).to_be_checked()
        await expect(task).to_be_focused()
        swatch = frame.locator('button[data-accent="teal"]')
        await swatch.click()
        await expect(swatch).to_have_attribute("aria-pressed", "true")
        await expect(frame.locator("body")).not_to_have_attribute("aria-pressed", "true")
    elif asset_id == "inline-edit-lab":
        view = frame.locator("#view-name")
        field = frame.locator("#input-name")
        await view.press("F2")
        await field.fill(" ")
        await field.press("Enter")
        await expect(field).to_have_attribute("aria-invalid", "true")
        await field.fill("离线校验")
        await frame.locator("#save-name").click()
        await expect(view).to_have_text("离线校验")
        await expect(view).to_be_focused()
        await frame.locator("#undo-btn").click()
        await expect(view).to_have_text("星桥数据平台")
        await frame.locator("#panel-title").click()
        await view.press("F2")
        await field.fill("丢弃草稿")
        await frame.locator("#reset").click()
        await expect(view).to_have_text("星桥数据平台")
    elif asset_id == "rich-text-toolbar-lab":
        editor = frame.locator("#editor")
        before = await editor.inner_html()
        await editor.fill("编辑测试")
        await editor.press("Control+z")
        await expect(editor).to_have_js_property("innerHTML", before)
        await editor.press("Control+Shift+z")
        await expect(editor).to_have_text("编辑测试")
        await editor.press("Alt+F10")
        await expect(frame.locator('[data-cmd="bold"]')).to_be_focused()
        await frame.locator('[data-cmd="bold"]').press("Escape")
        await expect(editor).to_be_focused()
        await editor.fill("新内容")
        await frame.locator("#resetBtn").click()
        await frame.wait_for_timeout(650)
        await expect(frame.locator('[data-cmd="undo"]')).to_be_disabled()
        await expect(editor).to_have_js_property("innerHTML", before)
    elif asset_id == "spreadsheet-formula-lab":
        def cell(addr):
            return frame.locator(f'.cell[data-addr="{addr}"]')

        fx = frame.locator("#fxInput")
        await frame.locator("#decimals").select_option("0")
        await expect(cell("B2")).to_have_text("120")
        await expect(cell("G8")).to_have_text("100")
        await cell("E2").press("Home")
        await cell("B2").dblclick()
        await expect(fx).to_be_focused()
        await fx.fill("420")
        await fx.press("Tab")
        await expect(cell("C2")).to_be_focused()
        await expect(cell("E2")).to_have_text("705")
        await cell("C2").press("Control+z")
        await expect(cell("E2")).to_have_text("405")
        await cell("C2").press("F2")
        await fx.fill("=SUM()")
        await fx.press("ArrowLeft")
        mouse = frame.page.mouse
        for cancel in (True, False):
            start, end = await cell("B2").bounding_box(), await cell("C3").bounding_box()
            await mouse.move(start["x"] + 30, start["y"] + 14)
            await mouse.down()
            await mouse.move(end["x"] + 30, end["y"] + 14, steps=4)
            if cancel:
                await frame.page.keyboard.press("Escape")
            await mouse.up()
            await expect(fx).to_have_value("=SUM()" if cancel else "=SUM(B2:C3)")
        await fx.press("F4")
        await expect(fx).to_have_value("=SUM($B$2:$C$3)")
        await fx.press("Escape")
        await cell("C2").press("End")
        await expect(cell("H2")).to_be_in_viewport(ratio=0.96)
        await cell("H2").press("Tab")
        assert await frame.evaluate("!document.getElementById('grid').contains(document.activeElement)")
        await frame.locator("#makeCycle").click()
        await expect(cell("H3")).to_have_text("#CIRC!")
        await frame.locator("#fixCycle").click()
        await expect(cell("H2")).to_have_text("主力")
    elif asset_id == "permission-matrix-lab":
        row = frame.locator('[data-row-select="content.view"]')
        editor = frame.locator('[data-cell="content.view|editor"]')
        viewer = frame.locator('[data-cell="content.view|viewer"]')
        await row.press("ArrowRight")
        await expect(editor).to_be_focused()
        await editor.press("ArrowLeft")
        await expect(row).to_be_focused()
        await row.press("End")
        await expect(viewer).to_be_focused()
        await viewer.press("Home")
        await row.press("ArrowRight")
        assert await editor.evaluate("""el => {
          const r = el.getBoundingClientRect()
          return document.elementFromPoint(r.left+r.width/2, r.top+r.height/2) === el
        }"""), "Locked column obscures the active cell"
        first = frame.locator('[data-cell="content.create|viewer"]')
        later = frame.locator('[data-cell="member.view|viewer"]')
        await first.press("Space")
        await expect(first).to_be_checked()
        await expect(first).to_be_focused()
        await frame.evaluate("""() => {
          document.querySelector('#save-btn').click()
          document.querySelector('[data-cell="member.view|viewer"]').click()
        }""")
        await expect(frame.locator("#save-btn")).to_be_enabled()
        await expect(frame.locator("#ro-changed")).to_have_text("1")
        await frame.locator("#only-changed").check()
        await expect(first).to_have_count(0)
        await expect(later).to_be_checked()
        await frame.locator("#undo-btn").click()
        await frame.locator("#only-changed").uncheck()
        await expect(first).to_be_checked()
        await expect(later).not_to_be_checked()
    elif asset_id == "sortable-table-lab":
        order = frame.locator("#tbody .orig")
        initial = await order.all_text_contents()
        assert len(initial) == 14
        await frame.locator('[data-mode="multi"]').click()
        primary = frame.locator('[data-sort="site"]')
        await primary.press("Space")
        await frame.locator('[data-sort="temp"]').press("Enter")
        await expect(frame.locator("th[aria-sort]")).to_have_attribute("aria-sort", "ascending")
        await expect(frame.locator('[data-sort="temp"] .rank')).to_have_text("2")
        assert await order.all_text_contents() != initial
        await primary.press("Enter")
        await expect(frame.locator("th[aria-sort]")).to_have_attribute("aria-sort", "descending")
        await frame.locator("#clear-sort").click()
        await expect(frame.locator("th[aria-sort]")).to_have_count(0)
        assert await order.all_text_contents() == initial
        await expect(frame.locator("#live")).to_contain_text("已清除排序")
    elif asset_id == "faceted-filter-lab":
        kw = frame.locator("#keyword")
        await kw.evaluate("""input => {
          input.value='拖拽'
          input.dispatchEvent(new Event('input', {bubbles:true}))
          document.querySelector('[data-cat]').click()
        }""")
        await expect(kw).to_have_value("拖拽")
        await expect(frame.locator("#ro-conds")).to_have_text("2")
        tag = frame.locator("[data-tag]").first
        await tag.press("Space")
        await expect(tag).to_be_focused()
        await expect(tag).to_have_attribute("aria-pressed", "true")
        await frame.locator("#clear-all-btn").click()
        await expect(kw).to_have_value("")
        await frame.locator("#undo-btn").click()
        await expect(kw).to_have_value("拖拽")
        await frame.locator("#redo-btn").click()
        await expect(frame.locator("#ro-conds")).to_have_text("0")
        await kw.fill("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz")
        await kw.press("Enter")
        await expect(frame.locator("#empty-box")).to_be_visible()
        await frame.locator("#chip-row button").press("Enter")
        await expect(frame.locator("#copy-link-btn")).to_be_focused()
        await expect(frame.locator("#result-count b")).to_have_text("60")
    elif asset_id == "kanban-drag-lab":
        card = frame.locator('[data-card-id="c1"]')
        await card.press("Space")
        await card.press("ArrowRight")
        await expect(frame.locator(".indicator")).to_be_in_viewport(ratio=0.9)
        await card.press("Tab")
        await expect(frame.locator(".indicator")).to_have_count(0)
        await card.locator(".move-trigger").click()
        await frame.locator("#move-to").select_option("doing")
        await frame.locator("#move-position").select_option("1")
        await frame.locator("#move-confirm").click()
        doing = frame.locator('.card-list[data-col-id="doing"] .card')
        await expect(doing.nth(1)).to_have_attribute("data-card-id", "c1")
        await expect(card).to_be_focused()
        second = frame.locator('[data-card-id="c2"]')
        await second.locator(".move-trigger").click()
        await expect(frame.locator('#move-to option[value="doing"]')).to_have_js_property("disabled", True)
        await frame.locator("#move-cancel").click()
        await second.press("Space")
        await second.press("ArrowRight")
        await second.press("Enter")
        await expect(frame.locator(".indicator.is-invalid")).to_have_count(1)
        await second.press("Escape")
        await expect(second).to_have_attribute("data-col-id", "todo")
        await card.press("Space")
        await card.press("ArrowLeft")
        await card.press("ArrowUp")
        await card.press("Enter")
        await expect(card).to_have_attribute("data-col-id", "todo")
        await expect(doing).to_have_count(3)
    elif asset_id == "merge-conflict-lab":
        first = frame.locator(".conflict").first
        await first.press("Control+c")
        await expect(frame.locator("#unresolved-count")).to_have_text("4")
        await first.press("m")
        manual = first.locator("textarea")
        await expect(manual).to_be_focused()
        await manual.fill("")
        await first.press("i")
        await first.press("m")
        await expect(manual).to_have_value("")
        await manual.fill("仅保留此行\n第二行")
        await expect(frame.locator("#result .from-manual")).to_have_count(2)
        await frame.locator("#accept-all-current").click()
        await frame.locator("#complete-merge").click()
        await expect(frame.locator("#result-state")).to_have_text("已模拟完成")
        await first.press("m")
        await expect(manual).to_have_value("仅保留此行\n第二行")
        await first.press("u")
        await expect(frame.locator("#complete-merge")).to_be_disabled()
    elif asset_id == "feed-lab":
        current = frame.locator("#feed .reading")
        await expect(current).to_have_attribute("aria-posinset", "1")
        await current.press("PageDown")
        reading = await current.get_attribute("data-id")
        await frame.locator("#feed [data-remove]").first.press("Enter")
        await expect(current).to_have_attribute("data-id", reading)
        await expect(current).to_have_attribute("aria-posinset", "1")
        await expect(current).to_be_focused()
        await current.press("Control+End")
        await expect(frame.locator("#after-feed")).to_be_focused()
        await frame.evaluate("""() => {
          while(document.querySelectorAll('#feed article').length>1){
            document.getElementById('remove-btn').click()
          }
        }""")
        await current.locator("[data-remove]").press("Enter")
        await expect(frame.locator("#after-feed")).to_be_focused()
        await frame.locator("#append-btn").click()
        await expect(current).to_have_attribute("aria-setsize", "3")
        await expect(current).to_have_attribute("aria-posinset", "1")
        await current.press("PageDown")
        await expect(current).to_have_attribute("aria-posinset", "2")
    elif asset_id == "virtual-scroll-lab":
        viewport = frame.locator("#viewport")
        await viewport.press("End")
        await expect(viewport).to_have_attribute("aria-activedescendant", "row-log-10000")
        row = await frame.locator("#row-log-10000").element_handle()
        await frame.locator("#prependBtn").click()
        assert await row.evaluate("el => el === document.querySelector('#row-log-10000')")
        await expect(frame.locator("#row-log-10000")).to_have_attribute("aria-posinset", "10050")
        assert await row.evaluate("""el => {
          const range=document.createRange()
          range.selectNodeContents(el.querySelector('.seq'))
          return range.getBoundingClientRect().right<=el.querySelector('.level').getBoundingClientRect().left
        }"""), "Five-digit row number and time overlap the severity"
        await viewport.press("ArrowUp")
        assert await row.evaluate("el => el.isConnected && el.getAttribute('aria-selected') === 'false'")
        await viewport.press("Home")
        assert not await row.evaluate("el => el.isConnected")
        await expect(viewport).to_have_attribute("aria-activedescendant", "row-log-10001")
        assert await frame.locator("#window .row").count() < 50
    elif asset_id == "progress-bar-lab":
        await frame.locator("#advance-time").click()
        await expect(frame.locator("#feedback")).to_contain_text("尚未开始")
        await frame.locator("#start-queue").click()
        await frame.locator("#toggle-pause").click()
        await frame.locator("#advance-time").click()
        bars = frame.get_by_role("progressbar")
        await expect(bars.first).to_have_attribute("aria-valuenow", "4")
        await frame.locator("#mode-indeterminate").click()
        assert await bars.first.get_attribute("aria-valuenow") is None
        await frame.locator("#mode-determinate").click()
        await frame.evaluate("""() => {
          for(let i=0;i<48;i++) document.getElementById('advance-time').click()
        }""")
        await expect(bars.nth(1)).to_have_attribute("aria-valuenow", "65")
        assert await bars.nth(2).get_attribute("aria-valuenow") is None
        await frame.evaluate("""() => {
          for(let i=0;i<63;i++) document.getElementById('advance-time').click()
        }""")
        await expect(frame.locator("#feedback")).to_contain_text("3 条完成、1 条失败")
        await expect(frame.locator("#live")).to_contain_text("队列全部结束")
        await frame.locator("#reset-all").click()
        await expect(frame.locator(".task .helper.bad")).to_have_count(0)
        await expect(bars.first).to_have_attribute("aria-valuenow", "0")
        await frame.locator("#start-queue").click()
    elif asset_id == "skeleton-load-lab":
        blocks = frame.locator("#stage .block")
        await expect(blocks.first).to_have_attribute("aria-busy", "true")
        await frame.evaluate("""() => {
          for(let i=0;i<14;i++) document.getElementById('advance-time').click()
        }""")
        await expect(blocks.last).to_have_attribute("aria-busy", "false")
        await blocks.last.locator(".tout button").press("Enter")
        await expect(blocks.last).to_have_attribute("aria-busy", "true")
        await expect(blocks.last).to_be_focused()
        await expect(frame.locator(".real:visible")).to_have_count(4)
        await frame.locator("#timeout-slider").press("End")
        await frame.evaluate("""() => {
          for(let i=0;i<12;i++) document.getElementById('advance-time').click()
        }""")
        await expect(frame.locator(".real:visible")).to_have_count(5)
        await expect(frame.locator('#stage [aria-busy="true"]')).to_have_count(0)
    elif asset_id == "meter-lab":
        meter = frame.locator("#meter-water")
        await expect(meter).to_have_attribute("aria-valuenow", "78")
        await frame.locator('[data-config="water"][data-mode="conserve"]').click()
        await expect(meter.locator(".seg.low")).to_have_attribute("data-grade", "optimal")
        await expect(meter.locator(".seg.high")).to_have_attribute("data-grade", "warning")
        await expect(meter.locator(".fill")).to_have_class("fill warn")
        await frame.locator('[data-step="water"][data-dir="-1"]').press("Space")
        await expect(meter).to_have_attribute("aria-valuenow", "73")
        await frame.locator('[data-sim="cabinet"]').click()
        await expect(frame.locator("#meter-cabinet")).to_have_attribute("aria-valuenow", "28")
        assert await frame.locator(".m-scale").evaluate_all("""scales=>scales.every(el=>{
          const rects=[...el.children].map(node=>node.getBoundingClientRect())
          return rects.every((a,i)=>rects.slice(i+1).every(b=>
            a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top))
        })"""), "Threshold labels overlap"
    elif asset_id == "count-badge-lab":
        source = frame.locator(".src").first
        await source.get_by_role("button", name="+120 条 · 私信").click()
        await expect(source.locator(".badge")).to_have_text("99+")
        await expect(frame.locator("#total-bell")).to_have_attribute("aria-label", "消息中心总未读 142 条")
        await source.get_by_role("checkbox").check()
        await expect(source.locator(".sicon")).to_have_attribute("aria-label", "私信未读 127 条，已静音")
        await expect(frame.locator("#total-badge")).to_have_text("15")
        await frame.locator('input[value="dot"]').check()
        await expect(frame.locator("#total-badge")).to_have_class("badge dot")
        await frame.locator("#reset-all").click()
        await expect(frame.locator("#total-badge")).to_have_text("22")
        await source.get_by_role("checkbox").check()
    elif asset_id == "gantt-lab":
        first = frame.locator('[data-task-id="t1"]')
        last = frame.locator('[data-task-id="t9"]')
        await frame.locator(".row-label").last.click()
        await expect(last).to_be_focused()
        await expect(last).to_be_in_viewport(ratio=0.95)
        before = await last.get_attribute("aria-label")
        await last.press("Shift+ArrowRight")
        await expect(last).to_have_attribute("aria-label", before)
        await last.press("ArrowUp")
        await expect(frame.locator('[data-task-id="t8"]')).to_be_focused()
        await frame.locator(".row-label").first.click()
        await expect(first).to_be_focused()
        await first.press("ArrowDown")
        await frame.locator('[data-task-id="t2"]').press("ArrowLeft")
        await expect(frame.locator("#conflictPill")).to_contain_text("1 处")
        await frame.locator("#fixBtn").click()
        await expect(frame.locator("#conflictPill")).to_contain_text("无")
        await frame.locator("#autoShift").uncheck()
        await first.press("ArrowRight")
        await expect(frame.locator("#conflictPill")).to_contain_text("2 处")
        await frame.locator("#fixBtn").click()
        await expect(frame.locator("#conflictPill")).not_to_contain_text("2 处")
        await frame.locator("#resetBtn").click()
        await expect(frame.locator("#conflictPill")).to_contain_text("无")
        await frame.locator(".row-label").first.click()
        await frame.locator('[data-adjust="shorter"]').click()
        await expect(frame.locator("#selectedCard")).to_contain_text("共 1 天")
        await frame.locator('[data-adjust="longer"]').click()
        await expect(frame.locator("#selectedCard")).to_contain_text("共 2 天")
    elif asset_id == "week-schedule-lab":
        first = frame.locator('[data-id="mon-product"]')
        await first.press("ArrowRight")
        await expect(first).to_be_focused()
        await expect(first).to_be_in_viewport(ratio=0.95)
        await expect(frame.locator("#selectedCard")).to_contain_text("周二 09:00")
        await frame.locator("#rejectCheck").check()
        await first.press("ArrowDown")
        await first.press("ArrowDown")
        await expect(frame.locator("#readout")).to_contain_text("已拒绝落点")
        await expect(frame.locator("#selectedCard")).to_contain_text("周二 09:00")
        await frame.locator("#rejectCheck").uncheck()
        await frame.locator('[data-step="ArrowDown"]:not([data-resize])').click()
        await expect(frame.locator("#conflictCount")).to_contain_text("1 组")
        await frame.locator("#resetBtn").click()
        await expect(frame.locator("#conflictCount")).to_contain_text("无同负责人冲突")
        await frame.locator("#snapSelect").select_option("60")
        visual = frame.locator('[data-id="tue-prototype"]')
        await visual.focus()
        await visual.click(position={"x": 12, "y": 14})
        await expect(frame.locator("#selectedCard")).to_contain_text("周二 09:30")
        await first.press("PageUp")
        await first.press("PageUp")
        await frame.locator("#rangeSelect").select_option("480-1140")
        await expect(first).to_have_count(0)
        await frame.locator("#showAll").click()
        await expect(first).to_have_attribute("aria-pressed", "false")
        await frame.locator("#weekendCheck").uncheck()
        await expect(frame.locator(".day-column")).to_have_count(5)
    elif asset_id == "sticky-footer-lab":
        pane = frame.locator("#viewport")

        async def verify_footer(max_scroll, scroll):
            actual = await pane.evaluate("""el => {
              const footer = el.querySelector('.doc-foot')
              return [el.clientHeight, el.scrollHeight-el.clientHeight, el.scrollTop,
                      footer.getBoundingClientRect().top-el.getBoundingClientRect().top]
            }""")
            assert actual == [420, max_scroll, scroll, 372+max_scroll-scroll], actual
            await expect(frame.locator("#scroll-slider")).to_have_value(str(scroll))

        await frame.locator('[data-preset="critical"]').click()
        await verify_footer(0, 0)
        await pane.press("=")
        await verify_footer(84, 0)
        await pane.press("End")
        await verify_footer(84, 84)
        await frame.locator('[data-preset="full"]').click()
        await pane.press("End")
        await verify_footer(372, 372)
        await frame.locator('[data-preset="empty"]').click()
        await verify_footer(0, 0)
    elif asset_id == "workbench-components":
        for section in ("foundation", "forms", "navigation", "feedback", "viewport", "tokens"):
            await frame.locator(f'[data-story="{section}"]').click()
            await expect(frame.locator(f"#story-{section}")).to_be_visible()
            await frame.wait_for_function("""()=>{
                const visible=[...document.querySelectorAll('svg.ui-icon use')].filter(
                    u=>u.ownerSVGElement.getBoundingClientRect().width>0);
                return visible.length>0 && visible.every(u=>u.getBBox().width>0 && u.getBBox().height>0);
            }""")
            if section == "viewport":
                await frame.locator("#viewport-current").press("Enter")
                await frame.locator("#viewport-custom-input").fill("743")
                await frame.locator(".viewport-custom-apply").click()
                await expect(frame.locator("#viewport-current")).to_have_attribute("title", "自定义 · 743 px")
                await frame.locator("#viewport-current").press("Enter")
                await frame.locator("#viewport-custom-input").fill("837")
                await frame.locator("#viewport-custom-input").press("Enter")
                await expect(frame.locator("#viewport-current")).to_have_attribute("title", "自定义 · 837 px")
    elif asset_id == "screenshot-beautify-lab":
        choices = frame.locator("#ratioChips button")
        await expect(choices.first).to_be_visible()
        for index in range(await choices.count()):
            button = choices.nth(index)
            await button.press("Enter")
            await expect(button).to_be_focused()
            for key in ("Home", "End"):
                await frame.locator("#paddingRange").press(key)
                assert await frame.evaluate("""()=>{
                    const shot=document.querySelector('#shot').getBoundingClientRect();
                    const canvas=document.querySelector('#canvas').getBoundingClientRect();
                    const [w,h]=document.querySelector('#exportReadout strong').textContent.split('×').map(Number);
                    return w>0 && h>0 && Math.abs(canvas.height-canvas.width*h/w)<1 &&
                      Math.abs(shot.width-canvas.width*1280/w)<1 &&
                      Math.abs(shot.height-canvas.height*800/h)<1 &&
                      Math.abs(shot.x+shot.right-canvas.x-canvas.right)<1 &&
                      Math.abs(shot.y+shot.bottom-canvas.y-canvas.bottom)<1;
                }"""), f"截图偏离成图比例 {index}, {key}"
    elif asset_id == "pose-reference-lab":
        stage = frame.locator("#stage-art")
        first = await stage.inner_html()
        await frame.locator("#next-btn").click()
        await expect(stage.locator("svg")).to_be_visible()
        assert first != await stage.inner_html(), "姿势未更新"
        # Invalid SVG coordinates cause console diagnostics, not pageerror events.
        assert await stage.locator("path[stroke-width='10']").evaluate(
            "(p)=>p.getTotalLength()>0"), "颈部路径未绘制"
    elif asset_id == "dock-magnify-lab":
        dock = frame.locator("#dockStage")
        assert await dock.evaluate("""e=>{
          const r=e.getBoundingClientRect(), slots=[...e.querySelectorAll('.slot')];
          return slots.length>0 && slots.every(s=>{
            const b=s.getBoundingClientRect();return b.left>=r.left && b.right<=r.right;
          });
        }"""), "图标越过工具坞边框"
    elif asset_id == "logo-loop-lab":
        await expect(frame.locator("#logoLoop")).to_have_class(
            re.compile(r"\bstatic\b"))
        assert await frame.locator("#logoLoop").evaluate(
            "e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1"
        ), "静态 Logo 容器未包住所有项"
    elif asset_id == "animated-tooltip-people":
        person = frame.locator(".person").last
        await person.focus()
        await expect(person).to_have_attribute("aria-describedby", "tip")
        await expect(frame.get_by_role("tooltip")).to_be_visible()
        await person.press("Escape")
        await expect(frame.locator("#tip")).to_be_hidden()
        await expect(person).to_be_focused()
    elif asset_id == "bottom-sheet":
        sheet, launch = frame.locator("#sheet"), frame.locator("#openBtn")
        await expect(sheet).to_have_js_property("inert", True)
        await launch.press("Tab")
        await expect(frame.locator('[data-detent="peek"]')).to_be_focused()
        await launch.press("Enter")
        await expect(frame.locator("#closeBtn")).to_be_focused()
        await expect(sheet).to_have_js_property("inert", False)
        await frame.locator("#grab").press("Space")
        await expect(frame.locator('[data-detent="full"]')).to_have_attribute("aria-pressed", "true")
        await frame.locator("#grab").press("Escape")
        await expect(launch).to_be_focused()
        await expect(launch).to_have_attribute("aria-expanded", "false")
        await expect(sheet).to_have_js_property("inert", True)
    elif asset_id == "calendar-heatmap":
        rows = frame.get_by_role("row")
        await expect(rows).to_have_count(7)
        await expect(frame.get_by_role("gridcell")).to_have_count(7*52)
        await frame.locator("#enlarge").click()
        await expect(frame.locator(".weekday .cell").first).to_have_css("width", "24px")
        active = frame.locator("#cols [tabindex='0']")
        await active.press("Home")
        await active.press("ArrowRight")
        await expect(frame.locator('.weekday .cell:nth-child(2)[tabindex="0"]')).to_be_focused()
        await rows.first.locator(".cell").first.press("ArrowUp")
        await expect(rows.first.locator(".cell").first).to_be_focused()
        await active.press("End")
        await expect(rows.first.locator(".cell").last).to_be_focused()
    elif asset_id == "data-table-sortable":
        await frame.locator(".sortbtn").first.press("Enter")
        await expect(frame.locator('[aria-sort="descending"]')).to_have_count(1)
        await frame.locator(".sortbtn").nth(1).press("Enter")
        await expect(frame.locator("th[aria-sort]")).to_have_count(1)
        await expect(frame.locator('th[aria-sort="ascending"] .sortbtn')).to_be_focused()
    elif asset_id == "month-calendar-lab":
        await expect(frame.locator(".week > [role=gridcell]").first).to_be_visible()
        assert await frame.locator(".week").evaluate_all(
            "rows=>rows.every(row=>row.querySelectorAll(':scope > [role=gridcell]').length===7)")
        focused = frame.locator(".cell[tabindex='0']")
        await focused.press("Shift+ArrowRight")
        await expect(frame.locator('.cell[aria-selected="true"]')).to_have_count(2)
        total = await frame.locator("#roTotal").text_content()
        entry = frame.locator('.event-bar[data-event="4"]')
        await entry.press("Enter")
        await expect(entry).to_be_focused()
        await expect(frame.locator("#picked")).to_contain_text("产品评审周")
        await expect(frame.locator("#roTotal")).to_have_text(total)
        more = frame.locator(".more-btn").first
        await more.press("Enter")
        await expect(more).to_have_attribute("aria-expanded", "true")
        await expect(more).to_be_focused()
        await more.press("Space")
        await expect(more).to_have_attribute("aria-expanded", "false")
        await focused.press("PageDown")
        await expect(focused).to_be_focused()
        await expect(frame.locator("#monthTitle")).to_contain_text("2027")
        await expect(frame.locator("#createBtn")).to_be_disabled()
    elif asset_id == "seat-map-lab":
        await expect(frame.locator("#seatMap [role=row]")).to_have_count(8)
        seat = frame.locator('.seat[tabindex="0"]')
        await seat.press("ArrowRight")
        await expect(seat).to_have_attribute("data-id", "D9")
        await expect(seat).to_be_focused()
        sold = frame.locator(".seat.sold").first
        await sold.press("Enter")
        await expect(frame.locator(".seat.selected")).to_have_count(0)
        await frame.locator("#applyRecommend").click()
        await expect(frame.locator(".seat.selected")).to_have_count(2)
        await frame.locator("#lockBtn").press("Enter")
        await expect(frame.locator("#cancelLockBtn")).to_be_focused()
        await expect(frame.locator("#lockSeconds")).to_be_disabled()
        await frame.locator("#cancelLockBtn").press("Enter")
        await expect(frame.locator(".seat.selected")).to_have_count(0)
        await expect(frame.locator("#applyRecommend")).to_be_focused()
    elif asset_id == "select-lab":
        trigger = frame.locator("#selectTrigger")
        await trigger.press("ArrowDown")
        await expect(trigger).to_have_attribute("aria-expanded", "true")
        assert await trigger.evaluate("el=>document.getElementById(el.getAttribute('aria-activedescendant'))?.role==='option'")
        await trigger.press("Escape")
        await expect(trigger).to_be_focused()
        await expect(frame.locator("#selectTrigger[aria-activedescendant]")).to_have_count(0)
    elif asset_id == "mention-completion-lab":
        editor = frame.locator("#editor")
        await editor.focus()
        await editor.press_sequentially("@")
        await expect(frame.get_by_role("listbox")).to_be_visible()
        first = await editor.get_attribute("aria-activedescendant")
        await editor.press("ArrowDown")
        assert first and first != await editor.get_attribute("aria-activedescendant")
        await editor.press("Escape")
        await expect(frame.get_by_role("listbox")).to_be_hidden()
        await expect(editor).to_be_focused()
        await expect(editor).to_contain_text("@")
        await editor.press_sequentially("lxm")
        await editor.press("Enter")
        await expect(editor.locator(".chip")).to_have_count(1)
        await expect(frame.get_by_role("listbox")).to_be_hidden()
    elif asset_id == "undo-history-lab":
        options = frame.locator("#timeline > [role=option]")
        await options.last.press("Home")
        await expect(options.first).to_be_focused()
        await options.first.press("Enter")
        await expect(options.first).to_have_attribute("aria-selected", "true")
        await options.first.press("End")
        await options.last.press("Space")
        await expect(options.last).to_have_attribute("aria-selected", "true")
    else:
        return asset_id in GRID_ROWS
    return True


async def inspect(browser, origin, asset_id, path, args, axe):
    errors = []
    result = {"id": asset_id, "path": path, "errors": errors, "layouts": []}
    width = args.widths[0]
    async with await browser.new_context(
        viewport={"width": width, "height": 844}, reduced_motion="reduce",
        color_scheme=args.scheme, locale="zh-CN"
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
                # Allow resize observers, debounced columns and layout to settle.
                await page.wait_for_timeout(180)
                layout = await frame.evaluate(MEASURE)
                result["layouts"].append(layout)
                if (layout["width"] != width or not 0 < layout["contentWidth"] <= width
                        or layout["overflow"] > 1 or layout["loops"]):
                    errors.append(f"{width}px {layout}")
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
                    result["interaction"] = True
                    if args.axe_after_actions:
                        if args.axe != width:
                            await frame.evaluate(axe)
                        await frame.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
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
            errors.append(f"{type(error).__name__}: {error}")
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
                                "errors": [f"{type(error).__name__}: {error}"]}

            return await asyncio.gather(*(run(entry) for entry in entries))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", help="asset-id or asset-id/version-id")
    parser.add_argument("--widths", type=int, nargs="+", default=WIDTHS)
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
    if args.axe_after_actions and (args.standalone or 320 not in args.widths or not args.axe):
        parser.error("--axe-after-actions needs an embedded 320px check and --axe WIDTH")
    if (args.axe is not None and args.axe not in args.widths) or (args.strict_axe and not args.axe):
        parser.error("choose --axe from --widths when scanning WCAG")
    entries = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", MANIFEST], cwd=ROOT, encoding="utf-8"))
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
