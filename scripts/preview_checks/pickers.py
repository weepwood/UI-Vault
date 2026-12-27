import json
import re

from playwright.async_api import expect


async def verify_animated_color_selector(frame, asset_id):
    trigger, radio = frame.locator("#trigger"), frame.get_by_role("radio")
    await trigger.press("Tab")
    await expect(frame.locator(".fmt").first).to_be_focused()
    await trigger.press("Enter")
    await trigger.press("Tab")
    await expect(radio.first).to_be_focused()
    await expect(radio).to_have_count(10)
    for index in range(10):
        active = radio.nth(index)
        await expect(active).to_have_attribute("aria-checked", "true")
        assert await active.evaluate("""el=>{
              const rect=el.getBoundingClientRect(), m=document.querySelector('#marker').getBoundingClientRect();
              const clip=el.closest('.palclip').getBoundingClientRect();
              return m.left >= clip.left-1 && m.right <= clip.right+1 && m.bottom<=clip.bottom+1 &&
                Math.abs(m.left+m.width/2-rect.left-rect.width/2)<1 &&
                Math.abs(m.top+m.height/2-rect.top-rect.height/2)<1;
            }"""), index
        if index < 9:
            await active.press("ArrowRight")
    await radio.last.press("Escape")
    await expect(trigger).to_be_focused()
    await expect(radio).to_have_count(0)
    # Both paths stay in the sandbox and never use the system clipboard.
    await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
            async writeText(s){if(!window.allowed)throw Error('denied'); window.value=s}
        }})""")
    await frame.locator(".fmt").first.click()
    await expect(frame.locator("#manual")).to_have_value("#6E7180")
    await frame.evaluate("window.allowed=true")
    await frame.locator(".fmt").nth(1).click()
    assert await frame.evaluate("window.value") == "rgb(110, 113, 128)"
    await expect(frame.locator("#manual")).to_be_hidden()


async def verify_arc_picker(frame, asset_id):
    box = frame.get_by_role("listbox")
    await expect(box.get_by_role("option")).to_have_count(8)
    assert await box.evaluate("e=>[e,...e.children].filter(el=>el.tabIndex===0).length===1")
    for key, i, label in (("End", 7, "大风"), ("ArrowRight", 7, "大风"),
                          ("ArrowLeft", 6, "疾风"), ("Home", 0, "软风")):
        await box.press(key)
        await expect(box).to_be_focused()
        await expect(box).to_have_attribute("aria-activedescendant", "opt-" + str(i))
        await expect(box.locator('[aria-selected="true"]')).to_contain_text(label)
        await expect(frame.locator("#readout")).to_contain_text(label)
    await box.locator("#opt-1").click()
    await expect(box).to_have_attribute("aria-activedescendant", "opt-1")


async def verify_avatar_group_motion(frame, asset_id):
    more = frame.locator(".more")
    await more.press("Enter")
    await expect(frame.locator(".avatar:visible")).to_have_count(10)
    await expect(more).to_be_focused()
    await more.press("Tab")
    extra = frame.locator(".extra").first
    await expect(extra).to_be_focused()
    await extra.press("Space")
    await expect(extra).to_have_attribute("aria-pressed", "true")
    assert await frame.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    await extra.press("Escape")
    await expect(more).to_be_focused()
    await expect(more).to_have_attribute("aria-expanded", "false")
    await expect(frame.locator(".avatar:visible")).to_have_count(6)


async def verify_draggable_event_timeline(frame, asset_id):
    current = frame.locator('.card[aria-current="true"]')
    for key, i, year in (("End", 7, "2026"), ("Home", 0, "2025"), ("ArrowRight", 1, "2025")):
        await current.press(key)
        await expect(current).to_be_focused()
        await expect(current).to_have_attribute("data-i", str(i))
        await expect(frame.locator(".year.active")).to_have_text(year)
        assert await frame.evaluate("""()=>{
              const frame=document.querySelector('#viewport').getBoundingClientRect();
              const card=document.querySelector('.card[aria-current=true]').getBoundingClientRect();
              return Math.abs(card.x+card.width/2-frame.x-frame.width/2)<1&&
                [...document.querySelectorAll('.year')].every(el=>{
                  const r=el.getBoundingClientRect();return r.left>=frame.left&&r.right<=frame.right&&r.bottom<card.top;
                });
            }""")


async def verify_flight_seat_map(frame, asset_id):
    anchor = frame.locator('.seat[tabindex="0"]')
    await expect(anchor).to_have_attribute("data-id", "1A")
    await anchor.press("ArrowRight")
    await expect(anchor).to_have_attribute("data-id", "1C")
    await anchor.press("Control+End")
    await expect(anchor).to_have_attribute("data-id", "10F")
    for seat in ("10F", "1C", "3D", "6A", "9B"):
        await frame.locator('.seat[data-id="' + seat + '"]').click()
        await expect(anchor).to_have_attribute("data-id", seat)
    await expect(frame.locator("#status")).to_contain_text("最多选 4")
    await expect(frame.locator("#total")).to_have_text("¥360")
    await frame.locator(".chip").first.press("Enter")
    await expect(frame.locator("#total")).to_have_text("¥180")
    await expect(frame.locator(".chip").first).to_be_focused()
    await frame.locator("#clear").press("Enter")
    await expect(anchor).to_be_focused()
    await expect(frame.locator("#total")).to_have_text("¥0")
    await anchor.press("Enter")
    await frame.locator(".chip").press("Enter")
    await expect(anchor).to_be_focused()
    await expect(frame.locator(".chip")).to_have_count(0)


async def verify_hierarchy_resource_tree(frame, asset_id):
    brand = frame.locator('[data-id="brand"]')
    palette = frame.locator('[data-id="palette"]')
    await brand.press("ArrowLeft")
    await expect(brand).to_have_attribute("aria-expanded", "false")
    await expect(brand).to_have_accessible_name(re.compile("含 1 项已选资源"))
    await brand.press("ArrowRight")
    await frame.locator("#target").select_option("media")
    await frame.locator("#move").press("Enter")
    await expect(palette).to_be_focused()
    await expect(brand.locator('[data-id="palette"]')).to_have_count(0)
    await palette.press("Control+z")
    await expect(brand.locator('[data-id="palette"]')).to_have_count(1)
    await expect(frame.locator("#undo")).to_be_disabled()


async def verify_theme_studio_page(frame, asset_id):
    await frame.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{
          async writeText(s){if(!window.copyOK)throw Error('denied'); window.savedTokens=s}
        }})""")
    mode = frame.locator("#modeSeg [aria-checked=true]")
    await mode.press("End")
    await expect(mode).to_have_attribute("data-mode", "dark")
    await expect(mode).to_be_focused()
    await frame.locator('#swatches input[value="46"]').check()
    await frame.locator('input[name="preset"][value="sharp"]').check()
    token_field = frame.locator("#tokOut")
    original = await token_field.text_content()
    assert "--gap: 12px" in original and "--numeric-font: ui-monospace" in original
    for target in ("Home", "End"):
        await mode.press(target)
        hex_color = await frame.locator("#hexOut").text_content()
        await expect(token_field).to_contain_text("--primary: " + hex_color)
        assert await frame.locator("#ctaBtn").evaluate("""(el,hex)=>{
              const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
              ctx.fillStyle=getComputedStyle(el).backgroundColor;
              return ctx.fillStyle.toLowerCase()===hex.toLowerCase();
            }""", hex_color)
    await frame.locator("#saveDraft").click()
    await frame.locator("#resetBtn").click()
    assert await token_field.text_content() != original
    await frame.locator("#loadDraft").click()
    await expect(token_field).to_have_text(original)
    await frame.locator("#copyBtn").click()
    await expect(token_field).to_be_focused()
    assert await frame.evaluate("getSelection().toString()") == original
    await frame.evaluate("window.copyOK=true")
    await frame.locator("#copyBtn").click()
    assert await frame.evaluate("window.savedTokens") == original
    await frame.locator("#deleteDraft").click()
    await expect(frame.locator("#saveDraft")).to_be_focused()


async def verify_orb(frame, asset_id):
    await frame.evaluate("""()=>{
          window.stops=0;
          Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){
            return new Promise(resolve=>{window.grant=()=>resolve({getTracks:()=>[{stop(){++window.stops}}]})});
          }}});
          Object.defineProperty(navigator,'clipboard',{value:{async writeText(){throw Error('denied')}}});
        }""")
    colors = frame.locator("#color-enable")
    dependent = frame.locator("#color-group").locator("[data-color],[data-palette],#color-mix,#color-shell")
    count = await dependent.count()
    assert count > 4
    await expect(colors).to_have_attribute("aria-pressed", "false")
    await expect(dependent.and_(frame.locator(":disabled"))).to_have_count(count)
    await colors.press("Enter")
    await expect(dependent.and_(frame.locator(":disabled"))).to_have_count(0)
    await frame.locator("#color-mix").press("Home")
    await colors.press("Enter")
    await expect(dependent.and_(frame.locator(":disabled"))).to_have_count(count)
    await expect(frame.locator("#color-mix")).to_have_value("0")
    await expect(frame.locator("#color-random")).to_be_enabled()
    mic = frame.locator("#mic-toggle")
    await expect(frame.locator("#mic-gain")).to_be_disabled()
    await mic.click()
    await expect(mic).to_have_attribute("aria-busy", "true")
    await mic.press("Enter")
    await frame.evaluate("window.grant()")
    await frame.wait_for_function("window.stops === 1")
    await expect(mic).to_have_attribute("aria-pressed", "false")
    await expect(mic).to_have_attribute("aria-busy", "false")
    await frame.evaluate("""()=>{
          window.closes=0;
          navigator.mediaDevices.getUserMedia=async()=>{
            const track=new EventTarget();
            track.stop=()=>{++window.stops};
            window.ended=()=>track.dispatchEvent(new Event('ended'));
            return {getTracks:()=>[track], getAudioTracks:()=>[track]};
          };
          window.AudioContext=class {
            sampleRate=44100;
            createAnalyser(){return {frequencyBinCount:512,getByteFrequencyData(data){data.fill(0)}}}
            createMediaStreamSource(){return {connect(){}}}
            async close(){++window.closes}
          };
        }""")
    await mic.click()
    await expect(mic).to_have_attribute("aria-pressed", "true")
    await expect(frame.locator("#mic-gain")).to_be_enabled()
    await frame.evaluate("window.ended()")
    await expect(mic).to_have_attribute("aria-pressed", "false")
    await expect(frame.locator("#mic-gain")).to_be_disabled()
    assert await frame.evaluate("window.stops === 2 && window.closes === 1")
    await frame.evaluate("""()=>{
          navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')};
        }""")
    await mic.click()
    await expect(frame.locator("#mic-status")).to_have_text("权限被拒绝")
    await expect(mic).to_have_attribute("aria-busy", "false")
    await frame.locator('[data-theme-preset="sand"]').click()
    await frame.locator("#export-open").click()
    await frame.locator('[data-export="json"]').click()
    field = frame.locator("#export-text")
    value = json.loads(await field.input_value())
    assert value["theme"] == "sand"
    assert value["showcase"] == ("dialog" if asset_id.endswith("-dialog") else "orb")
    await frame.locator("#export-copy").click()
    await expect(frame.locator("#export-hint")).to_contain_text("手动复制")
    assert await field.evaluate("el=>el.selectionStart===0&&el.selectionEnd===el.value.length")
    await frame.locator('[data-export="page"]').click()
    assert await field.evaluate("""el=>{
          const root=new DOMParser().parseFromString(el.value,'text/html');
          return root.querySelector('#mic-toggle').getAttribute('aria-pressed')==='false' &&
            root.querySelector('#mic-gain').disabled && root.querySelector('#color-mix').disabled &&
            !root.querySelector('dialog[open]') &&
            root.querySelector('#export-copy').textContent==='复制';
        }""")
    await frame.locator("#export-close").click()
    await expect(frame.locator("#export-sheet")).to_be_hidden()


async def verify_continuous_progress_panel(frame, asset_id):
    head = frame.locator(".head")
    lessons = frame.locator(".natural input")
    await expect(frame.locator("#reverse")).to_have_attribute("aria-disabled", "true")
    await expect(frame.locator("#reset")).to_have_attribute("aria-disabled", "true")
    await lessons.first.check()
    await lessons.last.check()
    await expect(frame.locator(".track")).to_have_attribute("aria-valuenow", "7")
    await head.press("Enter")
    await expect(head).to_have_attribute("aria-expanded", "false")
    assert await frame.locator(".natural").evaluate("e=>e.inert")
    await frame.locator("#mode").select_option("spring")
    await head.press("Space")
    await expect(frame.locator("#total")).to_have_text("7 / 40")
    await frame.locator("#reset").click()
    await expect(frame.locator("#total")).to_have_text("0 / 40")
