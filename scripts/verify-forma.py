"""Exercise the built exhibit in the real workbench, including its WebGL 2 fallback.

Run after npm run build. Count the sculpture's draw calls inside the sandbox,
without replacing requestAnimationFrame or asking the app to expose test state.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
URL = "?asset=immersive-3d-forma"
COUNT = """{
    const gl=globalThis.WebGL2RenderingContext?.prototype;
    window.sculptureDraws=0;
    if(gl){
        const original=gl.drawElements;
        gl.drawElements=function(...args){
            // Only the central sculpture has >100k indices. Ignore the three satellites.
            if(args[1]>100000)window.sculptureDraws++;
            return original.apply(this,args);
        };
    }
}"""
NO_GPU = """{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){
        return args[0]==='webgl2'?null:original.apply(this,args);
    };
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def end_headers(self):
        if self.path.startswith("/assets/fonts/") and self.path.endswith(".woff2"):
            self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()


def check_frames(frame, label, moving=False):
    page = frame.page
    page.wait_for_timeout(220)
    before = frame.evaluate("sculptureDraws")
    if moving:
        frame.wait_for_function("start=>sculptureDraws>start+1", arg=before)
    page.wait_for_timeout(320)
    total = frame.evaluate("sculptureDraws") - before
    assert (total > 0 if moving else total == 0), (label, total)
    print(f"  {label} +{total}")


def exercise(page, origin, engine, output, fallback):
    errors = []
    page.set_default_timeout(12000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin) else r.abort())
    page.add_init_script(NO_GPU if fallback else COUNT)
    page.goto(origin + URL, wait_until="domcontentloaded")
    preview = page.locator("#preview-stage iframe[data-preview-frame=local]")
    expect(preview).to_be_visible()
    expect(preview).to_have_attribute("sandbox", "allow-scripts")
    frame = preview.element_handle().content_frame()
    scene, pause = frame.locator(".scene"), frame.locator(".pause")
    expect(scene).to_be_visible()
    expect(pause).to_be_hidden()
    blue = frame.locator('[aria-label="电光蓝"]')
    next_work = frame.locator('[aria-label="下一件"]')
    print(engine, "forced outline" if fallback else "device")
    if fallback or frame.locator(".outline-view").count():
        path = frame.locator(".outline-view svg path")
        expect(path).to_be_visible()
        initial = path.get_attribute("d")
        blue.press("Enter")
        expect(path).to_have_attribute("stroke", "#193ad8")
        next_work.press("Enter")
        expect(frame.locator("h2")).to_have_text("环形潮汐")
        assert initial and path.get_attribute("d") != initial
        page.emulate_media(reduced_motion="no-preference")
        expect(pause).to_be_hidden()
        print("  2D outline, material, switch")
        gpu = False
    else:
        gpu = True
        canvas = frame.locator("canvas")
        frame.wait_for_function("sculptureDraws>0")
        check_frames(frame, "reduced")
        scene.press("Home")
        home = canvas.screenshot()
        scene.press("ArrowRight")
        expect(frame.locator("h2")).to_have_text("液态流光")
        assert canvas.screenshot() != home, "rotation did not update the image"
        scene.press("Home")
        assert canvas.screenshot() == home, "Home did not reset the image"
        blue.press("Enter")
        expect(blue).to_have_attribute("aria-pressed", "true")
        assert canvas.screenshot() != home
        check_frames(frame, "after input")
        next_work.press("ArrowRight")
        expect(frame.locator("h2")).to_have_text("环形潮汐")
        page.emulate_media(reduced_motion="no-preference")
        check_frames(frame, "playing", moving=True)
        pause.press("Enter")
        expect(pause).to_have_attribute("aria-label", "继续自动旋转")
        check_frames(frame, "paused")
        assert frame.locator(".shadow-floor").evaluate("el=>getComputedStyle(el).animationPlayState") == "paused"
        pause.press("Enter")
        check_frames(frame, "resumed", moving=True)
        frame.locator("button.explore").first.press("Enter")
        expect(frame.get_by_role("dialog")).to_be_visible()
        check_frames(frame, "details")
        frame.locator("dialog button").first.press("Escape")
        expect(frame.get_by_role("dialog")).to_be_hidden()
        check_frames(frame, "closed", moving=True)
        # Deterministically simulate the visibility signal even on headless browsers.
        frame.evaluate("""()=>{
          Object.defineProperty(document,'hidden',{configurable:true,value:true});
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        check_frames(frame, "hidden signal")
        frame.evaluate("""()=>{
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        check_frames(frame, "visible signal", moving=True)
        preview.evaluate("node=>node.style.transform='translateX(-200vw)'")
        check_frames(frame, "offscreen")
        preview.evaluate("node=>node.style.removeProperty('transform')")
        check_frames(frame, "onscreen", moving=True)
        page.emulate_media(reduced_motion="reduce")
        check_frames(frame, "switch back to reduced")

    if output:
        preview.screenshot(path=output / f"forma-{engine}-{'outline' if fallback else 'device'}.png")
    assert not errors, errors
    return gpu


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(exist_ok=True, parents=True)
    tested_gpu = False
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(DIST))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                for engine in ["chromium", "webkit"]:
                    with getattr(playwright, engine).launch() as browser:
                        for fallback in (False, True):
                            page = browser.new_page(viewport={"width": 1440, "height": 900},
                                                    locale="zh-CN", reduced_motion="reduce")
                            tested_gpu |= exercise(page, origin, engine, args.output, fallback)
                            page.close()
        finally:
            server.shutdown()
    assert tested_gpu, "At least one browser needs working WebGL 2"


if __name__ == "__main__":
    main()
