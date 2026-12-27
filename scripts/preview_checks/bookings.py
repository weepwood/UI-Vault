from playwright.async_api import expect


async def pick_day(frame, last=False):
    table = frame.locator("#slotTable")
    selectable = table.locator("button[data-day]:enabled")
    entry = table.locator("button[data-day]:enabled[tabindex='0']")
    await expect(entry).to_have_count(1)
    await entry.press("End")
    await expect(selectable.last).to_be_focused()
    if not last:
        await selectable.last.press("Home")
        await expect(selectable.first).to_be_focused()
    await entry.press("Enter")
    chosen = table.locator('button[aria-pressed="true"]')
    await expect(chosen).to_be_focused()
    return await chosen.evaluate("b=>[Number(b.dataset.day),Number(b.dataset.hour)]")


async def roll_days(frame):
    for _ in range(6):
        await frame.locator("#clock24").press("Enter")
    assert await frame.evaluate("firstDay()===6")
    await expect(frame.locator('#slotTable [data-day="0"]')).to_have_count(0)
    assert await frame.locator("#slotTable button:enabled").count()


async def verify_car_maintenance(frame, asset_id):
    await pick_day(frame)
    await frame.locator("#orderBtn").press("Enter")
    total = await frame.evaluate("orderQuote().totalCents")
    await frame.locator("[data-vehicle=suv]").press("Enter")
    await expect(frame.locator("[data-vehicle=suv]")).to_be_focused()
    assert await frame.evaluate("orderQuote().totalCents") == total
    await roll_days(frame)
    day, hour = await pick_day(frame)
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("[state.order.day,state.order.hour]") == [day, hour]
    for _ in range(2):
        await frame.locator("#advanceBtn").press("Enter")
    await expect(frame.locator("#extraYes")).to_be_focused()
    await frame.locator("#extraYes").press("Enter")
    more = await frame.evaluate("state.order.totalCents")
    assert more > total
    await frame.locator("[data-vehicle=ev]").press("Enter")
    assert await frame.evaluate("orderQuote().totalCents") == more
    await expect(frame.locator("#cancelBtn")).to_be_disabled()
    for _ in range(3):
        await frame.locator("#advanceBtn").press("Enter")
    await expect(frame.locator("#orderBody")).to_contain_text("已交车")


async def verify_housekeeping(frame, asset_id):
    await roll_days(frame)
    await frame.locator("[data-addon=ac]").press("Enter")
    await frame.locator("[data-ac='1']").press("Enter")
    await expect(frame.locator("[data-ac='1']")).to_be_focused()
    await frame.locator("#slotTable [data-day='7']:enabled").first.press("Enter")
    await frame.locator("#orderBtn").press("Enter")
    await frame.locator("#dispatchBtn").press("Enter")
    await expect(frame.locator("#finishBtn")).to_be_focused()
    await frame.locator("#durPlus").press("Enter")
    assert await frame.evaluate("slotDuration() === state.order.hours && durationHours() !== slotDuration()")
    await frame.evaluate("advanceClock(hoursUntilStart()-2)")
    await expect(frame.locator("#cancelBtn")).to_be_disabled()
    await pick_day(frame, last=True)
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("state.order.changeCents===Math.round(state.order.totalCents*.2)")
    await frame.evaluate("advanceClock(hoursUntilStart()-2)")
    await expect(frame.locator("#rescheduleBtn")).to_be_disabled()
    await frame.locator("#finishBtn").press("Enter")
    await expect(frame.locator("#orderBody")).to_contain_text("服务已完成")
    await pick_day(frame, last=True)
    await frame.locator("#orderBtn").press("Enter")
    await frame.locator("#cancelBtn").press("Enter")
    await expect(frame.locator("#orderBody")).to_contain_text("免费取消")


async def verify_moving_service(frame, asset_id):
    await expect(frame.locator("#vehicleGrid .transport")).to_have_count(4)
    await frame.locator("[data-vehicle=van-s]").press("Enter")
    await expect(frame.locator("#loadBarText")).to_contain_text("超出")
    await expect(frame.locator("#orderBtn")).to_be_disabled()
    add = frame.locator("[data-item=piano][data-delta='1']")
    remove = frame.locator("[data-item=piano][data-delta='-1']")
    await add.press("Enter")
    await expect(remove).to_be_focused()
    await frame.locator("#followRecommendation").press("Enter")
    await expect(frame.locator("#followRecommendation")).to_have_attribute("aria-pressed", "true")
    await roll_days(frame)
    await pick_day(frame, last=True)
    await frame.locator("#orderBtn").press("Enter")
    snapshot = await frame.evaluate("state.order.totalCents")
    await remove.press("Enter")
    await expect(add).to_be_focused()
    await frame.locator("[data-addon=packing]").press("Enter")
    await frame.locator("#dispatchBtn").press("Enter")
    await expect(frame.locator("#moveBtn")).to_be_focused()
    assert await frame.evaluate("state.order.crew.id === 't2' && moveHours()===state.order.hours")
    await frame.locator("#moveBtn").press("Enter")
    await expect(frame.locator("#cancelBtn")).to_be_disabled()
    for _ in range(5):
        await frame.locator("#moveBtn").press("Enter")
    await expect(frame.locator("#orderBody")).to_contain_text("已验收")
    assert await frame.evaluate("state.order.totalCents") == snapshot


async def verify_counseling(frame, asset_id):
    submit = frame.locator("#assessmentSubmit")
    questions = frame.locator("#questionList fieldset")
    await submit.press("Enter")
    await expect(questions.first.locator("input").first).to_be_focused()
    for question in await questions.all():
        await question.locator("input").first.press("Space")
    await submit.press("Enter")
    share = frame.locator("#shareAssessment")
    await share.press("Space")
    await expect(share).to_be_focused()
    await expect(share).to_be_checked()
    options = questions.first.locator("input")
    await options.first.press("ArrowRight")
    await expect(options.nth(1)).to_be_checked()
    await expect(options.nth(1)).to_be_focused()
    await expect(share).to_have_count(0)
    await submit.press("Enter")
    await expect(share).not_to_be_checked()
    await share.press("Space")
    await frame.locator("[data-counselor=c2]").press("Enter")
    await expect(share).not_to_be_checked()
    await share.press("Space")
    await roll_days(frame)
    await pick_day(frame)
    await frame.locator("#bookBtn").press("Enter")
    assert await frame.evaluate("!!state.order.assessmentSummary && !state.order.answers")
    await expect(share).not_to_be_checked()
    await frame.locator("#assessmentReset").press("Enter")
    assert await frame.evaluate("!state.order.assessmentSummary && !state.answers.some(v=>v!=null)")
    await frame.locator("[data-counselor=c1]").press("Enter")
    await expect(frame.locator("#rescheduleBtn")).to_be_disabled()
    await frame.locator("#rescheduleBtn + button").press("Enter")
    await expect(frame.locator("[data-counselor=c2]")).to_have_attribute("aria-pressed", "true")
    await frame.locator("#sessionBtn").press("Enter")
    await expect(frame.locator("#cancelBtn")).to_be_disabled()
    await frame.locator("#sessionBtn").press("Enter")
    assert await frame.evaluate("state.order.status==='done'")


async def verify_legal_consult(frame, asset_id):
    await frame.locator("[data-doc=review]").press("Enter")
    await roll_days(frame)
    await pick_day(frame, last=True)
    await frame.locator("#bookBtn").press("Enter")
    await frame.locator("[data-doc=none]").press("Enter")
    await frame.locator("[data-lawyer=l2]").press("Enter")
    await expect(frame.locator("#rescheduleBtn")).to_be_disabled()
    await frame.locator("#rescheduleBtn + button").press("Enter")
    await expect(frame.locator("[data-lawyer=l1]")).to_have_attribute("aria-pressed", "true")
    for _ in range(2):
        await frame.locator("#consultBtn").press("Enter")
    checks = frame.locator("[data-material]")
    await expect(checks).to_have_count(4)
    await expect(checks.first).to_be_focused()
    advance = frame.locator("#docBtn")
    for box in await checks.all():
        await expect(advance).to_be_disabled()
        await box.press("Space")
        await expect(box).to_be_checked()
        await expect(box).to_be_focused()
    await expect(frame.locator("#material-count")).to_have_text("4 / 4")
    await expect(advance).to_be_enabled()
    await checks.last.press("Space")
    await expect(advance).to_be_disabled()
    await checks.last.press("Space")
    for _ in range(3):
        await advance.press("Enter")
    assert await frame.evaluate("state.order.status==='done' && state.order.docId==='review'")


async def pick_hour(frame, day=-1):
    date = frame.locator("#dateChips [data-day]").nth(day)
    await date.press("Enter")
    await expect(date).to_be_focused()
    slots = frame.locator("#slotGrid button:enabled")
    entry = frame.locator('#slotGrid button:enabled[tabindex="0"]')
    await expect(entry).to_have_count(1)
    await entry.press("End")
    await expect(slots.last).to_be_focused()
    await entry.press("Home")
    await expect(slots.first).to_be_focused()
    await entry.press("Enter")
    await expect(entry).to_have_attribute("aria-pressed", "true")
    await expect(entry).to_be_focused()


async def verify_eyewear(frame, asset_id):
    await expect(frame.locator("[data-frame] .sample")).to_have_count(10)
    for i in (1, 2, 3, 4):
        option = frame.locator(f"[data-frame=f{i}]")
        await option.press("Enter")
        await expect(option).to_be_focused()
        assert await frame.evaluate("""() =>
            Number(document.querySelector('#tryOnStage [data-width]').dataset.width)===frameTotalWidth(frameOf())""")
    await frame.locator("[data-color=navy]").press("Enter")
    await expect(frame.locator("[data-color=navy]")).to_be_focused()
    axis = frame.locator("#rx-right-axis")
    await axis.fill("70.5")
    await axis.press("Tab")
    await expect(axis).to_have_attribute("aria-invalid", "true")
    await expect(axis).to_have_value("70.5")
    await expect(frame.locator("#rx-right-sphere")).to_have_attribute("aria-invalid", "false")
    await expect(frame.locator("#bookBtn")).to_be_disabled()
    await axis.fill("70")
    await frame.locator("#rx-right-cyl").fill("0")
    await expect(axis).to_be_disabled()
    for _ in range(6):
        await frame.locator("#clockDayBtn").press("Enter")
    await pick_hour(frame)
    await frame.locator("#bookBtn").press("Enter")
    await frame.locator("[data-store=s2]").press("Enter")
    await pick_hour(frame, day=1)
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("state.order.storeId==='s2' && state.order.day===7")
    for _ in range(4):
        await frame.locator("#advanceBtn").press("Enter")
    assert await frame.evaluate("state.order.stage===4")
    await expect(frame.locator("#h-order")).to_be_focused()


async def verify_pet_medical(frame, asset_id):
    pet = frame.locator("[data-pet=niangao]")
    await pet.press("Enter")
    await expect(pet).to_be_focused()
    await expect(frame.locator("[data-pet] .portrait")).to_have_count(3)
    await frame.locator("#reminderBtn").press("Enter")
    for _ in range(6):
        await frame.locator("#clockDayBtn").press("Enter")
    await pick_hour(frame)
    before = await frame.evaluate("state.vaccines")
    await frame.locator("#bookBtn").press("Enter")
    assert await frame.evaluate("state.booking.recordId==='triple'")
    await frame.locator("[data-pet=tuanzi]").press("Enter")
    await frame.locator("[data-doctor=d2]").press("Enter")
    await expect(frame.locator("#rescheduleBtn")).to_be_disabled()
    await frame.locator("#rescheduleBtn + button").press("Enter")
    await expect(pet).to_have_attribute("aria-pressed", "true")
    await expect(frame.locator("#reminderBtn")).to_have_attribute("aria-pressed", "false")
    await pick_hour(frame, day=1)
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("state.booking.day===7 && state.booking.doctorId==='d1'")
    await frame.locator("[data-pet=doubao]").press("Enter")
    for _ in range(3):
        await frame.locator("#advanceBtn").press("Enter")
    after = await frame.evaluate("state.vaccines")
    diff = [(pet["petId"], entry["id"]) for prior, pet in zip(before, after)
            for old, entry in zip(prior["items"], pet["items"]) if old != entry]
    assert diff == [("niangao", "triple")], diff
    await expect(frame.locator("#orderBox .card")).to_contain_text("年糕")


async def verify_florist(frame, asset_id):
    await frame.locator("[data-style=sunshine]").press("Enter")
    await expect(frame.locator("#bouquet-view use")).to_have_count(16)
    more = frame.locator("[data-stem=sunflower][data-delta='1']")
    await more.press("Enter")
    await expect(more).to_be_focused()
    await expect(frame.locator("#bouquet-view use")).to_have_count(17)
    await frame.locator("[data-pack=satin]").press("Enter")
    await expect(frame.locator("[data-pack=satin]")).to_be_focused()
    await frame.locator("[data-day='2']").press("Enter")
    await expect(frame.locator("#festivalHint")).to_contain_text("×1.5")
    await frame.locator("#slotGrid [data-slot]:enabled").first.press("Enter")
    message = frame.locator("#cardMessage")
    await message.fill("花" * 61)
    await expect(frame.locator("#orderBtn")).to_be_disabled()
    await expect(message).to_have_attribute("aria-invalid", "true")
    await message.fill("卡片测试 🌻")
    await frame.evaluate("""() => Object.defineProperty(navigator, 'clipboard', {value: {
        async writeText(text) { if (!window.allowed) throw Error("denied"); window.copied=text; }
    }})""")
    await frame.locator("#copy-bouquet").press("Enter")
    await expect(frame.locator("#bouquet-code")).to_be_focused()
    assert await frame.evaluate("document.activeElement.value === artSvg && !artSvg.includes('卡片测试')")
    await frame.evaluate("window.allowed=true")
    await frame.locator("#copy-bouquet").press("Enter")
    assert await frame.evaluate("""() => {
        const doc=new DOMParser().parseFromString(window.copied, "image/svg+xml");
        return doc.querySelectorAll("use").length===17 && !doc.querySelector("parsererror");
    }""")
    await frame.locator("#orderBtn").press("Enter")
    price = await frame.evaluate("state.order.quote.totalCents")
    await frame.locator("[data-style=lily-garden]").press("Enter")
    await expect(frame.locator("#orderBox .order-art use")).to_have_count(17)
    await frame.locator("[data-day='3']").press("Enter")
    entry = frame.locator("#slotGrid [tabindex='0']")
    await entry.press("End")
    await expect(frame.locator("#slotGrid button:enabled").last).to_be_focused()
    await entry.press("Enter")
    await expect(entry).to_be_focused()
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("state.order.day===3 && state.order.packagingId==='satin'")
    assert await frame.evaluate("state.order.quote.totalCents") == price
    for _ in range(4):
        await frame.locator("#advanceBtn").press("Enter")
    await expect(frame.locator("#orderBox")).to_contain_text("已送达")
    await expect(frame.locator("#orderBox .card")).to_contain_text("卡片测试")


async def verify_renovation(frame, asset_id):
    for layout, count in (("one", 5), ("two", 6), ("three", 9), ("four", 10)):
        chip = frame.locator(f'[data-layout="{layout}"]')
        await chip.press("Enter")
        await expect(chip).to_be_focused()
        await expect(frame.locator("[data-room]")).to_have_count(count)
        assert await frame.evaluate("""() => [...document.querySelectorAll('[data-room]')].every(
            b=>b.offsetWidth>=40 && b.offsetHeight>=44 && b.scrollWidth<=b.offsetWidth)""")
    room = frame.locator('[data-room="c"]')
    quote = await frame.evaluate("computeQuote().total")
    await room.press("Enter")
    await expect(room).to_be_focused()
    await expect(frame.locator('[data-kind="bedroom"][aria-pressed="false"]')).to_have_count(4)
    assert await frame.evaluate("computeQuote().total") < quote
    await frame.locator('[data-space="bedroom"]').press("Space")
    assert await frame.evaluate("computeQuote().total") == quote
    for _ in range(6):
        await frame.locator("#clockDayBtn").press("Enter")
    assert await frame.evaluate("firstDay()===6")
    booked = await pick_day(frame)
    assert booked[0] >= 6
    await frame.locator("#orderBtn").press("Enter")
    await expect(frame.locator(".slot.mine")).to_be_disabled()
    new = await pick_day(frame, last=True)
    await frame.locator("#rescheduleBtn").press("Enter")
    assert await frame.evaluate("[state.order.day,state.order.hour]") == new != booked
    await frame.locator('[data-room="p"]').press("Enter")
    assert await frame.evaluate("computeQuote().total") > quote
    await frame.locator("#advanceBtn").press("Enter")
    for stage in range(6):
        advance, accept = frame.locator("#advanceBtn"), frame.locator("#acceptBtn")
        await expect(advance).to_be_disabled()
        if stage in (1, 2):
            await expect(accept).to_be_disabled()
            await frame.locator("#confirmExtraBtn" if stage == 1 else "#rejectExtraBtn").press("Enter")
        await expect(accept).to_be_focused()
        await accept.press("Enter")
        await expect(advance).to_be_focused()
        await advance.press("Enter")
    await expect(frame.get_by_role("progressbar")).to_have_attribute("aria-valuenow", "100")
    assert await frame.evaluate("orderTotalCents(state.order)") == quote + 185000
    await pick_day(frame)
    await frame.locator("#orderBtn").press("Enter")
    assert await frame.evaluate("state.order.stageIndex===-1 && state.order.extras.length===0")


async def verify_pet_boarding(frame, asset_id):
    await frame.locator('[data-pet="naitang"]').press("Enter")
    place = frame.locator("#place-booking")
    await expect(place).to_be_disabled()
    await frame.locator('[data-pet="ahuang"]').press("Enter")
    await expect(frame.locator('[data-room="dog-standard"]')).to_be_disabled()
    walk = frame.locator('[data-extra="walk"]')
    await walk.press("Space")
    await expect(walk).to_be_focused()
    await frame.locator('[data-pet="tuanzi"]').press("Enter")
    await expect(walk).not_to_be_checked()
    await frame.locator('[data-room="cat-suite"]').press("Enter")
    await expect(place).to_be_disabled()
    await frame.locator("#first-room").press("Enter")
    day = frame.locator('#availability [tabindex="0"]')
    await expect(day).to_be_focused()
    await expect(day).to_have_attribute("data-night", "5")
    await day.press("ArrowDown")
    await expect(day).to_have_attribute("data-night", "12")
    await day.press("ArrowUp")
    await day.press("Enter")
    await frame.locator("#simulate-others").press("Enter")
    await expect(place).to_be_disabled()
    await frame.locator("#reset").press("Enter")
    for _ in range(3):
        await frame.locator("#nights-plus").press("Enter")
    await frame.locator('[data-transport="round"]').press("Enter")
    await place.press("Enter")
    assert await frame.evaluate("state.order.quote.discountCents") == 6160
    assert await frame.evaluate("state.order.quote.totalCents") == 67140
    assert await frame.evaluate("cancelFeeCents(state.order).feeCents") == 0
    for fee in (11088, 11088, 27720):
        await frame.locator("#advance-clock").press("Enter")
        assert await frame.evaluate("cancelFeeCents(state.order).feeCents") == fee
    await frame.locator("#cancel-booking").press("Enter")
    await expect(frame.locator("#order")).to_contain_text("另补 ¥75.78")
    await frame.locator("#reset").press("Enter")
    await frame.locator('[data-extra="groom"]').press("Space")
    await place.press("Enter")
    await frame.locator('[data-pet="ahuang"]').press("Enter")
    await frame.locator('[data-extra="groom"]').press("Space")
    for _ in range(6):
        await frame.locator("#advance-stay").press("Enter")
    await expect(frame.locator(".report")).to_have_count(4)
    await expect(frame.locator(".report").first).to_contain_text("梳毛洗护")
    await expect(frame.locator("#order")).to_contain_text("团子")
    assert await frame.evaluate("!activeStay() && state.order.stage==='done'")
    assert await frame.evaluate("occupiedOn('cat-standard',3)===seedOccupied('cat-standard',3)")
    await frame.locator("#start-offset").select_option(index=13)
    await expect(place).to_be_disabled()
    await expect(frame.locator("#quote-banner")).to_contain_text("不能覆盖")


async def verify_personal_training(frame, asset_id):
    schedule = frame.locator("#schedule")
    entry = schedule.locator('.slot[tabindex="0"]')
    await expect(entry).to_have_count(1)
    await entry.press("End")
    await expect(schedule.locator(".slot:enabled").last).to_be_focused()
    await frame.locator("#next-open").press("Enter")
    await expect(entry).to_be_focused()
    assert await entry.evaluate("b=>b.classList.contains('free')")
    await entry.press("Enter")
    await expect(entry).to_be_focused()
    assert await frame.evaluate("state.pack.remaining===7")
    conflict = await frame.evaluate("""() => {
        const b=state.bookings[0];
        const c=COACHES.find(x=>x.id!==b.coachId && slotState(x.id,b.day,b.hour)==='conflict');
        return [c.id,b.day,b.hour];
    }""")
    coach, day, hour = conflict
    other = frame.locator(f'[data-coach="{coach}"]')
    await other.press("Enter")
    await expect(other).to_be_focused()
    await expect(frame.locator(f'.slot.conflict[data-day="{day}"][data-hour="{hour}"]')).to_be_disabled()
    await frame.locator("[data-cancel]").press("Enter")
    initial = await frame.evaluate("state.pack.remaining")
    assert initial == (8 if day * 24 + hour - 10 >= 12 else 7)
    full = schedule.locator("button.full").first
    await full.press("Enter")
    assert await frame.evaluate("state.pack.remaining") == initial
    await frame.locator("#simulate-cancel").press("Enter")
    assert await frame.evaluate("state.pack.remaining") == initial - 1
    await full.press("Enter")
    assert await frame.evaluate("state.bookings.length===2")
    for _ in range(7):
        await frame.locator("#advance-1d").press("Enter")
    assert await frame.evaluate("state.bookings.length===0 && firstDay()===7")
    await frame.locator("#simulate-cancel").press("Enter")
    assert await frame.evaluate("state.pack.remaining") == initial - 1
    # Two days extend past expiry even when the coach rests on one of them.
    await frame.locator("#advance-1d").press("Enter")
    await expect(schedule.locator(".expired").first).to_be_disabled()
    for _ in range(5):
        await frame.locator("#advance-1d").press("Enter")
    await expect(schedule.locator("button:enabled")).to_have_count(0)
    await expect(frame.locator(".scroll")).to_have_attribute("tabindex", "0")
    renewal = frame.locator('[data-renew="0"]')
    await renewal.press("Enter")
    await expect(renewal).to_be_focused()
    assert await frame.evaluate("state.pack.expiryDayOffset") == 103
    await frame.locator("#next-open").press("Enter")
    await entry.press("Space")
    assert await frame.evaluate("state.pack.remaining") == initial + 8
