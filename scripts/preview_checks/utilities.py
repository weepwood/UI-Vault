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


async def verify_flight_checkin(frame, asset_id):
    await expect(frame.locator("#confirmDoc")).to_be_visible()
    await expect(frame.locator("#steps [aria-current]")).to_have_text("1确认行程")
    await expect(frame.locator("#prevBtn")).to_be_disabled()
    advance = frame.locator("#nextBtn")
    await advance.press("Enter")
    await expect(frame.locator("#confirmDoc")).to_be_focused()
    await frame.locator("#confirmDoc").press("Space")
    await frame.locator("#confirmDanger").press("Space")
    await advance.press("Enter")
    seats = frame.locator("#cabinGrid button")
    await expect(seats).to_have_count(84)
    assert await seats.evaluate_all("""cells=>cells.every(b=>{
        const box=b.getBoundingClientRect();
        return box.width>=24 && box.left>=0 && box.right<=innerWidth;
    })""")
    entry = frame.locator('#cabinGrid [tabindex="0"]:enabled')
    await expect(entry).to_have_count(1)
    await entry.press("Control+End")
    await expect(frame.locator(".seat:enabled").last).to_be_focused()
    await entry.press("Control+Home")
    await expect(frame.locator(".seat:enabled").first).to_be_focused()
    exit_seats = frame.locator('.seat[data-zone="exit"]:enabled')
    await exit_seats.first.press("Space")
    await expect(exit_seats.first).to_be_focused()
    await advance.press("Enter")
    await expect(frame.locator("#exitAck")).to_be_focused()
    await frame.locator("#exitAck").press("Space")
    await exit_seats.first.press("ArrowRight")
    await expect(exit_seats.nth(1)).to_be_focused()
    await entry.press("Enter")
    await expect(frame.locator("#exitAck")).not_to_be_checked()
    await frame.locator("#exitAck").press("Space")
    await advance.press("Enter")
    for kind in ("kg", "piece"):
        plus = frame.locator(f'[data-stepper="{kind}"][data-delta="1"]')
        await plus.press("Enter")
        await expect(plus).to_be_focused()
    assert await frame.evaluate("totalFee()") == 345
    await advance.press("Enter")
    await frame.locator("#simulate-close").press("Enter")
    await expect(advance).to_be_disabled()
    await frame.locator("#new-window").press("Enter")
    await expect(advance).to_be_enabled()
    await advance.press("Enter")
    await expect(frame.locator("#pass")).to_be_focused()
    await expect(frame.locator("#steps button:enabled")).to_have_count(0)
    assert await frame.evaluate("state.checkedIn && totalFee()===345")
    await frame.locator("#prevBtn").press("Enter")
    await expect(frame.locator("#confirmDoc")).not_to_be_checked()
    assert await frame.evaluate("!state.checkedIn && !state.seat && totalFee()===0")
    for field in ("confirmDoc", "confirmDanger"):
        await frame.locator("#" + field).press("Space")
    await advance.press("Enter")
    await frame.locator("#randomSeat").press("Space")
    await expect(frame.locator("#randomSeat")).to_be_focused()
    for _ in range(3):
        await advance.press("Enter")
    await expect(frame.locator("#pass")).to_be_visible()
    assert await frame.evaluate("""state.checkedIn && !state.randomSeat &&
        !OCCUPIED.has(state.seat) && seatZone(parseInt(state.seat)).id==='free'""")


async def verify_order_timeline(frame, asset_id):
    node = frame.locator(".node-btn[tabindex='0']")
    await node.press("Home")
    await node.press("Space")
    await expect(node).to_have_attribute("aria-expanded", "true")
    await node.press("End")
    await expect(node).to_have_attribute("data-index", "6")
    before = await frame.evaluate("etaTime()")
    await frame.locator("#auto-toggle").press("Space")
    await frame.locator("#inject-return-btn").press("Enter")
    await expect(frame.locator("#auto-toggle")).not_to_be_checked()
    await expect(frame.locator("#advance-btn")).to_be_disabled()
    await frame.locator("#delay-range").press("ArrowRight")
    assert await frame.evaluate("etaTime()") == before + 32 * 3600000
    assert await frame.evaluate("remainingHours()") == 53
    await frame.locator("#keep-delay").press("Enter")
    assert await frame.evaluate("remainingHours()") == 21
    assert await frame.evaluate("etaTime()") == before + 32 * 3600000
    await frame.locator("#advance-btn").press("Enter")
    await frame.locator("#inject-delay-btn").press("Enter")
    await frame.locator("#resolve-btn").press("Enter")
    assert await frame.evaluate("etaTime()") == before + 32 * 3600000
    for _ in range(2):
        await frame.locator("#advance-btn").press("Enter")
    await expect(frame.locator("#progress-fill")).to_have_attribute("aria-valuenow", "100")
    await expect(frame.locator(".node.done")).to_have_count(7)
    await expect(frame.locator(".node-btn[aria-current]")).to_have_count(0)
    await expect(frame.locator("#eta-sub")).to_contain_text("12月9日 21:00")
    assert await frame.evaluate("""() => [...document.querySelectorAll('.node-btn')].every(
        b=>document.getElementById(b.getAttribute('aria-controls')).hidden===(b.ariaExpanded==='false'))""")
    await frame.locator("#reset-btn").press("Enter")
    assert await frame.evaluate("etaTime()") == before
    await expect(frame.locator("#delay-range")).to_have_value("12")


async def verify_map_cluster(frame, asset_id):
    markers = frame.locator('#markerLayer [tabindex="0"]')
    items = frame.locator("#storeList .store-item")
    choice = frame.locator('#storeList [tabindex="0"]')
    await expect(markers).to_have_count(1)
    await expect(choice).to_have_count(1)
    await expect(items).to_have_count(120)
    initial = await frame.evaluate("viewport.k")
    await frame.locator("#map").press("-")
    assert await frame.evaluate("viewport.k") <= initial
    await frame.locator("#map").press("0")
    await expect(frame.locator("#visibleCount")).to_have_text("120")
    await markers.press("Enter")
    await expect(markers).to_be_focused()
    assert await frame.evaluate("viewport.k") > initial
    await choice.press("End")
    await expect(items.last).to_be_focused()
    await choice.press("Home")
    await choice.press("ArrowDown")
    await choice.press("Enter")
    await expect(items.nth(1)).to_have_attribute("aria-selected", "true")
    await expect(frame.locator(".marker.selected")).to_have_count(1)
    assert await frame.evaluate("""() => {
        const bounds=visibleBounds();
        return Number($('visibleCount').textContent)===stores.filter(s=>s.x>=bounds.left&&s.x<=bounds.right&&
          s.y>=bounds.top&&s.y<=bounds.bottom).length && !!selectedId &&
          markerLayer.querySelector('.marker.selected').dataset.storeId===selectedId;
    }""")
    await frame.locator("#searchInput").fill("没有这样的店")
    await expect(items).to_have_count(0)
    await expect(frame.locator("#visibleCount")).to_have_text("0")
    assert await frame.evaluate("selectedId===null")
    await frame.locator("#resetMap").press("Enter")
    await frame.locator("#clusteringEnabled").press("Space")
    await expect(frame.locator(".marker")).to_have_count(120)
    await expect(markers).to_have_count(1)
    await markers.press("End")
    await markers.press("Enter")
    await expect(choice).to_have_attribute("aria-selected", "true")
    await frame.locator("#resetMap").press("Enter")
    await expect(items).to_have_count(120)


async def verify_timer(frame, asset_id):
    stage = frame.locator("#timerStage")
    start, pause = frame.locator("#startBtn"), frame.locator("#pauseBtn")
    assert await frame.evaluate("tickTimer===null")
    await start.press("Space")
    await expect(pause).to_be_focused()
    # Cross the deadline between refreshes, just before Pause is dispatched.
    await frame.evaluate("() => {state.deadlineAt=Date.now()-1;pauseTimer();tick();tick()}")
    await expect(stage).to_have_attribute("data-phase", "finished")
    assert await frame.evaluate("state.counters.finishTotal") == 1
    await expect(start).to_be_focused()
    await frame.locator("#modeGroup button").last.press("Enter")
    await start.press("Enter")
    await frame.evaluate("() => {state.startedAt=Date.now()-state.totalMs-1000;tick();tick()}")
    assert await frame.evaluate("state.counters.finishTotal===2 && state.phase==='running'")
    await pause.press("Enter")
    assert await frame.evaluate("state.frozenMs>=11000 && tickTimer===null")
    await start.press("Enter")
    await expect(stage).to_have_attribute("data-phase", "running")
    assert await frame.evaluate("state.counters.resumeTotal===1 && state.counters.finishTotal===2")
    await frame.locator("#presetGroup button").last.press("Enter")
    await frame.locator("#modeGroup button").first.press("Enter")
    await expect(stage).to_have_attribute("data-phase", "idle")
    await expect(frame.locator("#segments .value").first).to_have_text("3")
    await frame.locator("#reduceGroup button").last.press("Space")
    await start.press("Enter")
    await frame.locator("#tickGroup button").last.press("Enter")
    assert await frame.evaluate("state.tickMs===1000 && state.reduceMotion")
    await frame.locator("#resetBtn").press("Enter")
    await expect(start).to_be_focused()
    assert await frame.evaluate("tickTimer===null")
    h, m, s = (frame.locator("#duration-" + key) for key in "hms")
    await h.fill("25")
    await m.fill("1")
    await s.fill("02")
    await s.press("Enter")
    assert await frame.evaluate("state.totalMs") == 90062000
    await start.press("Enter")
    await m.fill("61")
    await m.press("Enter")
    await expect(m).to_have_attribute("aria-invalid", "true")
    await expect(stage).to_have_attribute("data-phase", "running")
    await m.press("Escape")
    await expect(m).to_have_value("01")
    await frame.locator("#presetGroup button").first.press("Enter")
    await expect(h).to_have_value("00")
    await expect(s).to_have_value("10")
    await expect(stage).to_have_attribute("data-phase", "idle")


async def verify_smart_home(frame, asset_id):
    await expect(frame.locator("svg.interior")).to_have_count(3)
    await expect(frame.locator("#rooms .switch")).to_have_count(13)
    await expect(frame.locator("#rooms .switch:disabled")).to_have_count(2)
    await frame.locator("#simspeed").press("Home")
    assert await frame.evaluate("simulation===null")
    movie = frame.locator('[data-scene="movie"]')
    await movie.press("Enter")
    await expect(movie).to_be_focused()
    await expect(movie).to_have_attribute("aria-pressed", "true")
    await expect(frame.locator('[data-device="living-curtain"] .switch')).to_have_attribute("aria-checked", "false")
    await expect(frame.locator('[data-room="living"] .left')).to_have_attribute("width", "36")
    main = frame.locator("#s-living-main-brightness")
    await main.press("ArrowRight")
    await expect(main).to_have_value("20")
    await expect(movie).to_have_attribute("aria-pressed", "false")
    await frame.locator("#undo-btn").press("Enter")
    await expect(main).to_have_value("20")
    await expect(frame.locator("#s-living-curtain-open")).to_have_value("70")
    await frame.locator('[data-scene="sleep"]').press("Space")
    await expect(frame.locator("#log")).to_contain_text("离线，已跳过")
    await expect(frame.locator("#s-bed-lamp-brightness")).to_have_value("20")
    hot = frame.locator('[data-rule="hot-ac"] .switch')
    await frame.locator('[data-sensor="hot"]').press("Enter")
    await expect(frame.locator("#log")).to_contain_text("已停用")
    await hot.press("Enter")
    await expect(hot).to_be_focused()
    await frame.locator('[data-sensor="hot"]').press("Enter")
    await expect(frame.locator("#s-living-ac-temp")).to_have_value("24")
    assert await frame.evaluate("""() => {
      const s=freshState(),rate=totalPower(s)/60000,prior=s.todayKwh;
      s.simMinutes=1434;
      tickEnergy(s,30);
      return Math.abs(s.previousKwh-prior-6*rate)<1e-9 && Math.abs(s.todayKwh-24*rate)<1e-9;
    }""")
    await frame.locator("#tariff").press("End")
    await frame.locator("#reset-btn").press("Enter")
    await expect(frame.locator("#tariff")).to_have_value("60")
    await expect(frame.locator("#simspeed")).to_have_value("30")
    await expect(frame.locator("#s-living-main-brightness")).to_have_value("80")
    await frame.locator('[data-scene="home"]').press("Space")


async def verify_prize_wheel(frame, asset_id):
    await frame.locator("#pityRange").press("Home")
    assert await frame.evaluate("PARAMS.pityThreshold") == 5
    assert await frame.evaluate("""() => {
        const rng=Math.random;
        try {
            Math.random=()=>0;
            for(let i=0;i<4;i++)spinWheel();
            return state.pityCount===4&&isPityDraw()&&state.history.length===4;
        } finally {Math.random=rng}
    }""")
    await expect(frame.locator("#nextPool")).to_contain_text("保底池")
    row = frame.locator('#oddsBody [data-prize="jackpot"]')
    await expect(row.locator("td").nth(1)).to_have_text("8.3%")
    spin = frame.locator("#spinBtn")
    await spin.press("Enter")
    await expect(spin).to_be_focused()
    await expect(frame.locator("#pityHits")).to_have_text("1")
    assert await frame.evaluate("""() => {
        const sector=sectorAngles().find(s=>s.prize===state.lastResult);
        const point=new DOMPoint(...polar(200,200,150,sector.center)).matrixTransform($('wheelRotor').getScreenCTM());
        const rect=$('wheel').getBoundingClientRect();
        return Math.abs(point.x-rect.left-rect.width/2)<1 && point.y<rect.top+rect.height/2 &&
            state.history[0].pity && state.chances===7;
    }""")
    await frame.evaluate("() => {for(let i=0;i<8;i++)spinWheel()}")
    await expect(spin).to_have_attribute("aria-disabled", "true")
    await expect(frame.locator("#history li")).to_have_count(12)
    await expect(frame.locator("#history")).to_have_attribute("tabindex", "0")
    await frame.locator("#addBtn").press("Space")
    await expect(spin).to_have_attribute("aria-disabled", "false")
    await frame.locator("#resetBtn").press("Enter")
    await expect(frame.locator("#history li")).to_have_count(0)
    await expect(frame.locator("#chances")).to_have_text("12")


async def verify_pet_adoption(frame, asset_id):
    dog = frame.locator('[data-pet="p02"]')
    kitten = frame.locator('[data-pet="p01"]')
    action = dog.locator(".compare")
    await action.press("Enter")
    await expect(action).to_be_focused()
    await kitten.locator(".compare").press("Space")
    await expect(frame.locator("#compareBody thead svg")).to_have_count(2)
    cats = frame.locator("#speciesChips").get_by_role("button", name="猫", exact=True)
    await cats.press("Enter")
    await expect(cats).to_be_focused()
    await expect(dog).to_have_count(0)
    await frame.locator("#shortlist button").first.press("Enter")
    await expect(frame.locator("#shortlist button").first).to_be_focused()
    await frame.locator("#clearFilters").press("Enter")
    await dog.locator(".primary").press("Enter")
    await expect(frame.locator("#applyTitle")).to_be_focused()
    fields = frame.locator("#applyBody input")
    nav = frame.locator("#applyNav .primary")
    for field, value in enumerate(["模拟姓名", "13900000000", "示例城市"]):
        await fields.nth(field).fill(value)
    await nav.press("Enter")
    await nav.press("Enter")
    housing = frame.locator("#applyBody select").first
    await expect(housing).to_have_attribute("aria-invalid", "true")
    await expect(housing).to_be_focused()
    await housing.select_option("house")
    await nav.press("Enter")
    await fields.first.check()
    await nav.press("Enter")
    await frame.locator("#advanceReview").press("Enter")
    await kitten.locator(".primary").press("Enter")
    await expect(frame.locator("#reviewTitle")).to_contain_text("阿黄 · 资料审核")
    await expect(frame.locator("#reviewNotice")).to_contain_text("撤回")
    await expect(frame.locator("#applyNav button")).to_have_count(0)
    for _ in range(3):
        await frame.locator("#advanceReview").press("Space")
    await expect(frame.locator("#autoReview")).to_be_disabled()
    await expect(frame.locator("#reviewTitle")).to_be_focused()
    await frame.locator("#withdraw").press("Enter")
    await expect(fields.first).not_to_be_checked()
    await expect(fields.first).to_be_focused()
    await frame.locator("#onlyFav").check()
    await dog.locator(".favorite").press("Space")
    await expect(frame.locator("#emptyState")).to_be_visible()
    await expect(frame.locator("#onlyFav")).to_be_focused()
