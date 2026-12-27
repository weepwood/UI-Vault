"""Exercise all four Notion-style pages using only the files in the published ZIP."""
import argparse
import mimetypes
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://workspace.example/"
AXE = (ROOT / "node_modules/axe-core/axe.min.js").read_text()
OFFLINE = """Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
  if(!window.allowed)throw Error('denied');
  window.copied=text;
}}});"""


def check(frame, label):
    assert frame.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"), label
    result = frame.evaluate("""async()=>{
      const report=await axe.run(document,{iframes:false,preload:false,resultTypes:['violations'],
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return report.violations.map(x=>[x.id,x.nodes.slice(0,3).map(n=>n.target)]);
    }""")
    assert not result, (label, result)


def home(frame, take):
    find = frame.locator("#find-page")
    opener = frame.locator(".sidebar-search")
    search_dialog = frame.locator("#workspace-search")
    opener.press("Enter")
    expect(find).to_be_focused()
    find.press("Escape")
    expect(opener).to_be_focused()
    opener.press("Enter")
    find.fill("未找到")
    expect(frame.locator("#workspace-results")).to_contain_text("没有匹配页面")
    find.fill("会议")
    find.press("ArrowDown")
    expect(frame.locator("#workspace-results button")).to_be_focused()
    take("search")
    check(frame, "search")
    frame.locator("#workspace-results button").press("Enter")
    expect(search_dialog).to_be_hidden()
    expect(frame.locator("#note-input")).to_be_visible()
    frame.locator('[data-page="home"]').click()
    frame.locator('[data-target="wiki"]').click()
    expect(frame.locator(".page-title")).to_have_text("团队知识库")
    frame.locator('[data-page="home"]').click()
    add = frame.locator("#add-task")
    field = frame.locator("#task-name")
    rows = frame.locator("[data-task]")
    add.click()
    field.fill("  ")
    field.press("Enter")
    expect(field).to_have_attribute("aria-invalid", "true")
    field.press("Escape")
    expect(add).to_be_focused()
    expect(rows).to_have_count(3)
    add.click()
    field.fill("对齐控件 <提案> & 复核")
    field.evaluate("e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))")
    expect(rows).to_have_count(3)
    take("task")
    check(frame, "task")
    field.press("Enter")
    expect(rows).to_have_count(4)
    expect(rows.last).to_be_focused()
    rows.last.press("Space")
    expect(rows.last).to_be_checked()
    expect(rows.last).to_be_focused()
    frame.locator('[data-page="projects"]').click()
    frame.locator('[data-page="home"]').click()
    expect(rows.last).to_be_checked()
    expect(frame.locator(".todo-item").last).to_contain_text("<提案> & 复核")


def components(frame, take):
    active = frame.locator('[role=tab][aria-selected=true]')
    active.press("End")
    expect(active).to_have_attribute("data-tab", "members")
    expect(active).to_be_focused()
    active.press("ArrowRight")
    expect(frame.locator("#tab-result")).to_contain_text("概览")
    trigger = frame.locator("#menu-trigger")
    trigger.press("ArrowUp")
    expect(frame.locator("[role=menuitem]").last).to_be_focused()
    frame.locator("[role=menuitem]").last.press("Escape")
    expect(trigger).to_be_focused()
    frame.locator("#open-dialog").click()
    field = frame.locator("#project-title")
    field.fill("   ")
    field.press("Enter")
    expect(field).to_have_attribute("aria-invalid", "true")
    expect(frame.locator("#dialog-error")).to_have_text("请输入项目名称")
    check(frame, "create")
    take("create")
    field.fill("排版研究")
    field.evaluate("e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))")
    expect(field).to_be_visible()
    field.press("Enter")
    expect(frame.locator("#open-dialog")).to_be_focused()
    expect(frame.locator("#toast")).to_contain_text("排版研究")


def patterns(frame, embedded, take):
    tasks = frame.locator("[data-task-index]")
    expect(tasks).to_have_count(4)
    frame.locator('[data-filter="done"]').click()
    frame.locator("#add-flow-task").click()
    frame.locator("#project-title").fill("测试任务" * 20)
    frame.locator("#project-title").press("Enter")
    expect(tasks).to_have_count(5)
    expect(tasks.last).to_be_focused()
    expect(frame.locator("#toast")).to_have_text("任务已添加（仅当前会话）" if embedded else "任务已添加")
    check(frame, "long task")
    tasks.last.press("Space")
    expect(tasks.last).to_be_checked()
    clear = frame.locator("#clear-flow-tasks")
    clear.click()
    cancel = frame.locator("#cancel-dialog")
    expect(cancel).to_be_focused()
    cancel.press("Escape")
    expect(tasks).to_have_count(5)
    expect(clear).to_be_focused()
    clear.click()
    check(frame, "clear")
    take("clear")
    frame.locator("#confirm-dialog").click()
    expect(tasks).to_have_count(0)
    undo = frame.locator("#undo-flow-tasks")
    undo.click()
    expect(tasks).to_have_count(5)
    expect(tasks.last).to_be_checked()
    expect(undo).to_be_disabled()
    frame.locator("#restore-flow-tasks").click()
    frame.locator("#confirm-dialog").click()
    expect(tasks).to_have_count(4)
    undo.click()
    expect(tasks).to_have_count(5)
    frame.locator("#open-command").click()
    search = frame.locator("#command-input")
    search.fill("任务列表")
    check(frame, "commands")
    search.fill("")
    search.press("ArrowDown")
    choices = frame.locator("[data-command-url]")
    choices.first.press("ArrowDown")
    expect(choices.nth(1)).to_be_focused()
    choices.nth(1).press("Escape")
    expect(frame.locator("#open-command")).to_be_focused()
    frame.locator("#open-command").click()
    choices.nth(2).press("Enter")
    frame.wait_for_url(ORIGIN + "tokens.html")


def tokens(frame, take):
    for key in ("color", "icon-name"):
        button = frame.locator("[data-" + key + "]").first
        value = button.get_attribute("data-" + key)
        frame.evaluate("window.allowed=false")
        button.click()
        expect(frame.locator("#toast")).to_contain_text("手动复制")
        assert frame.evaluate("getSelection().toString()") == value
        frame.evaluate("window.allowed=true")
        button.click()
        assert frame.evaluate("window.copied") == value


def verify(engine, browser, files, width, embedded, output):
    errors = []
    mode = "embedded" if embedded else "standalone"

    def handle(route):
        name = route.request.url.removeprefix(ORIGIN).split("#")[0]
        if name == "host":
            route.fulfill(content_type="text/html", body=(
                '<style>body{margin:0}iframe{border:none;width:100%;height:100%}</style>'
                '<iframe title="preview" sandbox="allow-scripts"></iframe>'))
        elif name in files:
            route.fulfill(content_type=mimetypes.guess_type(name)[0] + "; charset=utf-8", body=files[name])
        else:
            errors.append("Unexpected request: " + name)
            route.abort()

    with browser.new_context(viewport={"width": width, "height": 820}, reduced_motion="reduce",
                             locale="zh-CN", has_touch=width == 320) as context:
        context.route("**/*", handle)
        context.add_init_script(OFFLINE)
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        if embedded:
            page.goto(ORIGIN + "host")
        frame = page.frames[-1]

        def take(name):
            if output:
                page.screenshot(path=output / f"{engine}-{width}-{mode}-{name}.png")

        for name, exercise in [("index", home), ("components", components), ("patterns", patterns), ("tokens", tokens)]:
            frame.goto(ORIGIN + name + ".html")
            frame.evaluate(AXE)
            check(frame, name)
            if exercise is patterns:
                exercise(frame, embedded, take)
            else:
                exercise(frame, take)
            assert not errors, errors
        frame.goto(ORIGIN + "patterns.html")
        expect(frame.locator("[data-task-index]")).to_have_count(4 if embedded else 5)
        assert not errors, errors
        print("PASS", engine, width, mode, "4 pages, task recovery, keyboard, copy and storage", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    with ZipFile(ROOT / "dist/downloads/notion-design-demo.zip") as archive:
        files = {name: archive.read(name) for name in archive.namelist()}
    with sync_playwright() as pw:
        for engine in ("chromium", "webkit"):
            with getattr(pw, engine).launch() as browser:
                for width in (320, 1024):
                    for embedded in (True, False):
                        verify(engine, browser, files, width, embedded, args.output)


if __name__ == "__main__":
    main()
