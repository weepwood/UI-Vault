from playwright.async_api import expect


async def verify_drop_upload(frame, asset_id):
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


async def verify_image_crop(frame, asset_id):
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

    # 320px 下最小框只有约 21 × 14 CSS px，必须用浏览器命中测试区分框身和手柄。
    await frame.locator("#resetBtn").press("Enter")
    await frame.get_by_role("button", name="自由", exact=True).press("Enter")
    await frame.locator("#stage").scroll_into_view_if_needed()
    mouse = frame.page.mouse
    corner = await crop.locator('[data-dir="se"]').bounding_box()
    rect = await crop.bounding_box()
    await mouse.move(corner["x"] + corner["width"] / 2, corner["y"] + corner["height"] / 2)
    await mouse.down()
    await mouse.move(rect["x"], rect["y"], steps=4)
    await mouse.up()
    await expect(crop).to_have_attribute("aria-valuetext", "裁剪框宽 96 像素，高 64 像素，左上角 216，0")
    assert await crop.evaluate("""box => {
        const {x, y, width, height} = box.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, y + height / 2) === box;
    }"""), "最小框中心被缩放手柄覆盖"
    rect = await crop.bounding_box()
    x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
    await mouse.move(x, y)
    await mouse.down()
    await mouse.move(x - 90, y - 90, steps=4)
    await mouse.up()
    await expect(crop).to_have_attribute("aria-valuetext", "裁剪框宽 96 像素，高 64 像素，左上角 0，0")
    await frame.locator("#confirmBtn").press("Enter")
    await expect(frame.locator("#previewFrame svg")).to_have_attribute("viewBox", "0 0 96 64")


async def verify_pivot_table(frame, asset_id):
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


async def verify_frame_design(frame, asset_id):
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


async def verify_flow_graph(frame, asset_id):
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
