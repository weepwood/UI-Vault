import re

from playwright.async_api import expect


async def verify_atlas_client_material(frame, asset_id):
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
    # Under reduced motion, theme changes must also reach previously hidden examples.
    assert await frame.evaluate("""()=>{
        const ink=getComputedStyle(document.body).color;
        return Array.from(document.querySelectorAll('.example-heading h3,.section-heading h2'))
          .filter(e=>e.getClientRects().length).every(e=>getComputedStyle(e).color===ink);
    }"""), "切换深色并清空搜索后仍有标题保留浅色主题的文字颜色"


async def verify_atlas_client_ant(frame, asset_id):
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


async def verify_style_navigation(frame, asset_id):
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


async def verify_website_style_memphis_design(frame, asset_id):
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


async def verify_design_resource_library(frame, asset_id):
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


async def verify_reference_guides(frame, asset_id):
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
        for browser in ("edge", "chrome"):
            button = frame.locator(f'button[data-browser="{browser}"]')
            await button.press("Enter")
            await expect(button).to_have_attribute("aria-pressed", "true")
            await expect(frame.locator('[data-browser][aria-pressed=true]')).to_have_count(1)
            await expect(frame.locator("#categories")).to_have_attribute("data-category-browser", browser)
            await expect(frame.locator("#categories[aria-pressed]")).to_have_count(0)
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


async def verify_designed_to_scale_atlas(frame, asset_id):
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
