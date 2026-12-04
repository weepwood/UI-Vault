"""Targeted real-browser checks for the Designed to Scale studies and the editor layout.
Run after building dist: python scripts/visual-designed-to-scale.py --browser chromium
Screenshots are optional private evidence; do not commit them.
"""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def no_overflow(frame):
    assert frame.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), "horizontal overflow"

def settled(frame, opened):
    frame.wait_for_function("opened => Math.abs(h-(opened?H:0))<0.1 && Math.abs(v)<0.8", arg=opened)

def progress(page, origin, output, reduced=False):
    page.goto(origin+"?asset=continuous-progress-panel", wait_until="domcontentloaded")
    iframe=page.locator('#preview-stage iframe[data-preview-frame="local"]')
    iframe.wait_for()
    assert 'allow-same-origin' not in (iframe.get_attribute('sandbox') or '')
    frame=iframe.element_handle().content_frame()
    head=frame.locator('.head')
    expect(head).to_have_attribute('aria-expanded','true')
    no_overflow(frame)
    assert frame.locator('.lesson').count()==9
    expect(frame.locator('#mode')).to_have_value('css')
    bottom=frame.locator('.panel').evaluate('e=>e.getBoundingClientRect().bottom')
    frame.locator('.lesson input').first.check()
    expect(frame.locator('#total')).to_have_text('3 / 40')
    expect(frame.locator('.track')).to_have_attribute('aria-valuenow','3')
    head.press('Enter')
    settled(frame, False)
    expect(head).to_have_attribute('aria-expanded','false')
    assert frame.evaluate("natural.inert && document.activeElement===head")
    assert frame.locator(".fold").evaluate("e=>e.getBoundingClientRect().height")<0.1
    assert abs(frame.locator('.panel').evaluate('e=>e.getBoundingClientRect().bottom')-bottom)<1
    head.press('Space')
    settled(frame, True)
    if not reduced:
        transition=frame.locator('.fold').evaluate("e=>[getComputedStyle(e).transitionProperty,getComputedStyle(e).transitionDuration,getComputedStyle(e).transitionTimingFunction]")
        assert transition==['grid-template-rows','0.34s','cubic-bezier(0.2, 0.7, 0.2, 1)'],transition
        frame.evaluate("toggle()")
        frame.wait_for_function("h < H-5 && h>5 && v < -1")
        # Native CSS reverse: an in-flight grid transition uses the browser's shortening rule.
        reversal=frame.evaluate("""() => {
          const before=fold.getBoundingClientRect().height;
          toggle();void fold.offsetHeight;
          const a=fold.getAnimations().find(a=>a.transitionProperty==='grid-template-rows');
          return {before,after:fold.getBoundingClientRect().height,duration:a?.effect.getTiming().duration};
        }""")
        assert abs(reversal['after']-reversal['before'])<2,reversal
        assert 0<reversal['duration']<340,reversal
        settled(frame, True)
        frame.wait_for_function("raf===0",timeout=4000)
        frame.locator('#mode').select_option('spring')
        frame.evaluate("""() => { toggle(); }""")
        frame.wait_for_function("h < H-5 && h>5 && v < -1")
        state=frame.evaluate("() => { const before=[h,v]; toggle(); return {before,after:[h,v]}; }")
        assert state['before']==state['after'], state
        settled(frame, True)
        frame.wait_for_function("raf===0",timeout=4000)
        frame.locator('#mode').select_option('css')
        head.click()
        settled(frame, False)
        head.click()
        settled(frame, True)
        frame.wait_for_function("raf===0",timeout=4000)
    else:
        assert frame.evaluate("raf===0 && h===H && v===0")
    reset=frame.locator('#reset')
    expect(reset).to_have_attribute('aria-disabled','false')
    reset.click()
    expect(frame.locator('#total')).to_have_text('0 / 40')
    expect(frame.locator('.track')).to_have_attribute('aria-valuenow','0')
    assert frame.locator('.lesson input:checked').count()==0
    expect(head).to_have_attribute('aria-expanded','true')
    expect(reset).to_have_attribute('aria-disabled','true')
    reverse=frame.locator('#reverse')
    if reduced:
        expect(reverse).to_have_attribute('aria-disabled','true')
        assert frame.evaluate("reverseTimer===0 && remaining===0 && raf===0")
    else:
        frame.locator('#speed').select_option('0.25')
        reverse.click()
        expect(reverse).to_have_text('停止反向演示')
        reverse.click()
        assert frame.evaluate("reverseTimer===0 && remaining===0")
        reverse.click()
        expect(reverse).to_have_text('停止反向演示')
        head.click()
        assert frame.evaluate("reverseTimer===0 && remaining===0")
        frame.locator('#speed').select_option('1')
        if head.get_attribute('aria-expanded')=='false':
            head.click()
        settled(frame, True)
        frame.locator('#anchor').select_option('top')
        stable_top=frame.locator('.panel').evaluate('e=>e.getBoundingClientRect().top')
        head.click()
        settled(frame, False)
        assert abs(frame.locator('.panel').evaluate('e=>e.getBoundingClientRect().top')-stable_top)<1
        head.click()
        settled(frame, True)
        frame.locator('#anchor').select_option('bottom')
    if output:
        page.screenshot(path=str(output))
    print("PASS progress iframe, progress semantics, keyboard, anchor, motion and idle", "reduced" if reduced else "normal",flush=True)

def editor(page, origin, output):
    page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
    iframe=page.locator('#preview-stage iframe[data-preview-frame="local"]')
    expect(iframe).to_have_attribute('src',re.compile(r'demos/layouts/editor-shell/index\.html'))
    frame=iframe.element_handle().content_frame()
    expect(frame.locator('#code')).to_contain_text('designSystem')
    expect(frame.get_by_role('tab',selected=True)).to_have_text('design.ts')
    no_overflow(frame)
    if output:
        iframe.screenshot(path=str(output))
    frame.get_by_role('button',name='Card.vue').click()
    expect(frame.get_by_role('tab',selected=True)).to_have_text('Card.vue')
    expect(frame.locator('#filename')).to_have_text('Card.vue')
    expect(frame.locator('#language')).to_have_text('Vue · UTF-8')
    expect(frame.locator('#code')).to_contain_text('<section class="panel">')
    assert frame.locator('#code section').count()==0
    frame.get_by_role('tab',selected=True).press('Home')
    expect(frame.get_by_role('tab',selected=True)).to_have_text('design.ts')
    frame.get_by_role('tab',selected=True).press('ArrowRight')
    expect(frame.get_by_role('tab',selected=True)).to_have_text('tokens.css')
    expect(frame.get_by_role('tab',selected=True)).to_be_focused()
    frame.get_by_role('tab',selected=True).press('Tab')
    expect(frame.get_by_role('tabpanel')).to_be_focused()
    frame.locator('#toggle-files').click()
    expect(frame.locator('#explorer')).to_be_hidden()
    frame.locator('#find-file').click()
    query=frame.locator('#query')
    expect(query).to_be_focused()
    query.fill('missing file')
    expect(frame.locator('#results')).to_have_text('没有匹配的文件')
    expect(frame.get_by_role('tab',selected=True)).to_have_text('tokens.css')
    query.fill('button')
    query.press('Enter')
    expect(frame.get_by_role('tab',selected=True)).to_have_text('Button.vue')
    expect(frame.get_by_role('tab',selected=True)).to_be_focused()
    frame.locator('#find-file').click()
    query.press('Escape')
    expect(query).to_have_value('')
    assert frame.locator('.file:visible').count()==5
    expect(frame.get_by_role('tab',selected=True)).to_have_text('Button.vue')
    # Copyable asset works alone as well as within the sandbox.
    page.goto(origin+'demos/layouts/editor-shell/index.html',wait_until='domcontentloaded')
    page.get_by_role('tab',name='README.md').click()
    expect(page.get_by_role('tabpanel')).to_contain_text('Quiet Workspace')
    print("PASS editor iframe and standalone, file search, source, ARIA and keyboard",flush=True)

def editor_languages(browser,origin):
    for width in (1440,390,320):
        with browser.new_context(viewport={"width":width,"height":800},color_scheme="dark") as ctx:
            page=ctx.new_page()
            page.goto(origin+"demos/layouts/editor-shell/index.html")
            page.locator("#find-file").click()
            page.locator("#query").fill("Card")
            page.locator("#query").press("Enter")
            expect(page.locator("#filename")).to_have_text("Card.vue")
            expect(page.locator("#tab-card")).to_be_focused()
            for style in ("industrial","apple","fluent","grid"):
                page.locator("#style").select_option(style)
                for theme in ("light","dark"):
                    page.locator("#theme").select_option(theme)
                    expect(page.locator("html")).to_have_attribute("data-theme",theme)
                    expect(page.locator("#filename")).to_have_text("Card.vue")
                    expect(page.locator("#code")).to_be_visible()
                    no_overflow(page)
                page.locator("#find-file").click()
                expect(page.locator("#query")).to_have_value("Card")
                assert page.locator("#clear").evaluate("e=>getComputedStyle(e).whiteSpace==='nowrap'&&e.scrollWidth<=e.clientWidth+1")
                page.locator("#query").evaluate("""e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',isComposing:true,bubbles:true}))""")
                expect(page.locator("#query")).to_have_value("Card")
                if width<660:
                    expect(page.locator(".main")).to_be_hidden()
                    page.locator("#query").press("Escape")
                    expect(page.locator("#query")).to_have_value("")
                    page.locator("#query").press("Escape")
                    expect(page.locator("#toggle-files")).to_be_focused()
                    page.locator("#find-file").click()
                    page.locator("#query").fill("Card")
                    page.locator("#query").press("Enter")
                else:
                    page.locator("#toggle-files").click()
                    expect(page.locator("#explorer")).to_be_hidden()
            page.locator("#theme").select_option("system")
            page.emulate_media(color_scheme="light")
            expect(page.locator("html")).to_have_attribute("data-theme","light")
            # Resize with separate desktop and narrow disclosure state.
            page.set_viewport_size({"width":900,"height":800})
            page.locator("#find-file").click()
            expect(page.locator("#explorer")).to_be_visible()
            page.set_viewport_size({"width":320,"height":760})
            expect(page.locator("#explorer")).to_be_hidden()
            expect(page.locator("#toggle-files")).to_be_focused()
            page.set_viewport_size({"width":900,"height":800})
            expect(page.locator("#explorer")).to_be_visible()
            expect(page.locator("#filename")).to_have_text("Card.vue")
            print("PASS editor languages",width,flush=True)


def atlas(page, origin, output):
    page.goto(origin+"?asset=designed-to-scale-atlas",wait_until="domcontentloaded")
    iframe=page.locator('#preview-stage iframe[data-preview-frame="local"]')
    iframe.wait_for()
    assert 'allow-same-origin' not in (iframe.get_attribute('sandbox') or '')
    frame=iframe.element_handle().content_frame()
    expect(frame.locator('#title')).not_to_be_empty()
    expect(frame.locator('#nodes > *').first).to_be_visible()
    no_overflow(frame)
    frame.evaluate("window.__firstNode=document.querySelector('#nodes > *')")
    button=frame.locator('#next')
    expect(button).to_have_css('background-color','rgb(207, 227, 178)')
    expect(button).to_have_css('border-radius','8px')
    button.hover()
    box=button.bounding_box()
    page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
    page.mouse.down()
    expect(button).to_have_css('transform','matrix(1, 0, 0, 1, 1, 1.5)')
    expect(button).to_have_css('box-shadow','none')
    page.mouse.up()
    assert frame.evaluate("window.__firstNode===document.querySelector('#nodes > *')")
    frame.locator('#play').click()
    expect(frame.locator('#play')).to_have_attribute('aria-label','播放')
    before=frame.evaluate("clock")
    page.wait_for_timeout(180)
    assert frame.evaluate("clock")==before
    frame.locator('#play').click()
    frame.wait_for_function("clock>0")
    frame.locator('#theme').click()
    expect(frame.locator('html')).to_have_attribute('data-theme','dark')
    frame.locator('#zoom').click()
    frame.wait_for_function("camera.w<950")
    frame.locator('#fit').click()
    frame.wait_for_function("Math.abs(camera.w-960)<1")
    if output:
        page.screenshot(path=str(output))
    print("PASS atlas iframe, node identity, playback, theme and camera",flush=True)

def mobile(browser, origin, out):
    ctx=browser.new_context(viewport={"width":390,"height":844},is_mobile=False,locale="zh-CN",reduced_motion="reduce")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    try:
        for slug,relative,selector in [
            ("progress","demos/effects/continuous-progress-panel/index.html",".head"),
            ("atlas","demos/experiments/designed-to-scale-atlas/index.html","#theme")
        ]:
            page.goto(origin+relative,wait_until="domcontentloaded")
            page.locator(selector).click()
            no_overflow(page)
            if out:
                page.screenshot(path=str(out/f"mobile-{slug}.png"),full_page=True)
        assert not errors,errors
    finally:
        ctx.close()
    print("PASS 390px standalone previews, reduced motion and no horizontal overflow",flush=True)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--browser",choices=["chromium","firefox","webkit"],default="chromium")
    parser.add_argument("--output",type=Path)
    parser.add_argument("--executable-path",type=Path,help="Use a locally installed browser binary")
    args=parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True,exist_ok=True)
    assert (ROOT/"dist/index.html").exists(),"Build dist first"
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as p:
            browser=getattr(p,args.browser).launch(executable_path=args.executable_path)
            try:
                for reduced in (False,True):
                    ctx=browser.new_context(viewport={"width":1440,"height":900},locale="zh-CN",reduced_motion="reduce" if reduced else "no-preference")
                    page=ctx.new_page()
                    errors=[]
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    try:
                        progress(page,origin,args.output/("progress-reduced.png" if reduced else "progress.png") if args.output else None,reduced)
                        if not reduced:
                            editor(page,origin,args.output/"editor.png" if args.output else None)
                            atlas(page,origin,args.output/"atlas.png" if args.output else None)
                        assert not errors,errors
                    finally:
                        ctx.close()
                editor_languages(browser,origin)
                mobile(browser,origin,args.output)
                print("PASS",args.browser,browser.version,flush=True)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__=="__main__":
    main()
