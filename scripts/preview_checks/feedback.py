from playwright.async_api import expect


async def verify_progress_bar(frame, asset_id):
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


async def verify_skeleton_load(frame, asset_id):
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


async def verify_meter(frame, asset_id):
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


async def verify_count_badge(frame, asset_id):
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
