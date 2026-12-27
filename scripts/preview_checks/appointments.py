from playwright.async_api import expect


async def choose_slot(frame):
    slots = frame.locator("button[data-slot]:enabled")
    first = frame.locator("button[data-slot]:enabled[tabindex='0']")
    await expect(first).to_have_count(1)
    await first.press("End")
    await expect(slots.last).to_be_focused()
    await slots.last.press("Home")
    await expect(slots.first).to_be_focused()
    await slots.first.press("Enter")
    chosen = frame.locator("button[data-slot][aria-pressed='true']")
    await expect(chosen).to_be_focused()
    await expect(chosen).to_have_attribute("tabindex", "0")
    return await chosen.get_attribute("data-slot")


async def verify_calligraphy(frame, asset_id):
    page = frame.page
    await expect(frame.locator("#tracing-guide path")).to_have_count(5)
    await frame.locator("#stroke-all").press("Enter")
    await expect(frame.locator("#stroke-hint")).to_contain_text("捺")
    await frame.locator("#write-mode").press("Enter")
    paper = frame.locator("#stage-view svg")
    await paper.scroll_into_view_if_needed()
    box = await paper.bounding_box()
    x, y = box["x"] + 55, box["y"] + 20
    strokes = frame.locator("#tracing-ink path")
    for cancel in (False, True):
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 35, y + 10, steps=5)
        if cancel:
            await frame.evaluate("""()=>{
                paper.dispatchEvent(new PointerEvent("pointercancel", {pointerId:draft.id}));
            }""")
        await page.mouse.up()
        await expect(strokes).to_have_count(1)
    await frame.locator("#undo-ink").press("Enter")
    await expect(strokes).to_have_count(0)
    await expect(frame.locator("#write-mode")).to_be_focused()
    char = frame.locator("[data-char]").first
    await char.press("Enter")
    await expect(char).to_be_focused()
    await expect(frame.locator("#stroke-controls")).to_be_hidden()
    slot = await choose_slot(frame)
    await frame.locator("#book").press("Enter")
    await expect(frame.locator("#advance")).to_be_enabled()
    other = frame.locator('[data-book="b2"]')
    await other.press("Enter")
    await expect(other).to_be_focused()
    await choose_slot(frame)
    await expect(frame.locator("#reschedule")).to_be_disabled()
    await frame.locator("#order").get_by_text("回到", exact=False).press("Enter")
    await expect(frame.locator(f'button[data-slot="{slot}"]')).to_be_disabled()
    await choose_slot(frame)
    await frame.locator("#reschedule").press("Enter")
    await expect(frame.locator("#reschedule")).to_be_focused()
    await expect(frame.locator(f'button[data-slot="{slot}"]')).to_be_enabled()
    await frame.locator("#advance").press("Enter")
    await expect(frame.locator("#cancel")).to_be_disabled()
    await frame.locator("#advance").press("Enter")
    await expect(frame.locator("#order")).to_contain_text("扣减 1 节")
    await frame.locator("#level").select_option("进阶")
    await frame.locator("#clock-1d").press("Enter")
    await expect(frame.locator("[data-slot^='0|']")).to_have_count(0)
    await frame.locator("#reset").press("Enter")
    await expect(frame.locator("#level")).to_have_value("全部")
    await expect(frame.locator("#order")).to_contain_text("尚未提交")
