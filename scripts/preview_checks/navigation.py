from playwright.async_api import expect


async def verify_animated_breadcrumb(frame, asset_id):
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


async def verify_bottom_sheet(frame, asset_id):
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


async def verify_calendar_heatmap(frame, asset_id):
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


async def verify_data_table_sortable(frame, asset_id):
    await frame.locator(".sortbtn").first.press("Enter")
    await expect(frame.locator('[aria-sort="descending"]')).to_have_count(1)
    await frame.locator(".sortbtn").nth(1).press("Enter")
    await expect(frame.locator("th[aria-sort]")).to_have_count(1)
    await expect(frame.locator('th[aria-sort="ascending"] .sortbtn')).to_be_focused()


async def verify_month_calendar(frame, asset_id):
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


async def verify_seat_map(frame, asset_id):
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


async def verify_select(frame, asset_id):
    trigger = frame.locator("#selectTrigger")
    await trigger.press("ArrowDown")
    await expect(trigger).to_have_attribute("aria-expanded", "true")
    assert await trigger.evaluate("el=>document.getElementById(el.getAttribute('aria-activedescendant'))?.role==='option'")
    await trigger.press("Escape")
    await expect(trigger).to_be_focused()
    await expect(frame.locator("#selectTrigger[aria-activedescendant]")).to_have_count(0)


async def verify_mention_completion(frame, asset_id):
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


async def verify_undo_history(frame, asset_id):
    options = frame.locator("#timeline > [role=option]")
    await options.last.press("Home")
    await expect(options.first).to_be_focused()
    await options.first.press("Enter")
    await expect(options.first).to_have_attribute("aria-selected", "true")
    await options.first.press("End")
    await options.last.press("Space")
    await expect(options.last).to_have_attribute("aria-selected", "true")
