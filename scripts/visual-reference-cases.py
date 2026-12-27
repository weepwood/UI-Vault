"""Real Chromium checks for the installed design-reference cases (build dist first)."""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def review(frame):
    edit = frame.get_by_role("button", name="修改素材名称", exact=True)
    edit.click()
    field = frame.get_by_role("textbox", name="素材名称", exact=True)
    expect(field).to_have_value("月度用量卡片")
    field.fill("")
    field.press("Enter")
    expect(frame.get_by_role("alert")).to_have_text("请填写素材名称。")
    expect(field).to_be_focused()
    field.fill("季度对照")
    field.press("Enter")
    expect(edit).to_be_focused()
    expect(frame.locator('[data-value="name"]')).to_have_text("季度对照")
    frame.get_by_role("button", name="修改发布范围", exact=True).click()
    scope = frame.get_by_role("combobox", name="发布范围", exact=True)
    scope.select_option("团队可见")
    scope.press("Escape")
    expect(frame.locator('[data-value="scope"]')).to_have_text("仅自己")
    frame.get_by_role("button", name="确认入库", exact=True).click()
    expect(frame.get_by_role("status")).to_contain_text("没有发送任何资料")
    frame.get_by_role("button", name="重新演示", exact=True).click()
    expect(frame.locator('[data-value="name"]')).to_have_text("月度用量卡片")


def batch(frame):
    expect(frame.locator("#page-summary")).to_have_text("第 1–4 项 / 共 7 项")
    expect(frame.locator("#scope-summary")).to_have_text("全部状态")
    expect(frame.get_by_role("rowheader",name="月度用量卡片")).to_be_visible()
    frame.get_by_role("checkbox", name="选择 月度用量卡片", exact=True).check()
    all_rows = frame.get_by_role("checkbox", name="选择本页全部条目", exact=True)
    assert all_rows.evaluate("node => node.indeterminate")
    all_rows.press("Space")
    expect(frame.locator("#count")).to_have_text("本页已选 4 项")
    frame.get_by_role("button", name="下一页", exact=True).click()
    expect(frame.get_by_role("status")).to_have_text("已切换页面并清除上一页选择。")
    expect(all_rows).not_to_be_checked()
    expect(frame.get_by_role("checkbox", name="选择 月度用量卡片", exact=True)).to_have_count(0)
    item = frame.get_by_role("checkbox", name="选择 对照检查表", exact=True)
    item.check()
    frame.get_by_role("button", name="归档所选", exact=True).click()
    expect(item).to_have_count(0)
    undo = frame.get_by_role("button", name="撤销归档", exact=True)
    expect(undo).to_be_focused()
    expect(frame.locator("#undo-scope")).to_have_text("上次归档 1 项")
    undo.click()
    expect(item).to_be_visible()
    expect(item).to_be_focused()
    expect(frame.get_by_role("status")).to_have_text("已恢复 1 项。")
    frame.get_by_label("筛选状态").select_option("待复核")
    expect(frame.locator("#rows tr")).to_have_count(4)
    expect(frame.locator("#scope-summary")).to_have_text("待复核")
    expect(frame.locator("#page-summary")).to_have_text("第 1–4 项 / 共 4 项")
    all_rows.check()
    frame.locator("#archive").click()
    expect(frame.locator("#page-summary")).to_have_text("0 项 / 共 0 项")
    expect(all_rows).to_be_disabled()
    expect(frame.locator("#undo-scope")).to_have_text("上次归档 4 项")
    expect(undo).to_be_focused()
    undo.press("Enter")
    expect(frame.locator("#page-summary")).to_have_text("第 1–4 项 / 共 4 项")
    expect(all_rows).not_to_be_checked()
    first = frame.get_by_role("checkbox", name="选择 月度用量卡片", exact=True)
    expect(first).to_be_focused()

    # 通过键盘归档两条，在另一筛选范围做新选择，再撤销上一批。
    first.press("Space")
    frame.get_by_role("checkbox", name="选择 离线提示条", exact=True).press("Space")
    frame.locator("#archive").press("Enter")
    expect(undo).to_be_focused()
    expect(frame.locator("#page-summary")).to_have_text("第 1–2 项 / 共 2 项")
    frame.get_by_label("筛选状态").select_option("已复核")
    outside = frame.get_by_role("checkbox", name="选择 项目页眉", exact=True)
    outside.press("Space")
    expect(frame.locator("#count")).to_have_text("本页已选 1 项")
    undo.press("Enter")
    status = frame.get_by_role("status")
    expect(status).to_be_focused()
    expect(status).to_have_text("已恢复 2 项。已清除当前页选择。")
    expect(outside).not_to_be_checked()
    expect(frame.locator("#scope-summary")).to_have_text("已复核")
    expect(frame.locator("#page-summary")).to_have_text("第 1–3 项 / 共 3 项")
    expect(undo).to_be_hidden()
    frame.get_by_label("筛选状态").select_option("待复核")
    expect(frame.locator("#page-summary")).to_have_text("第 1–4 项 / 共 4 项")
    expect(first).not_to_be_checked()
    expect(frame.get_by_role("checkbox", name="选择 离线提示条", exact=True)).not_to_be_checked()


def empty(frame):
    select = frame.get_by_label("模拟原因")
    for scenario, label, result in [
        ("first", "新增示例任务", "已显示 1 项示例任务。"),
        ("filter", "清除筛选", "已显示 2 项示例任务。"),
        ("failed", "重试加载", "已显示 2 项示例任务。"),
        ("denied", "查看访问方式", None),
    ]:
        select.select_option(scenario)
        button = frame.get_by_role("button", name=label, exact=True)
        button.press("Enter")
        if scenario == "denied":
            expect(frame.locator("#items")).to_be_hidden()
            expect(frame.locator("#access")).to_contain_text("不会发送请求")
            close = frame.get_by_role("button", name="收起访问方式")
            expect(close).to_be_focused()
            expect(close).to_have_attribute("aria-expanded", "true")
            close.press("Enter")
            expect(frame.locator("#access")).to_be_hidden()
            expect(button).to_have_attribute("aria-expanded", "false")
        else:
            if scenario == "failed":
                expect(frame.locator("#action")).to_have_attribute("aria-disabled", "true")
                expect(frame.locator("#action")).to_be_focused()
            expect(frame.get_by_role("status")).to_contain_text(result)
            expect(frame.get_by_role("heading", name="团队任务")).to_be_focused()

    # Cross the original retry deadline without allowing old data/focus to win.
    select.select_option("failed")
    frame.locator("#action").press("Enter")
    select.focus()
    select.select_option("denied")
    frame.locator("#sample").evaluate("node => new Promise(resolve => setTimeout(resolve, 700))")
    expect(frame.get_by_role("heading", name="你无法查看此清单")).to_be_visible()
    expect(frame.locator("#items")).to_be_hidden()
    expect(select).to_be_focused()


def recovery(frame):
    run = frame.locator("#run")
    phase = frame.locator("#phase")
    progress = frame.get_by_role("progressbar", name="已处理文件")
    reset = frame.get_by_role("button", name="重置示例")
    expect(progress).to_have_attribute("value", "0")
    run.press("Enter")
    expect(run).to_have_attribute("aria-disabled", "true")
    run.press("Enter")
    expect(phase).to_have_text("部分失败")
    expect(progress).to_have_attribute("value", "4")
    expect(frame.locator('li[data-state="done"]')).to_have_count(3)
    expect(frame.locator('li[data-state="failed"]')).to_contain_text("图标清单.svg")
    expect(run).to_be_focused()
    run.press("Enter")
    expect(progress).to_have_attribute("value", "3")
    expect(frame.locator('li[data-state="done"]')).to_have_count(3)
    expect(frame.locator('li[data-state="working"]')).to_contain_text("图标清单.svg")
    expect(phase).to_have_text("全部完成")
    expect(frame.get_by_role("status")).to_have_text("4 个文件全部导出。")
    expect(run).to_be_focused()
    reset.click()
    run.click()
    reset.click()
    frame.locator("#job").evaluate("node => new Promise(resolve => setTimeout(resolve, 650))")
    expect(phase).to_have_text("等待开始")
    expect(frame.locator('li[data-state="queued"]')).to_have_count(4)
    expect(reset).to_be_focused()


def comparison(frame):
    slider = frame.get_by_role("slider", name="旧版显示比例")
    stage = frame.locator("#stage")
    marker = stage.locator(".divider")
    expect(slider).to_have_value("50")
    before_rect = stage.locator(".before").bounding_box()
    slider.press("ArrowRight")
    expect(slider).to_have_value("51")
    expect(frame.locator("#percentage")).to_have_text("51%")
    expect(stage).to_have_css("--split", "51%")
    assert before_rect == stage.locator(".before").bounding_box()
    slider.press("Home")
    expect(slider).to_have_value("0")
    expect(marker).to_be_hidden()
    slider.press("End")
    expect(slider).to_have_value("100")
    expect(marker).to_be_hidden()
    half = frame.get_by_role("button", name="各看一半")
    half.press("Space")
    expect(marker).to_be_visible()
    expect(half).to_be_focused()
    expect(frame.get_by_role("status")).to_contain_text("旧版占 50%")
    expect(frame.locator("#percentage")).to_have_text("50%")


def form_errors(frame):
    submit = frame.get_by_role("button", name="检查并提交")
    submit.press("Enter")
    summary = frame.locator("#summary")
    expect(summary).to_be_focused()
    expect(summary.get_by_role("link")).to_have_count(2)
    summary.get_by_role("link", name="填写资产名称。").press("Enter")
    name = frame.get_by_role("textbox", name="资产名称")
    expect(name).to_be_focused()
    name.fill("海盐封面")
    expect(summary.get_by_role("link")).to_have_count(1)
    email = frame.get_by_role("textbox", name="联系邮箱")
    email.fill("invalid")
    expect(email).to_have_attribute("aria-describedby", "hint contact-error")
    submit.click()
    expect(summary).to_be_focused()
    summary.get_by_role("link").press("Enter")
    expect(email).to_be_focused()
    email.fill("design@example.com")
    expect(summary).to_be_hidden()
    expect(name).to_have_value("海盐封面")
    submit.click()
    expect(frame.get_by_role("status")).to_contain_text("未发送")


def filters(frame):
    state = frame.get_by_label("状态", exact=True)
    kind = frame.get_by_label("类型", exact=True)
    count = frame.get_by_role("status")
    assert state.bounding_box()["height"]>=44 and kind.bounding_box()["height"]>=44
    discard=frame.locator("#discard")
    apply=frame.locator("#apply")
    expect(apply).to_have_attribute("aria-disabled","true")
    expect(discard).to_have_attribute("aria-disabled","true")
    state.select_option("待复核")
    expect(discard).to_have_attribute("aria-disabled","false")
    discard.press("Enter")
    expect(discard).to_be_focused()
    expect(state).to_have_value("")
    expect(count).to_contain_text("3 项匹配")
    expect(discard).to_have_attribute("aria-disabled","true")
    state.select_option("已通过")
    kind.select_option("页面")
    expect(count).to_contain_text("3 项匹配")
    expect(frame.locator("#draft")).to_contain_text("有未应用的更改")
    frame.get_by_role("button", name="应用筛选").press("Enter")
    expect(count).to_contain_text("0 项匹配资产，2 项条件")
    expect(frame.locator("#none")).to_be_visible()
    expect(frame.locator("#draft")).to_contain_text("筛选条件与列表一致")
    kind.select_option("组件")
    frame.get_by_role("button", name="移除状态：已通过").press("Enter")
    expect(state).to_be_focused()
    expect(count).to_contain_text("1 项匹配资产，1 项条件")
    expect(frame.locator("#rows")).to_contain_text("筛选工作台")
    expect(kind).to_have_value("组件")
    expect(frame.locator("#draft")).to_contain_text("有未应用的更改")
    discard.press("Space")
    expect(kind).to_have_value("页面")
    expect(count).to_contain_text("1 项匹配资产，1 项条件")
    expect(frame.locator("#draft")).to_contain_text("筛选条件与列表一致")
    expect(discard).to_be_focused()
    frame.get_by_role("button", name="清除全部").press("Enter")
    expect(state).to_be_focused()
    expect(count).to_contain_text("3 项匹配")


def file_queue(frame):
    file_input = frame.locator("#file")
    notice = frame.get_by_role("status")
    frame.get_by_role("button", name="加载示例文件").press("Enter")
    expect(notice).to_have_text("1 项通过，2 项未通过。")
    frame.get_by_role("button", name="加载示例文件").press("Enter")
    expect(notice).to_contain_text("3 项重复")
    file_input.set_input_files([
        {"name": "local.png", "mimeType": "image/png", "buffer": b"fixture"},
        {"name": "empty.png", "mimeType": "image/png", "buffer": b""},
    ])
    expect(frame.locator("#queue li")).to_have_count(5)
    expect(frame.locator("#queue li").filter(has_text="empty.png")).to_contain_text("文件为空")
    expect(frame.locator("#queue li").filter(has_text="local.png")).to_contain_text("已通过本地预检")
    last = frame.get_by_role("button", name="移除 empty.png", exact=True)
    last.press("Enter")
    expect(frame.get_by_role("button", name="移除 local.png", exact=True)).to_be_focused()
    while frame.locator("#queue button").count():
        frame.locator("#queue button").last.press("Enter")
    expect(file_input).to_be_focused()
    expect(frame.locator("#queue")).to_be_hidden()
    file_input.set_input_files([
        {"name": f"asset-{n}.jpg", "mimeType": "image/jpeg", "buffer": b"fixture"}
        for n in range(13)
    ])
    expect(frame.locator("#queue li")).to_have_count(12)
    expect(notice).to_contain_text("1 项超出队列上限")


def disclosure(frame):
    summary = frame.locator("summary")
    panel = frame.locator("#advanced")
    scale = frame.get_by_role("spinbutton", name="缩放倍数")
    assert panel.get_attribute("open") is None
    summary.press("Enter")
    expect(scale).to_be_visible()
    scale.fill("2")
    summary.press("Enter")
    expect(scale).to_be_hidden()
    expect(summary).to_contain_text("2×")
    summary.press("Enter")
    expect(scale).to_have_value("2")
    scale.fill("4")
    summary.press("Enter")
    expect(scale).to_be_hidden()
    confirm = frame.get_by_role("button", name="确认预设")
    confirm.press("Enter")
    expect(scale).to_be_focused()
    expect(scale).to_have_attribute("aria-invalid", "true")
    scale.fill("3")
    confirm.press("Enter")
    expect(frame.get_by_role("status")).to_contain_text("3×")


def draft_save(frame):
    draft = frame.get_by_role("textbox", name="素材说明")
    notice = frame.locator("#notice")
    save = frame.locator("#save")
    revision = frame.locator("#revision")
    # IME composition can change a draft without starting the save timer.
    draft.dispatch_event("compositionstart")
    draft.fill("组词中的草稿")
    draft.evaluate("() => new Promise(resolve => setTimeout(resolve, 650))")
    expect(revision).to_have_text("已确认版本 · 1")
    expect(notice).to_have_attribute("data-phase", "pending")
    draft.dispatch_event("compositionend")
    expect(notice).to_have_attribute("data-phase", "saving")
    draft.fill("更新的现场草稿")
    expect(draft).to_be_focused()
    expect(revision).to_have_text("已确认版本 · 2")
    expect(draft).to_have_value("更新的现场草稿")
    expect(revision).to_have_text("已确认版本 · 3")
    frame.locator("summary").press("Enter")
    fail = frame.get_by_role("button", name="让下次保存失败")
    fail.press("Enter")
    draft.fill("失败仍保留")
    save.press("Enter")
    expect(notice).to_have_attribute("data-phase", "error")
    expect(draft).to_have_value("失败仍保留")
    expect(revision).to_have_text("已确认版本 · 3")
    save.press("Enter")
    expect(revision).to_have_text("已确认版本 · 4")
    external = frame.get_by_role("button", name="让另一端更新")
    external.press("Enter")
    draft.fill("冲突时的草稿")
    save.press("Enter")
    expect(notice).to_have_attribute("data-phase", "conflict")
    expect(frame.locator("#remote-text")).to_contain_text("版本 5")
    external.press("Enter")
    keep = frame.get_by_role("button", name="保存我的草稿")
    keep.press("Enter")
    expect(frame.locator("#remote-text")).to_contain_text("版本 6")
    expect(keep).to_be_focused()
    expect(draft).to_have_value("冲突时的草稿")
    keep.press("Enter")
    expect(draft).to_be_focused()
    expect(revision).to_have_text("已确认版本 · 7")
    external.press("Enter")
    draft.fill("可以放弃的草稿")
    save.press("Enter")
    frame.get_by_role("button", name="使用另一端版本").press("Enter")
    expect(draft).to_be_focused()
    expect(draft).to_have_value("另一端已更新这份素材说明（版本 8）。")
    expect(notice).to_have_attribute("data-phase", "saved")


def timeline_range(frame):
    start=frame.get_by_role("slider",name="起始时间",exact=True)
    end=frame.get_by_role("slider",name="结束时间",exact=True)
    first=frame.get_by_label("起点（分:秒）")
    last=frame.get_by_label("终点（分:秒）")
    expect(start).to_have_attribute("aria-valuenow","18")
    start.press("End")
    expect(start).to_have_attribute("aria-valuenow","85")
    expect(end).to_have_attribute("aria-valuemin","90")
    end.press("Home")
    expect(end).to_have_attribute("aria-valuenow","90")
    expect(frame.locator("#duration")).to_have_text("00:05")
    start.press("Home")
    end.press("End")
    expect(frame.locator("#duration")).to_have_text("02:00")
    first.fill("01:40")
    last.fill("01:42")
    last.press("Enter")
    expect(last).to_have_attribute("aria-invalid","true")
    expect(first).to_have_value("01:40")
    expect(start).to_have_attribute("aria-valuenow","0")
    last.fill("01:55")
    last.press("Enter")
    expect(start).to_have_attribute("aria-valuenow","100")
    expect(end).to_have_attribute("aria-valuenow","115")
    frame.get_by_role("button",name="应用范围").click()
    expect(frame.get_by_role("status")).to_contain_text("01:40 – 01:55")
    expect(frame.get_by_role("button",name="应用范围")).to_be_disabled()
    first.fill("01:35")
    expect(frame.get_by_role("button",name="应用范围")).to_be_enabled()
    first.press("Escape")
    expect(first).to_have_value("01:40")
    frame.get_by_role("button",name="恢复默认").click()
    expect(start).to_have_attribute("aria-valuenow","18")
    start.press("PageUp")
    expect(start).to_have_attribute("aria-valuenow","28")
    expect(end).to_have_attribute("aria-valuemin","33")


def timeline_pointer(frame, page):
    start=frame.locator("#start")
    rail=frame.locator("#rail")
    frame.locator("#reset").click()
    rect=start.bounding_box()
    width=rail.bounding_box()["width"]
    x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
    start.evaluate("e=>e.addEventListener('pointerdown',event=>e.dataset.testPointer=event.pointerId,{once:true})")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+width*.2,y,steps=7)
    expect(start).to_have_attribute("aria-valuenow","42")
    start.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(e.dataset.testPointer),bubbles:true}))")
    page.mouse.up()
    expect(start).to_have_attribute("aria-valuenow","18")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+width*.2,y,steps=7)
    page.mouse.up()
    expect(start).to_have_attribute("aria-valuenow","42")


def floating_toolbar(frame):
    toolbar=frame.get_by_role("toolbar",name="选区操作",exact=True)
    first=frame.locator('.tile[data-id="1"]')
    second=frame.locator('.tile[data-id="2"]')
    expect(first).to_have_attribute("aria-pressed","true")
    expect(toolbar).to_be_visible()
    assert first.locator(".art").evaluate("e=>getComputedStyle(e, '::before').borderRadius") != second.locator(".art").evaluate("e=>getComputedStyle(e, '::before').borderRadius")
    second.click()
    expect(frame.locator("#count")).to_have_text("2 项")
    frame.get_by_role("button",name="选区操作",exact=True).click()
    mark=toolbar.get_by_role("button",name="标记重点",exact=True)
    expect(mark).to_be_focused()
    assert toolbar.locator('button[tabindex="0"]').count()==1
    mark.press("ArrowRight")
    copy=toolbar.get_by_role("button",name="复制选中素材")
    expect(copy).to_be_focused()
    copy.press("Home")
    expect(mark).to_be_focused()
    mark.press("Enter")
    expect(first).to_have_accessible_name("海盐 · 几何，重点")
    expect(second).to_have_accessible_name("暖陶 · 构成，重点")
    unmark=toolbar.get_by_role("button",name="取消重点标记",exact=True)
    expect(unmark).to_be_focused()
    unmark.press("ArrowRight")
    copy.press("Enter")
    expect(frame.locator(".tile")).to_have_count(6)
    expect(frame.locator('.tile[aria-pressed="true"]')).to_have_count(2)
    expect(copy).to_be_focused()
    copy.press("ArrowRight")
    remove=toolbar.get_by_role("button",name="移除选中素材")
    expect(remove).to_be_focused()
    remove.press("Enter")
    expect(toolbar).to_be_hidden()
    expect(frame.locator(".tile")).to_have_count(4)
    frame.get_by_role("button",name="撤销",exact=True).click()
    expect(frame.locator(".tile")).to_have_count(6)
    expect(frame.locator('.tile[aria-pressed="true"]')).to_have_count(2)
    frame.get_by_role("button",name="选区操作",exact=True).click()
    toolbar.locator('button[tabindex="0"]').press("Escape")
    expect(toolbar).to_be_hidden()
    expect(frame.locator('.tile[data-id="6"]')).to_be_focused()
    frame.get_by_role("button",name="重置",exact=True).click()
    expect(first).to_have_attribute("aria-pressed","true")
    expect(frame.locator(".tile")).to_have_count(4)
    for _ in range(8):
        toolbar.get_by_role("button",name="复制选中素材").click()
    expect(frame.locator(".tile")).to_have_count(12)
    expect(toolbar.get_by_role("button",name="复制选中素材")).to_be_disabled()
    frame.get_by_role("button",name="选区操作",exact=True).click()
    focused=toolbar.locator('button[tabindex="0"]')
    expect(focused).to_be_focused()
    focused.press("Home")
    toolbar.locator('button[tabindex="0"]').press("ArrowRight")
    expect(toolbar.get_by_role("button",name="移除选中素材")).to_be_focused()
    frame.get_by_role("button",name="重置",exact=True).click()
    expect(frame.locator(".tile")).to_have_count(4)


def property_inspector(frame):
    splitter=frame.get_by_role("separator",name="属性检查器宽度")
    panel=frame.locator("#inspector")
    toggle=frame.locator("#toggle")
    expect(panel).to_be_visible()
    expect(splitter).to_have_attribute("aria-valuenow","264")
    splitter.press("ArrowLeft")
    expect(splitter).to_have_attribute("aria-valuenow","274")
    splitter.press("End")
    expect(splitter).to_have_attribute("aria-valuenow",splitter.get_attribute("aria-valuemax"))
    splitter.press("Home")
    expect(splitter).to_have_attribute("aria-valuenow","220")
    splitter.press("Enter")
    expect(panel).to_be_hidden()
    expect(splitter).to_have_attribute("aria-valuenow","0")
    expect(splitter).to_be_focused()
    splitter.press("Enter")
    expect(panel).to_be_visible()
    expect(splitter).to_have_attribute("aria-valuenow","220")
    frame.locator("#name").fill("新卡片 A")
    frame.locator("#radius").fill("30")
    frame.locator("#padding").fill("32")
    frame.locator("#tone").select_option("clay")
    frame.get_by_role("radio",name="居中").check()
    expect(frame.locator("#preview-title")).to_have_text("新卡片 A")
    assert frame.locator("#preview").evaluate("e=>getComputedStyle(e).borderTopLeftRadius")=="30px"
    assert frame.locator("#preview").evaluate("e=>getComputedStyle(e).paddingTop")=="32px"
    assert frame.locator("#preview").evaluate("e=>getComputedStyle(e).textAlign")=="center"
    frame.locator("#b").click()
    expect(frame.locator("#name")).to_have_value("薄雾 · 版式研究")
    expect(frame.locator("#radius")).to_have_value("8")
    frame.locator("#name").fill("新卡片 B")
    frame.locator("#a").click()
    expect(frame.locator("#name")).to_have_value("新卡片 A")
    expect(frame.locator("#tone")).to_have_value("clay")
    frame.locator("#property-reset").click()
    expect(frame.locator("#name")).to_have_value("海盐 · 色彩研究")
    expect(splitter).to_have_attribute("aria-valuenow","220")
    frame.locator("#b").click()
    expect(frame.locator("#name")).to_have_value("新卡片 B")
    toggle.click()
    expect(panel).to_be_hidden()
    toggle.click()
    expect(splitter).to_have_attribute("aria-valuenow","220")
    frame.locator("#layout-reset").click()
    expect(splitter).to_have_attribute("aria-valuenow","264")
    expect(frame.locator("#name")).to_have_value("新卡片 B")


def inspector_pointer(frame,page):
    splitter=frame.locator("#divider")
    rect=splitter.bounding_box()
    x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
    splitter.evaluate("e=>e.addEventListener('pointerdown',event=>e.dataset.testPointer=event.pointerId,{once:true})")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x-50,y,steps=5)
    expect(splitter).to_have_attribute("aria-valuenow","314")
    splitter.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(e.dataset.testPointer),bubbles:true}))")
    page.mouse.up()
    expect(splitter).to_have_attribute("aria-valuenow","264")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x-50,y,steps=5)
    page.mouse.up()
    expect(splitter).to_have_attribute("aria-valuenow","314")
    assert frame.locator("#canvas").evaluate("e=>e.getBoundingClientRect().width")>=300


def resource_tree(frame):
    tree=frame.get_by_role("tree",name="项目资源树")
    def item(id):return tree.locator('[role=treeitem][data-id="'+id+'"]')
    def parent(id):return item(id).evaluate("e=>e.parentElement.closest('[role=treeitem]')?.dataset.id??null")
    expect(item("palette")).to_have_attribute("aria-selected","true")
    item("brand").press("Home")
    expect(item("brand")).to_be_focused()
    item("brand").press("ArrowLeft")
    expect(item("brand")).to_have_attribute("aria-expanded","false")
    expect(item("palette")).to_have_count(0)
    item("brand").press("ArrowRight")
    expect(item("palette")).to_have_attribute("aria-selected","true")
    item("brand").press(" ")
    expect(item("brand")).to_have_attribute("aria-selected","true")
    expect(frame.locator("#summary")).to_contain_text("实际移动 1 项")
    frame.locator("#target").select_option("logo")
    expect(frame.locator("#move")).to_be_disabled()
    expect(frame.locator("#validation")).to_contain_text("后代")
    frame.locator("#relation").select_option("after")
    expect(frame.locator("#move")).to_be_disabled()
    frame.locator("#target").select_option("media")
    frame.locator("#relation").select_option("inside")
    frame.locator("#move").click()
    assert parent("brand")=="media"
    assert parent("logo")=="brand" and parent("palette")=="brand"
    expect(item("brand")).to_be_focused()
    expect(frame.locator("#inventory")).to_have_text("8 项资源 · 1 项选中")
    frame.locator("#undo").click()
    assert parent("brand") is None
    expect(item("palette")).to_have_attribute("aria-selected","true")
    frame.locator("#clear").click()
    expect(frame.locator("#move")).to_be_disabled()
    item("palette").press(" ")
    item("cover").press(" ")
    frame.locator("#target").select_option("notes")
    frame.locator("#relation").select_option("before")
    frame.locator("#move").click()
    assert parent("palette") is None and parent("cover") is None
    assert tree.locator(":scope > [role=treeitem]").evaluate_all("es=>es.map(e=>e.dataset.id)")==["brand","media","palette","cover","notes"]
    frame.locator("#undo").click()
    assert parent("palette")=="brand" and parent("cover")=="media"
    frame.locator("#reset").click()
    frame.locator("#target").select_option("brand")
    frame.locator("#relation").select_option("inside")
    frame.locator("#move").click()
    expect(frame.locator("#status")).to_have_text("资源已在该位置。")
    expect(frame.locator("#undo")).to_be_disabled()
    frame.locator("#target").select_option("notes")
    expect(frame.locator("#move")).to_be_disabled()
    expect(frame.locator("#validation")).to_have_text("只能移入文件夹。")
    frame.locator("#target").select_option("@root")
    frame.locator("#move").click()
    assert parent("palette") is None
    frame.locator("#undo").click()
    assert parent("palette")=="brand"
    assert tree.locator('[role=treeitem][tabindex="0"]').count()==1
    frame.locator("#reset").click()


def tree_pointer(frame,page):
    tree=frame.locator("#tree")
    def drag(source,target,ratio,*,cancel=False):
        grip=tree.locator('[data-node="'+source+'"] .grip')
        row=tree.locator('[data-node="'+target+'"]')
        a,b=grip.bounding_box(),row.bounding_box()
        x,y=a["x"]+a["width"]/2,a["y"]+a["height"]/2
        tree.evaluate("e=>e.addEventListener('pointerdown',v=>e.dataset.testPointer=v.pointerId,{once:true})")
        page.mouse.move(x,y);page.mouse.down()
        page.mouse.move(b["x"]+b["width"]/2,b["y"]+b["height"]*ratio,steps=8)
        if cancel:
            tree.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(e.dataset.testPointer),bubbles:true}))")
        page.mouse.up()
    frame.locator("#reset").click()
    drag("brand","logo",.5)
    expect(frame.locator("#status")).to_contain_text("后代")
    expect(frame.locator("#undo")).to_be_disabled()
    drag("palette","media",.5,cancel=True)
    expect(frame.locator("#status")).to_contain_text("取消拖动")
    assert tree.locator('[data-id="palette"]').evaluate("e=>e.parentElement.closest('[role=treeitem]').dataset.id")=="brand"
    drag("palette","media",.5)
    assert tree.locator('[data-id="palette"]').evaluate("e=>e.parentElement.closest('[role=treeitem]').dataset.id")=="media"
    frame.locator("#undo").click()
    drag("palette","notes",.15)
    assert tree.locator(":scope > [role=treeitem]").evaluate_all("es=>es.map(e=>e.dataset.id)")==["brand","media","palette","notes"]
    frame.locator("#undo").click()
    tree.locator('[data-id="brand"]').press(" ")
    expect(frame.locator("#summary")).to_contain_text("实际移动 1 项")
    drag("brand","media",.5)
    assert tree.locator('[data-id="brand"]').evaluate("e=>e.parentElement.closest('[role=treeitem]').dataset.id")=="media"
    assert tree.locator('[data-id="palette"]').evaluate("e=>e.parentElement.closest('[role=treeitem]').dataset.id")=="brand"
    frame.locator("#undo").click()
    frame.locator("#reset").click()



def glass_material(frame):
    renderer=frame.locator("#renderer")
    lens=frame.locator("#lens")
    expect(renderer).to_contain_text("Canvas 2D")
    def settle():
        lens.evaluate("e=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    def pixels():
        return lens.evaluate("e=>{const ctx=e.getContext('2d');return Array.from(ctx.getImageData(0,0,e.width,e.height).data)}")
    frame.locator("#frost").fill("0")
    frame.locator("#tint").fill("0")
    frame.locator("#flat").click()
    settle()
    flat=pixels()
    # Independently compare the undistorted sample with bilinear interpolation of the source.
    result=lens.evaluate("""e=>{
      const bg=document.querySelector('#background'),b=bg.getBoundingClientRect(),r=e.getBoundingClientRect(),w=bg.width,h=bg.height;
      const src=bg.getContext('2d').getImageData(0,0,w,h).data,d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;
      let max=0;
      for(const y of [2,Math.floor(e.height/2),e.height-3])for(const x of [2,Math.floor(e.width/2),e.width-3]){
        const u=(r.left-b.left+(x+.5)*r.width/e.width)*w/b.width-.5,v=(r.top-b.top+(y+.5)*r.height/e.height)*h/b.height-.5;
        const x0=Math.floor(u),y0=Math.floor(v),a=u-x0,c=v-y0;
        for(let k=0;k<3;k++){
          const get=(xx,yy)=>src[(yy*w+xx)*4+k];
          const value=(get(x0,y0)*(1-a)+get(x0+1,y0)*a)*(1-c)+(get(x0,y0+1)*(1-a)+get(x0+1,y0+1)*a)*c;
          max=Math.max(max,Math.abs(d[(y*e.width+x)*4+k]-value));
        }
      }return max;
    }""")
    assert result<=1.5,result
    frame.locator("#refract").click()
    settle()
    bent=pixels()
    w=lens.evaluate("e=>e.width");h=lens.evaluate("e=>e.height")
    center=(h//2*w+w//2)*4
    assert flat[center:center+4]==bent[center:center+4]
    assert sum(a!=b for a,b in zip(flat,bent))>100
    frame.locator("#bend").fill("0")
    settle()
    assert pixels()==flat
    frame.locator("#offset").fill("70")
    settle()
    assert pixels()!=flat
    frame.locator("#solid").click()
    expect(lens).to_be_hidden()
    expect(frame.locator("#bend")).to_be_disabled()
    expect(renderer).to_contain_text("不读取背景像素")
    frame.locator("#reset").click()
    expect(frame.locator("#bend")).to_have_value("18")
    expect(frame.locator("#frost")).to_have_value("3")
    expect(lens).to_be_visible()
    settle()


def editor_selection(frame):
    a=frame.locator('.object[data-id="a"]')
    b=frame.locator('.object[data-id="b"]')
    c=frame.locator('.object[data-id="c"]')
    outline=frame.locator("#outline")
    def aligned():
        expect(outline).to_be_visible()
        assert outline.evaluate("""e=>{
          const r=e.getBoundingClientRect(),rs=[...document.querySelectorAll('.object[aria-pressed="true"]')].map(o=>o.getBoundingClientRect());
          return Math.abs(r.left-Math.min(...rs.map(r=>r.left))+4)<1
          &&Math.abs(r.top-Math.min(...rs.map(r=>r.top))+4)<1
          &&Math.abs(r.right-Math.max(...rs.map(r=>r.right))-4)<1
          &&Math.abs(r.bottom-Math.max(...rs.map(r=>r.bottom))-4)<1;
        }""")
    frame.locator("#duration").select_option("0")
    aligned()
    b.click()
    expect(b).to_have_attribute("aria-pressed","true")
    expect(a).to_have_attribute("aria-pressed","false")
    aligned()
    frame.locator("#multi").click()
    c.click()
    expect(frame.locator("#count")).to_have_text("2 项选中")
    expect(outline).to_have_attribute("data-group","true")
    aligned()
    old_size=a.evaluate("e=>[e.offsetWidth,e.offsetHeight]")
    frame.locator("#layout").click()
    assert a.evaluate("e=>[e.offsetWidth,e.offsetHeight]")!=old_size
    aligned()
    frame.locator("#multi").click()
    expect(c).to_have_attribute("aria-pressed","true")
    expect(b).to_have_attribute("aria-pressed","false")
    aligned()
    c.press("ArrowLeft")
    expect(b).to_be_focused()
    expect(c).to_have_attribute("aria-pressed","true")
    b.press("Space")
    aligned()
    b.press("Escape")
    expect(outline).to_be_hidden()
    expect(b).to_be_focused()
    expect(frame.locator("#clear")).to_be_disabled()
    b.press("Space")
    aligned()
    frame.locator("#clear").click()
    expect(frame.locator("#multi")).to_be_focused()
    expect(outline).to_be_hidden()
    frame.locator("#reset").click()
    expect(a).to_have_attribute("aria-pressed","true")
    expect(frame.locator("#duration")).to_have_value("280")


def selection_continuity(frame):
    # Freeze an actual WAAPI animation midway, retarget synchronously and
    # compare the rendered geometry before/after replacing it.
    result=frame.locator("#outline").evaluate("""e=>{
      const a=document.querySelector('.object[data-id="a"]'),b=document.querySelector('.object[data-id="b"]'),c=document.querySelector('.object[data-id="c"]'),d=document.querySelector('#duration');
      d.value='700';d.dispatchEvent(new Event('change'));
      const rect=()=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
      const jumps=[],counts=[];
      for(const target of [b,a,c,b,a]){
        const previous=e.getAnimations()[0];
        if(previous){previous.pause();previous.currentTime=240;}
        const before=rect();
        target.click();
        const current=e.getAnimations()[0];
        if(!current)throw Error('expected animation');
        current.pause();current.currentTime=0;
        const after=rect();
        jumps.push(Math.max(...before.map((x,i)=>Math.abs(x-after[i]))));
        counts.push(e.getAnimations().length);
        if(previous&&previous.playState!=='idle')throw Error('previous animation retained');
      }
      const current=e.getAnimations()[0];current.finish();
      return {jumps,counts,pressed:a.getAttribute('aria-pressed')};
    }""")
    assert max(result["jumps"])<=1,result
    assert result["counts"]==[1]*5 and result["pressed"]=="true",result
    expect(frame.locator("#outline")).to_have_count(1)
    frame.locator("#outline").evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    assert frame.locator("#outline").evaluate("e=>e.getAnimations().length")==0
    return result


def spring_detent(frame):
    knob=frame.get_by_role("slider",name="停靠位置")
    expect(knob).to_have_attribute("aria-valuenow","1")
    knob.press("End")
    expect(knob).to_have_attribute("aria-valuetext","展开")
    expect(frame.locator("#position")).to_have_text("2.00")
    knob.press("ArrowLeft")
    expect(frame.locator("#position")).to_have_text("1.00")
    knob.press("Home")
    expect(frame.locator("#position")).to_have_text("0.00")
    frame.locator("#damping").select_option("0.68")
    frame.get_by_role("button",name="展开",exact=True).click()
    expect(frame.locator("#phase")).to_have_text("静止")
    expect(frame.locator("#position")).to_have_text("2.00")
    frame.locator("#reset").click()
    expect(frame.locator("#damping")).to_have_value("1")
    expect(frame.locator("#position")).to_have_text("1.00")


def spring_physics(frame):
    result=frame.locator("#knob").evaluate("""e=>{
      const errors=[],overshoot=[];
      for(const z of [1,.68]){
        const initial={x:0,v:1.7,target:2},a=step(initial,.24,z),b=step(step(initial,.11,z),.13,z);
        errors.push(Math.abs(a.x-b.x),Math.abs(a.v-b.v));
        const values=Array.from({length:200},(_,i)=>step({x:0,v:0,target:2},i/200,z).x);
        overshoot.push(Math.max(...values));
      }
      const fixed=performance.now();
      stop();state={x:.7,v:2.4,target:2};phase='spring';last=fixed;
      retarget(0,fixed);const reversed={...state};
      retarget(2,fixed);const restored={...state};
      settle();
      // Deterministically exercise timestamp quantization independently of hardware.
      state={x:1,v:0,target:1};phase='drag';
      drag={id:7,target:1,startX:100,startPos:1,lastX:100,lastTime:10,lastMove:10,moved:false,width:200};
      move({pointerId:7,clientX:120,timeStamp:10});
      move({pointerId:7,clientX:140,timeStamp:10});
      const equalTime={x:state.x,v:state.v,lastX:drag.lastX};
      drag=null;settle();
      return {errors,overshoot,reversed,restored,equalTime};

    }""")
    assert max(result["errors"])<1e-10,result
    assert result["overshoot"][0]<=2 and result["overshoot"][1]>2.05,result
    for key,target in [("reversed",0),("restored",2)]:
        assert result[key]=={"x":.7,"v":2.4,"target":target},result
    assert result["equalTime"]=={"x":1.4,"v":0,"lastX":140},result
    return result


def directional_material(frame):
    canvas=frame.locator("#surface")
    expect(frame.locator("#renderer")).to_contain_text("Canvas 2D")
    def settle():
        canvas.evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    def signature():
        settle()
        return canvas.evaluate("""e=>{
          const d=e.getContext('2d').getImageData(0,0,e.width,e.height).data;
          let h=2166136261;for(const v of d)h=Math.imul(h^v,16777619);
          return h>>>0;
        }""")
    def readpoints():
        settle()
        return canvas.evaluate("""e=>[[240,128],[290,128],[240,178]].map(([x,y])=>e.getContext('2d').getImageData(x,y,1,1).data[0])""")
    initial=signature()
    frame.locator("#edge").click()
    expect(frame.locator("#plate")).to_have_attribute("data-edge","off")
    assert signature()==initial
    frame.locator("#edge").click()
    for k,v in [("grain","0"),("light-x","50"),("light-y","50"),("rough","32"),("aniso","90"),("angle","0")]:
        frame.locator("#"+k).fill(v)
    horizontal=readpoints()
    frame.locator("#angle").fill("90")
    vertical=readpoints()
    assert horizontal[1]>vertical[1]+10 and vertical[2]>horizontal[2]+10,(horizontal,vertical)
    frame.locator("#aniso").fill("0")
    iso=signature()
    frame.locator("#angle").fill("0")
    assert signature()==iso
    low=readpoints()
    frame.locator("#rough").fill("100")
    high=readpoints()
    assert low[0]>high[0]+20,(low,high)
    current=signature()
    frame.locator("#light-x").fill("80")
    assert signature()!=current
    current=signature()
    frame.locator("#grain").fill("100")
    assert signature()!=current
    frame.locator("#reset").click()
    assert signature()==initial
    frame.locator("#ceramic").click()
    expect(frame.locator("#aniso")).to_have_value("0")
    expect(frame.locator("#rough")).to_have_value("82")
    ceramic=signature()
    assert ceramic!=initial
    frame.locator("#titanium").click()
    expect(frame.locator("#angle")).to_have_value("35")
    assert signature() not in [initial,ceramic]
    frame.locator("#aluminum").click()
    assert signature()==initial
    return {"horizontal":horizontal,"vertical":vertical,"rough_low":low,"rough_high":high}


def activity_timeline(frame):
    def assert_range(start,end,minutes,days,peak):
        expect(frame.locator("#start")).to_have_value(str(start))
        expect(frame.locator("#end")).to_have_value(str(end))
        expect(frame.locator("#total-note")).to_have_text(f"{minutes} 分钟 / {days} 天")
        expect(frame.locator("#peak")).to_have_text(peak)
        assert frame.locator("#day option").count()==days
        assert frame.locator('.day[data-in="true"]').count()==days
    assert_range(14,27,4657,14,"11/26")
    expect(frame.locator("#average")).to_have_text("5.5 h")
    expect(frame.locator("#dist .dist-label b").nth(0)).to_have_text("2505 分钟 · 53.8%")
    frame.locator("#last7").click()
    assert_range(21,27,2376,7,"11/26")
    expect(frame.locator("#day")).to_have_value("27")
    frame.locator("#day").select_option("25")
    expect(frame.locator("#detail .detail-total")).to_contain_text("454 分钟")
    frame.locator("#all").click()
    assert_range(0,27,8295,28,"11/26")
    expect(frame.locator("#average")).to_have_text("4.9 h")
    frame.locator("#start").select_option("5")
    frame.locator("#end").select_option("5")
    assert_range(5,5,0,1,"—")
    expect(frame.locator("#average")).to_have_text("0.0 h")
    expect(frame.locator("#day")).to_have_value("5")
    assert frame.locator("#dist .dist-label b").all_text_contents()==["0 分钟 · 0.0%"]*3
    assert frame.locator("#start option[value='6']").evaluate("e=>e.disabled && e.matches(':disabled')")
    assert frame.locator("#end option[value='4']").evaluate("e=>e.disabled && e.matches(':disabled')")
    frame.locator("#all").click()
    frame.locator("#start").select_option("2")
    frame.locator("#end").select_option("8")
    assert_range(2,8,1829,7,"11/05")
    expect(frame.locator("#day")).to_have_value("5")
    frame.locator("#last14").click()
    assert_range(14,27,4657,14,"11/26")


def activity_pointer(frame,page):
    plot=frame.locator("#plot")
    plot.scroll_into_view_if_needed()
    r=plot.bounding_box()
    def x(i):return r["x"]+(i+.5)*r["width"]/28
    y=r["y"]+r["height"]*.45
    plot.evaluate("e=>e.addEventListener('pointerdown',v=>e.dataset.testPointer=v.pointerId,{once:true})")
    page.mouse.move(x(9),y);page.mouse.down()
    page.mouse.move(x(4),y,steps=8)
    expect(frame.locator("#range-text")).to_contain_text("预览")
    expect(frame.locator("#total-note")).to_have_text("4657 分钟 / 14 天")
    plot.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(e.dataset.testPointer),bubbles:true}))")
    page.mouse.up()
    expect(frame.locator("#range-text")).not_to_contain_text("预览")
    expect(frame.locator("#total-note")).to_have_text("4657 分钟 / 14 天")
    page.mouse.move(x(9),y);page.mouse.down();page.mouse.move(x(4),y,steps=8);page.mouse.up()
    expect(frame.locator("#start")).to_have_value("4")
    expect(frame.locator("#end")).to_have_value("9")
    expect(frame.locator("#total-note")).to_have_text("1530 分钟 / 6 天")
    page.mouse.click(x(5),y)
    expect(frame.locator("#total-note")).to_have_text("0 分钟 / 1 天")
    frame.locator("#last14").click()


def canvas_alignment(frame):
    x=frame.locator("#x");y=frame.locator("#y")
    expect(x).to_have_value("64")
    expect(y).to_have_value("64")
    frame.locator("#in").click()
    expect(x).to_have_value("64")
    x.fill("123");y.fill("45")
    frame.locator("#out").click()
    expect(x).to_have_value("123")
    frame.locator("#apply").click()
    expect(frame.locator(".object[data-id=a]")).to_have_css("left","123px")
    frame.locator("#undo").click()
    expect(x).to_have_value("64")
    x.fill("999")
    frame.locator("#apply").click()
    expect(x).to_have_attribute("aria-invalid","true")
    expect(x).to_be_focused()
    expect(frame.locator(".object[data-id=a]")).to_have_css("left","64px")
    frame.locator("#selected").select_option("b")
    expect(x).to_have_value("352")
    frame.locator("#reference").select_option("a")
    frame.locator("#left").click()
    expect(x).to_have_value("64")
    frame.locator("#top").click()
    expect(y).to_have_value("64")
    frame.locator("#undo").click()
    expect(y).to_have_value("96")
    frame.locator("#reset").click()
    # Round trip and screen-space threshold at multiple zoom levels.
    result=frame.locator("#stage").evaluate("""e=>{
      const before={...camera},p={x:123.4,y:56.7},results=[];
      for(const z of [.5,1,2]){
        camera={x:21,y:-19,z};
        const q=toWorld(toScreen(p));
        const inside=snapAxis('a','x',352-5.5/z);
        const outside=snapAxis('a','x',352-6.5/z);
        results.push({error:Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y)),inside:inside.guide,outside:outside.guide});
      }
      camera=before;render(false);return results;
    }""")
    assert all(r["error"]<1e-9 and r["inside"]==352 and r["outside"] is None for r in result),result
    frame.locator("#selected").select_option("b")
    x.fill("432")
    frame.locator("#apply").click()
    frame.locator("#selected").select_option("c")
    frame.locator("#reference").select_option("b")
    frame.locator("#left").click()
    expect(frame.locator("#status")).to_contain_text("超出场景边界")
    expect(x).to_have_value("176")
    frame.locator("#undo").click()
    frame.locator("#grid").uncheck()
    frame.locator("#smart").uncheck()
    expect(frame.locator("#stage-note")).to_have_text("世界坐标 · 网格已关闭")
    frame.locator("#reset").click()


def canvas_pointer(frame,page):
    stage=frame.locator("#stage")
    frame.locator("#reset").click()
    frame.locator("#grid").uncheck()
    frame.locator("#smart").uncheck()
    obj=frame.locator(".object[data-id=a]")
    r=obj.bounding_box();z=stage.evaluate("e=>camera.z")
    x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
    stage.evaluate("e=>e.addEventListener('pointerdown',v=>e.dataset.testPointer=v.pointerId,{once:true})")
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+32*z,y+24*z,steps=8)
    expect(frame.locator("#x")).to_have_value("96")
    expect(frame.locator("#y")).to_have_value("88")
    stage.evaluate("e=>e.dispatchEvent(new PointerEvent('pointercancel',{pointerId:Number(e.dataset.testPointer),bubbles:true}))")
    page.mouse.up()
    expect(frame.locator("#x")).to_have_value("64")
    expect(frame.locator("#undo")).to_be_disabled()
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+32*z,y+24*z,steps=8);page.mouse.up()
    expect(frame.locator("#x")).to_have_value("96")
    frame.locator("#undo").click()
    expect(frame.locator("#x")).to_have_value("64")
    # Zoom around the viewport center without altering objects.
    center=stage.evaluate("e=>toWorld({x:e.clientWidth/2,y:e.clientHeight/2})")
    frame.locator("#in").click()
    after=stage.evaluate("e=>toWorld({x:e.clientWidth/2,y:e.clientHeight/2})")
    assert abs(center["x"]-after["x"])<1e-8 and abs(center["y"]-after["y"])<1e-8
    frame.locator("#fit").click()
    frame.locator("#smart").check()
    r=obj.bounding_box();z=stage.evaluate("e=>camera.z")
    x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
    # Right edge of A snaps to left edge of B at world x=352.
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+80*z-3,y,steps=8)
    expect(frame.locator("#x")).to_have_value("144")
    expect(frame.locator("#gx")).to_be_visible()
    assert frame.locator("#gx").evaluate("e=>Math.abs(e.getBoundingClientRect().width-1)<.1")
    assert stage.evaluate("e=>Math.abs(document.querySelector('#gx').getBoundingClientRect().left-e.getBoundingClientRect().left-toScreen({x:352,y:0}).x)<1")
    page.mouse.up()
    expect(frame.locator("#gx")).to_be_hidden()
    frame.locator("#undo").click()
    expect(frame.locator("#x")).to_have_value("64")
    frame.locator("#smart").uncheck()
    frame.locator("#grid").check()
    frame.locator("#in").click()
    r=obj.bounding_box();z=stage.evaluate("e=>camera.z")
    x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+21*z,y+21*z,steps=6);page.mouse.up()
    expect(frame.locator("#x")).to_have_value("80")
    expect(frame.locator("#y")).to_have_value("80")
    frame.locator("#undo").click()
    frame.locator("#fit").click()
    frame.locator("#pan").click()
    r=obj.bounding_box();x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
    before=stage.evaluate("e=>camera.x")
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+30,y+15,steps=6);page.mouse.up()
    assert abs(stage.evaluate("e=>camera.x")-before-30)<1
    expect(frame.locator("#x")).to_have_value("64")
    frame.locator("#reset").click()


def editorial_composition(frame):
    poster=frame.locator("#poster")
    art=frame.locator("#art")
    def signature():return art.evaluate("e=>e.innerHTML")
    initial=signature()
    expect(frame.locator("#seed-value")).to_have_text("0042")
    frame.locator("#regenerate").click()
    expect(frame.locator("#seed-value")).to_have_text("0043")
    assert signature()!=initial
    frame.locator("#reset").click()
    assert signature()==initial
    frame.locator("#density").fill("10")
    assert art.locator("g > rect").count()==11
    frame.locator("#density").fill("3")
    assert art.locator("g > rect").count()==4
    frame.locator("#guides").check()
    expect(poster).to_have_attribute("data-grid","true")
    for mode in ("grid","editorial","geometry"):
        frame.locator("#"+mode).click()
        expect(poster).to_have_attribute("data-mode",mode)
        assert art.locator("g > *").count()>=4
        for palette in ("paper","ember","night"):
            frame.locator("#palette").select_option(palette)
            for margin in ("5","11"):
                frame.locator("#margin").fill(margin)
                assert poster.evaluate("""e=>{
                  const r=e.getBoundingClientRect(),h=e.querySelector('.headline'),a=e.querySelector('.art'),f=e.querySelector('.foot');
                  const rects=[h,a,f].map(n=>n.getBoundingClientRect());
                  return Math.abs(r.width/r.height-.8)<.01&&rects.every(q=>q.left>=r.left-.5&&q.right<=r.right+.5&&q.top>=r.top-.5&&q.bottom<=r.bottom+.5&&q.height>0)
                  &&h.scrollWidth<=h.clientWidth+1&&f.scrollWidth<=f.clientWidth+1
                  &&(e.dataset.mode==='geometry'?rects[1].bottom<=rects[0].top+1:rects[0].bottom<=rects[1].top+1)
                  &&Math.max(rects[0].bottom,rects[1].bottom)<=rects[2].top+1;
                }"""),(mode,palette,margin,poster.bounding_box())
    frame.locator("#reset").click()
    expect(poster).to_have_attribute("data-grid","false")
    expect(frame.locator("#palette")).to_have_value("paper")
    expect(frame.locator("#margin")).to_have_value("7")
    assert signature()==initial


def magnetic_views(frame):
    items=frame.locator("#items")
    expect(items).to_have_attribute("data-view","list")
    expect(frame.locator("#view-title")).to_have_text("列表视图")
    first=items.locator(".item").first
    old=first.bounding_box()
    frame.get_by_role("button",name="网格",exact=True).click()
    expect(items).to_have_attribute("data-view","grid")
    assert first.bounding_box()["width"]<old["width"]
    expect(frame.get_by_role("button",name="网格",exact=True)).to_have_attribute("aria-pressed","true")
    frame.get_by_role("button",name="画廊",exact=True).press("Space")
    expect(items).to_have_attribute("data-view","gallery")
    assert first.locator(".art").bounding_box()["height"]>90
    frame.locator("#bounds").check()
    expect(frame.locator("#dock")).to_have_attribute("data-bounds","true")
    frame.locator("#motion").uncheck()
    frame.get_by_role("button",name="列表",exact=True).press("Enter")
    expect(items).to_have_attribute("data-view","list")
    frame.locator("#motion").check()
    frame.locator("#bounds").uncheck()


def magnetic_pointer(frame,page):
    b=frame.get_by_role("button",name="网格",exact=True)
    b.scroll_into_view_if_needed()
    frame.locator("#strength").fill("100")
    r=b.bounding_box()
    left,top,w,h=[r[k] for k in ("x","y","width","height")]
    def state():return b.evaluate("e=>({...states.get(e),raf})")
    def settle():
        b.evaluate("e=>new Promise((resolve,reject)=>{let n=0;function check(){if(!raf)return resolve();if(++n>180)return reject(Error('animation did not settle'));requestAnimationFrame(check)}check()})")
    page.mouse.move(left+w-3,top+h-3)
    b.evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    assert state()["tx"]>0 and state()["ty"]>0
    assert b.bounding_box()==r
    assert b.evaluate("e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.right-2,r.top+r.height/2)===e}")
    page.mouse.move(left+3,top+3)
    assert state()["tx"]<0 and state()["ty"]<0
    assert b.bounding_box()==r
    page.mouse.click(left+3,top+3)
    expect(frame.locator("#items")).to_have_attribute("data-view","grid")
    page.mouse.move(left+w/2,top-15)
    settle()
    assert state()["x"]==state()["y"]==state()["vx"]==state()["vy"]==state()["raf"]==0,state()
    # Deterministic instant retarget preserves velocity and position.
    continuity=b.evaluate("""e=>{reset();const s=states.get(e),now=performance.now();last=now;Object.assign(s,{x:1.2,y:-.6,vx:8,vy:-4,tx:3,ty:2});retarget(e,-3,-2,now);const result={...s};reset();return result}""")
    assert all(abs(continuity[k]-v)<1e-10 for k,v in {"x":1.2,"y":-.6,"vx":8,"vy":-4,"tx":-3,"ty":-2}.items()),continuity
    page.mouse.move(left+w-3,top+h-3)
    b.evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    page.emulate_media(reduced_motion="reduce")
    b.evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    assert state()["x"]==state()["y"]==state()["raf"]==0
    page.mouse.move(left+3,top+3)
    assert state()["tx"]==state()["ty"]==0
    page.emulate_media(reduced_motion="no-preference")


def luminous_field(frame):
    canvas=frame.locator("#field")
    expect(canvas).to_be_visible()
    def sig():
        return canvas.evaluate("""e=>{let h=2166136261;for(const v of e.getContext('2d').getImageData(0,0,e.width,e.height).data)h=Math.imul(h^v,16777619);return h>>>0}""")
    original=sig()
    frame.locator("#show-caption").uncheck()
    expect(frame.locator("#caption")).to_be_hidden()
    assert sig()==original
    frame.locator("#show-caption").check()
    frame.locator("#particles").uncheck()
    assert sig()!=original
    frame.locator("#particles").check()
    assert sig()==original
    frame.locator("#phase").fill("120")
    expect(frame.locator("#phase-value")).to_have_text("120°")
    assert sig()!=original
    frame.locator("#phase").fill("0")
    assert sig()==original
    frame.locator("#density").fill("40")
    assert sig()!=original
    frame.locator("#density").fill("24")
    frame.locator("#bend").fill("0")
    assert sig()!=original
    frame.locator("#bend").fill("60")
    for palette in ("ember","violet"):
        frame.locator("#palette").select_option(palette)
        assert sig()!=original
    frame.locator("#reset").click()
    assert sig()==original
    assert canvas.evaluate("""e=>{for(let i=0;i<24;i++)for(let j=0;j<=80;j++){const a=point(i,24,j/80,.6,0),b=point(i,24,j/80,.6,Math.PI*2);if(Math.hypot(a[0]-b[0],a[1]-b[1])>1e-9)return false}return true}""")
    expect(frame.locator("#play")).to_have_attribute("aria-disabled","true")


def luminous_motion(frame,page):
    play=frame.locator("#play")
    canvas=frame.locator("#field")
    frame.locator("#phase").fill("100")
    play.click()
    expect(play).to_have_attribute("aria-pressed","true")
    canvas.evaluate("e=>new Promise(r=>{function check(){if(phase>101)return r();requestAnimationFrame(check)}check()})")
    play.click()
    expect(play).to_have_attribute("aria-pressed","false")
    frozen=canvas.evaluate("e=>phase")
    page.wait_for_timeout(140)
    assert canvas.evaluate("e=>phase=== "+str(frozen)+" && raf===0")
    play.click()
    frame.locator("#phase").fill("230")
    expect(play).to_have_attribute("aria-pressed","false")
    expect(frame.locator("#phase-value")).to_have_text("230°")
    play.click()
    page.emulate_media(reduced_motion="reduce")
    expect(play).to_have_attribute("aria-disabled","true")
    assert canvas.evaluate("e=>!playing&&raf===0")
    page.emulate_media(reduced_motion="no-preference")
    expect(play).to_have_attribute("aria-disabled","false")
    play.click()
    # Simulate visibility notification without relying on headless tab visibility policy.
    canvas.evaluate("e=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;}")
    expect(play).to_have_attribute("aria-pressed","false")
    assert canvas.evaluate("e=>!playing&&raf===0")
    frame.locator("#reset").click()




def studio_workspace(frame):
    expect(frame.locator("#content h1")).to_have_text("品牌系统 2.0")
    expect(frame.locator("#inspector-heading")).to_have_text("项目属性")
    expect(frame.locator("#bottom-panel")).to_be_visible()
    width=frame.locator("body").evaluate("()=>innerWidth")
    def open_sidebar_if_needed():
        if width<=760 and frame.locator("#sidebar").get_attribute("data-open")!="true":
            frame.locator("#toggle-sidebar").click()
    def open_inspector_if_needed():
        if width<=960 and frame.locator("#inspector").get_attribute("data-open")!="true":
            frame.locator("#toggle-inspector").click()

    # Projects keep their own task and file records.
    open_sidebar_if_needed()
    frame.locator('[data-project="mobile"]').click()
    expect(frame.locator("#breadcrumb-title")).to_have_text("移动端体验")
    frame.get_by_role("tab", name="任务").click()
    expect(frame.locator(".task-row")).to_have_count(2)
    frame.get_by_role("tab", name="文件").click()
    expect(frame.locator(".file-row")).to_have_count(2)
    open_sidebar_if_needed()
    frame.locator('[data-project="brand"]').click()
    expect(frame.locator(".file-row")).to_have_count(5)

    # Task list, search, selection and inspector remain synchronized.
    frame.get_by_role("tab", name="任务").click()
    expect(frame.locator(".task-row")).to_have_count(5)
    frame.get_by_role("searchbox", name="搜索任务").fill("筛选交互")
    expect(frame.locator(".task-row")).to_have_count(1)
    task_button=frame.get_by_role("button", name="完善表格与筛选交互", exact=True)
    task_button.click()
    open_inspector_if_needed()
    expect(frame.locator("#inspector-heading")).to_have_text("任务属性")
    expect(frame.locator(".inspector-title")).to_have_text("完善表格与筛选交互")
    status=frame.get_by_label("状态", exact=True)
    status.select_option("已完成")
    expect(status).to_be_focused()
    expect(frame.locator(".status-chip")).to_have_text("已完成")
    priority=frame.locator("#inspector-priority")
    priority.select_option("紧急")
    expect(priority).to_have_value("紧急")
    frame.get_by_role("searchbox", name="搜索任务").fill("")
    frame.get_by_label("筛选任务状态").select_option("待处理")
    expect(frame.locator(".task-row")).to_have_count(2)
    expect(frame.locator(".empty-state")).to_have_count(0)
    frame.get_by_label("筛选任务状态").select_option("all")
    frame.get_by_role("searchbox", name="搜索任务").fill("not-a-real-task")
    expect(frame.locator(".empty-state")).to_be_visible()
    frame.get_by_role("searchbox", name="搜索任务").fill("")

    # A user-entered title is rendered as text, not interpreted as markup.
    frame.locator("#inspector-close").click()
    frame.locator("#create-task").click()
    dialog=frame.get_by_role("dialog", name="新建任务")
    task_title=dialog.get_by_label("任务名称")
    task_title.fill('<img src=x onerror=alert(1)>')
    task_title.evaluate("e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:229,which:229,isComposing:true,bubbles:true,cancelable:true}))")
    expect(dialog).to_be_visible()
    dialog.get_by_role("button", name="创建任务").click()
    expect(dialog).not_to_be_visible()
    expect(frame.locator(".inspector-title")).to_have_text('<img src=x onerror=alert(1)>')
    assert frame.locator(".inspector-title img").count()==0
    assert frame.locator("#content img").count()==0
    expect(frame.get_by_role("button", name='<img src=x onerror=alert(1)>', exact=True)).to_be_visible()
    frame.locator("#create-task").click()
    frame.locator("#task-name").fill("键盘创建任务")
    frame.locator("#task-name").press("Enter")
    expect(frame.locator("#task-dialog")).not_to_be_visible()
    expect(frame.get_by_role("button", name="键盘创建任务", exact=True)).to_be_visible()

    # File selection updates the same inspector without opening a second window.
    frame.get_by_role("tab", name="文件").click()
    file=frame.get_by_role("button", name="semantic-tokens.json")
    file.click()
    open_inspector_if_needed()
    expect(frame.locator("#inspector-heading")).to_have_text("文件属性")
    expect(frame.locator(".inspector-title")).to_have_text("semantic-tokens.json")
    frame.locator("#inspector-close").click()

    # Bottom panel tabs, visibility and keyboard resizing.
    frame.get_by_role("tab", name="问题").click()
    expect(frame.locator("#bottom-body")).to_contain_text("待复核")
    frame.get_by_role("tab", name="终端").click()
    expect(frame.locator("#bottom-body")).to_contain_text("不会执行系统命令")
    resize=frame.locator("#bottom-resizer")
    old=int(resize.get_attribute("aria-valuenow"))
    resize.focus();resize.press("ArrowUp")
    assert int(resize.get_attribute("aria-valuenow"))==old+8
    resize.press("Home");expect(resize).to_have_attribute("aria-valuenow","96")
    resize.press("End");expect(resize).to_have_attribute("aria-valuenow","280")
    frame.get_by_role("button", name="隐藏底部面板").click()
    expect(frame.locator("#bottom-panel")).to_be_hidden()
    frame.get_by_role("button", name="显示底部面板").click()
    expect(frame.locator("#bottom-panel")).to_be_visible()

    # Splitters have bounded keyboard movement.
    left=frame.get_by_role("separator", name="调整项目导航宽度")
    width=int(left.get_attribute("aria-valuenow"))
    left.focus();left.press("ArrowRight")
    assert int(left.get_attribute("aria-valuenow"))==width+8
    left.press("Home");expect(left).to_have_attribute("aria-valuenow",left.get_attribute("aria-valuemin"))
    left.press("End");expect(left).to_have_attribute("aria-valuenow",left.get_attribute("aria-valuemax"))
    if width > 960:
        right=frame.get_by_role("separator", name="调整检查器宽度")
        right.focus();right.press("Home");expect(right).to_have_attribute("aria-valuenow",right.get_attribute("aria-valuemin"))
        right.press("End");expect(right).to_have_attribute("aria-valuenow",right.get_attribute("aria-valuemax"))

    # Pointer resizing must respect the same bounds as keyboard resizing.
    if width > 960:
        def drag(handle, dx=0, dy=0):
            box=handle.bounding_box()
            x=box["x"]+box["width"]/2
            y=box["y"]+box["height"]/2
            frame.page.mouse.move(x,y)
            frame.page.mouse.down()
            frame.page.mouse.move(x+dx,y+dy)
            frame.page.mouse.up()
        drag(left,dx=1000)
        expect(left).to_have_attribute("aria-valuenow","320")
        drag(left,dx=-1000)
        expect(left).to_have_attribute("aria-valuenow","180")
        drag(right,dx=-1000)
        expect(right).to_have_attribute("aria-valuenow","340")
        drag(right,dx=1000)
        expect(right).to_have_attribute("aria-valuenow","200")
        drag(resize,dy=-1000)
        expect(resize).to_have_attribute("aria-valuenow","280")
        drag(resize,dy=1000)
        expect(resize).to_have_attribute("aria-valuenow","96")

    # Command palette: filtering, empty state, IME guard, execution and focus return.
    trigger=frame.get_by_role("button", name="搜索页面与命令")
    trigger.click()
    command=frame.get_by_role("combobox", name="搜索命令")
    command.fill("没有此命令")
    expect(frame.locator(".command-empty")).to_be_visible()
    command.fill("打开项目文件")
    command.press("Enter")
    expect(frame.get_by_role("tab", name="文件")).to_have_attribute("aria-selected","true")
    expect(trigger).to_be_focused()
    trigger.press("Control+k")
    expect(frame.get_by_role("dialog", name="命令面板")).to_be_visible()
    command=frame.get_by_role("combobox", name="搜索命令")
    command.fill("新建任务")
    command.evaluate("e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:229,which:229,isComposing:true,bubbles:true,cancelable:true}))")
    expect(frame.get_by_role("dialog", name="命令面板")).to_be_visible()
    expect(frame.locator("#task-dialog")).to_be_hidden()
    command.press("Enter")
    expect(frame.locator("#task-dialog")).to_be_visible()
    frame.locator("#cancel-task").click()
    expect(frame.locator("#task-dialog")).to_be_hidden()
    expect(trigger).to_be_focused()
    trigger.press("Control+k")
    command=frame.get_by_role("combobox", name="搜索命令")
    command.fill("打开任务")
    command.press("Escape")
    expect(frame.get_by_role("dialog", name="命令面板")).not_to_be_visible()
    expect(trigger).to_be_focused()

    # Appearance controls affect the whole shell.
    theme=frame.get_by_role("button", name="切换深色主题")
    theme.click()
    expect(frame.locator("body")).to_have_attribute("data-theme","dark")
    density=frame.get_by_role("button", name="切换紧凑密度")
    density.click()
    expect(frame.locator("body")).to_have_attribute("data-density","compact")
    frame.get_by_role("button", name="切换标准密度").click()
    expect(frame.locator("body")).to_have_attribute("data-density","comfortable")
    theme=frame.get_by_role("button", name="切换浅色主题")
    theme.click()
    expect(frame.locator("body")).to_have_attribute("data-theme","light")


CASES = [
    ("review-before-submit", "提交前复核", review),
    ("batch-selection-table", "表格批量选择", batch),
    ("contextual-empty-states", "空态与解决路径", empty),
    ("job-recovery-panel", "任务进度与失败重试", recovery),
    ("visual-comparison-slider", "前后对照滑杆", comparison),
    ("form-error-summary", "表单错误摘要", form_errors),
    ("applied-filter-chips", "筛选条件与结果", filters),
    ("file-selection-queue", "文件选择与校验队列", file_queue),
    ("advanced-setting-disclosure", "高级设置渐进展开", disclosure),
    ("draft-save-conflict", "草稿保存与冲突处理", draft_save),
    ("timeline-range-selector", "时间范围 · 双端裁剪", timeline_range),
    ("contextual-floating-toolbar", "浮动工具栏 · 选区操作", floating_toolbar),
    ("adjustable-property-inspector", "属性检查器 · 可调整分栏", property_inspector),
    ("hierarchy-resource-tree", "资源树 · 层级拖拽", resource_tree),
    ("refractive-glass-panel", "玻璃浮层 · 背景折射", glass_material),
    ("editor-selection-motion", "编辑器选区 · 连续形变", editor_selection),
    ("spring-detent-slider", "弹簧停靠 · 手势驱动", spring_detent),
    ("directional-material-swatch", "方向性材质 · 拉丝与磨砂", directional_material),
    ("linked-activity-timeline", "活动时间轴 · 区间联动", activity_timeline),
    ("canvas-alignment-workbench", "设计画布 · 智能吸附与对齐", canvas_alignment),
    ("editorial-composition-study", "构图标本 · 生成式编辑排版", editorial_composition),
    ("magnetic-view-switcher", "磁吸切换 · 稳定命中区", magnetic_views),
    ("luminous-flow-field", "光流场 · 程序化光影", luminous_field),
    ("studio-project-workbench", "Studio Workspace · 多面板项目工作台", studio_workspace),
]


EXPERIMENTS = {"review-before-submit", "batch-selection-table", "contextual-empty-states"}
CURATED_ASSETS = {"studio-project-workbench"}
# Compact previews use the workbench title in place of the standalone header.
EMBEDDED_HEADINGS = {
    "refractive-glass-panel": "Material / 局部光学",
    "directional-material-swatch": "Surface / 材质样片",
    "editorial-composition-study": "FORM STUDIES / 01",
    "luminous-flow-field": "FIELD / 01",
}


def asset_category(slug):
    return "curated" if slug in CURATED_ASSETS else "experiments" if slug in EXPERIMENTS else "components"

def verify(browser, origin, output):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    # Keep actual AI copy clicks and text checks local to this page.
    context.add_init_script("""Object.defineProperty(navigator, 'clipboard', {value:{
      async writeText(text) {
        if (window !== window.top) throw new DOMException('Blocked in preview','NotAllowedError');
        window.referenceText = text;
      }
    }});""")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        for slug, title, exercise in CASES:
            page.goto(origin+"?asset="+slug, wait_until="domcontentloaded")
            expect(page.locator("#preview-title")).to_have_text(title)
            iframe = page.locator('#preview-stage iframe[data-preview-frame="local"]')
            expect(iframe).to_have_attribute("src", re.compile("/"+slug+"/index[.]html"))
            assert "allow-same-origin" not in (iframe.get_attribute("sandbox") or "")
            frame = iframe.content_frame
            if slug in CURATED_ASSETS:
                expect(frame.locator("#content h1")).to_have_text("品牌系统 2.0")
            elif slug in EMBEDDED_HEADINGS:
                expect(frame.locator("main > header h1")).to_have_text(title)
                expect(frame.locator("main > header")).to_be_hidden()
                expect(frame.get_by_role("heading", name=EMBEDDED_HEADINGS[slug], exact=True)).to_be_visible()
            else:
                expect(frame.get_by_role("heading", name=title, exact=True)).to_be_visible()
            if output:
                iframe.screenshot(path=str(output/(slug+".png")))
            exercise(frame)
            if slug == "timeline-range-selector":
                timeline_pointer(frame,page)
            if slug == "adjustable-property-inspector":
                inspector_pointer(frame,page)
            if slug == "hierarchy-resource-tree":
                tree_pointer(frame,page)
            if slug == "linked-activity-timeline":
                activity_pointer(frame,page)
            if slug == "canvas-alignment-workbench":
                canvas_pointer(frame,page)
            if slug not in EXPERIMENTS:
                page.get_by_role("button", name="复制给 AI", exact=True).click()
                expect(page.locator("#toast")).to_have_text("AI 参考资料已复制", timeout=15000)
                data = page.evaluate("window.referenceText")
                assert "ID："+slug in data
                category = asset_category(slug)
                assert "参考文件：demos/"+category+"/"+slug+"/DESIGN.md" in data
                assert "参考文件：demos/"+category+"/"+slug+"/index.html" in data
                assert data.count("## 参考文件：") == 2, slug
            page.locator("#preview-info").click()
            page.locator("#tab-design-guide").click()
            expect(page.locator("#dialog-design-guide")).to_contain_text(
                "接入宿主" if slug == "job-recovery-panel" else "可复用方法"
            )
            print("PASS", slug, "sandbox interaction and Design.md", flush=True)
        assert not errors, errors
    finally:
        context.close()
    motion_context = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="no-preference")
    try:
        page=motion_context.new_page()
        page.goto(origin+"?asset=editor-selection-motion",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-frame="local"]').content_frame
        expect(frame.locator("#outline")).to_be_visible()
        frame.locator("#outline").evaluate("e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        print("PASS selection continuity", selection_continuity(frame), flush=True)
        page.goto(origin+"?asset=spring-detent-slider",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-frame="local"]').content_frame
        expect(frame.locator("#knob")).to_be_visible()
        print("PASS spring physics",spring_physics(frame),flush=True)
        page.goto(origin+"?asset=magnetic-view-switcher",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-frame="local"]').content_frame
        expect(frame.locator("#dock")).to_be_visible()
        magnetic_pointer(frame,page)
        print("PASS magnetic pointer continuity and stable target",flush=True)
        page.goto(origin+"?asset=luminous-flow-field",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-frame="local"]').content_frame
        expect(frame.locator("#field")).to_be_visible()
        luminous_motion(frame,page)
        print("PASS luminous motion lifecycle",flush=True)
    finally:
        motion_context.close()
    context = browser.new_context(viewport={"width": 320, "height": 760}, has_touch=True, is_mobile=True, color_scheme="dark", reduced_motion="reduce")
    try:
        page = context.new_page()
        for slug, title, _ in CASES:
            category = asset_category(slug)
            page.goto(origin+"demos/"+category+"/"+slug+"/index.html", wait_until="domcontentloaded")
            if slug in CURATED_ASSETS:
                expect(page.locator("#content h1")).to_have_text("品牌系统 2.0")
            else:
                expect(page.get_by_role("heading", name=title, exact=True)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), slug
            if category in {"components", "curated"}:
                page.add_script_tag(path=ROOT/"node_modules/axe-core/axe.min.js")
                result = page.evaluate("() => axe.run()")
                violations = [rule["id"] for rule in result["violations"]]
                assert not violations, (slug, violations)
                if slug in CURATED_ASSETS:
                    page.locator("#theme-toggle").click()
                    page.wait_for_timeout(220)
                    dark_overview = page.evaluate("() => axe.run()")
                    dark_violations = [rule["id"] for rule in dark_overview["violations"]]
                    assert not dark_violations, (slug, "dark overview", dark_violations)
                    page.get_by_role("tab", name="任务").click()
                    page.locator("[data-task-select]").first.click()
                    page.wait_for_timeout(220)
                    dark_tasks = page.evaluate("() => axe.run()")
                    task_violations = [rule["id"] for rule in dark_tasks["violations"]]
                    assert not task_violations, (slug, "dark tasks", task_violations)
            if slug == "luminous-flow-field":
                page.locator("#show-caption").uncheck()
                expect(page.locator("#caption")).to_be_hidden()
                page.locator("#reset").tap()
                expect(page.locator("#caption")).to_be_visible()
            if slug == "magnetic-view-switcher":
                page.get_by_role("button",name="网格",exact=True).tap()
                expect(page.locator("#items")).to_have_attribute("data-view","grid")
            if slug == "editorial-composition-study":
                page.locator("#geometry").tap()
                expect(page.locator("#poster")).to_have_attribute("data-mode","geometry")
                page.locator("#regenerate").tap()
                expect(page.locator("#seed-value")).to_have_text("0043")
            if slug == "canvas-alignment-workbench":
                page.locator("#selected").select_option("b")
                page.locator("#reference").select_option("a")
                page.locator("#left").tap()
                expect(page.locator("#x")).to_have_value("64")
                page.locator("#undo").tap()
                expect(page.locator("#x")).to_have_value("352")
            if slug == "linked-activity-timeline":
                page.locator("#last7").tap()
                expect(page.locator("#total-note")).to_have_text("2376 分钟 / 7 天")
                page.locator("#day").select_option("25")
                expect(page.locator("#detail .detail-total")).to_contain_text("454 分钟")
            if slug == "directional-material-swatch":
                page.locator("#ceramic").tap()
                expect(page.locator("#rough")).to_have_value("82")
                page.locator("#edge").tap()
                expect(page.locator("#plate")).to_have_attribute("data-edge","off")
            if slug == "spring-detent-slider":
                page.get_by_role("button",name="展开",exact=True).tap()
                expect(page.locator("#position")).to_have_text("2.00")
                page.locator("#reset").tap()
                expect(page.locator("#position")).to_have_text("1.00")
            if slug == "editor-selection-motion":
                page.locator("#multi").tap()
                page.locator('.object[data-id="b"]').tap()
                expect(page.locator("#count")).to_have_text("2 项选中")
                page.locator("#clear").tap()
                expect(page.locator("#outline")).to_be_hidden()
            if slug == "refractive-glass-panel":
                page.locator("#solid").tap()
                expect(page.locator("#lens")).to_be_hidden()
                page.locator("#reset").tap()
                expect(page.locator("#lens")).to_be_visible()
            if slug == "hierarchy-resource-tree":
                page.locator("#target").select_option("media")
                page.locator("#move").tap()
                expect(page.locator("#status")).to_contain_text("已移动")
                page.locator("#undo").tap()
                expect(page.locator("#status")).to_contain_text("已撤销")
            if slug == "adjustable-property-inspector":
                expect(page.locator("#divider")).to_be_hidden()
                page.locator("#toggle").tap()
                expect(page.locator("#inspector")).to_be_hidden()
                page.locator("#toggle").tap()
                expect(page.locator("#inspector")).to_be_visible()
            if slug == "timeline-range-selector":
                page.locator("#full").tap()
                expect(page.locator("#duration")).to_have_text("02:00")
                page.locator("#reset").tap()
                expect(page.locator("#duration")).to_have_text("01:12")
            if slug == "visual-comparison-slider":
                page.get_by_role("button", name="只看新版").tap()
                expect(page.get_by_role("slider")).to_have_value("0")
                page.get_by_role("button", name="只看旧版").tap()
                expect(page.get_by_role("slider")).to_have_value("100")
                page.get_by_role("button", name="各看一半").tap()
                if output:
                    page.screenshot(path=str(output/"visual-comparison-slider-dark-320.png"))
        print("PASS standalone pages at 320px dark, touch presets", flush=True)
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--executable-path", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    assert (ROOT/"dist/index.html").is_file(), "Build dist first"
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT/"dist")))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=args.executable_path)
            try:
                verify(browser, f"http://127.0.0.1:{server.server_port}/", args.output)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
