"""Read-only Chromium smoke audit of curated demos; no external network or data writes.

Run with scripts/requirements-visual.txt installed and Chromium available.
A successful result means initial rendering plus explicitly listed interaction checks, not visual approval.
"""
import argparse
import asyncio
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


async def prepare_clock(page, asset_id):
    """Drive the upload interval and suggestion timers independently of page load."""
    if asset_id in ("drop-upload-lab", "search-suggest-lab"):
        await page.clock.install(time=1_700_000_000)
        await page.clock.pause_at(1_700_000_060)


async def check_command_palette(page):
    q = page.get_by_role("combobox")
    labels = page.locator(".item .label")
    selected = page.locator('.item[aria-selected=true]')
    commands = ["New project", "New document", "Invite teammate", "New task",
                "Release checklist — v2.4", "Sprint board — Week 24", "Workspace settings"]
    await expect(labels).to_have_text(commands)
    await expect(page.locator(".glabel")).to_have_text(["Actions", "Workspace"])
    await expect(page.locator(".recent:visible")).to_have_count(0)
    assert await selected.evaluate("e => e.offsetHeight >= 44")
    await q.press("Tab")
    await expect(page.get_by_role("listbox")).to_be_focused()
    await expect(page.get_by_role("listbox")).to_have_css("outline-width", "2px")
    await page.keyboard.press("Shift+Tab")
    await expect(q).to_be_focused()
    await page.evaluate("""() => {
        window.__selected = [];
        document.addEventListener('palette:select', e => {
            const {item, index, label, group, query} = e.detail;
            window.__selected.push([e.target.id, item.id, index, label, group, query]);
        });
    }""")
    await q.fill("nwp")
    await expect(labels).to_have_text(["New project"])
    await q.press("Enter")
    await q.fill("邀请")
    await page.get_by_role("option").click()
    await expect(q).to_be_focused()
    await expect(page.locator("#toast.show")).to_have_text("Selected Invite teammate")
    await expect(page.locator("#live")).to_have_text("Selected Invite teammate")
    events = [["q", "project", 0, "New project", "Actions", "nwp"],
              ["q", "invite", 0, "Invite teammate", "Actions", "邀请"]]
    assert await page.evaluate("window.__selected") == events
    await q.press("Escape")
    await expect(labels).to_have_text([commands[2], commands[0], commands[1], *commands[3:]])
    await expect(page.locator(".item:has(.recent:visible) .label")).to_have_text(["Invite teammate", "New project"])

    async def focus_and_select(term, name, command_id, blur=False):
        await expect(selected).to_have_attribute("id", "opt-1")
        await expect(selected.locator(".label")).to_contain_text(name)
        await q.evaluate("e => e.setSelectionRange(0, 0)")
        if blur:
            await q.evaluate("e => e.blur()")
            await expect(q).not_to_be_focused()
        await page.keyboard.press("Control+k")
        await expect(q).to_be_focused()
        await expect(q).to_have_attribute("aria-activedescendant", "opt-1")
        await expect(selected).to_have_attribute("id", "opt-1")
        assert await q.evaluate("e => [e.value, e.selectionStart, e.selectionEnd]") == [term, 0, len(term)]
        assert await page.evaluate("window.__selected") == events
        await page.keyboard.press("Enter")
        events.append(["q", command_id, 1, name, "Actions", term])
        assert await page.evaluate("window.__selected") == events

    await q.press("Control+n")
    await focus_and_select("", "New project", "project")
    await q.fill("新建")
    await expect(labels).to_contain_text(["New project", "New document", "New task"])
    await q.press("ArrowDown")
    await focus_and_select("新建", "New document", "doc")
    await focus_and_select("新建", "New document", "doc", blur=True)
    await q.evaluate("""e => e.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', repeat:true, bubbles:true}))""")
    assert await page.evaluate("window.__selected") == events

    await page.set_viewport_size({"width": 320, "height": 700})
    term = "火星" * 140
    await q.fill(term)
    await q.press("Enter")
    assert await page.evaluate("window.__selected") == events
    await expect(q).to_have_value(term)
    assert await q.get_attribute("aria-activedescendant") is None
    await expect(page.locator("#list > *")).to_have_count(0)
    await expect(page.locator("#toast.show")).to_have_count(0)
    await expect(page.get_by_role("status")).to_have_count(1)
    await expect(page.locator("#live")).to_contain_text("No commands found")
    await expect(page.locator("#count")).to_have_text("0")
    assert await page.locator("#count").evaluate("e => getComputedStyle(e).opacity === '1'")
    empty = page.locator(".empty")
    await expect(empty).to_be_visible()
    assert await empty.evaluate("e => e.clientHeight === 229 && e.scrollHeight === e.clientHeight")
    assert len(await empty.locator("b").inner_text()) < 32
    await expect(empty.locator("span")).to_be_in_viewport(ratio=1)
    clear = page.get_by_role("button", name="Clear search")
    assert await clear.evaluate("e => e.offsetWidth >= 44 && e.offsetHeight >= 44")
    await q.press("Escape")
    await expect(q).to_have_value("")
    await expect(labels).to_have_text([commands[1], commands[0], *commands[2:]])
    await expect(empty).to_be_hidden()

    await q.fill("设置")
    await q.press("Enter")
    events.append(["q", "settings", 0, "Workspace settings", "Recent", "设置"])
    assert await page.evaluate("window.__selected") == events
    await page.reload()
    await expect(labels).to_have_text([commands[1], commands[0], commands[2], commands[3], commands[6], *commands[4:6]])
    await page.evaluate("sessionStorage.setItem('pal:recent','{}')")
    await page.reload()
    await expect(labels).to_have_text(commands)
    await expect(page.locator(".recent:visible")).to_have_count(0)


async def check_command_palette_touch(browser, origin):
    context = await browser.new_context(viewport={"width": 320, "height": 700}, is_mobile=True, has_touch=True)
    try:
        await context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
        page = await context.new_page()
        await page.goto(origin + "?asset=command-palette")
        frame = page.frame_locator("iframe[data-preview-frame=local][sandbox]")
        field = frame.get_by_role("combobox")
        await field.tap()
        await field.evaluate("""e => {
            window.__selected = [];
            e.addEventListener('palette:select', event => window.__selected.push(event.detail.item.id));
        }""")
        await field.fill("邀请")
        await frame.get_by_role("option").tap()
        await expect(field).to_be_focused()
        await page.keyboard.press("Escape")
        await expect(field).to_have_value("")
        await expect(frame.locator("#opt-0 .label")).to_have_text("Invite teammate")
        await page.keyboard.press("Control+n")
        await page.keyboard.press("Control+k")
        await expect(field).to_have_attribute("aria-activedescendant", "opt-1")
        await page.keyboard.press("Enter")
        assert await field.evaluate("() => window.__selected") == ["invite", "project"]
    finally:
        await context.close()


async def check_combobox_search(page):
    field = page.get_by_role("combobox")
    popup = page.locator("#popup")
    listbox = popup.locator("#list[role=listbox]")
    options = listbox.get_by_role("option")
    highlighted = listbox.locator("[role=option].active")
    selected = listbox.locator("[role=option][aria-selected=true]")
    clear = popup.get_by_role("button", name="清空输入")
    count = page.locator('#count[aria-live="polite"]')
    readout = page.locator("#readout")
    status = page.get_by_role("status")
    all_codes = "SHA PEK CAN SZX CTU HGH NKG WUH XIY CKG CSX TAO".split()

    async def expect_open(codes, active=0):
        await expect(field).to_be_focused()
        await expect(field).to_have_attribute("aria-expanded", "true")
        await expect(popup).to_be_visible()
        await expect(count).to_have_text(f"共 {len(codes)} 项")
        await expect(options).to_have_count(len(codes))
        if codes:
            await expect(listbox).to_be_visible()
            await expect(options.locator(".code")).to_have_text(codes)
        else:
            await expect(listbox).to_be_hidden()
            await expect(listbox.locator(":scope > *")).to_have_count(0)
            await expect(popup.locator(".empty")).to_contain_text("没有匹配的城市")
            await expect(clear).to_be_visible()
        if active is None:
            await expect(highlighted).to_have_count(0)
            assert await field.get_attribute("aria-activedescendant") is None, "Unexpected active reference without a highlight"
        else:
            await expect(field).to_have_attribute("aria-activedescendant", f"opt-{active}")
            await expect(highlighted).to_have_attribute("id", f"opt-{active}")
            await expect(highlighted.locator(".code")).to_have_text(codes[active])
            await expect(highlighted).to_be_in_viewport(ratio=1)
            await page.wait_for_function("""() => {
              const row = document.querySelector('#list .active'), list = document.querySelector('#list');
              const r = row.getBoundingClientRect(), bounds = list.getBoundingClientRect();
              return r.height >= 44 && r.top >= bounds.top && r.bottom <= bounds.bottom
                && row.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
            }""")

    async def expect_closed(text, *, focused=True):
        await expect(field).to_have_value(text)
        await expect(field).to_have_attribute("aria-expanded", "false")
        await expect(popup).to_be_hidden()
        assert await field.get_attribute("aria-activedescendant") is None, "Active reference left on closed combobox"
        if focused:
            await expect(field).to_be_focused()
        else:
            await expect(field).not_to_be_focused()

    async def expect_nanjing():
        await expect(readout).to_have_text("当前选择：南京（NKG）")
        await expect(status).to_have_text("已选择 南京")

    async def expect_cleared():
        await expect_closed("")
        await expect(readout).to_have_text("当前选择：未选择")
        await expect(status).to_be_visible()
        await expect(status).to_have_text("已清除选择")

    async def expect_placement(*, above):
        await page.wait_for_function("""above => {
          const field = document.querySelector('#field').getBoundingClientRect();
          const list = document.querySelector('#popup').getBoundingClientRect();
          return document.documentElement.scrollWidth <= innerWidth
            && list.left >= 0 && list.right <= innerWidth && list.top >= 0 && list.bottom <= innerHeight
            && (above ? list.bottom <= field.top : list.top >= field.bottom);
        }""", arg=above)

    # The shared audit context requests reduced motion for the entire interaction.
    assert await page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    await expect(field).to_have_attribute("aria-controls", "list")
    await field.focus()
    await expect_open(all_codes)
    await field.fill("南")
    await expect_open(["NKG"])
    await expect(options.locator(".name")).to_have_text("南京")
    await expect(options.locator(".name mark")).to_have_text("南")
    await page.keyboard.press("Enter")
    await expect_closed("南京")
    await expect(status).to_have_attribute("aria-live", "polite")
    await expect(status).to_be_visible()
    await expect_nanjing()

    await field.click()
    await expect_open(all_codes)
    await expect(selected.locator(".code")).to_have_text("NKG")
    await expect(selected.locator(".tick")).to_be_visible()
    await field.fill("xiy")
    await expect_open(["XIY"])
    await expect(options.locator("mark")).to_have_count(0)
    await page.keyboard.press("Escape")
    await expect_closed("南京")
    await expect_nanjing()
    await page.keyboard.press("Escape")
    await expect_cleared()

    # Shortening the viewport flips the open list and clips the last row unless it is repositioned.
    original_size = page.viewport_size
    await field.click()
    await page.keyboard.press("End")
    await expect_open(all_codes, active=11)
    await expect_placement(above=False)
    await page.set_viewport_size({"width": 1280, "height": 320})
    await expect_placement(above=True)
    await expect_open(all_codes, active=11)
    await page.keyboard.press("Enter")
    await expect_closed("青岛")
    await expect(readout).to_have_text("当前选择：青岛（TAO）")
    await page.set_viewport_size(original_size)
    await field.click()
    await expect_placement(above=False)
    await expect_open(all_codes)
    await expect(selected.locator(".code")).to_have_text("TAO")
    await expect(selected.locator(".tick")).to_be_visible()
    await expect(highlighted.locator(".tick")).to_be_hidden()
    await page.keyboard.press("Enter")
    await expect_closed("上海")
    await expect(readout).to_have_text("当前选择：上海（SHA）")
    await field.click()
    await listbox.evaluate("list => { list.scrollTop = list.scrollHeight; }")
    await expect_open(all_codes, active=None)
    await page.keyboard.press("Enter")
    await expect_open(all_codes, active=None)
    await expect(readout).to_have_text("当前选择：上海（SHA）")
    await page.keyboard.press("End")
    await expect_open(all_codes, active=11)
    await field.fill("c")
    await expect_open(["CAN", "CTU", "CKG", "CSX"])
    await expect(readout).to_have_text("当前选择：上海（SHA）")
    await page.keyboard.press("Enter")
    await expect_closed("广州")
    await expect(readout).to_have_text("当前选择：广州（CAN）")

    await field.fill("nkg")
    await expect_open(["NKG"])
    await options.click()
    await expect_closed("南京")
    await page.keyboard.press("ArrowUp")
    await expect_open(all_codes, active=len(all_codes) - 1)
    await page.keyboard.press("Home")
    await expect_open(all_codes)
    await page.keyboard.press("End")
    await expect_open(all_codes, active=len(all_codes) - 1)
    await field.fill("北京")
    await expect_open(["PEK"])
    await page.keyboard.press("Tab")
    await expect_closed("南京", focused=False)
    await field.fill("xiy")
    await page.get_by_role("heading").click()
    await expect_closed("南京", focused=False)

    await page.evaluate("document.querySelector('main').style.paddingTop='650px'")
    await field.focus()
    await expect_open(all_codes)
    await expect_placement(above=True)
    await field.fill("火星")
    await expect_open([], active=None)
    await page.keyboard.press("Enter")
    await expect_open([], active=None)
    await expect(field).to_have_value("火星")
    await expect_nanjing()
    await page.keyboard.press("Tab")
    await expect(clear).to_be_focused()
    await page.keyboard.press("Shift+Tab")
    await expect_open([], active=None)
    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect_open(all_codes, active=None)
    await expect(field).to_have_value("")
    await expect_nanjing()
    await page.keyboard.press("Enter")
    await expect_open(all_codes, active=None)
    await field.fill("火星")
    await page.keyboard.press("Tab")
    await page.keyboard.press("Escape")
    await expect_closed("南京")
    await field.fill("火星")
    await clear.click()
    await expect_open(all_codes, active=None)
    await expect(field).to_have_value("")
    await expect(selected.locator(".code")).to_have_text("NKG")
    await expect_nanjing()
    await page.keyboard.press("Enter")
    await expect_open(all_codes, active=None)
    await page.keyboard.press("Escape")
    await expect_closed("南京")
    await expect_nanjing()
    await page.keyboard.press("Escape")
    await expect_cleared()

    await page.evaluate("document.querySelector('main').style.removeProperty('padding-top')")
    await page.set_viewport_size({"width": 320, "height": 900})
    await field.click()
    await expect_open(all_codes)
    await expect_placement(above=False)
    await expect(selected).to_have_count(0)

    # 北京 matches an actual option, so an unguarded Enter would commit it.
    await field.evaluate("""input => {
      input.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}));
      input.value = '北京';
      input.dispatchEvent(new InputEvent('input', {
        bubbles: true, data: input.value, inputType: 'insertCompositionText', isComposing: true
      }));
      for (const ime of [{isComposing: true}, {keyCode: 229}]) {
        input.dispatchEvent(new KeyboardEvent('keydown', {
          bubbles: true, cancelable: true, key: 'Enter', ...ime
        }));
      }
    }""")
    await expect_open(all_codes)
    await expect(field).to_have_value("北京")
    await expect(readout).to_have_text("当前选择：未选择")
    await expect(status).to_have_text("已清除选择")
    await field.evaluate("""input => input.dispatchEvent(
      new CompositionEvent('compositionend', {bubbles: true, data: input.value})
    )""")
    await expect_open(["PEK"])
    await expect(readout).to_have_text("当前选择：未选择")
    await page.keyboard.press("Enter")
    await expect_closed("北京")
    await expect(readout).to_have_text("当前选择：北京（PEK）")
    await expect(status).to_have_text("已选择 北京")
    await page.keyboard.press("Escape")
    await expect_cleared()


async def check_combobox_touch(browser, origin):
    # A real sandboxed workbench frame can deliver a compatibility mousedown after touch.
    for width, height in [(390, 844), (320, 700)]:
        context = await browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
        try:
            await context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
            page = await context.new_page()
            await page.goto(origin + "?asset=combobox-search")
            frame = page.frame_locator("iframe[data-preview-frame=local][sandbox]")
            field = frame.get_by_role("combobox")
            readout = frame.locator("#readout")
            await field.tap()
            await field.evaluate("input => input.addEventListener('blur', () => input.dataset.blurred = 'yes')")
            await field.fill("南")
            await frame.get_by_role("option").tap()
            await expect(field).to_be_focused()
            await expect(field).to_have_value("南京")
            await expect(field).to_have_attribute("aria-expanded", "false")
            await expect(readout).to_have_text("当前选择：南京（NKG）")
            await field.fill("火星")
            await frame.get_by_role("button", name="清空输入").tap()
            await expect(field).to_be_focused()
            await expect(field).to_have_value("")
            await expect(field).to_have_attribute("aria-expanded", "true")
            assert await field.get_attribute("data-blurred") is None, "Unexpected blur during tap"
            await expect(frame.get_by_role("option")).to_have_count(12)
            await page.keyboard.press("Enter")
            await expect(readout).to_have_text("当前选择：南京（NKG）")
            await page.keyboard.press("End")
            await page.keyboard.press("Enter")
            await expect(readout).to_have_text("当前选择：青岛（TAO）")
            await field.tap()
            active = frame.locator("#list .active")
            await expect(active).to_be_in_viewport(ratio=1)
            await expect(active.locator(".code")).to_have_text("SHA")
            await expect(field).to_have_attribute("aria-activedescendant", "opt-0")
            await page.keyboard.press("Enter")
            await expect(readout).to_have_text("当前选择：上海（SHA）")
        finally:
            await context.close()


async def check_expandable_search_ime(page, field, results, live):
    # Start at the end of an existing match. Chromium exposes the draft in the
    # input, but only the IME can tell us whether to cancel or commit it.
    async def expect_draft():
        await expect(field).to_be_focused()
        await expect(field).to_have_value("按钮候选")
        await expect(results).to_have_text(["磁吸按钮"])
        await expect(live).to_have_text("找到 1 条与「按钮」相关的演示条目")
        await expect(page.locator("#searchToggle")).to_have_attribute("aria-expanded", "true")

    await field.press("End")
    cdp = await page.context.new_cdp_session(page)
    draft = {"text": "候选", "selectionStart": 2, "selectionEnd": 2}
    try:
        await cdp.send("Input.imeSetComposition", draft)
        await expect_draft()
        await page.keyboard.press("Escape")
        await expect_draft()
        await cdp.send("Input.imeSetComposition", {"text": "", "selectionStart": 0, "selectionEnd": 0})
        await expect(field).to_have_value("按钮")
        await expect(field).to_be_focused()
        await expect(results).to_have_text(["磁吸按钮"])
        await expect(live).to_have_text("找到 1 条与「按钮」相关的演示条目")

        await cdp.send("Input.imeSetComposition", draft)
        await page.keyboard.press("Enter")
        await expect_draft()
        await cdp.send("Input.insertText", {"text": "候选"})
        await expect(field).to_have_value("按钮候选")
        await expect(field).to_be_focused()
        await expect(results).to_have_count(0)
        await expect(live).to_have_text("找到 0 条与「按钮候选」相关的演示条目")
    finally:
        await cdp.detach()


async def check_expandable_search_reopen(page, field, form):
    # At the first frame a zero-width editing area can cause Chromium to
    # replace the entire query on commit. Hold the actual transition there.
    await field.press("Escape")
    await expect(form).to_have_css("width", "48px")
    await page.emulate_media(reduced_motion="no-preference")
    await form.evaluate("""form => {
      form.getBoundingClientRect();
      form.querySelector('#searchToggle').click();
      const width = form.getAnimations().find(a => a.transitionProperty === 'width');
      width.pause();
      width.currentTime = 0;
    }""")
    await expect(field).to_be_focused()
    await page.keyboard.insert_text("通知")
    await page.keyboard.press("End")
    cdp = await page.context.new_cdp_session(page)
    try:
        await cdp.send("Input.imeSetComposition", {"text": "临时", "selectionStart": 2, "selectionEnd": 2})
        await expect(field).to_have_value("通知临时")
        await expect(page.get_by_role("status")).to_have_text("找到 1 条与「通知」相关的演示条目")
        await cdp.send("Input.insertText", {"text": "堆叠"})
        await expect(field).to_have_value("通知堆叠")
        await expect(page.get_by_role("status")).to_have_text("找到 1 条与「通知堆叠」相关的演示条目")
        assert await form.evaluate("el => el.offsetWidth === 48 && el.scrollLeft === 0")
    finally:
        await form.evaluate("el => el.getAnimations().forEach(a => a.play())")
        await cdp.detach()
    await expect(form).to_have_css("width", "256px")
    await expect(field).to_be_focused()
    await expect(page.get_by_role("listitem")).to_have_text(["通知堆叠"])


async def check_search_suggest(page):
    field = page.get_by_role("combobox", name="搜索资产")
    popup = page.locator("#popup")
    listbox = page.locator("#suggestions[role=listbox]")
    options = listbox.get_by_role("option")
    selected = listbox.locator("[role=option][aria-selected=true]")
    heading = page.locator("#result h2")
    latency = page.locator("#latency")
    recent = ["拖拽", "表格 公式", "光标"]
    hot = ["热门词", "拖拽", "表格", "光标", "筛选", "时间轴", "撤销"]

    async def expect_groups(lines):
        await expect(field).to_be_focused()
        await expect(field).to_have_attribute("aria-expanded", "true")
        await expect(popup).to_be_visible()
        await expect(page.locator("#roState")).to_have_text("建议展开")
        # Check headings interleaved with options so a misplaced group boundary fails too.
        await expect(listbox.locator(".group-head span, [role=option] .main")).to_have_text(lines)

    async def expect_active(index):
        await expect(field).to_be_focused()
        await expect(field).to_have_attribute("aria-activedescendant", f"opt-{index}")
        await expect(options.nth(index)).to_have_attribute("id", f"opt-{index}")
        await expect(selected).to_have_attribute("id", f"opt-{index}")
        await expect(popup.locator(".active")).to_have_attribute("id", f"opt-{index}")

    async def expect_closed(text, *, focused=True):
        await expect(field).to_have_value(text)
        await expect(field).to_have_attribute("aria-expanded", "false")
        await expect(field).to_have_attribute("aria-activedescendant", "")
        await expect(popup).to_be_hidden()
        await expect(page.locator("#roState")).to_have_text("空闲")
        await expect(page.locator("#roCount")).to_have_text("0")
        if focused:
            await expect(field).to_be_focused()
        else:
            await expect(field).not_to_be_focused()

    async def expect_requests(sent, discarded):
        await expect(page.locator("#roSeq, #roStale")).to_have_text([str(sent), str(discarded)])

    assert await page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    await expect(field).to_have_attribute("aria-controls", "suggestions")
    await page.locator("#jitter").uncheck()
    await latency.fill("900")
    await page.locator("#limit").fill("3")
    await field.focus()
    await expect_groups(["最近搜索", *recent, *hot])
    await expect(field).to_have_attribute("aria-activedescendant", "")
    await expect(selected).to_have_count(0)
    for key, index in [("ArrowUp", 8), ("ArrowDown", 0), ("ArrowUp", 8), ("Home", 0), ("End", 8)]:
        await page.keyboard.press(key)
        await expect_active(index)

    # Escape before dispatch cancels the debounce without consuming a request number.
    await field.fill("表格 公式")
    await page.clock.run_for(60)
    await expect(page.locator("#roState")).to_have_text("请求中…")
    await field.press("Escape")
    await expect_closed("表格 公式")
    await page.clock.run_for(1100)
    await expect_closed("表格 公式")
    await expect_requests(0, 0)
    await field.press("ArrowDown")
    await expect_groups(["最近搜索", "表格 公式", "匹配结果", "表格公式"])
    await expect_active(0)
    await expect(options.locator("mark")).to_have_text(["表格", "公式", "表格公式"])

    # A dispatched response must be counted once, without replacing the close announcement.
    await field.fill("光标")
    await page.clock.run_for(120)
    await expect_requests(1, 0)
    await expect(page.locator("#roState")).to_have_text("请求中…")
    await field.press("Escape")
    await expect_closed("光标")
    await expect_requests(1, 0)
    await page.clock.run_for(950)
    await expect_closed("光标")
    await expect_requests(1, 1)
    await expect(page.locator("#live")).to_have_text("已关闭建议，输入保留")
    await expect(page.locator("#roLatency")).to_have_text("—")
    await field.fill("拖拽")
    await page.clock.run_for(120 + 900)
    await expect_groups(["最近搜索", "拖拽", "匹配结果", "看板拖拽", "周视图日程", "视频时间轴"])
    await expect_requests(2, 1)

    await field.fill("表格 格公")
    await page.clock.run_for(120)
    await expect_requests(3, 1)
    await page.locator("h1").click()
    await page.clock.run_for(120)
    await expect_closed("表格 格公", focused=False)
    await page.clock.run_for(900)
    await expect_closed("表格 格公", focused=False)
    await expect_requests(3, 2)
    await field.focus()
    await expect_groups(["匹配结果", "表格公式"])
    await expect(options.locator("mark")).to_have_text("表格公")
    await field.press("Tab")
    await expect(page.locator("#go")).to_be_focused()
    await expect(popup).to_be_visible()
    await page.keyboard.press("Shift+Tab")
    await expect(field).to_be_focused()
    await field.focus()
    await page.clock.run_for(120)
    await expect_groups(["匹配结果", "表格公式"])

    # Change only the next delay, without blurring the field or scheduling a third search.
    await field.fill("组件")
    await page.clock.run_for(120)
    await expect_requests(4, 2)
    await latency.evaluate("slider => { slider.value = '50'; }")

    async def search(text):
        await field.fill(text)
        await page.clock.run_for(120 + 50)

    await search("拖拽 键盘")
    await expect_requests(5, 2)
    await expect_groups(["匹配结果", "看板拖拽"])
    await expect(options.locator(".main mark")).to_have_text("拖拽")
    await expect(options.locator(".meta mark")).to_have_text("键盘")
    await field.press("ArrowDown")
    await page.clock.run_for(900)
    await expect_requests(5, 3)
    await expect_groups(["匹配结果", "看板拖拽"])
    await expect_active(0)
    await expect(page.locator("#roLatency")).to_have_text("50 ms")
    await field.press("Enter")
    await expect_closed("看板拖拽")
    await expect(heading).to_have_text("「看板拖拽」命中 1 条")

    await search("表格 公式")
    await options.nth(1).click()
    await expect_closed("表格公式")
    await expect(heading).to_have_text("「表格公式」命中 1 条")
    await page.mouse.move(0, 0)
    await search("组件")
    await expect_groups(["匹配结果", "看板拖拽", "表格公式", "虚拟滚动长列表"])
    await field.press("Enter")
    await expect_closed("组件")
    await expect(heading).to_have_text("「组件」命中 24 条，显示前 8 条")
    await expect(page.locator("#result li")).to_have_count(8)
    await search("火星邮局")
    await expect(options).to_have_count(0)
    await expect(field).to_have_attribute("aria-activedescendant", "")
    await expect(popup.locator(".empty")).to_contain_text("没有匹配「火星邮局」的资产")
    await popup.get_by_role("button", name="清空输入看热门词").click()
    await expect(field).to_have_value("")
    await expect_groups(["最近搜索", "组件", "表格公式", "看板拖拽", *recent, *hot])
    await page.mouse.move(0, 0)
    for text in ["火星邮局", "筛选", "时间轴", "筛选"]:
        await search(text)
        await field.press("Enter")
        await expect_closed(text)
    await search("")
    capped = ["最近搜索", "筛选", "时间轴", "火星邮局", "组件", "表格公式", "看板拖拽", "拖拽", "表格 公式", *hot]
    await expect_groups(capped)
    await expect(page.locator("#roRecent")).to_have_text("8")

    await page.set_viewport_size({"width": 320, "height": 900})
    await page.wait_for_function("""() => {
      const list = document.querySelector('#popup').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth && list.width > 0 && list.height > 0
        && list.left >= 0 && list.right <= innerWidth && list.top >= 0 && list.bottom <= innerHeight;
    }""")
    # Drive Chromium's composition lifecycle while the text is still uncommitted.
    seq = int(await page.locator("#roSeq").inner_text())
    cdp = await page.context.new_cdp_session(page)
    await cdp.send("Input.imeSetComposition", {"text": "光标", "selectionStart": 2, "selectionEnd": 2})
    await page.keyboard.press("Enter")
    await page.clock.run_for(200)
    await expect(field).to_have_value("光标")
    await expect_requests(seq, 3)
    await expect_groups(capped)
    await expect(heading).to_contain_text("「筛选」")
    await cdp.send("Input.insertText", {"text": "光标"})
    await cdp.detach()
    await page.clock.run_for(120 + 50)
    await expect_requests(seq + 1, 3)
    await expect_groups(["匹配结果", "代码编辑多光标", "协作文档光标", "弹簧光标跟随"])
    await field.press("Escape")
    await expect_closed("光标")
    await field.press("Escape")
    await expect_closed("")

    # The cancelled response arrives during the next debounce, before its seq changes.
    await field.fill("组件")
    await page.clock.run_for(120)
    await expect_requests(seq + 2, 3)
    await field.press("Escape")
    await expect_closed("组件")
    await field.fill("时间轴")
    await page.clock.run_for(50)
    await expect_requests(seq + 2, 4)
    await expect(popup).to_be_hidden()
    await expect(page.locator("#roState")).to_have_text("请求中…")
    await page.clock.run_for(120)
    await expect_requests(seq + 3, 4)
    await expect_groups(["最近搜索", "时间轴", "匹配结果", "视频时间轴"])

    # Regression: an active option from the previous query must be invalidated
    # before a fast Enter, even when the next suggestion response is slow.
    await latency.fill("900")
    await page.locator("#debounce").fill("400")
    await field.fill("光标")
    await page.clock.run_for(400 + 900)
    await expect_groups(["匹配结果", "代码编辑多光标", "协作文档光标", "弹簧光标跟随"])
    previous_heading = await heading.inner_text()
    previous_recent = await page.evaluate("state.recent")
    stale_option = await options.nth(2).element_handle()
    await field.fill("火星")
    await stale_option.dispatch_event("click")
    await expect(field).to_have_value("火星")
    await expect(heading).to_have_text(previous_heading)
    assert await page.evaluate("state.recent") == previous_recent
    await expect(page.locator("#requestStatus")).to_have_text("正在更新建议…")
    await field.fill("光标")
    await page.clock.run_for(400 + 900)
    await expect_groups(["匹配结果", "代码编辑多光标", "协作文档光标", "弹簧光标跟随"])
    await page.keyboard.press("End")
    await expect_active(2)
    await field.fill("火星")
    await expect(field).to_have_attribute("aria-activedescendant", "")
    await expect(selected).to_have_count(0)
    await expect(options).to_have_count(0)
    await field.press("Enter")
    await expect_closed("火星")
    await expect(heading).to_have_text("「火星」命中 0 条")
    assert await page.evaluate("state.recent") == ["火星", *previous_recent[:7]]
    await page.locator("h1").click()
    await field.focus()
    await expect_groups(["最近搜索", "火星", "火星邮局"])
    await page.keyboard.press("Home")
    await field.press("Delete")
    await expect(page.locator("#roRecent")).to_have_text("7")
    await expect(field).to_be_focused()
    await field.press("Tab")
    await expect(page.locator("#go")).to_be_focused()
    await page.keyboard.press("Tab")
    await expect(popup.get_by_role("button", name="清空最近搜索")).to_be_focused()
    await page.keyboard.press("Enter")
    await expect(page.locator("#roRecent")).to_have_text("0")
    await expect(field).to_be_focused()

    # Tab away while a request is in flight. Its response must not reopen suggestions.
    await field.fill("组件")
    await page.clock.run_for(400)
    await field.press("Tab")
    await page.clock.run_for(900)
    await expect_closed("组件", focused=False)
    await expect(page.locator("#go")).to_be_focused()
    await expect_requests(seq + 6, 5)

    # Check the text containers too. Root overflow clipping can hide a long query.
    await page.set_viewport_size({"width": 320, "height": 591})
    await page.keyboard.press("Shift+Tab")
    long_query = "W" * 100
    await field.fill(long_query)
    await page.clock.run_for(400 + 900)
    recovery = popup.get_by_role("button", name="清空输入看热门词")
    await expect(recovery).to_be_in_viewport(ratio=1)
    await expect(popup.locator(".empty")).to_contain_text(long_query)
    assert await popup.evaluate("el => [el, ...el.querySelectorAll('*')].every(n => n.scrollWidth <= n.clientWidth)")
    await field.press("Tab")
    await page.keyboard.press("Tab")
    message = popup.locator(".empty-message")
    await expect(message).to_be_focused()
    await expect(message).to_have_attribute("tabindex", "0")
    assert await message.evaluate("el => el.scrollHeight > el.clientHeight")
    await page.keyboard.press("Tab")
    await expect(recovery).to_be_focused()
    await page.keyboard.press("Tab")
    await page.clock.run_for(120)
    await expect(popup).to_be_hidden()
    await field.focus()
    await field.press("Enter")
    await expect(heading).to_contain_text(long_query)
    assert await heading.evaluate("el => [el, document.body, document.documentElement].every(n => n.scrollWidth <= n.clientWidth)")

    # Replacing rows under a stationary pointer must not choose a new result.
    await field.fill("组件")
    await page.clock.run_for(1300)
    await options.nth(1).hover()
    await expect_active(1)
    await field.fill("光标")
    await page.clock.run_for(1300)
    await expect(options).to_have_count(3)
    await expect(field).to_have_attribute("aria-activedescendant", "")
    await field.press("Enter")
    await expect_closed("光标")


async def audit(origin, paths, executable):
    async with async_playwright() as playwright:
        kwargs = {"executable_path": executable} if executable else {}
        browser = await playwright.chromium.launch(**kwargs)
        semaphore = asyncio.Semaphore(4)

        async def inspect(path):
            async with semaphore:
                context = await browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
                await context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
                page = await context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(repr(error)))
                result = {"id": path.parent.name, "errors": errors}
                try:
                    await prepare_clock(page, path.parent.name)
                    response = await page.goto(origin + path.relative_to(ROOT).as_posix(), wait_until="load", timeout=15000)
                    result["http"] = response.status if response else None
                    result.update(await page.evaluate("""() => ({
                      title: document.title,
                      visibleText: document.body.innerText.trim().length,
                      horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
                      controls: [...document.querySelectorAll('button,input,select,textarea,[role=button]')].filter(e=>e.getClientRects().length).length
                    })"""))
                    if path.parent.name == "accordion-lab":
                        await expect(page.locator(".acc-btn[aria-expanded=true]")).to_have_count(1)
                        target = page.locator(".acc-btn[aria-expanded=false]:not([aria-disabled=true])").first
                        target_id = await target.get_attribute("id")
                        await target.click()
                        await expect(page.locator("#" + target_id)).to_have_attribute("aria-expanded", "true")
                        await expect(page.locator(".acc-btn[aria-expanded=true]")).to_have_count(1)
                        await page.locator("#mode-multi").click()
                        await page.locator(".acc-btn[aria-expanded=false]:not([aria-disabled=true])").first.click()
                        await expect(page.locator(".acc-btn[aria-expanded=true]")).to_have_count(2)
                        await page.locator("#header-photo").focus()
                        await page.keyboard.press("ArrowDown")
                        await expect(page.locator("#header-refund")).to_be_focused()
                        await page.keyboard.press("ArrowUp")
                        await expect(page.locator("#header-photo")).to_be_focused()
                        await page.evaluate("window.__accordionNode=document.querySelector('#header-visit')")
                        for button_id in await page.locator(".acc-btn[aria-expanded=true]").evaluate_all("(buttons)=>buttons.map(button=>button.id)"):
                            await page.locator("#" + button_id).click()
                        await expect(page.locator(".acc-btn[aria-expanded=true]")).to_have_count(0)
                        await page.locator("#mode-single").click()
                        await expect(page.locator("#header-visit")).to_have_attribute("aria-expanded","true")
                        await expect(page.locator("#header-visit")).to_have_attribute("aria-disabled","true")
                        assert await page.evaluate("window.__accordionNode===document.querySelector('#header-visit')")
                        result["interaction"] = "single/multi/zero-open convergence/keyboard/stable DOM"
                    elif path.parent.name == "tabs-lab":
                        active = page.locator("[role=tab][aria-selected=true]")
                        await expect(active).to_have_attribute("id", "tab-overview")
                        await page.evaluate("window.__tabNode=document.querySelector('#tab-overview')")
                        await active.focus()
                        await page.keyboard.press("ArrowRight")
                        await expect(active).to_have_attribute("id", "tab-weather")
                        await expect(page.locator("#panel-weather")).to_be_visible()
                        await page.locator("#mode-manual").click()
                        await active.focus()
                        await page.keyboard.press("ArrowRight")
                        await expect(page.locator("#tab-astro")).to_be_focused()
                        await expect(active).to_have_attribute("id", "tab-weather")
                        await page.keyboard.press("Tab")
                        await page.keyboard.press("Shift+Tab")
                        await expect(page.locator("#tab-weather")).to_be_focused()
                        await page.keyboard.press("ArrowRight")
                        await expect(page.locator("#tab-astro")).to_be_focused()
                        await page.keyboard.press("ArrowRight")
                        await expect(page.locator("#tab-archive")).to_be_focused()
                        await page.keyboard.press("Enter")
                        await expect(active).to_have_attribute("id", "tab-archive")
                        await expect(page.locator("#panel-archive")).to_be_visible()
                        await expect(page.locator("[role=tabpanel]:visible")).to_have_count(1)
                        await expect(page.locator("[role=tab][tabindex='0']")).to_have_count(1)
                        await page.locator("#tab-maintenance").focus()
                        await page.keyboard.press("Enter")
                        await expect(active).to_have_attribute("id", "tab-archive")
                        assert await page.evaluate("window.__tabNode===document.querySelector('#tab-overview')")
                        result["interaction"] = "auto/manual/Tab reentry/disabled/roving tabindex/stable DOM"
                    elif path.parent.name == "combobox-search":
                        await check_combobox_search(page)
                        await check_combobox_touch(browser, origin)
                        result["interaction"] = (
                            "select/escape/tab/visible active-descendant/viewport flip/reopen/filter/aria-selected/"
                            "empty/keyboard clear/count/clear selection status/IME/320px/reduced motion/iframe touch"
                        )
                    elif path.parent.name == "search-suggest-lab":
                        await check_search_suggest(page)
                        result["interaction"] = (
                            "groups/limits/multi-keyword highlights/keyboard wrap/active-descendant/Enter/click/"
                            "recent/escape during debounce and in-flight/blur/reopen/out-of-order discard/"
                            "empty/clear/IME/320px/reduced motion/stale click/fast Enter/Tab/long query"
                        )
                    elif path.parent.name == "expandable-search":
                        form = page.locator("#searchForm")
                        toggle = page.locator("#searchToggle")
                        input_field = page.locator("#searchInput")
                        clear = form.get_by_role("button", name="清空搜索", exact=True)
                        visible_results = page.locator("#resultList > li:not(:last-child):not(.hide):not([hidden])")
                        live = page.locator("#live")

                        async def expect_target(button):
                            await expect(button).to_be_in_viewport(ratio=1)
                            assert await button.evaluate("""el => {
                              const {x,y,width:w,height:h} = el.getBoundingClientRect();
                              return w >= 44 && h >= 44 && [[w/2,h/2],[1,h/2],[w-1,h/2],[w/2,1],[w/2,h-1]]
                                .every(([a,b]) => el.contains(document.elementFromPoint(x+a,y+b)));
                            }"""), "Expected a reachable 44px search control"

                        await expect(toggle).to_have_attribute("aria-expanded", "false")
                        await expect(toggle).to_have_attribute("aria-label", "展开搜索框")
                        await expect_target(toggle)
                        await expect(input_field).not_to_be_visible()
                        await expect(visible_results).to_have_count(6)

                        await toggle.click()
                        await expect(toggle).to_have_attribute("aria-expanded", "true")
                        await expect(toggle).to_have_attribute("aria-label", "提交搜索")
                        await expect(input_field).to_be_focused()
                        await expect(form.get_by_role("searchbox", name="搜索演示条目")).to_be_focused()
                        await expect(input_field).to_have_attribute("type", "text")

                        await input_field.fill("按钮")
                        await expect(visible_results).to_have_count(1)
                        await expect(visible_results).to_have_text("磁吸按钮")
                        await expect(clear).to_be_visible()
                        await expect_target(clear)
                        await expect(live).to_have_text("找到 1 条与「按钮」相关的演示条目")

                        await check_expandable_search_ime(page, input_field, visible_results, live)
                        await input_field.fill("没有这个条目")
                        await expect(visible_results).to_have_count(0)
                        await expect(page.locator("#resultList > li").filter(has_text="没有匹配的演示条目")).to_be_visible()
                        await expect(live).to_have_text("找到 0 条与「没有这个条目」相关的演示条目")

                        await clear.click()
                        await expect(visible_results).to_have_count(6)
                        await expect(form).to_have_class("search open")
                        await expect(input_field).to_be_focused()
                        await expect(clear).not_to_be_visible()
                        await expect(live).to_have_text("已显示全部演示条目")

                        await input_field.fill("按钮")
                        await page.locator("h1").evaluate("(e)=>{e.tabIndex=-1;e.focus()}")
                        await expect(page.locator("h1")).to_be_focused()
                        await expect(form).to_have_class("search open")
                        await expect(input_field).to_have_value("按钮")
                        await expect(visible_results).to_have_count(1)

                        await input_field.fill("")
                        await input_field.focus()
                        await input_field.press("Shift+Tab")
                        await expect(toggle).to_be_focused()
                        await expect(form).to_have_class("search open")
                        await toggle.press("Tab")
                        await expect(input_field).to_be_focused()
                        await expect(form).to_have_class("search open")
                        await page.locator("h1").focus()
                        await expect(form).to_have_class("search")
                        await expect(toggle).to_have_attribute("aria-expanded", "false")
                        await expect(toggle).to_have_attribute("aria-label", "展开搜索框")

                        await toggle.press("Enter")
                        await expect(input_field).to_be_focused()
                        await input_field.fill("   ")
                        await expect(visible_results).to_have_count(6)
                        await expect(clear).to_be_hidden()
                        await page.locator("h1").focus()
                        await expect(form).to_have_class("search")
                        await expect(input_field).to_have_value("")

                        await toggle.click()
                        await expect(input_field).to_be_focused()
                        await input_field.fill("按钮")
                        await input_field.press("Escape")
                        await expect(input_field).to_have_value("")
                        await expect(visible_results).to_have_count(6)
                        await expect(form).to_have_class("search")
                        await expect(toggle).to_have_attribute("aria-expanded", "false")
                        await expect(toggle).to_have_attribute("aria-label", "展开搜索框")
                        await expect(toggle).to_be_focused()
                        await expect(live).to_have_text("已显示全部演示条目")

                        url = page.url
                        await page.keyboard.press("Enter")
                        await page.keyboard.press("Escape")
                        await expect(toggle).to_be_focused()
                        await page.keyboard.press("Enter")
                        await expect(input_field).to_be_focused()
                        await input_field.fill("按钮")
                        await toggle.click()
                        await expect(visible_results).to_have_count(1)
                        await expect(toggle).to_be_focused()
                        assert page.url == url
                        await input_field.focus()
                        await input_field.fill("不存在")
                        await input_field.press("Enter")
                        await expect(visible_results).to_have_count(0)
                        await expect(input_field).to_be_focused()
                        assert page.url == url

                        await page.set_viewport_size({"width": 320, "height": 900})
                        await input_field.fill("按钮")
                        await page.wait_for_function("""() => {
                          const form=document.querySelector('#searchForm').getBoundingClientRect();
                          const duration=getComputedStyle(document.querySelector('#searchForm')).transitionDuration
                            .split(',').map(value=>value.trim()).map(value=>value.endsWith('ms')?Number.parseFloat(value):Number.parseFloat(value)*1000);
                          return document.documentElement.scrollWidth<=innerWidth+1
                            && form.left>=0 && form.right<=innerWidth+1
                            && duration.length>0 && Math.max(...duration)<=1;
                        }""")
                        geometry = await page.evaluate("""() => {
                          const form=document.querySelector('#searchForm').getBoundingClientRect();
                          return {
                            overflow: Math.max(0, document.documentElement.scrollWidth-innerWidth),
                            formInside: form.left>=0 && form.right<=innerWidth,
                            clearVisible: getComputedStyle(document.querySelector('#searchClear')).display !== 'none'
                          };
                        }""")
                        assert geometry["overflow"] <= 1 and geometry["formInside"] and geometry["clearVisible"], geometry
                        await expect_target(toggle)
                        await expect_target(clear)
                        await check_expandable_search_reopen(page, input_field, form)
                        result["interaction"] = "expand/filter/IME cancel+commit/empty/clear/blur/whitespace/escape/quick reopen/first-frame IME/submit/44px/narrow/reduced motion"
                    elif path.parent.name == "modal-dialog-lab":
                        await page.locator("#triggerDelete").click()
                        await expect(page.locator("#confirmCancel")).to_be_focused()
                        await page.keyboard.press("Escape")
                        await expect(page.locator("#triggerDelete")).to_be_focused()
                        await page.locator("#triggerEdit").click()
                        await expect(page.locator("#nameInput")).to_be_focused()
                        await page.locator("#openNested").click()
                        await expect(page.locator("#nestedKeep")).to_be_focused()
                        assert await page.locator("#backdrop-formDialog").evaluate("(e)=>e.inert")
                        await page.keyboard.press("Escape")
                        await expect(page.locator("#openNested")).to_be_focused()
                        assert not await page.locator("#backdrop-formDialog").evaluate("(e)=>e.inert")
                        await page.keyboard.press("Escape")
                        await expect(page.locator("#triggerEdit")).to_be_focused()
                        assert not await page.locator("#pageWrap").evaluate("(e)=>e.inert")
                        result["interaction"] = "initial focus/nested inert/escape/return focus"
                    elif path.parent.name == "tooltip-lab":
                        trigger = page.locator("#trigger-refresh")
                        tip = page.locator("#tip-refresh")
                        await trigger.hover()
                        await expect(tip).to_be_visible()
                        await tip.hover()
                        await page.wait_for_timeout(220)
                        await expect(tip).to_be_visible()
                        await page.keyboard.press("Escape")
                        await expect(tip).not_to_be_visible()
                        await page.mouse.move(1,1)
                        await trigger.focus()
                        await expect(tip).to_be_visible()
                        await trigger.hover()
                        await page.keyboard.press("Escape")
                        await page.mouse.move(1,1)
                        await trigger.hover()
                        await page.wait_for_timeout(400)
                        await expect(tip).not_to_be_visible()
                        await page.locator("#trigger-export").focus()
                        await expect(page.locator("#tip-export")).to_be_visible()
                        result["interaction"] = "hover delay/reduced motion/hoverable/Escape/focus"
                    elif path.parent.name == "switch-group-lab":
                        power=page.locator('[data-id=mainPower]')
                        heater=page.locator('[data-id=heater]')
                        report=page.locator('[data-id=autoReport]')
                        await page.evaluate("window.__switchNode=document.querySelector('[data-id=mainPower]')")
                        await power.focus()
                        await power.press("Space")
                        await expect(power).to_have_attribute("aria-checked","false")
                        await expect(heater).to_have_attribute("aria-disabled","true")
                        await expect(heater).to_have_attribute("aria-checked","true")
                        await power.press("Space")
                        await expect(power).to_have_attribute("aria-checked","true")
                        await expect(heater).not_to_have_attribute("aria-disabled","true")
                        await expect(heater).to_have_attribute("aria-checked","true")
                        await report.click()
                        await expect(report).to_have_attribute("aria-checked","false")
                        await expect(report).to_have_class("sw pending")
                        await report.click()
                        await expect(report).to_have_class("sw")
                        await report.click()
                        await expect(report).to_have_attribute("aria-checked","true",timeout=6500)
                        assert await page.evaluate("window.__switchNode===document.querySelector('[data-id=mainPower]')")
                        await page.locator(".diagnostics summary").click()
                        await page.locator("#manual-clock").click()
                        await page.locator("#delay-2000").click()
                        await report.click()
                        for _ in range(4):
                            await page.locator("#advance-button").click()
                        await expect(report).to_have_attribute("aria-checked","false")
                        await page.locator("#reset-button").click()
                        await expect(page.locator("#manual-clock")).to_have_attribute("aria-pressed","false")
                        await expect(page.locator("#delay-3000")).to_have_attribute("aria-pressed","true")
                        result["interaction"]="dependency preservation/keyboard/pending cancellation/reduced motion/manual/reset/stable DOM"
                    elif path.parent.name == "password-input-lab":
                        field=page.locator("#pw-input")
                        toggle=page.locator("#visibility-toggle")
                        confirm=page.locator("#confirm-button")
                        await expect(field).to_have_attribute("aria-invalid","false")
                        await field.fill("weak")
                        await expect(field).to_have_attribute("aria-invalid","true")
                        await expect(confirm).to_be_disabled()
                        await page.locator("#example-compliant").click()
                        await expect(confirm).to_be_enabled()
                        await expect(field).to_have_attribute("aria-invalid","false")
                        await field.evaluate("(e)=>e.setSelectionRange(2,5)")
                        await toggle.click()
                        await expect(field).to_have_attribute("type","text")
                        await expect(field).to_be_focused()
                        await page.wait_for_function("()=>{const e=document.querySelector('#pw-input');return e.selectionStart===2&&e.selectionEnd===5}")
                        await toggle.click()
                        await expect(field).to_have_attribute("type","password")
                        await confirm.click()
                        await expect(page.locator("#stat-confirms")).to_have_text("1")
                        await page.locator("#example-passphrase").click()
                        await expect(confirm).to_be_disabled()
                        await page.locator("#clear-button").click()
                        await expect(field).to_have_value("")
                        await expect(field).to_have_attribute("aria-invalid","false")
                        result["interaction"]="neutral/invalid/valid/selection visibility/confirmation/clear"
                    elif path.parent.name == "action-swap-button":
                        button=page.locator("#swapBtn")
                        width=(await button.bounding_box())["width"]
                        await button.focus()
                        await button.press("Space")
                        await expect(button).to_have_attribute("aria-pressed","true")
                        await expect(page.locator("#listCount")).to_have_text("4")
                        await button.press("Enter")
                        await expect(button).to_have_attribute("aria-pressed","false")
                        await expect(page.locator("#listCount")).to_have_text("3")
                        await button.evaluate("(e)=>{for(let i=0;i<11;i++)e.click()}")
                        await expect(button).to_have_attribute("aria-pressed","true")
                        await expect(page.locator("#listCount")).to_have_text("4")
                        assert abs((await button.bounding_box())["width"]-width)<1
                        assert await button.get_attribute("aria-label")=="添加到清单"
                        result["interaction"]="keyboard/rapid toggles/count/constant width/name"
                    elif path.parent.name == "toast-lab":
                        for _ in range(4):
                            await page.locator('[data-push=info]').click()
                        active = page.locator(".toast:not(.exiting)")
                        await expect(active).to_have_count(3)
                        await page.evaluate("window.__toastNode=document.querySelector('[data-id=t1]')")
                        close=page.locator('[data-close=t1]')
                        await close.focus()
                        await page.locator('[data-id=t1]').hover()
                        await page.mouse.move(1,1)
                        await expect(page.locator('[data-id=t1]')).to_have_class("toast info paused")
                        await page.evaluate("pushToast('error')")
                        assert await page.evaluate("window.__toastNode===document.querySelector('[data-id=t1]')")
                        await expect(close).to_be_focused()
                        await close.press("Escape")
                        await expect(page.locator("#stage-title")).to_be_focused()
                        await expect(active).to_have_count(3)
                        await expect(page.locator('[data-id=t4]')).to_be_visible()
                        await page.locator(".diagnostics summary").click()
                        await page.locator("#clock-toggle").click()
                        await page.locator("#reset-all").click()
                        await page.locator('[data-push=success]').click()
                        for _ in range(4):
                            await page.locator("#advance").click()
                        await expect(active).to_have_count(0)
                        result["interaction"]="queue promotion/stable DOM/focus and hover pause/Escape/manual expiry"
                    elif path.parent.name == "slider-lab":
                        thumb=page.locator("#thumb-temp")
                        track=page.locator("#track-temp")
                        await thumb.focus()
                        await thumb.press("Home")
                        await expect(thumb).to_have_attribute("aria-valuenow","-10")
                        await thumb.press("End")
                        await expect(thumb).to_have_attribute("aria-valuenow","40")
                        await thumb.press("ArrowLeft")
                        await expect(thumb).to_have_attribute("aria-valuenow","39.5")
                        rect=await thumb.bounding_box()
                        await page.mouse.move(rect["x"]+3,rect["y"]+rect["height"]/2)
                        await page.mouse.down()
                        await expect(thumb).to_have_attribute("aria-valuenow","39.5")
                        box=await track.bounding_box()
                        await page.mouse.move(box["x"]-40,box["y"]+20)
                        await page.mouse.up()
                        await expect(thumb).to_have_attribute("aria-valuenow","-10")
                        await expect(track).not_to_have_class("track-wrap dragging")
                        await page.locator('[data-snap=free]').click()
                        await page.mouse.click(box["x"]+box["width"]*.317,box["y"]+20)
                        await page.locator('[data-snap=snap]').click()
                        assert (float(await thumb.get_attribute("aria-valuenow"))+10)*2 % 1 == 0
                        result["interaction"]="keyboard bounds/thumb no jump/pointer capture/snap realignment"
                    elif path.parent.name == "calendar-picker":
                        day=page.locator('.day[tabindex="0"]')
                        await expect(day).to_have_count(1)
                        await day.focus()
                        await page.keyboard.press("Enter")
                        await expect(page.locator('.day[aria-selected=true]')).to_have_count(1)
                        await expect(day).to_be_focused()
                        await page.keyboard.press("PageDown")
                        await expect(day).to_be_focused()
                        await page.keyboard.press("Home")
                        await expect(day).to_have_attribute("aria-current","date")
                        await expect(page.locator("#prev")).to_be_disabled()
                        result["interaction"]="selection/month keyboard/focus/today bound"
                    elif path.parent.name == "date-range-picker":
                        day=page.locator('.day[tabindex="0"]')
                        await expect(day).to_have_count(1)
                        await day.focus()
                        await page.keyboard.press("Enter")
                        await expect(page.locator("#readout")).to_contain_text("开始")
                        await page.keyboard.press("ArrowRight")
                        await expect(day).to_be_focused()
                        await day.hover()
                        await expect(day).to_be_focused()
                        await page.keyboard.press("Enter")
                        await expect(page.locator("#readout")).to_contain_text("2 天")
                        await page.locator('[data-preset=next7]').click()
                        await expect(page.locator("#readout")).to_contain_text("7 天")
                        next=page.locator('.navbtn:not(.ghost)[aria-label="下个月"]')
                        await next.click()
                        await expect(next).to_be_focused()
                        await expect(day).to_have_count(1)
                        assert await day.is_enabled()
                        result["interaction"]="range/hover preview/keyboard/preset/month focus/unique tab stop"
                    elif path.parent.name == "data-table-sortable":
                        await page.get_by_role("button",name="按价格（元）排序").click()
                        await expect(page.locator("th[aria-sort]")).to_have_count(1)
                        await expect(page.locator("#body tr").first.locator("td").nth(2)).to_contain_text("79")
                        await page.get_by_role("button",name="按价格（元）排序").click()
                        await expect(page.locator("#body tr").first.locator("td").nth(2)).to_contain_text("1,899")
                        await page.locator("#q").fill("家具")
                        await expect(page.locator("#body tr")).to_have_count(2)
                        pick=page.locator(".row-pick").first
                        await pick.focus()
                        await pick.press("Space")
                        await expect(pick).to_have_attribute("aria-pressed","true")
                        await page.locator("#q").fill("不存在")
                        await expect(page.locator(".empty")).to_be_visible()
                        await expect(page.locator("#next")).to_be_disabled()
                        result["interaction"]="sort/filter/empty/keyboard row selection/primary aria-sort"
                    elif path.parent.name == "sortable-table-lab":
                        temp=page.locator('[data-sort=temp]')
                        await temp.click()
                        await expect(page.locator("th[aria-sort]")).to_have_attribute("aria-sort","ascending")
                        await expect(page.locator("#tbody tr").first).to_contain_text("雨量筒 E")
                        await temp.click()
                        await expect(page.locator("th[aria-sort]")).to_have_attribute("aria-sort","descending")
                        await temp.click()
                        await expect(page.locator("th[aria-sort]")).to_have_count(0)
                        await expect(page.locator("#tbody tr").first).to_contain_text("巡天相机 A")
                        await page.locator('[data-mode=multi]').click()
                        await page.locator('[data-sort=site]').click()
                        await temp.click()
                        await expect(page.locator("th[aria-sort]")).to_have_count(1)
                        await expect(page.locator(".rank")).to_have_count(2)
                        await page.locator('[data-mode=single]').click()
                        await expect(page.locator(".rank")).to_have_count(0)
                        result["interaction"]="three-state/multi-sort/primary semantics"
                    elif path.parent.name == "virtual-scroll-lab":
                        viewport=page.locator("#viewport")
                        await page.locator("#bottomBtn").click()
                        await expect(viewport).to_have_attribute("aria-activedescendant","row-log-10000")
                        before=await page.evaluate("()=>({id:items[getVirtualRange().visibleStart].id,offset:viewport.scrollTop%PARAMS.rowHeight})")
                        await page.locator("#prependBtn").click()
                        after=await page.evaluate("()=>({id:items[getVirtualRange().visibleStart].id,offset:viewport.scrollTop%PARAMS.rowHeight})")
                        assert before==after,(before,after)
                        await expect(viewport).to_have_attribute("aria-activedescendant","row-log-10000")
                        assert await page.locator("#window .row").count()<50
                        await page.locator("#jumpInput").fill("5000")
                        await page.locator("#jumpBtn").click()
                        await expect(viewport).to_have_attribute("aria-activedescendant","row-log-4950")
                        await viewport.focus()
                        await viewport.press("ArrowDown")
                        await expect(viewport).to_have_attribute("aria-activedescendant","row-log-4951")
                        await page.locator("#jumpInput").fill("1.2")
                        await page.locator("#jumpBtn").click()
                        await expect(page.locator("#jumpInput")).to_have_attribute("aria-invalid","true")
                        result["interaction"]="bottom anchor identity/offset/bounded DOM/jump/keyboard/invalid input"
                    elif path.parent.name == "treegrid-lab":
                        cell=page.locator('[data-row="dev-n-scope1"][data-col="0"]')
                        await cell.focus()
                        await expect(cell).to_have_attribute("tabindex","0")
                        await cell.press("ArrowRight")
                        await expect(page.locator('[data-row="dev-n-scope1"][data-col="1"]')).to_be_focused()
                        await page.locator("#collapse-all").click()
                        await expect(page.locator('[data-row="site-north"][data-col="1"]')).to_be_focused()
                        await expect(page.locator('[data-col][tabindex="0"]')).to_have_count(1)
                        await page.locator('[data-row="site-north"][data-col="0"] .chev').click()
                        await expect(page.locator('[data-row="site-north"][data-col="0"]')).to_be_focused()
                        await expect(page.locator('[data-row="north-optics"][data-col="0"]')).to_be_visible()
                        result["interaction"]="native focus/column navigation/collapse ancestor fallback/chevron"
                    elif path.parent.name == "sortable-drag-list":
                        grip=page.locator(".sort-item").first.locator(".grip")
                        original=await page.locator(".sort-item").evaluate_all("(els)=>els.map(e=>e.dataset.name)")
                        first=await grip.bounding_box()
                        last=await page.locator(".sort-item").last.bounding_box()
                        await page.mouse.move(first["x"]+first["width"]/2,first["y"]+first["height"]/2)
                        await page.mouse.down()
                        await page.mouse.move(first["x"]+first["width"]/2,last["y"]+last["height"]/2+5,steps=6)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        assert await page.locator(".sort-item").evaluate_all("(els)=>els.map(e=>e.dataset.name)")==original
                        await grip.focus()
                        await grip.press("ArrowDown")
                        assert await page.locator(".sort-item").evaluate_all("(els)=>els.map(e=>e.dataset.name)")==[original[1],original[0],*original[2:]]
                        await expect(page.locator('[data-name="封面图"] .grip')).to_be_focused()
                        first=await page.locator(".sort-item").first.locator(".grip").bounding_box()
                        last=await page.locator(".sort-item").last.bounding_box()
                        await page.mouse.move(first["x"]+first["width"]/2,first["y"]+first["height"]/2)
                        await page.mouse.down()
                        await page.mouse.move(first["x"]+first["width"]/2,last["y"]+last["height"]/2+5,steps=6)
                        await page.mouse.up()
                        await expect(page.locator(".sort-item").last).to_have_attribute("data-name",original[1])
                        await expect(page.locator(".sort-item").last.locator(".mv button").last).to_be_disabled()
                        result["interaction"]="drag cancel/commit/keyboard/focus/boundary"
                    elif path.parent.name == "multi-step-form-lab":
                        await page.locator("#nextBtn").click()
                        await expect(page.locator("#f-name")).to_be_focused()
                        await page.locator("#f-name").fill("演示用户")
                        await page.locator("#f-email").fill("demo@example.com")
                        await page.locator("#nextBtn").click()
                        await expect(page.locator("#h-step-1")).to_be_focused()
                        await page.locator("#nextBtn").click()
                        await expect(page.locator('input[name=plan]').first).to_have_attribute("aria-invalid","true")
                        await page.locator('input[name=plan]').first.check()
                        await page.locator('input[name=interests]').first.check()
                        await page.reload()
                        await expect(page.locator("#draftBanner")).to_be_visible()
                        assert await page.locator("#wizard").evaluate("(e)=>e.inert")
                        await page.locator("#restoreBtn").click()
                        await expect(page.locator('input[name=plan]').first).to_be_checked()
                        await page.locator("#nextBtn").click()
                        await page.locator("#f-agree").check()
                        await page.locator("#nextBtn").click()
                        await expect(page.locator("#success")).to_be_visible()
                        await page.wait_for_timeout(750)
                        assert await page.evaluate("localStorage.getItem('ui-vault-multi-step-form-draft-v1')") is None
                        await page.locator("#restartBtn").click()
                        await page.locator("#f-name").fill("临时演示")
                        await page.locator("#clearBtn").click()
                        await page.wait_for_timeout(750)
                        assert await page.evaluate("localStorage.getItem('ui-vault-multi-step-form-draft-v1')") is None
                        result["interaction"]="validation/reload draft/restore/submit/reset timer isolation"
                    elif path.parent.name == "command-palette":
                        await check_command_palette(page)
                        await check_command_palette_touch(browser, origin)
                        result["interaction"] = (
                            "subsequence/Chinese alias/pointer/sandbox tap/focus shortcut/selection detail/repeat suppression/"
                            "recent ordering/empty recovery/long query/storage validation"
                        )
                    elif path.parent.name == "drop-upload-lab":
                        await page.locator("#demo-btn").click()
                        await expect(page.locator(".item.is-uploading")).to_have_count(2)
                        await page.locator("#pause-all").click()
                        await page.locator("#demo-btn").click()
                        await expect(page.locator(".item.is-uploading")).to_have_count(0)
                        await page.locator("#panel-title").click()
                        await page.locator("#concurrency").fill("1")
                        await expect(page.locator(".item.is-uploading")).to_have_count(0)
                        await page.locator("#resume-all").click()
                        await expect(page.locator(".item.is-uploading")).to_have_count(1)
                        await page.evaluate("window.__uploadRow=document.querySelector('.item.is-uploading')")
                        pause=page.locator(".item.is-uploading [data-focus-key^=pause-]")
                        await pause.focus()
                        await page.clock.run_for(240)
                        assert await page.evaluate("""() =>
                            window.__uploadRow === document.querySelector('.item.is-uploading') &&
                            items[0].uploaded > 0 && items[0].uploaded < items[0].size
                        """), "progress should advance in the original upload row"
                        await expect(pause).to_be_focused()
                        await pause.click()
                        await expect(page.locator(".item.is-paused")).to_have_count(1)
                        await page.locator(".item.is-paused [data-focus-key^=cancel-]").click()
                        await expect(page.locator(".item.is-cancelled")).to_have_count(1)
                        await page.evaluate("""()=>{enqueueFiles([{name:'empty.txt',size:0},{name:'empty.txt',size:0}],'test')}""")
                        await expect(page.locator(".item.is-rejected")).to_have_count(5)
                        await page.clock.run_for(12_000)
                        assert await page.evaluate("items.some(it=>it.status==='error')"), "missing simulated failure"
                        await page.locator(".item.is-error [data-focus-key^=retry-]").first.click()
                        await page.clock.run_for(12_000)
                        assert await page.evaluate(
                            "items.some(it=>it.willFail===false&&it.attempts===2&&it.status==='done')"
                        ), "retry should resume and finish on the second attempt"
                        result["interaction"]="global pause/new enqueue/cap/stable progress/focus/cancel/zero-byte duplicate/retry"
                    elif path.parent.name == "notification-center-lab":
                        row=page.locator('[data-id=n1]')
                        check=row.locator("input")
                        await check.focus()
                        await check.press("Space")
                        await expect(check).to_be_checked()
                        await expect(check).to_be_focused()
                        await page.locator("#simulateBtn").click()
                        incoming=await page.evaluate("items[0].id")
                        await page.locator("#batchDeleteBtn").click()
                        await expect(row).to_have_count(0)
                        await page.locator("#simulateBtn").click()
                        newer=await page.evaluate("items[0].id")
                        await page.locator("#undoBtn").click()
                        assert await page.evaluate("items.slice(0,3).map(i=>i.id)")==[newer,incoming,"n1"]
                        await page.locator("#selectVisible").check()
                        await page.locator(".group-toggle").first.click()
                        assert await page.evaluate("Array.from(selected).every(id=>document.querySelector('[data-id='+CSS.escape(id)+']'))")
                        await page.locator('[data-status=unread]').click()
                        assert await page.evaluate("Array.from(selected).every(id=>!items.find(i=>i.id===id).read)")
                        await page.locator("#resetBtn").click()
                        await expect(page.locator("#cntAll")).to_have_text("12")
                        await expect(page.locator("#cntUnread")).to_have_text("6")
                        result["interaction"]="checkbox focus/arrival/delete undo stable order/visible selection/reset counts"
                    elif path.parent.name == "undo-history-lab":
                        await page.locator("#addBtn").click()
                        original=await page.evaluate("currentId")
                        await page.locator("#undoBtn").click()
                        await page.locator("#colorBtn").click()
                        branch=await page.evaluate("currentId")
                        assert branch!=original
                        await page.locator('[data-node-id="'+str(original)+'"]').click()
                        assert await page.evaluate("currentId")==original
                        await expect(page.locator('[data-node-id="'+str(original)+'"]')).to_be_focused()
                        await page.locator("#mergeToggle").uncheck()
                        await page.locator("#historyLimit").fill("8")
                        await page.evaluate("()=>{for(let i=0;i<18;i++)recolorSelected()}")
                        assert await page.evaluate("""()=>nodes.size<=8&&[...preferredChild].every(([parent,child])=>nodes.has(parent)&&nodes.has(child)&&nodes.get(parent).children.includes(child))&&[...nodes.values()].filter(n=>n.parentId===null).length===1""")
                        await page.locator("#undoBtn").click()
                        await page.locator("#redoBtn").click()
                        shape=page.locator(".shape.selected")
                        box=await shape.bounding_box()
                        before=await page.evaluate("JSON.stringify({shapes,currentId})")
                        await page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
                        await page.mouse.down()
                        await page.mouse.move(box["x"]+box["width"]/2+30,box["y"]+box["height"]/2+20,steps=4)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        assert before==await page.evaluate("JSON.stringify({shapes,currentId})")
                        result["interaction"]="branch restore/history cap/valid redo edges/drag cancel/focus"
                    elif path.parent.name == "inline-edit-lab":
                        await page.locator("#view-name").click()
                        await page.locator("#input-name").fill("新项目")
                        await page.locator("#view-owner").click()
                        await expect(page.locator("#input-owner")).to_be_focused()
                        await expect(page.locator("#view-name")).to_have_text("新项目")
                        await page.locator("#input-owner").fill("invalid")
                        await page.locator("#input-owner").press("Enter")
                        await expect(page.locator("#input-owner")).to_have_attribute("aria-invalid","true")
                        await page.locator("#input-owner").press("Escape")
                        await expect(page.locator("#view-owner")).to_have_text("lin.wei@example.com")
                        await page.locator("#undo-btn").click()
                        await expect(page.locator("#view-name")).to_have_text("星桥数据平台")
                        await page.locator("#panel-title").click()
                        await page.locator("#strict").uncheck()
                        await page.locator("#view-budget").click()
                        await page.locator("#input-budget").fill("abc")
                        await page.locator("#input-budget").press("Enter")
                        await expect(page.locator("#input-budget")).to_have_attribute("aria-invalid","true")
                        await page.locator("#input-budget").press("Escape")
                        await page.locator("#view-name").click()
                        await page.locator("#input-name").fill("输入法测试")
                        await page.locator("#input-name").evaluate("(e)=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))")
                        await expect(page.locator("#input-name")).to_be_visible()
                        await page.locator("#input-name").press("Escape")
                        result["interaction"]="async field switch/invalid/cancel/undo/type constraints/IME"
                    elif path.parent.name == "frozen-panes-lab":
                        viewport=page.locator("#viewport")
                        await expect(page.locator("#mode-scroll")).to_have_attribute("aria-pressed","true")
                        await page.locator("#fz-2").click()
                        await viewport.evaluate("(e)=>{e.scrollLeft=180;e.scrollTop=120}")
                        await page.wait_for_function("()=>state.left===viewport.scrollLeft&&state.top===viewport.scrollTop&&state.top>0")
                        geometry=await page.evaluate("""()=>{const v=viewport.getBoundingClientRect(),a=table.querySelector('thead th:nth-child(1)').getBoundingClientRect(),b=table.querySelector('thead th:nth-child(2)').getBoundingClientRect(),c=table.querySelector('tbody td').getBoundingClientRect();return [a.x-v.x-viewport.clientLeft,b.x-a.right,a.y-v.y-viewport.clientTop,c.x-a.x]}""")
                        assert all(abs(x)<1.5 for x in geometry),geometry
                        await viewport.focus()
                        await viewport.press("End")
                        assert await page.evaluate("state.left===viewport.scrollWidth-viewport.clientWidth&&state.top===viewport.scrollHeight-viewport.clientHeight")
                        await expect(page.locator("#shadow-right")).not_to_have_class("shadow shadow-right on")
                        await page.set_viewport_size({"width":980,"height":850})
                        await page.wait_for_function("()=>VIEW_W===viewport.clientWidth")
                        await viewport.press("End")
                        assert await page.evaluate("state.left===viewport.scrollWidth-viewport.clientWidth")
                        await page.locator(".side summary").click()
                        await page.locator("#mode-manual").click()
                        await viewport.evaluate("(e)=>e.scrollLeft=0")
                        await page.wait_for_function("()=>viewport.scrollLeft===state.left")
                        result["interaction"]="sticky intersection/actual max scroll/resize/manual/reduced motion"
                    elif path.parent.name == "kanban-drag-lab":
                        card=page.locator('[data-card-id=c1]')
                        original=await page.evaluate("JSON.stringify(columns)")
                        await card.focus()
                        await card.press("Space")
                        await card.press("ArrowRight")
                        await card.press("Enter")
                        await expect(page.locator('[data-card-id=c1]')).to_have_attribute("data-col-id","doing")
                        await expect(page.locator('[data-card-id=c1]')).to_be_focused()
                        await page.locator('[data-card-id=c2]').focus()
                        await page.keyboard.press("Space")
                        await page.keyboard.press("ArrowRight")
                        await page.keyboard.press("Enter")
                        await expect(page.locator(".indicator")).to_have_class("indicator is-invalid")
                        await page.keyboard.press("Escape")
                        await expect(page.locator('[data-card-id=c2]')).to_have_attribute("data-col-id","todo")
                        before=await page.evaluate("JSON.stringify(columns)")
                        src=await page.locator('[data-card-id=c2]').bounding_box()
                        dst=await page.locator('.column[data-col-id=done]').bounding_box()
                        await page.mouse.move(src["x"]+30,src["y"]+20)
                        await page.mouse.down()
                        await page.mouse.move(dst["x"]+50,dst["y"]+80,steps=8)
                        await expect(page.locator(".ghost")).to_have_count(1)
                        await page.mouse.move(1,1,steps=4)
                        await page.mouse.up()
                        assert before==await page.evaluate("JSON.stringify(columns)")
                        await expect(page.locator(".ghost")).to_have_count(0)
                        src=await page.locator('[data-card-id=c2]').bounding_box()
                        await page.mouse.move(src["x"]+30,src["y"]+20)
                        await page.mouse.down()
                        await page.mouse.move(dst["x"]+50,dst["y"]+80,steps=8)
                        await page.mouse.up()
                        await expect(page.locator('[data-card-id=c2]')).to_have_attribute("data-col-id","done")
                        await expect(page.locator("#board .card")).to_have_count(11)
                        result["interaction"]="keyboard move/WIP reject/Escape/outside drop/valid pointer drop/card conservation"
                    elif path.parent.name == "spring-bounce-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.wait_for_function("()=>!state.reduced")
                        continuity=await page.evaluate("""()=>{resetAll();setTarget(85);stepFrame(100);const before=[state.x,state.v];setTarget(20);const after=[state.x,state.v];setPreset('critical');return {before,after,preset:[state.x,state.v]}}""")
                        assert continuity["before"]==continuity["after"]==continuity["preset"],continuity
                        await page.evaluate("()=>{setTarget(85);kick()}")
                        await page.wait_for_function("()=>state.phase==='rest'&&rafId===0",timeout=6000)
                        assert await page.evaluate("state.x===85&&state.v===0")
                        await expect(page.locator("#ruler")).to_have_attribute("aria-valuenow","85")
                        await page.locator("#ruler").press("Home")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>state.phase==='rest'&&state.x===0&&rafId===0")
                        result["interaction"]="spring velocity continuity/settle/idle RAF/live reduced motion"
                    elif path.parent.name == "flip-grid-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.locator("#sort-heat").click()
                        await page.wait_for_timeout(60)
                        measurement=await page.evaluate("""()=>{const before=new Map([...cards].map(([id,c])=>[id,c.getBoundingClientRect()]));document.getElementById('sort-name').click();return Math.max(...[...cards].map(([id,c])=>{const r=c.getBoundingClientRect(),b=before.get(id);return Math.hypot(r.x-b.x,r.y-b.y)}))}""")
                        assert measurement<2,measurement
                        await page.evaluate("""()=>{const btn=[...filterButtons.values()][1];btn.click()}""")
                        await page.wait_for_timeout(60)
                        await page.evaluate("filterButtons.get('全部').click()")
                        await page.wait_for_function("()=>[...cards.values()].every(c=>!c.getAnimations().length)",timeout=5000)
                        assert await page.evaluate("[...cards.values()].every(c=>!c.inert&&c.style.display!=='none'&&!c.classList.contains('is-leaving'))")
                        await page.evaluate("filterButtons.get(CATEGORIES[1]).click()")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>[...cards].every(([id,c])=>visibleIds().includes(id)?!c.inert&&c.style.display!=='none':c.inert&&c.style.display==='none')")
                        result["interaction"]="FLIP interrupted position continuity/filter reentry/no stale exit/reduced motion"
                    elif path.parent.name == "morphing-modal":
                        await page.emulate_media(reduced_motion="no-preference")
                        trigger=page.locator("#trigger")
                        await trigger.click()
                        await expect(page.locator("#name")).to_be_focused()
                        await page.wait_for_timeout(70)
                        await page.keyboard.press("Escape")
                        await expect(trigger).to_be_focused()
                        await trigger.press("Enter")
                        await expect(page.locator("#name")).to_be_focused()
                        await page.keyboard.press("Escape")
                        await page.wait_for_timeout(550)
                        await expect(trigger).to_be_focused()
                        assert await page.locator("#form").evaluate("(e)=>e.inert")
                        await trigger.click()
                        await page.locator("#name").fill("演示项目")
                        await page.locator("button[type=submit]").click()
                        await expect(page.locator("#status")).to_contain_text("演示项目")
                        await expect(trigger).to_be_focused()
                        result["interaction"]="rapid open close reverse/no delayed focus/form inert/submit"
                    elif path.parent.name == "shared-element-motion":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.locator("#duration").select_option("500")
                        for target in ("design","motion"):
                            continuity=await page.evaluate("""target=>{
                              const read=()=>[stage,...cards].map(c=>c.getBoundingClientRect());
                              const before=read();
                              stage.querySelector('[data-id="'+target+'"] .card-toggle').click();
                              return Math.max(...read().flatMap((rect,i)=>
                                ['x','y','width','height'].map(key=>Math.abs(rect[key]-before[i][key]))));
                            }""",target)
                            assert continuity<2,(target,continuity)
                            await page.wait_for_timeout(80)
                        await expect(page.locator("#detail-design")).to_be_hidden()
                        await expect(page.locator("#detail-motion")).to_be_visible()
                        await page.locator('[data-id=motion] .card-toggle').focus()
                        await page.keyboard.press("Escape")
                        await expect(page.locator("#stage")).to_have_attribute("data-active","")
                        await page.wait_for_function("()=>running.size===0&&detailAnimations.size===0&&!stageAnimation")
                        await expect(page.locator('[data-id=motion] .card-toggle')).to_be_focused()
                        result["interaction"]="interrupted rect/height continuity/one detail/Escape/animation cleanup"
                    elif path.parent.name == "elastic-range-slider":
                        await page.emulate_media(reduced_motion="no-preference")
                        thumb=page.locator("#thumb")
                        rail=await page.locator("#hit").bounding_box()
                        box=await thumb.bounding_box()
                        await page.mouse.move(box["x"]+3,box["y"]+box["height"]/2)
                        await page.mouse.down()
                        await expect(thumb).to_have_attribute("aria-valuenow","40")
                        await page.mouse.move(rail["x"]+rail["width"]*.73,rail["y"]+rail["height"]/2,steps=5)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        await expect(thumb).to_have_attribute("aria-valuenow","40")
                        await page.wait_for_timeout(350)
                        await page.mouse.click(rail["x"]+rail["width"]*.63,rail["y"]+rail["height"]/2)
                        await expect(thumb).to_have_attribute("aria-valuenow","60")
                        await page.wait_for_timeout(50)
                        box=await thumb.bounding_box()
                        await page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
                        await page.mouse.down()
                        await page.mouse.move(rail["x"]+rail["width"]*.82,rail["y"]+rail["height"]/2,steps=4)
                        await page.evaluate("()=>hit.dispatchEvent(new PointerEvent('pointercancel',{pointerId:drag.id,bubbles:true}))")
                        await page.mouse.up()
                        await expect(thumb).to_have_attribute("aria-valuenow","60")
                        await thumb.press("End")
                        await expect(thumb).to_have_attribute("aria-valuenow","100")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>rafId===null&&Math.abs(bubbleX-bubbleTarget())<.5")
                        result["interaction"]="thumb offset/Escape/snap/regrab/pointercancel/keyboard/reduced motion"
                    elif path.parent.name == "spring-detent-slider":
                        await page.emulate_media(reduced_motion="no-preference")
                        errors=await page.evaluate("""()=>[1,.68].map(z=>{const a={x:.4,v:2.1,target:2};const b=step(step(a,.07,z),.13,z),c=step(a,.2,z);return Math.max(Math.abs(b.x-c.x),Math.abs(b.v-c.v));})""")
                        assert max(errors)<1e-10,errors
                        continuity=await page.evaluate("""()=>{retarget(2);const now=performance.now()+70;sample(now);const before=[state.x,state.v];retarget(0,now);return [before,[state.x,state.v]]}""")
                        assert continuity[0]==continuity[1],continuity
                        await page.wait_for_function("()=>phase==='idle'&&state.x===0&&state.v===0")
                        rail=await page.locator("#rail").bounding_box()
                        await page.mouse.click(rail["x"]+rail["width"]*.91,rail["y"]+rail["height"]/2)
                        await expect(page.locator("#knob")).to_have_attribute("aria-valuenow","2")
                        await page.wait_for_function("()=>phase==='idle'&&state.x===2")
                        box=await page.locator("#knob").bounding_box()
                        await page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
                        await page.mouse.down()
                        await page.mouse.move(rail["x"]+rail["width"]*.2,rail["y"]+rail["height"]/2,steps=5)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        await expect(page.locator("#knob")).to_have_attribute("aria-valuenow","2")
                        await page.wait_for_function("()=>phase==='idle'&&state.x===2")
                        await page.locator("#knob").press("Home")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>phase==='idle'&&state.x===0&&raf===0")
                        result["interaction"]="exact solution composition/velocity continuity/rail selection/drag cancel/reduced motion"
                    elif path.parent.name == "inertia-throw-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        error=await page.evaluate("""()=>{const a=advanceAxis(80,900,.12,100),b=advanceAxis(80,900,.05,100),c=advanceAxis(b[0],b[1],.07,100);return Math.max(Math.abs(a[0]-c[0]),Math.abs(a[1]-c[1]))}""")
                        assert error<1e-8,error
                        puck=page.locator(".puck").first
                        rect=await puck.bounding_box()
                        before=await page.evaluate("[pucks[0].x,pucks[0].y]")
                        await page.mouse.move(rect["x"]+20,rect["y"]+20)
                        await page.mouse.down()
                        await page.mouse.move(rect["x"]+110,rect["y"]+60,steps=5)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        assert before==await page.evaluate("[pucks[0].x,pucks[0].y]")
                        rect=await puck.bounding_box()
                        await page.mouse.move(rect["x"]+20,rect["y"]+20)
                        await page.mouse.down()
                        await page.mouse.move(rect["x"]+100,rect["y"]+40,steps=3)
                        await page.wait_for_timeout(180)
                        await page.mouse.up()
                        assert await page.evaluate("pucks[0].vx===0&&pucks[0].vy===0")
                        await page.locator("#throw-all").click()
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>rafId===0&&pucks.every(p=>p.vx===0&&p.vy===0&&p.x>=0&&p.x<=bounds().maxX&&p.y>=0&&p.y<=bounds().maxY)")
                        result["interaction"]="exact friction/collision partition/drag cancellation/stale velocity/dynamic reduced motion"
                    elif path.parent.name == "magnetic-hover-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.wait_for_timeout(80)
                        curve=await page.evaluate("""()=>{const e=ELEMENTS[0],r=radiusFor(e,1);return [targetOffset(e,r-1,0,.6,1).x,targetOffset(e,r,0,.6,1).x]}""")
                        assert 0<curve[0]<.1 and curve[1]==0,curve
                        box=await page.locator("#mag-cta").bounding_box()
                        await page.mouse.move(box["x"]+box["width"]*.75,box["y"]+box["height"]/2)
                        await page.wait_for_function("()=>Math.abs(itemOf('cta').x)>1")
                        await page.mouse.move(1,1)
                        await page.wait_for_function("()=>rafId===0&&state.items.every(it=>it.x===0&&it.y===0)")
                        await page.keyboard.press("Tab")
                        await page.locator("#mag-cta").focus()
                        await page.wait_for_function("()=>itemOf('cta').focused")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>rafId===0&&itemOf('cta').y===-6")
                        result["interaction"]="smooth radius cutoff/return to origin/focus modality/dynamic reduced motion"
                    elif path.parent.name == "message-motion-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.locator("#duration").fill("600")
                        await page.evaluate("()=>{for(let i=0;i<25;i++)send('测试消息 '+i,false)}")
                        await page.wait_for_function("()=>flights.size===0")
                        await page.locator("#messages").evaluate("(e)=>e.scrollTop=120")
                        before=await page.locator("#messages").evaluate("(e)=>e.scrollTop")
                        await page.evaluate("window.__row=document.querySelector('[data-id=\"1\"]')")
                        await page.evaluate("toggleReaction(1)")
                        assert await page.evaluate("window.__row===document.querySelector('[data-id=\"1\"]')")
                        assert before==await page.locator("#messages").evaluate("(e)=>e.scrollTop")
                        await page.locator("#message-input").fill("未发送草稿")
                        await page.locator("#test-send").click()
                        await expect(page.locator("#message-input")).to_have_value("未发送草稿")
                        assert before==await page.locator("#messages").evaluate("(e)=>e.scrollTop")
                        await page.locator("#change-chat").click()
                        await page.locator("#change-chat").click()
                        assert before==await page.locator("#messages").evaluate("(e)=>e.scrollTop")
                        await page.locator("#message-input").press("Enter")
                        await page.evaluate("send('快速连续发送')")
                        await page.locator("#change-chat").click()
                        await expect(page.locator(".motion-ghost")).to_have_count(0)
                        await page.locator("#change-chat").click()
                        assert await page.evaluate("Array.from(document.querySelectorAll('.bubble')).every(b=>b.style.opacity!=='0')")
                        await page.evaluate("send('减少动画测试')")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>flights.size===0&&document.querySelectorAll('.motion-ghost').length===0")
                        result["interaction"]="stable reaction DOM/scroll preservation/draft/rapid send/chat switch/reduced motion"
                    elif path.parent.name == "scroll-snap-lab":
                        await page.emulate_media(reduced_motion="no-preference")
                        await page.wait_for_function("()=>!state.reduced&&VIEW_W===viewportEl.clientWidth")
                        await page.evaluate("()=>{resetAll();stepScroll(1);stepScroll(1);stepScroll(1)}")
                        assert await page.evaluate("state.snapTarget===SNAP_POINTS[3]")
                        await page.evaluate("stepScroll(-1)")
                        assert await page.evaluate("state.snapTarget===SNAP_POINTS[2]")
                        await page.locator("#viewport").focus()
                        await page.keyboard.press("End")
                        await page.wait_for_function("()=>state.phase==='idle'&&rafId===0&&state.offset===MAX_SCROLL")
                        assert await page.evaluate("Math.abs(trackEl.getBoundingClientRect().right-(viewportEl.getBoundingClientRect().right-viewportEl.clientLeft))<1")
                        old_width=await page.evaluate("VIEW_W")
                        await page.set_viewport_size({"width":640,"height":900})
                        await page.wait_for_function("old=>VIEW_W<old&&VIEW_W===viewportEl.clientWidth&&state.offset===MAX_SCROLL",arg=old_width)
                        await page.locator("#viewport").press("Home")
                        await page.wait_for_function("()=>state.phase==='idle'&&state.offset===0")
                        box=await page.locator("#viewport").bounding_box()
                        await page.mouse.move(box["x"]+box["width"]*.7,box["y"]+50)
                        await page.mouse.down()
                        await page.mouse.move(box["x"]+box["width"]*.3,box["y"]+50,steps=4)
                        await page.keyboard.press("Escape")
                        await page.mouse.up()
                        assert await page.evaluate("state.offset===0&&state.phase==='idle'&&!drag")
                        await page.locator(".diagnostics summary").click()
                        await page.locator("#manual-clock").check()
                        await page.locator("#fling-fwd").click()
                        await page.wait_for_timeout(120)
                        assert await page.evaluate("state.offset===0&&rafId===0")
                        await page.locator("#advance-time").click()
                        assert await page.evaluate("state.offset>0")
                        await page.emulate_media(reduced_motion="reduce")
                        await page.wait_for_function("()=>state.reduced&&state.phase==='idle'&&onSnapPoint(state.offset)")
                        result["interaction"]="rapid target navigation/actual end geometry/resize/drag cancel/manual clock/reduced motion"
                    elif path.parent.name == "theme-toggle-motion":
                        await page.emulate_media(color_scheme="light",reduced_motion="no-preference")
                        sw=page.locator("#switch")
                        await expect(sw).to_have_attribute("aria-checked","false")
                        await sw.click()
                        await page.wait_for_timeout(70)
                        await sw.click()
                        await sw.press("Space")
                        await expect(sw).to_have_attribute("aria-checked","true")
                        await expect(page.locator("#preview")).to_have_attribute("data-theme","dark")
                        await page.emulate_media(color_scheme="dark")
                        await page.emulate_media(color_scheme="light")
                        await expect(sw).to_have_attribute("aria-checked","true")
                        await page.locator("#system").click()
                        await expect(sw).to_have_attribute("aria-checked","false")
                        await expect(sw).to_be_focused()
                        await page.emulate_media(color_scheme="dark",reduced_motion="reduce")
                        await expect(sw).to_have_attribute("aria-checked","true")
                        await page.wait_for_function("()=>Number(getComputedStyle(document.querySelector('.moon')).opacity)===1&&Number(getComputedStyle(document.querySelector('.sun')).opacity)===0")
                        result["interaction"]="rapid reversal/system override/follow system/focus/reduced motion"
                    elif path.parent.name == "preview-rail":
                        await page.emulate_media(reduced_motion="no-preference")
                        await expect(page.locator(".thumb[tabindex='0']")).to_have_count(1)
                        await page.wait_for_function("()=>parseFloat(windowEl.style.getPropertyValue('--fade-start'))===0&&parseFloat(windowEl.style.getPropertyValue('--fade-end'))>0")
                        await page.locator(".thumb[tabindex='0']").focus()
                        await page.keyboard.press("End")
                        await expect(page.locator(".thumb").last).to_be_focused()
                        await page.wait_for_function("()=>parseFloat(windowEl.style.getPropertyValue('--fade-end'))<1&&parseFloat(windowEl.style.getPropertyValue('--fade-start'))>0")
                        await page.keyboard.press("Home")
                        await page.wait_for_function("()=>rail.scrollLeft<1&&parseFloat(windowEl.style.getPropertyValue('--fade-start'))<1")
                        await page.evaluate("()=>{stopFollowing();rail.scrollLeft=12}")
                        await page.wait_for_function("()=>Math.abs(parseFloat(windowEl.style.getPropertyValue('--fade-start'))-12)<1")
                        await page.evaluate("document.querySelector('main').style.width='1100px'")
                        await page.wait_for_function("()=>rail.scrollWidth===rail.clientWidth&&parseFloat(windowEl.style.getPropertyValue('--fade-start'))===0&&parseFloat(windowEl.style.getPropertyValue('--fade-end'))===0")
                        result["interaction"]="edge fade start/end/continuous distance/keyboard selection/no overflow resize"
                    elif path.parent.name == "pagination-lab":
                        await expect(page.locator(".diagnostics")).not_to_have_attribute("open", "")
                        await expect(page.locator("#stat-page")).to_have_text("第 1 页")
                        await page.locator("#jump-input").fill("5")
                        await page.locator("#jump-button").click()
                        await expect(page.locator("#stat-page")).to_have_text("第 5 页")
                        current = page.locator("[aria-current=page]")
                        await expect(current).to_have_text("5")
                        await current.focus()
                        for _ in range(3):
                            await page.keyboard.press("ArrowRight")
                            await expect(current).to_be_focused()
                        await expect(current).to_have_text("8")
                        anchor = await page.locator(".rec .code").first.inner_text()
                        await page.locator("#size-20").click()
                        await expect(page.locator(".rec .code").filter(has_text=anchor)).to_have_count(1)
                        await expect(current).to_have_text("4")
                        jump = page.locator("#jump-input")
                        await jump.fill("999")
                        await jump.press("Enter")
                        await expect(current).to_have_text("12")
                        await expect(jump).to_have_value("12")
                        await jump.fill("999999999999999999999999999999")
                        await jump.press("Enter")
                        await expect(current).to_have_text("12")
                        await expect(jump).to_have_value("12")
                        await page.locator(".diagnostics summary").click()
                        await expect(page.locator("#reset-button")).to_be_visible()
                        await page.locator("#reset-button").click()
                        await expect(page.locator("#stat-page")).to_have_text("第 1 页")
                        await expect(current).to_have_text("1")
                        await expect(page.locator(".rec")).to_have_count(10)
                        result["interaction"] = "jump/clamp/invalid/keyboard-focus/anchor/reset"
                except Exception as error:
                    errors.append(repr(error))
                finally:
                    await context.close()
                return result

        try:
            return await asyncio.gather(*(inspect(path) for path in paths))
        finally:
            await browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--executable")
    args = parser.parse_args()
    paths = sorted(ROOT.glob("demos/curated/*/index.html"))
    paths.extend(ROOT / f"demos/components/{name}/index.html" for name in ("combobox-search", "expandable-search", "action-swap-button", "calendar-picker", "date-range-picker", "data-table-sortable", "sortable-drag-list", "morphing-modal", "shared-element-motion", "elastic-range-slider", "spring-detent-slider", "theme-toggle-motion", "preview-rail"))
    if not paths:
        raise SystemExit("No curated demos")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        results = asyncio.run(audit(f"http://127.0.0.1:{server.server_port}/", paths, args.executable))
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    failed = [r for r in results if r["errors"] or r.get("http") != 200 or not r.get("visibleText")
              or r.get("horizontalOverflow", 0) > 1]
    report = {"total": len(results), "failed": len(failed), "interactionPassed": [r["id"] for r in results if r.get("interaction") and not r["errors"]], "overflow": [r["id"] for r in results if r.get("horizontalOverflow", 0) > 1], "results": results}
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "results"}, ensure_ascii=False))
    for result in failed:
        print(result["id"], result["errors"], "overflow", result.get("horizontalOverflow"))
    return int(bool(failed))


if __name__ == "__main__":
    raise SystemExit(main())
