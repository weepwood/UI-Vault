import re

from playwright.async_api import expect


async def verify_cylinder_carousel(frame, asset_id):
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


async def verify_piano_practice(frame, asset_id):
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


async def verify_tabular_views(frame, asset_id):
    areas = frame.locator(".table-scroll" if asset_id == "import-mapping-lab" else ".tablewrap")
    await expect(areas).to_have_count(2 if asset_id == "import-mapping-lab" else 1)
    for area in await areas.all():
        await area.press("ArrowRight")
        assert await area.evaluate("e=>e.scrollLeft>0")
        await area.press("End")
        assert await area.evaluate("e=>e.scrollWidth-e.clientWidth-e.scrollLeft<2")
        await area.press("Home")
        assert await area.evaluate("e=>e.scrollLeft===0")


async def verify_chart_brush(frame, asset_id):
    area = frame.locator("#detail-list")
    await area.press("PageDown")
    assert await area.evaluate("e=>e.scrollTop>0")
    await area.press("End")
    assert await area.evaluate("e=>e.scrollHeight-e.clientHeight-e.scrollTop<2")
    await area.press("Home")
    assert await area.evaluate("e=>e.scrollTop===0")


async def verify_diff_viewer(frame, asset_id):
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


async def verify_marquee_loop(frame, asset_id):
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


async def verify_pinned_horizontal_scroll(frame, asset_id):
    view = frame.locator("#viewport")
    await view.press("End")
    await expect(frame.locator("#counterNow")).to_have_text("06")
    await view.press("Home")
    await expect(frame.locator("#counterNow")).to_have_text("01")


async def verify_scroll_velocity(frame, asset_id):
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


async def verify_screenshot_beautify(frame, asset_id):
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


async def verify_pose_reference(frame, asset_id):
    stage = frame.locator("#stage-art")
    first = await stage.inner_html()
    await frame.locator("#next-btn").click()
    await expect(stage.locator("svg")).to_be_visible()
    assert first != await stage.inner_html(), "姿势未更新"
    # Invalid SVG coordinates cause console diagnostics, not pageerror events.
    assert await stage.locator("path[stroke-width='10']").evaluate(
        "(p)=>p.getTotalLength()>0"), "颈部路径未绘制"
    standing = frame.locator("#category-chips").get_by_text("站姿", exact=True)
    await standing.press("Enter")
    await expect(standing).to_be_focused()
    await frame.locator("#difficulty-chips").get_by_text("挑战", exact=True).click()
    await expect(frame.locator("#empty")).to_be_visible()
    await expect(stage).to_be_hidden()
    await expect(frame.locator("#start-btn")).to_be_disabled()
    await expect(frame.locator("#next-btn")).to_be_disabled()
    await frame.locator("#difficulty-chips").get_by_text("入门", exact=True).click()
    second = frame.locator("#cards button:visible").nth(1)
    await second.press("Enter")
    await expect(second).to_be_focused()
    await expect(second).to_have_attribute("aria-current", "true")
    await frame.locator("#start-btn").press("Enter")
    panel = frame.locator("#poseReferenceStage")
    await expect(panel).to_be_focused()
    await expect(frame.locator("#pause-btn")).to_be_disabled()
    await expect(frame.locator("#ring-seconds")).to_have_text("1/2")
    await panel.press("ArrowRight")
    await expect(frame.locator("#ring-seconds")).to_have_text("2/2")
    await frame.locator("#prev-btn").press("Space")
    await expect(frame.locator("#ring-seconds")).to_have_text("1/2")
    await expect(panel).to_be_focused()
    await frame.locator("#next-btn").press("Enter")
    await expect(frame.locator("#next-btn")).to_have_text("完成练习")
    await frame.locator("#next-btn").press("Enter")
    await expect(frame.locator("#start-btn")).to_be_enabled()
    await expect(frame.locator("#end-btn")).to_be_disabled()


async def verify_dock_magnify(frame, asset_id):
    dock = frame.locator("#dockStage")
    assert await dock.evaluate("""e=>{
          const r=e.getBoundingClientRect(), slots=[...e.querySelectorAll('.slot')];
          return slots.length>0 && slots.every(s=>{
            const b=s.getBoundingClientRect();return b.left>=r.left && b.right<=r.right;
          });
        }"""), "图标越过工具坞边框"


async def verify_logo_loop(frame, asset_id):
    await expect(frame.locator("#logoLoop")).to_have_class(
        re.compile(r"\bstatic\b"))
    assert await frame.locator("#logoLoop").evaluate(
        "e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1"
    ), "静态 Logo 容器未包住所有项"
    pause = frame.locator("#pauseBtn")
    await expect(pause).to_be_disabled()
    await frame.page.emulate_media(reduced_motion="no-preference")
    band = frame.locator("#logoLoop")
    await band.scroll_into_view_if_needed()
    await frame.wait_for_function("state.loopOffset > 0")
    await pause.press("Enter")
    assert await frame.evaluate("frame === null && state.paused")
    await frame.locator('[data-dir="up"]').press("Enter")
    assert await frame.evaluate("""()=>{
        const height=document.querySelector('.set-a').offsetHeight;
        return height>band.clientHeight && height===parseInt(document.querySelector('#statSet').textContent)
    }"""), "纵向轮播没有按实际高度取模"
    await band.focus()
    logos = band.get_by_role("button")
    await expect(logos).to_have_count(8)
    for index in range(8):
        await frame.page.keyboard.press("Tab")
        logo = logos.nth(index)
        await expect(logo).to_be_focused()
        assert await logo.evaluate("""e=>{
            const item=e.getBoundingClientRect(), box=e.closest('.band').getBoundingClientRect();
            return item.top>=box.top && item.bottom<=box.bottom && item.left>=box.left && item.right<=box.right;
        }"""), "键盘聚焦的标志被轮播带裁切"
    await logos.last.press("Enter")
    await expect(frame.locator("#selected")).to_contain_text("归朴")
    await pause.press("Enter")
    await band.scroll_into_view_if_needed()
    await frame.wait_for_function("frame !== null")
    await frame.page.emulate_media(reduced_motion="reduce")
    await frame.wait_for_function("frame === null && state.reduced")
    await expect(logos.last).to_have_attribute("aria-pressed", "true")
    await logos.last.press("Space")
    await expect(logos.last).to_have_attribute("aria-pressed", "false")


async def verify_animated_tooltip_people(frame, asset_id):
    person = frame.locator(".person").last
    await person.focus()
    await expect(person).to_have_attribute("aria-describedby", "tip")
    await expect(frame.get_by_role("tooltip")).to_be_visible()
    await person.press("Escape")
    await expect(frame.locator("#tip")).to_be_hidden()
    await expect(person).to_be_focused()
