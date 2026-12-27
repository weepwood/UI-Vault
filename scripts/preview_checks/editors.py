from playwright.async_api import expect


async def verify_inline_edit(frame, asset_id):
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


async def verify_rich_text_toolbar(frame, asset_id):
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


async def verify_spreadsheet_formula(frame, asset_id):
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


async def verify_permission_matrix(frame, asset_id):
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


async def verify_sortable_table(frame, asset_id):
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


async def verify_merge_conflict(frame, asset_id):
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
