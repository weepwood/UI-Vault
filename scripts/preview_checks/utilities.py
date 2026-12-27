from playwright.async_api import expect


async def verify_coupon_promo(frame, asset_id):
    digital = frame.locator(".promo").filter(has=frame.locator("#promo-digital60"))
    await expect(digital).to_contain_text("机械键盘")
    await expect(digital).not_to_contain_text("咖啡豆")
    await frame.locator("#promo-shipfree").press("Space")
    assert await frame.evaluate("""() => {
        const r=currentResult();
        return r.shipping===0 && r.lines.reduce((sum,l)=>sum+l.cents,0)===r.payable;
    }""")
    await frame.locator("#promo-member600").press("Space")
    change = frame.locator("#replace-promo")
    await expect(change).to_be_focused()
    await change.press("Enter")
    await expect(frame.locator("#promo-member600")).to_be_focused()
    await expect(frame.locator("#promo-fr500")).not_to_be_checked()
    await frame.locator("#best-btn").press("Enter")
    await expect(frame.locator("#lines .total")).to_contain_text("¥626.00")
    await frame.locator("#undo-best").press("Enter")
    await expect(frame.locator("#lines .total")).to_contain_text("¥706.00")
    await frame.locator("#best-btn").press("Enter")
    more = frame.locator("#inc-keyboard")
    await more.press("Enter")
    await expect(more).to_be_focused()
    await expect(digital).to_contain_text("¥518.00")
    await expect(frame.locator("#best-note")).to_be_empty()
    await expect(frame.locator("#undo-best")).to_be_hidden()
    less = frame.locator("#dec-keyboard")
    await less.press("Enter")
    await expect(more).to_be_focused()
    await frame.locator("#opt-shipping").press("Space")
    await expect(frame.locator("#lines")).to_contain_text("无运费可抵")
