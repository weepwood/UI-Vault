from playwright.async_api import expect


async def verify_dialog(frame, asset_id):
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


async def verify_anchor_nav(frame, asset_id):
    entries = frame.locator("#navlist .navitem")
    await entries.nth(2).press("Enter")
    await expect(entries.nth(2)).to_be_focused()
    await expect(entries.nth(2)).to_have_attribute("aria-current", "true")
    await entries.last.press("Enter")
    await expect(entries.last).to_be_focused()
    await expect(entries.last).to_have_attribute("aria-current", "true")
    await frame.locator("#pos-slider").press("End")
    await expect(frame.locator("#progressbar")).to_have_attribute("aria-valuenow", "100")


async def verify_angle_slider(frame, asset_id):
    stage = frame.locator("#angleSliderStage")
    for key, value in [("Home", 0), ("ArrowLeft", 359), ("Shift+ArrowRight", 14), ("End", 359)]:
        await stage.press(key)
        await expect(stage).to_have_attribute("aria-valuenow", str(value))
    await stage.click(button="right")
    await expect(stage).to_have_attribute("aria-valuenow", "359")


async def verify_cascade_tree(frame, asset_id):
    first = frame.locator("#treeRoot [role=treeitem]").first
    await first.press("Space")
    remove = frame.locator("#chipBox button")
    assert await remove.count() > 1
    await remove.first.press("Enter")
    await expect(remove.first).to_be_focused()
    await expect(first).to_have_attribute("aria-checked", "mixed")


async def verify_clipboard(frame, asset_id):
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


async def verify_color_picker(frame, asset_id):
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


async def verify_date_and_time(frame, asset_id):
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


async def verify_number_input(frame, asset_id):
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


async def verify_multi_step_form(frame, asset_id):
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


async def verify_radio_group(frame, asset_id):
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


async def verify_slider(frame, asset_id):
    thumb = frame.locator("#thumb-temp")
    for key, value in [("Home", "-10"), ("PageUp", "-5"), ("ArrowRight", "-4.5"), ("End", "40")]:
        await thumb.press(key)
        await expect(thumb).to_have_attribute("aria-valuenow", value)


async def verify_price_range(frame, asset_id):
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
