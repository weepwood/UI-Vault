#!/usr/bin/env python3
"""Chromium 组件截图回归：固定浏览器/视口，像素缩略图基线 + 完整截图产物。

首次对照正式站点使用 --bootstrap，已审核的 UI 变更使用 --capture-current 采集候选。
两者只写入 visual-output，常规 PR / main CI 只读取提交的 visual-baselines.json。
"""
from __future__ import annotations

import argparse
import base64
import gzip
import io
import json
import re
import os
from pathlib import Path
from visual_search import detail_only_query
import threading
import shutil
from manifest_decode import decode_asset_manifest
import tempfile
import zipfile
import time
import traceback
import zlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
BASELINE = ROOT / "tests" / "visual-baselines.json"
OUTPUT = ROOT / "visual-output"
GRID = (48, 32)
# 48x32 等面积 RGB 采样能捕获布局、色彩、形状变化；完整 PNG 供人工复核。
CASES = [
    ("desktop-row-light", 1440, 900, "light", "row"),
    ("desktop-row-dark", 1440, 900, "dark", "row"),
    ("desktop-dialog-light", 1440, 900, "light", "dialog"),
    ("desktop-dialog-dark", 1440, 900, "dark", "dialog"),
    ("desktop-toolbar-light", 1440, 900, "light", "toolbar"),
    ("desktop-toolbar-open", 1440, 900, "light", "toolbar-open"),
    ("desktop-settings-light", 1440, 900, "light", "settings"),
    ("mobile-rail-light", 390, 844, "light", "mobile-rail"),
    ("mobile-dialog-dark", 390, 844, "dark", "mobile-dialog"),
]

# 外站 iframe 的可重复夹具：只验证「沙箱允许脚本执行并渲染出内容」，不复制上游文案与导出逻辑。
EMBOSS_LAB_FIXTURE = (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    "<title>Emboss Lab fixture</title></head><body>"
    "<h1>海报工作台</h1><div id=\"emboss-fixture-host\"></div>"
    "<script>"
    "var mark=document.createElement('div');"
    "mark.id='emboss-fixture-ready';mark.textContent='fixture ready';"
    "document.getElementById('emboss-fixture-host').appendChild(mark);"
    "</script>"
    "</body></html>"
)
GR8R_STUDIO_FIXTURE = (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    "<title>Gr8r fixture</title></head><body><h1>Designed for focus</h1></body></html>"
)
GLASS_LAB_FIXTURE = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>Glass Lab 嵌入测试</title>
<style>
  /* 避开宿主左上角的“预览空白？”入口，让桌面和手机都能直接点击。 */
  body { margin: 0; padding-top: 80px; display: grid; justify-items: center; gap: 12px; }
</style>
<button type="button">切换材质</button>
<output hidden>材质预览已切换</output>
<script>
  document.querySelector('button').addEventListener('click', () => {
    document.querySelector('output').hidden = false;
  });
</script></html>"""


def track_page_errors(page):
    """记录页面运行时异常，供各场景在收尾处断言；返回列表本身，便于拼接失败原因。"""
    collected = []
    page.on("pageerror", lambda error: collected.append(str(error)))
    return collected


def serve_stub(page, url_glob, body):
    """为外站 iframe 提供可重复响应：CI 只验证本仓的 iframe 契约，不依赖第三方站点内容。"""
    page.route(
        url_glob,
        lambda route: route.fulfill(status=200, content_type="text/html; charset=utf-8", body=body),
    )


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _fmt, *_args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # 切换预览或关闭页面会取消传输。保留断开记录，其余服务器和页面错误照常上报。
            self.close_connection = True
            print("浏览器在响应结束前断开连接", self.path.split("?", 1)[0], flush=True)


def create_server():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(DIST)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{server.server_port}/"


def sample(image: Image.Image):
    rgb = image.convert("RGB").resize(GRID, Image.Resampling.BOX)
    return {
        "size": list(image.size),
        "pixels": base64.b64encode(zlib.compress(rgb.tobytes(), level=9)).decode("ascii"),
    }


def compare(name, actual, expected):
    oldsize, newsize = expected["size"], actual["size"]
    if any(abs(a - b) > 3 for a, b in zip(newsize, oldsize)):
        raise AssertionError(f"{name}: 截图尺寸变化，基线 {oldsize}，实际 {newsize}")
    before = zlib.decompress(base64.b64decode(expected["pixels"]))
    now = zlib.decompress(base64.b64decode(actual["pixels"]))
    if len(before) != len(now):
        raise AssertionError(f"{name}: 颜色网格大小不一致")
    delta = [abs(a - b) for a, b in zip(before, now)]
    mae = sum(delta) / len(delta)
    # 单点高对比图标位移也会改变采样；比例阈值约束大范围视觉退化。
    altered = sum(1 for n in range(0, len(delta), 3) if max(delta[n:n + 3]) > 28)
    ratio = altered / (len(delta) / 3)
    if mae > 7.5 or ratio > 0.14:
        raise AssertionError(f"{name}: 图片对比差异超限 MAE={mae:.2f}/7.5, changed={ratio:.1%}/14%")
    return f"{name}: MAE {mae:.2f}，变化比例 {ratio:.1%}，尺寸 {newsize[0]}×{newsize[1]}"


def capture(page, mode, theme):
    if mode in ("mobile-rail", "mobile-dialog"):
        page.locator("#menu-toggle").click()
    first = page.locator(".project-item").first
    first.wait_for(state="visible", timeout=30000)
    # DOMContentLoaded 之后主站模块可能仍在初始化，过早写入深色主题会被设置管理器覆盖。
    # 等项目目录就绪后再固定主题，确保与生产端同一时序、同一截图状态。
    page.evaluate("(theme) => {document.documentElement.dataset.theme = theme;}", theme)
    page.evaluate("document.fonts.ready")
    # 有限等待使字体加载及 HTML 初始化稳定；不依赖固定动画时长。
    page.add_style_tag(content="*, *::before, *::after { animation:none!important; transition:none!important; caret-color:transparent!important; }")
    assert first.count() > 0, "未加载项目行"
    if mode in ("row", "mobile-rail"):
        if mode == "mobile-rail":
            assert page.locator("#library-rail").evaluate("(el)=>el.classList.contains('is-open')"), "手机导航未展开"
            return page.locator("#library-rail").screenshot(animations="disabled")
        icon = first.locator(".project-row-emoji")
        assert icon.evaluate("(el)=>getComputedStyle(el).borderTopWidth") == "0px", "Emoji 边框回归"
        return page.locator("#project-panel").screenshot(animations="disabled")
    if mode == "settings":
        page.locator("#settings-open").click()
        target = page.locator("#settings-view")
        target.wait_for(state="visible")
        page.locator("#settings-title").wait_for(state="visible")
        assert target.get_attribute("hidden") is None, "设置视图未显示"
        return target.screenshot(animations="disabled")
    if mode in ("dialog", "mobile-dialog"):
        # This baseline was recorded against aurora-field. New featured
        # assets may reorder the list; compare the same dialog specimen.
        page.locator('.project-item[data-id="aurora-field"] .project-row').click()
        expect(page.locator(".topbar #preview-title")).to_have_text("背景效果实验室")
        page.locator("#preview-info").click()
        dialog = page.locator("#project-dialog")
        dialog.wait_for(state="visible")
        assert dialog.evaluate("(el)=>el.open"), "项目详情 Dialog 未打开"
        # 摘要由异步文件读取结果决定，等资料就绪后再截取换行稳定的说明页。
        expect(dialog.locator("#dialog-overview .ai-copy-primary")).to_be_enabled(timeout=15000)
        return dialog.screenshot(animations="disabled")
    if mode == "toolbar":
        return page.locator(".topbar").screenshot(animations="disabled")
    if mode == "toolbar-open":
        current = page.locator("#viewport-current")
        assert current.is_visible(), "当前选中设备按钮隐藏"
        current.click()
        options = page.locator("#viewport-options")
        options.wait_for(state="visible")
        assert options.locator("[data-preview-size]").count() == 4, "设备切换菜单内容缺失"
        assert options.locator("#viewport-custom-input").count() == 1, "未显示自定义尺寸输入"
        return options.screenshot(animations="disabled")
    raise ValueError(f"未知截图场景：{mode}")


def capture_all(browser, origin, directory):
    results = {}
    directory.mkdir(parents=True, exist_ok=True)
    for name, width, height, theme, mode in CASES:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=1,
            color_scheme="light",
            reduced_motion="reduce",
            locale="zh-CN",
        )
        page = context.new_page()
        try:
            page.goto(origin, wait_until="domcontentloaded", timeout=45000)
            image_bytes = capture(page, mode, theme)
            file = directory / f"{name}.png"
            file.write_bytes(image_bytes)
            with Image.open(io.BytesIO(image_bytes)) as img:
                results[name] = sample(img)
            print(f"CAPTURE {name}: {results[name]['size']}", flush=True)
        finally:
            context.close()
    return results


def verify_viewport_menu_motion(browser, origin):
    """锚定菜单：真实面板带内容一起过渡，首帧内容可见、反向连续、按钮不被遮挡。"""
    context = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="no-preference")
    try:
        page = context.new_page()
        page.goto(origin+"?asset=editor-shell", wait_until="domcontentloaded")
        trigger=page.locator("#viewport-current")
        panel=page.locator("#viewport-options")
        trigger.wait_for(state="visible")
        page.evaluate("window.menuFrame=document.querySelector('#preview-stage iframe')")
        sample=page.evaluate("""async () => {
          const trigger=document.querySelector('#viewport-current'),panel=document.querySelector('#viewport-options');
          const hot=panel.querySelector('.viewport-preset');
          const click=()=>trigger.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
          const frame=()=>new Promise(requestAnimationFrame);
          const read=()=>({transform:getComputedStyle(panel).transform,opacity:Number(getComputedStyle(panel).opacity)});
          const at=async time=>{const m=panel.getAnimations()[0];if(!m)throw Error('Missing panel motion');m.pause();await m.ready;m.currentTime=time;return read();};
          const anchorHit=()=>{const r=trigger.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return Boolean(hit&&(hit===trigger||trigger.contains(hit)));};
          const plate=Boolean(panel.querySelector('.viewport-menu-surface'));
          click(); await frame();
          const opening=panel.getAnimations()[0];
          const timing=opening.effect.getTiming();
          const extraAnimations=[...panel.querySelectorAll('*')].reduce((n,node)=>n+node.getAnimations().length,0);
          const start=await at(0);
          const anchorAtStart=anchorHit();
          const quarter=await at(timing.duration*.25);
          const contentOpacity=Number(getComputedStyle(hot).opacity);
          const from=await at(timing.duration*.4);
          click(); await frame();
          const closing=panel.getAnimations()[0];
          const closingTiming=closing.effect.getTiming();
          const closingFrame=closing.effect.getKeyframes()[0];
          const reverse={transform:closingFrame.transform,opacity:Number(closingFrame.opacity)};
          const closed=panel.inert&&trigger.getAttribute('aria-expanded')==='false';
          const leave=await at(65);
          click(); await frame();
          const reopening=panel.getAnimations()[0];
          const reopeningFrame=reopening.effect.getKeyframes()[0];
          const resumed={transform:reopeningFrame.transform,opacity:Number(reopeningFrame.opacity)};
          reopening.finish(); await frame(); await frame();
          const afterFinish={animations:panel.getAnimations().length,inFlight:panel.hasAttribute('data-viewport-menu-in-flight'),
            visible:!panel.hidden,menuVisible:document.querySelector('#viewport-controls').dataset.viewportMenuVisible??null};
          const settledHot=hot.getBoundingClientRect(),settledPanel=panel.getBoundingClientRect();
          return {plate,start,anchorAtStart,quarter,contentOpacity,extraAnimations,from,reverse,
            closingDuration:closingTiming.duration,closingEase:closingTiming.easing,closed,leave,resumed,afterFinish,
            stableHot:{width:settledHot.width,height:settledHot.height,
              inside:settledHot.left>=settledPanel.left-1&&settledHot.right<=settledPanel.right+1&&
                settledHot.top>=settledPanel.top-1&&settledHot.bottom<=settledPanel.bottom+1},
            duration:timing.duration,ease:timing.easing,
            same:panel===document.querySelector('#viewport-options'),hitAnchor:anchorHit()};
        }""")
        assert not sample["plate"], sample
        assert sample["same"] and sample["closed"] and sample["stableHot"]["width"]>40 and sample["stableHot"]["height"]>20, sample
        assert sample["stableHot"]["inside"], sample
        assert sample["duration"]==180 and sample["ease"]=="cubic-bezier(0.2, 0.8, 0.2, 1)", sample
        assert sample["closingDuration"]==130 and sample["closingEase"]=="cubic-bezier(0.4, 0, 1, 1)", sample
        assert sample["extraAnimations"]==0 and sample["contentOpacity"]==1, sample
        assert sample["anchorAtStart"] and sample["hitAnchor"], sample
        assert sample["start"]["opacity"]<0.05 and sample["quarter"]["opacity"]>0.5, sample
        assert sample["start"]["transform"]!="none" and sample["start"]["transform"]!=sample["quarter"]["transform"], sample
        assert sample["from"]["transform"]==sample["reverse"]["transform"], sample
        assert abs(sample["from"]["opacity"]-sample["reverse"]["opacity"])<0.01, sample
        assert sample["leave"]["transform"]==sample["resumed"]["transform"], sample
        assert abs(sample["leave"]["opacity"]-sample["resumed"]["opacity"])<0.01, sample
        assert sample["afterFinish"]=={"animations":0,"inFlight":False,"visible":True,"menuVisible":None}, sample
        expect(panel).not_to_have_attribute("data-viewport-menu-in-flight", "")
        settled=panel.evaluate("""panel=>{
          const box=panel.getBoundingClientRect(),button=document.getElementById('viewport-current').getBoundingClientRect();
          return {width:box.width,gap:box.top-button.bottom,border:getComputedStyle(panel).borderTopWidth,
            background:getComputedStyle(panel).backgroundColor};
        }""")
        assert settled["width"]==238 and settled["gap"]==8 and settled["border"]=="1px", settled
        assert settled["background"]!="rgba(0, 0, 0, 0)", settled
        trigger.press("Escape")
        expect(trigger).to_be_focused()
        expect(panel).to_be_hidden()
        trigger.press("ArrowDown")
        expect(panel.locator('[data-preview-size="fluid"]')).to_be_focused()
        assert panel.evaluate("node => node.getAnimations()[0]?.effect.getTiming().duration")==150
        for _ in range(4):
            page.keyboard.press("Tab")
        expect(panel.locator("#viewport-custom-input")).to_be_focused()
        panel.locator("#viewport-custom-input").fill("973")
        panel.locator("#viewport-custom-input").press("Enter")
        expect(trigger).to_be_focused()
        expect(page.locator("#preview-stage")).to_have_attribute("data-size","custom")
        expect(panel).to_be_hidden()
        assert page.evaluate("window.menuFrame===document.querySelector('#preview-stage iframe')")
        trigger.click()
        assert panel.evaluate("node => node.getAnimations().length")==1
        assert panel.evaluate("node => node.style.transformOrigin")!=""
        page.set_viewport_size({"width":1320,"height":850})
        page.wait_for_function("() => !document.querySelector('#viewport-options').getAnimations().length")
        assert panel.evaluate("node => node.style.transformOrigin")==""
        assert panel.get_attribute("data-viewport-menu-in-flight") is None
        assert panel.evaluate("node => document.querySelector('#viewport-controls').dataset.viewportMenuVisible ?? null") is None
        expect(panel).to_be_visible()
        trigger.press("Escape")
        expect(panel).to_be_hidden()
        for policy in ("site","os"):
            if policy=="site":
                page.evaluate("document.documentElement.dataset.motion='reduced'")
            else:
                page.evaluate("document.documentElement.dataset.motion='system'")
                page.emulate_media(reduced_motion="reduce")
                page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
            trigger.press("Enter")
            expect(panel).to_be_visible()
            assert not panel.evaluate("node => node.getAnimations().length"), policy
            assert not panel.evaluate("node => [...node.querySelectorAll('*')].some(child=>child.getAnimations().length)"), policy
            assert panel.get_attribute("data-viewport-menu-in-flight") is None
            trigger.press("Escape")
            expect(panel).to_be_hidden()
        print("设备菜单：桌面、键盘、快速反向、两种减弱动效与 iframe 连续性通过",flush=True)
    finally:
        context.close()
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="no-preference")
    try:
        page=context.new_page()
        page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
        trigger=page.locator("#viewport-current")
        panel=page.locator("#viewport-options")
        trigger.tap()
        assert panel.evaluate("node => node.getAnimations()[0]?.effect.getTiming().duration")==280
        expect(panel).not_to_have_attribute("data-viewport-menu-in-flight", "")
        box=panel.bounding_box()
        assert box and box["x"]>=0 and box["x"]+box["width"]<=390,box
        trigger.tap()
        expect(panel).to_be_hidden()
        print("设备菜单：390px 触屏、最终落位与关闭通过",flush=True)
    finally:
        context.close()


def verify_dialog_tab_motion(browser, origin):
    """Exercise shared underline geometry, interruption, input paths and immediate fallbacks."""
    for touch, theme in ((False, "light"), (True, "dark")):
        context = browser.new_context(
            viewport={"width":390,"height":844} if touch else {"width":1440,"height":900},
            has_touch=touch, is_mobile=touch, color_scheme=theme, reduced_motion="no-preference",
        )
        try:
            page = context.new_page()
            errors = track_page_errors(page)
            page.goto(origin+"?asset=editor-shell", wait_until="domcontentloaded")
            trigger = page.locator("#preview-info")
            trigger.tap() if touch else trigger.click()
            dialog = page.locator("#project-dialog")
            dialog.wait_for(state="visible")
            # Keep the dialog's existing opening transition out of the geometry comparison.
            dialog.evaluate("el => Promise.all(el.getAnimations().map(a => a.finished))")
            tabs = dialog.locator(".dialog-tabs")
            marker = tabs.locator(".dialog-tab-indicator")
            overview = tabs.locator("#tab-overview")
            source = tabs.locator("#tab-source")
            duration = 420 if touch else 280
            sample = tabs.evaluate("""async (el, {touch,duration}) => {
              const marker=el.querySelector('.dialog-tab-indicator');
              const old=el.querySelector('#tab-overview'),next=el.querySelector('#tab-source');
              const click=target=>target.dispatchEvent(new PointerEvent('click',{
                bubbles:true,detail:1,pointerType:touch?'touch':'mouse'
              }));
              const rect=node=>{
                const {left,width,bottom}=node.getBoundingClientRect();
                return [left,width,bottom];
              };
              const pause=async time=>{
                const animation=marker.getAnimations()[0];
                if(!animation)throw Error('Missing tab indicator animation');
                animation.pause(); await animation.ready; animation.currentTime=time;
                return animation;
              };
              const frame=()=>new Promise(requestAnimationFrame);
              const oldRest=rect(old),height=el.closest('dialog').getBoundingClientRect().height;
              click(next); await frame();
              const animation=await pause(0);
              const first=rect(marker);
              const borderDuring=getComputedStyle(next).borderBottomColor;
              animation.currentTime=duration*.25;
              const mid=rect(marker);
              const nextRest=rect(next);
              click(old); await frame();
              const reversed=await pause(0);
              const reentry=rect(marker);
              reversed.currentTime=duration;
              const end=rect(marker);
              reversed.finish(); await frame(); await frame();
              return {oldRest,nextRest,first,mid,reentry,end,borderDuring,
                duration:animation.effect.getTiming().duration,
                sameNode:marker===el.querySelector('.dialog-tab-indicator'),
                selected:el.querySelector('[aria-selected="true"]').id,
                heightDelta:el.closest('dialog').getBoundingClientRect().height-height};
            }""", {"touch":touch, "duration":duration})
            def same_geometry(a, b):
                return all(abs(x-y)<0.8 for x,y in zip(a,b))
            assert sample["duration"] == duration and sample["sameNode"]
            assert same_geometry(sample["first"],sample["oldRest"]), sample
            assert sample["oldRest"][0] < sample["mid"][0] < sample["nextRest"][0], sample
            assert same_geometry(sample["mid"],sample["reentry"]), sample
            assert same_geometry(sample["end"],sample["oldRest"]), sample
            assert sample["borderDuring"] == "rgba(0, 0, 0, 0)" and sample["selected"] == "tab-overview", sample
            assert abs(sample["heightDelta"])<1 and not tabs.get_attribute("data-indicator-moving"), sample
            assert overview.evaluate("el => getComputedStyle(el).borderBottomColor") != sample["borderDuring"]
            assert marker.get_attribute("aria-hidden") == "true"
            assert marker.evaluate("el => getComputedStyle(el).pointerEvents") == "none"
            if touch:
                source.tap()
                assert marker.evaluate("el => el.getAnimations()[0]?.effect.getTiming().duration") == duration
            else:
                overview.focus()
                page.keyboard.press("ArrowRight")
                assert source.evaluate("el => el === document.activeElement && el.tabIndex === 0")
                assert marker.evaluate("el => el.getAnimations()[0]?.effect.getTiming().duration") == 200

            # Both live OS changes and the app's preference must settle immediately.
            page.emulate_media(reduced_motion="reduce")
            page.wait_for_function("!document.querySelector('.dialog-tabs').hasAttribute('data-indicator-moving')")
            assert source.get_attribute("aria-selected") == "true"
            overview.click()
            assert overview.get_attribute("aria-selected") == "true"
            assert not tabs.get_attribute("data-indicator-moving")
            page.emulate_media(reduced_motion="no-preference")
            page.evaluate("document.documentElement.dataset.motion='reduced'")
            source.click()
            assert page.locator("#dialog-source").is_visible()
            assert not tabs.get_attribute("data-indicator-moving")

            page.evaluate("delete document.documentElement.dataset.motion")
            overview.click()
            assert tabs.get_attribute("data-indicator-moving") == "true"
            page.set_viewport_size({"width":380,"height":844} if touch else {"width":1366,"height":900})
            page.wait_for_function("!document.querySelector('.dialog-tabs').hasAttribute('data-indicator-moving')")
            # The native close event is asynchronous; verify cleanup after React receives it.
            source.click()
            assert tabs.get_attribute("data-indicator-moving") == "true"
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden")
            page.wait_for_function("!document.querySelector('.dialog-tabs').hasAttribute('data-indicator-moving')")
            assert trigger.evaluate("el => el === document.activeElement")
            assert not errors, errors
            # AI reference is now a direct action; tab interruption and focus
            # restoration were checked above without using an engineering shortcut.
            expect(page.locator("#preview-ai-copy")).to_be_visible()
        finally:
            context.close()


def verify_dialog_close_motion(browser, origin):
    """项目说明弹窗先播放 140ms 淡出下移再 close：Escape 与点击遮罩共用退场，焦点在收尾后归还。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="no-preference")
    try:
        page=context.new_page()
        errors=track_page_errors(page)
        page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
        trigger=page.locator("#preview-info")
        dialog=page.locator("#project-dialog")
        def open_dialog():
            trigger.click()
            dialog.wait_for(state="visible")
            dialog.evaluate("el => Promise.all(el.getAnimations().map(a => a.finished))")
        def watch_close():
            page.evaluate("""() => {
              const root=document.querySelector('#project-dialog');
              window.__dialogClose=null;
              const observer=new MutationObserver(()=>{
                if(!root.hasAttribute('data-dialog-closing'))return;
                const animation=root.getAnimations()[0];
                if(animation){animation.pause();window.__dialogClose=animation;}
                observer.disconnect();
              });
              observer.observe(root,{attributes:true,attributeFilter:['data-dialog-closing']});
            }""")
        open_dialog()
        assert dialog.evaluate("el => el.contains(document.activeElement)"), "打开后焦点应位于弹窗内"
        # 手势被系统取消（例如触摸滚动）只清空遮罩按下记录，不等同于原生 dialog 的 cancel。
        dialog.evaluate("""async el => {
          for (const type of ['pointerdown','pointercancel','pointerup'])
            el.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',isPrimary:true,clientX:4,clientY:4,bubbles:true}));
          await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        }""")
        assert dialog.evaluate("el => el.open && !el.hasAttribute('data-dialog-closing')"), "取消手势不应关闭弹窗"
        watch_close()
        page.keyboard.press("Escape")
        page.wait_for_function("() => Boolean(window.__dialogClose)")
        sample=dialog.evaluate("""async (dialog)=>{
          const animation=window.__dialogClose,trigger=document.querySelector('#preview-info');
          const frame=()=>new Promise(requestAnimationFrame);
          const read=()=>({opacity:Number(getComputedStyle(dialog).opacity),transform:getComputedStyle(dialog).transform});
          animation.currentTime=0;
          const timing=animation.effect.getTiming(),start=read();
          const closing=dialog.hasAttribute('data-dialog-closing');
          const focusHeld=dialog.contains(document.activeElement)&&document.activeElement!==trigger;
          animation.currentTime=timing.duration*.5;
          const middle=read(),stillOpen=dialog.open;
          animation.finish();
          for(let i=0;i<60&&(dialog.open||dialog.hasAttribute('data-dialog-closing')||
            dialog.dataset.stableHeight||dialog.style.height);i++)await frame();
          for(let i=0;i<40&&document.activeElement!==trigger;i++)await frame();
          return {duration:timing.duration,easing:timing.easing,fill:timing.fill,start,middle,closing,focusHeld,stillOpen,
            open:dialog.open,closingAfter:dialog.hasAttribute('data-dialog-closing'),
            stableHeight:Boolean(dialog.dataset.stableHeight),heightStyle:dialog.style.height,
            focusReturned:document.activeElement===trigger};
        }""")
        assert sample["duration"]==140 and sample["easing"]=="cubic-bezier(0.4, 0, 1, 1)", sample
        assert sample["fill"]=="both" and sample["closing"] and sample["stillOpen"] and sample["focusHeld"], sample
        assert sample["start"]["opacity"]==1, sample
        assert sample["start"]["transform"] in ("none","matrix(1, 0, 0, 1, 0, 0)"), sample
        assert 0<sample["middle"]["opacity"]<1, sample
        assert sample["middle"]["transform"] not in ("none","matrix(1, 0, 0, 1, 0, 0)"), sample
        assert not sample["open"] and not sample["closingAfter"] and not sample["stableHeight"], sample
        assert sample["heightStyle"]=="" and sample["focusReturned"], sample
        expect(dialog).to_be_hidden()
        # 点击遮罩与点击关闭按钮走同一退场路径。
        open_dialog()
        watch_close()
        page.mouse.click(4,4)
        page.wait_for_function("() => Boolean(window.__dialogClose)")
        backdrop=dialog.evaluate("""(dialog)=>{
          const timing=window.__dialogClose.effect.getTiming();
          const closing=dialog.hasAttribute('data-dialog-closing');
          window.__dialogClose.finish();
          return {duration:timing.duration,easing:timing.easing,closing};
        }""")
        assert backdrop=={"duration":140,"easing":"cubic-bezier(0.4, 0, 1, 1)","closing":True}, backdrop
        expect(dialog).to_be_hidden()
        expect(trigger).to_be_focused()
        # 系统与站点减少动效都即时关闭，不播放退场动画、不写入 closing 标记。
        for policy in ("system","site"):
            if policy=="system":
                page.emulate_media(reduced_motion="reduce")
            else:
                page.emulate_media(reduced_motion="no-preference")
                page.evaluate("document.documentElement.dataset.motion='reduced'")
            open_dialog()
            page.evaluate("""() => {
              window.__dialogClosingSeen=false;
              const root=document.querySelector('#project-dialog');
              window.__dialogObserver=new MutationObserver(()=>{
                if(root.hasAttribute('data-dialog-closing'))window.__dialogClosingSeen=true;
              });
              window.__dialogObserver.observe(root,{attributes:true,attributeFilter:['data-dialog-closing']});
            }""")
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden")
            expect(trigger).to_be_focused()
            assert not page.evaluate("window.__dialogClosingSeen"), policy
            page.evaluate("window.__dialogObserver.disconnect()")
        assert not errors, errors
        print("项目说明弹窗退场：140ms 下移淡出、遮罩同路径、焦点归还与减少动效即时关闭通过。",flush=True)
    finally:
        context.close()


def verify_react_interactions(browser, origin):
    """同一 Chromium 会话验证 React 状态、iframe 保留、Dialog 和设置持久化。"""
    context = browser.new_context(
        viewport={"width": 1440, "height": 900}, device_scale_factor=1,
        reduced_motion="reduce", locale="zh-CN", color_scheme="light"
    )
    page = context.new_page()
    errors = track_page_errors(page)
    try:
        page.goto(origin, wait_until="domcontentloaded")
        page.locator(".project-row").first.wait_for(state="visible", timeout=30000)
        assert page.locator(".project-row").count() > 0, "React 目录未加载"
        assert page.locator("#results-count").inner_text() != "—", "目录结果数未更新"
        iframe = page.locator('#preview-stage iframe[data-preview-frame="local"]')
        iframe.wait_for(state="attached", timeout=10000)
        page.evaluate("() => { window.__reactIframe = document.querySelector('#preview-stage iframe'); }")
        page.locator("#preview-favorite").click()
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__reactIframe"), "收藏操作意外重建 iframe"
        trigger = page.locator("#viewport-current")
        controls = page.locator("#viewport-controls")
        base_width = controls.evaluate("(el) => el.getBoundingClientRect().width")
        assert 110 <= base_width <= 114, f"自适应选择器闭合宽度应接近 112px，实际 {base_width}"
        assert trigger.locator("#viewport-current-icon use").get_attribute("href").endswith("#scan"), "自适应图标不是 Lucide Scan"
        trigger.hover()
        assert not page.locator("#viewport-options").is_visible(), "悬停不应自动展开设备菜单"
        trigger.click()
        options = page.locator("#viewport-options")
        options.wait_for(state="visible")
        popover_width = options.evaluate("(el) => el.getBoundingClientRect().width")
        assert 235 <= popover_width <= 241, f"展开菜单应接近 238px，实际 {popover_width}"
        assert options.locator(".viewport-preset").count() == 4, "设备预设数量异常"
        assert abs(controls.evaluate("(el) => el.getBoundingClientRect().width") - base_width) < 1, "菜单展开不应撑宽顶栏"
        page.locator("#viewport-options [data-preview-size='mobile']").click()
        assert trigger.locator("#viewport-current-icon use").get_attribute("href").endswith("#smartphone"), "手机预览图标未同步切换"
        assert page.locator("#preview-stage").get_attribute("data-size") == "mobile", "手机设备模式未应用"
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__reactIframe"), "改变设备模式意外重建 iframe"
        # 自定义宽度实际影响 iframe；同时保留 iframe 节点与本地会话选择。
        trigger.click()
        options.wait_for(state="visible")
        page.locator("#viewport-custom-input").fill("640")
        page.locator(".viewport-custom-apply").click()
        assert page.locator("#preview-stage").get_attribute("data-size") == "custom"
        # 等待实际几何结果，保留原 3px 容差；持续错误仍然失败。
        page.wait_for_function("""() => {
            const stage=document.querySelector('#preview-stage');
            const frame=stage?.querySelector('iframe');
            return stage?.dataset.size==='custom' && frame &&
                Math.abs(parseFloat(frame.style.width)-640)<1 &&
                Math.abs(frame.getBoundingClientRect().width-Math.min(640,stage.clientWidth))<3;
        }""",timeout=5000)
        actual_css_width = page.locator("#preview-stage iframe").evaluate("(el)=>parseFloat(el.style.width)")
        stage_width = page.locator("#preview-stage").evaluate("(el)=>el.clientWidth")
        visual_width = page.locator("#preview-stage iframe").evaluate("(el)=>el.getBoundingClientRect().width")
        assert abs(actual_css_width-640)<1, f"自定义视口 CSS 宽度应为 640px，实际 {actual_css_width}"
        assert abs(visual_width-min(640,stage_width))<3, f"iframe 可见宽度未随实际容器缩放：{visual_width} / {stage_width}"
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__reactIframe"), "自定义宽度意外重建 iframe"
        resize=page.locator(".preview-resize-handle")
        resize.wait_for(state="visible")
        before_resize=int(resize.get_attribute("aria-valuenow"))
        resize.focus()
        page.keyboard.press("ArrowRight")
        assert int(resize.get_attribute("aria-valuenow"))==before_resize+20, "方向键没有调整自定义宽度"
        trigger.click()
        options.wait_for(state="visible")
        assert "缩放" in page.locator(".viewport-menu-footer").inner_text(), "菜单没有提供缩放信息"
        page.keyboard.press("Escape")
        options.wait_for(state="hidden")

        page.locator("#preview-info").click()
        dialog = page.locator("#project-dialog")
        dialog.wait_for(state="visible")
        assert dialog.evaluate("(node) => node.open"), "React Dialog 未打开"
        # 弹窗切换不改变高度，也不会在再次进入源码时闪出加载占位内容。
        before_height = dialog.bounding_box()["height"]
        page.locator("#tab-source").click()
        assert page.locator("#dialog-source").is_visible(), "源码标签页未显示"
        assert abs(dialog.bounding_box()["height"] - before_height) <= 2, "项目说明与源码切换时弹窗高度跳动"
        page.locator("#source-status").wait_for(state="visible")
        for _ in range(3):
            page.locator("#tab-overview").click()
            assert abs(dialog.bounding_box()["height"] - before_height) <= 2, "返回项目说明时弹窗高度改变"
            page.locator("#tab-source").click()
            assert abs(dialog.bounding_box()["height"] - before_height) <= 2, "再次打开源码时弹窗高度改变"
        page.keyboard.press("Escape")
        assert not dialog.evaluate("(node) => node.open"), "Escape 无法关闭 Dialog"

        page.locator("#settings-open").click()
        page.locator("#settings-view").wait_for(state="visible")
        page.locator("#settings-title").wait_for(state="visible")
        assert "view=settings" in page.url, "设置路由未写入地址"
        page.evaluate("() => { window.__settingsScroll = document.querySelector('.settings-scroll'); }")
        for section in ("interface", "typography", "about", "appearance"):
            page.locator(f'[data-settings-section="{section}"]').click()
            assert page.locator(f'#settings-view #{section}').is_visible(), f"设置分类 {section} 未显示"
            assert page.evaluate("document.querySelector('.settings-scroll') === window.__settingsScroll"), "设置切换卸载了滚动容器"
        assert page.evaluate("document.querySelector('#preview-stage iframe') === window.__reactIframe"), "切换设置分类重建了预览"
        select = page.locator("#settings-theme").locator("xpath=..")
        select.locator(".select-trigger").click()
        select.locator('[data-value="dark"]').click()
        assert page.evaluate("document.documentElement.dataset.theme") == "dark", "React 设置未更新主题"
        assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault:preferences:v1')).theme") == "dark", "主题未保存"
        page.reload(wait_until="domcontentloaded")
        page.locator("#settings-view").wait_for(state="visible")
        page.locator("#settings-title").wait_for(state="visible")
        assert page.evaluate("document.documentElement.dataset.theme") == "dark", "重新加载后主题未恢复"
        page.locator("#settings-reset").click()
        assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault:preferences:v1')).theme") == "system", "重置未恢复主题默认值"
        page.go_back(wait_until="domcontentloaded")
        page.locator("#preview-stage").wait_for(state="visible")
        page.locator(".project-row").first.wait_for(state="visible",timeout=30000)
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        directory_before = page.locator("#results-count").inner_text()
        rows_before = page.locator("#gallery .project-item").evaluate_all("(els)=>els.map(el=>el.dataset.id)")
        page.locator("#preview-search").click()
        search_panel = page.locator("#compact-search-dialog")
        search_panel.wait_for(state="visible")
        assert search_panel.bounding_box()["width"] >= 680, "搜索面板桌面宽度未扩大"
        # 模糊只由独立遮罩层承担，不压在文字阅读面上；搜索面板本体保持不透明。
        assert search_panel.evaluate("""el=>{
            const panel=getComputedStyle(el), veil=getComputedStyle(el.parentElement.querySelector('.command-palette-veil'));
            const probe=document.createElement('canvas').getContext('2d');
            probe.fillStyle=panel.backgroundColor;
            probe.fillRect(0,0,1,1);
            return panel.backdropFilter==='none' && veil.backdropFilter==='blur(1.5px)' &&
                probe.getImageData(0,0,1,1).data[3]===255;
        }"""), "搜索遮罩和不透明阅读面的分层不符合设计"
        page.locator("#compact-search-input").fill("atlas-academia")
        search_result = page.locator("#compact-search-results .compact-search-result").first
        search_result.wait_for(state="visible")
        result_title = search_result.locator(".command-palette-item-label").inner_text()
        catalog_row = page.locator("#gallery .project-row").filter(has_text=result_title).first
        if catalog_row.count():
            assert search_result.locator(".command-palette-item-icon").inner_text() == catalog_row.locator(".project-row-emoji").inner_text(), "搜索结果 Emoji 与项目目录不一致"
        page.locator("#compact-search-input").fill("xyz-unique-never-match")
        assert page.locator(".compact-search-result").count() == 0, "全局搜索未显示无结果状态"
        assert page.locator("#results-count").inner_text() == directory_before, "全局搜索改变了目录匹配数量"
        assert page.locator("#gallery .project-item").evaluate_all("(els)=>els.map(el=>el.dataset.id)") == rows_before, "全局搜索改变了可见目录或顺序"
        page.locator("#compact-search-input").press("Escape")
        page.locator("#compact-search-input").press("Escape")
        page.locator("#compact-search-dialog").wait_for(state="hidden")
        # CI 中使用可重复的外站响应，避免第三方 GitHub Pages 文案或网络变化使主站发布失败。
        # 2026-11-24 起 Emboss Lab 的 h1 由「海报工作台」改成「图层与元素」，旧断言把上游文案当契约，
        # 导致主站在与本次改动无关的运行里连续变红；真实外站可用性由 preview-health --live 单独采集。
        serve_stub(page, "https://weepwood.github.io/Emboss-Lab/**", EMBOSS_LAB_FIXTURE)
        page.goto(origin + "?asset=emboss-poster-lab", wait_until="domcontentloaded")
        page.locator("#preview-title").filter(has_text="Emboss Lab · 浮雕海报交互").wait_for(state="visible")
        embed = page.locator('#preview-stage iframe[data-preview-frame="external"]')
        embed.wait_for(state="attached")
        assert embed.get_attribute("src") == "https://weepwood.github.io/Emboss-Lab/", "Emboss Lab 未嵌入 GitHub Pages 页面"
        assert embed.get_attribute("sandbox") == "allow-scripts allow-forms allow-downloads", "Emboss Lab 外站预览沙箱配置错误"
        # 断言落在主站可控的部分：外站页面确实在沙箱里渲染、脚本可执行；不绑定上游文案。
        page.frame_locator('#preview-stage iframe[data-preview-frame="external"]').locator("#emboss-fixture-ready").wait_for(state="visible", timeout=20000)
        assert page.locator("#preview-open").get_attribute("href") == "https://weepwood.github.io/Emboss-Lab/", "Emboss Lab 原站入口链接错误"
        page.locator("#preview-info").click()
        page.locator("#project-dialog").wait_for(state="visible")
        assert page.locator("#source-repo").get_attribute("href") == "https://github.com/weepwood/Emboss-Lab/blob/main/index.html", "Emboss Lab 源码链接错误"
        page.keyboard.press("Escape")
        # CI 中使用可重复的外站响应，避免第三方 GitHub Pages 内容或网络变化使主站发布失败。
        # 仍在真正的 Chromium 中检查 iframe 导航、sandbox 与子页面渲染；真实外站可用性另行核验。
        serve_stub(page, "https://weepwood.github.io/gr8r-studio-ui/**", GR8R_STUDIO_FIXTURE)
        page.goto(origin + "?asset=gr8r-studio-ui", wait_until="domcontentloaded")
        page.locator("#preview-title").filter(has_text="暖色扁平组件体系").wait_for(state="visible")
        gr8r_embed = page.locator('#preview-stage iframe[data-preview-frame="external"]')
        gr8r_embed.wait_for(state="attached")
        assert gr8r_embed.get_attribute("src") == "https://weepwood.github.io/gr8r-studio-ui/", "暖色扁平组件体系未嵌入 Gr8r Studio 展示站"
        assert gr8r_embed.get_attribute("sandbox") == "allow-scripts allow-forms", "Gr8r Studio 外站沙箱配置异常"
        page.frame_locator('#preview-stage iframe[data-preview-frame="external"]').locator("h1").filter(has_text="Designed for focus").wait_for(state="visible", timeout=20000)
        assert page.locator("#preview-open").get_attribute("href") == "https://weepwood.github.io/gr8r-studio-ui/", "Gr8r Studio 原站入口链接错误"
        page.locator("#preview-info").click()
        page.locator("#project-dialog").wait_for(state="visible")
        assert page.locator("#source-repo").get_attribute("href") == "https://github.com/weepwood/gr8r-studio-ui/blob/main/src/tokens.css", "Gr8r Studio Token 源码链接错误"
        page.keyboard.press("Escape")
        assert not errors, "React 浏览器 JS 异常：" + "; ".join(errors)
        print("React 交互回归通过：收藏不重载 iframe、设备缩放、Dialog、设置持久化、历史返回、筛选及 Emboss Lab / Gr8r Studio Pages 内嵌。")
    finally:
        context.close()

    mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1,
                                 reduced_motion="reduce", locale="zh-CN")
    try:
        page = mobile.new_page()
        page.goto(origin, wait_until="domcontentloaded")
        page.locator("#menu-toggle").click()
        assert page.locator("#library-rail").evaluate("(el) => el.classList.contains('is-open')"), "React 手机目录无法展开"
        page.keyboard.press("Escape")
        assert not page.locator("#library-rail").evaluate("(el) => el.classList.contains('is-open')"), "Escape 未收起手机目录"
        print("React 移动端回归通过：目录展开、遮罩 inert 与 Escape 关闭。")
    finally:
        mobile.close()



def verify_endfield_typography(browser, origin):
    """原历史字体在实际浏览器解码，校验导航、图片和真实字形。"""
    for width,height,embed in ((1440,900,False),(390,844,True),(320,640,True)):
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",locale="zh-CN")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+("?asset=endfield-nav-tab" if embed else "demos/components/endfield-nav-tab/index.html"),wait_until="domcontentloaded")
            target=page.frame_locator("#preview-stage iframe") if embed else page
            tabs=target.get_by_role("tab")
            expect(tabs).to_have_count(7)
            fonts=tabs.first.evaluate("""async e=>{
                const doc=e.ownerDocument;
                const text=[...doc.querySelectorAll('[role=tab]')].map(t=>t.textContent).join('');
                await Promise.all([doc.fonts.load('400 24px HarmonyOS_Sans_SC',text),doc.fonts.load('700 24px HarmonyOS_Sans_SC',text)]);
                await doc.fonts.ready;
                return {faces:[...doc.fonts].map(f=>[f.family,f.weight,f.status]),family:getComputedStyle(e).fontFamily};
            }""")
            assert len(fonts["faces"])==2 and all(f[2]=="loaded" for f in fonts["faces"]), fonts
            assert fonts["family"].startswith("HarmonyOS_Sans_SC"), fonts
            for i in range(7):
                tabs.nth(i).click()
                expect(tabs.nth(i)).to_have_attribute("aria-selected","true")
                expect(target.locator(".tab-art").nth(i)).to_have_css("opacity","1")
            tabs.last.press("Home")
            expect(tabs.first).to_have_attribute("aria-selected","true")
            tabs.first.press("ArrowDown")
            expect(tabs.nth(1)).to_have_attribute("aria-selected","true")
            if not embed:
                session=context.new_cdp_session(page)
                try:
                    session.send("DOM.enable")
                    session.send("CSS.enable")
                    root=session.send("DOM.getDocument")["root"]
                    node=session.send("DOM.querySelector",{"nodeId":root["nodeId"],"selector":"[role=tab]"})["nodeId"]
                    actual=session.send("CSS.getPlatformFontsForNode",{"nodeId":node})["fonts"]
                    assert any(f["isCustomFont"] and f["glyphCount"]>0 and "HarmonyOS" in f["familyName"] for f in actual), actual
                finally:
                    session.detach()
            assert not errors,errors
            page.screenshot(path=str(OUTPUT/f"endfield-typography-{width}.png"))
        finally:
            context.close()


def verify_liquid_orb_fallback(browser, origin):
    """显式禁用 GPU，验证简化预览不是伪造的 WebGPU 首帧。"""
    for width,height,theme,embed in ((1440,900,"light",True),(390,844,"dark",False),(320,640,"light",True)):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        context.add_init_script("Object.defineProperty(navigator,'gpu',{configurable:true,value:undefined})")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+("?asset=liquid-orb" if embed else "demos/components/liquid-orb/index.html"),wait_until="domcontentloaded")
            target=page.frame_locator("#preview-stage iframe") if embed else page
            orb=target.locator("#orb-fallback")
            expect(orb).to_be_visible()
            expect(target.locator("#engine")).to_have_text("CSS 简化预览")
            expect(target.locator("#quality-status")).to_contain_text("自动")
            target.locator("#quality-mode").select_option("high")
            expect(target.locator("#quality-status")).to_contain_text("高质量")
            expect(target.locator("#quality-status")).to_contain_text("GPU 画质未生效")
            assert "FPS" not in target.locator("#quality-status").inner_text()
            target.locator("#quality-mode").select_option("auto")
            expect(target.locator("#quality-status")).to_contain_text("自动")

            expect(target.locator("#orb")).to_have_css("opacity","0")
            expect(orb.locator(".orb-fallback-flow")).to_have_css("animation-name","none")
            assert orb.locator(".orb-fallback-sphere").evaluate("e=>{const r=e.getBoundingClientRect();return r.width>0&&Math.abs(r.width-r.height)<1&&getComputedStyle(e).backgroundImage.includes('radial-gradient')}")
            target.locator('[data-state="idle"]').click()
            expect(orb).to_have_attribute("data-state","idle")
            target.locator("#glass-toggle").click()
            expect(orb).to_have_attribute("data-glass","false")
            orb.scroll_into_view_if_needed()
            page.screenshot(path=str(OUTPUT/f"liquid-orb-fallback-{width}-{theme}.png"))
            target.locator("#tab-dialog").click()
            expect(orb).to_be_visible()
            target.locator("#dialog-open").click()
            expect(target.locator("#thinking-modal #orb-fallback")).to_be_visible()
            page.keyboard.press("Escape")
            expect(target.locator("#thinking-modal")).to_be_hidden()
            expect(target.locator("#demo-viewport #orb-fallback")).to_be_visible()
            assert not errors, errors
        finally:
            context.close()
    # Adapter initialization is pending, not failed: the fallback must stay hidden.
    context=browser.new_context(reduced_motion="reduce")
    context.add_init_script("Object.defineProperty(navigator,'gpu',{configurable:true,value:{requestAdapter:()=>new Promise(resolve=>{window.__finishAdapter=resolve})}})")
    page=context.new_page()
    try:
        page.goto(origin+"demos/components/liquid-orb/index.html",wait_until="domcontentloaded")
        page.wait_for_function("typeof window.__finishAdapter==='function'")
        expect(page.locator("#orb-fallback")).to_be_hidden()
        page.evaluate("window.__finishAdapter(null)")
        expect(page.locator("#orb-fallback")).to_be_visible()
    finally:
        context.close()


def verify_liquid_orb_unified(browser, origin):
    """独立场景烟测：单页切换、可见尺寸、模态关闭和旧深链接兼容。"""
    for name, width, height in [("desktop", 1280, 800), ("mobile", 390, 844)]:
        context = browser.new_context(
            viewport={"width": width, "height": height}, device_scale_factor=1,
            reduced_motion="reduce", locale="zh-CN", color_scheme="dark",
        )
        page = context.new_page()
        errors = track_page_errors(page)
        try:
            page.goto(origin + "demos/components/liquid-orb/index.html", wait_until="domcontentloaded")
            # The quality control must share the existing custom size-picker UI.
            quality_trigger = page.locator("#quality-trigger")
            quality_trigger.click()
            assert quality_trigger.get_attribute("aria-expanded") == "true"
            assert page.locator("#quality-menu").is_visible(), "画质列表未打开"
            if name == "mobile":
                assert page.locator("#quality-menu").evaluate(
                    "(el) => el.classList.contains('is-sheet')"
                ), "移动端画质菜单应使用底部选择面板"
            page.locator('#quality-menu [data-quality="high"]').click()
            assert page.locator("#quality-mode").input_value() == "high"
            assert page.locator("#quality-current").inner_text() == "高质量"
            assert page.evaluate("window.liquidOrb.getPerformance().mode") == "high"
            assert page.locator("#quality-menu").is_hidden(), "选择画质后菜单未关闭"
            # Respect the original max DPR when the user explicitly chooses high.
            assert page.evaluate(
                "window.liquidOrb.getPerformance().renderDpr === Math.min(devicePixelRatio || 1, 1.5)"
            ), "手动高质量被像素预算或预览缩放额外压低"
            quality_trigger.focus()
            page.keyboard.press("ArrowDown")
            assert page.locator("#quality-menu").is_visible(), "键盘未打开画质菜单"
            page.keyboard.press("Escape")
            assert page.locator("#quality-menu").is_hidden(), "Escape 无法关闭画质菜单"
            page.locator("#quality-mode").select_option("auto")
            assert page.locator("#quality-current").inner_text() == "自动 · 推荐"
            assert page.locator("body").get_attribute("data-theme") == "graphite"
            for theme in ["ocean", "plum", "paper"]:
                page.locator(f'[data-theme-preset="{theme}"]').click()
                assert page.locator("body").get_attribute("data-theme") == theme
                assert page.locator(f'[data-theme-preset="{theme}"]').get_attribute("aria-pressed") == "true"
            # The current theme tokens use --bg (not the removed --page-bg).
            # Verify both the token and the final rendered background, rather
            # than only checking that the data-theme attribute was updated.
            paper_background = page.locator("body").evaluate("""(el) => {
                const style = getComputedStyle(el);
                return {
                    token: style.getPropertyValue('--bg').trim(),
                    background: style.backgroundColor
                };
            }""")
            assert paper_background == {
                "token": "#f2f1ec",
                "background": "rgb(242, 241, 236)",
            }, f"浅色背景没有实际生效：{paper_background}"
            page.locator('[data-theme-preset="graphite"]').click()
            page.locator("#tab-dialog").click(timeout=30000)
            assert page.locator("#quality-mode").input_value() == "auto", "默认未启用自动画质"
            page.locator("#quality-mode").select_option("high")
            assert page.locator("#quality-mode").input_value() == "high", "高质量手动设置失败"
            assert page.evaluate("window.liquidOrb.getPerformance().mode") == "high"
            page.locator("#quality-mode").select_option("auto")
            assert page.evaluate("window.liquidOrb.getPerformance().mode") == "auto", "无法恢复自动画质"
            assert "自动" in page.locator("#quality-status").inner_text(), "画质状态未更新"
            assert page.locator("body").evaluate("(el) => el.classList.contains('dialog-mode')")
            if page.locator("body").evaluate("(el) => el.classList.contains('fallback')"):
                assert not page.locator("#status").is_visible(), "错误提示挤进胶囊"
                assert not page.locator("#orb-retry").is_visible(), "球体区域的重试按钮应转移到控制区"
                assert page.locator("#dialog-retry").is_visible(), "未找到思考模式的重试控制"
            assert page.locator("#presentation canvas").count() == 1, "合并页面出现重复 Canvas"
            pill = page.locator("#presentation").bounding_box()
            assert pill and 120 <= pill["height"] < 310, f"{name}: 胶囊高度异常: {pill}"
            assert pill["width"] <= width - 12, f"{name}: 胶囊宽度超出视口: {pill}"
            assert pill["x"] >= -2, f"{name}: 胶囊越过页面左边缘: {pill}"
            assert pill["x"] + pill["width"] <= width + 2, f"{name}: 胶囊越过页面右边缘: {pill}"
            # A single geometrical rule should align the ball centre with the capsule's left semicircle.
            def assert_orb_geometry(label):
                outside = page.locator("#presentation").bounding_box()
                orb = page.locator("#presentation .stage").bounding_box()
                assert outside and orb, f"{label}: 缺少球体布局"
                cap_x = outside["x"] + outside["height"] / 2
                orb_x = orb["x"] + orb["width"] / 2
                cap_y = outside["y"] + outside["height"] / 2
                orb_y = orb["y"] + orb["height"] / 2
                assert abs(orb_x - cap_x) < 3, f"{label}: 圆心与胶囊半圆不对齐：{cap_x:.1f} vs {orb_x:.1f}"
                assert abs(orb_y - cap_y) < 3, f"{label}: 球体垂直偏心：{cap_y:.1f} vs {orb_y:.1f}"
                assert abs(orb["width"] - orb["height"]) < 3, f"{label}: 球体容器不是正圆"
                assert .68 < orb["height"] / outside["height"] < .84, f"{label}: 球体比例异常"

            assert_orb_geometry(name + "-standard")
            size_button = page.locator("#dialog-size-trigger")
            size_menu = page.locator("#dialog-size-menu")
            size_button.click()
            assert size_button.get_attribute("aria-expanded") == "true", "下拉按钮未更新展开状态"
            assert size_menu.is_visible(), "尺寸菜单未展开"
            spacing = size_menu.evaluate("""menu => {
                const items = [...menu.querySelectorAll('[role="option"]')];
                const boxes = items.map(item => item.getBoundingClientRect());
                const titles = items.map(item => item.querySelector('span:first-child').getBoundingClientRect());
                const notes = items.map(item => item.querySelector('.size-note').getBoundingClientRect());
                const icons = items.map(item => item.querySelector('svg').getBoundingClientRect());
                return {
                    rowGaps: boxes.slice(1).map((box, i) => box.top - boxes[i].bottom),
                    iconLabelGaps: titles.map((title, i) => title.left - icons[i].right),
                    labelNoteGaps: notes.map((note, i) => note.left - titles[i].right),
                    rowHeights: boxes.map(box => box.height)
                };
            }""")
            # Compact list: 1px between rows; 8px from leading check icon to
            # label and from label to the trailing size note.
            assert all(gap >= 0.5 for gap in spacing["rowGaps"]), f"{name}: 选项互相重叠：{spacing}"
            assert all(gap >= 7.5 for gap in spacing["iconLabelGaps"]), f"{name}: 图标与标题间距不足：{spacing}"
            assert all(gap >= 7.5 for gap in spacing["labelNoteGaps"]), f"{name}: 标题与尺寸说明间距不足：{spacing}"
            assert all(row >= (46 if name == "mobile" else 30) for row in spacing["rowHeights"]), f"{name}: 选项高度过小：{spacing}"
            if name == "mobile":
                assert size_menu.evaluate("(el) => el.parentElement === document.body"), "手机菜单未提升至顶层"
                assert page.locator("#size-backdrop").is_visible(), "手机菜单未显示遮罩"
                page.screenshot(path=str(OUTPUT / "liquid-orb-dropdown-mobile.png"), animations="disabled")
            else:
                assert not page.locator("#size-backdrop").is_visible(), "桌面下拉菜单不应使用手机遮罩"
            bounds = size_menu.bounding_box()
            assert bounds and 0 <= bounds["y"] and bounds["y"] + bounds["height"] <= height + 2, f"{name}: 下拉菜单被视口裁切"
            if name == "desktop":
                page.screenshot(path=str(OUTPUT / "liquid-orb-dropdown-desktop.png"), animations="disabled")
            page.locator('#dialog-size-menu [data-size="compact"]').click()
            assert not size_menu.is_visible(), "选择尺寸后菜单没有关闭"
            assert not page.locator("#size-backdrop").is_visible(), "选择后遮罩未关闭"
            assert size_menu.evaluate("(el) => el.parentElement.id === 'size-picker'"), "关闭后未恢复尺寸菜单 DOM"
            assert size_button.get_attribute("aria-expanded") == "false", "选择后菜单 aria-expanded 未恢复"
            assert page.locator("#dialog-size-current").inner_text() == "紧凑"
            assert page.locator("#dialog-size").input_value() == "compact"
            compact = page.locator("#presentation").bounding_box()
            if name == "desktop":
                assert compact["width"] < pill["width"], "桌面紧凑模式没有缩小胶囊宽度"
            else:
                assert compact["height"] < pill["height"], "手机紧凑模式没有缩小胶囊高度"
            assert_orb_geometry(name + "-compact")
            size_button.click()
            page.keyboard.press("End")
            page.keyboard.press("Enter")
            assert page.locator("#dialog-size").input_value() == "large", "键盘无法选择大尺寸"
            assert_orb_geometry(name + "-large")
            size_button.click()
            page.keyboard.press("Escape")
            assert not size_menu.is_visible(), "Esc 不能关闭尺寸菜单"
            size_button.click()
            if name == "mobile":
                page.locator("#size-backdrop").click(position={"x": 10, "y": 30})
            else:
                page.locator("#engine").click()
            assert not size_menu.is_visible(), "点击菜单外没有关闭菜单"
            size_button.click()
            page.locator('#dialog-size-menu [data-size="standard"]').click()
            assert_orb_geometry(name + "-restored")
            page.locator("#dialog-text").fill("Generating...")
            assert page.locator("#dialog-caption").inner_text() == "Generating..."
            assert page.locator("#presentation canvas").count() == 1
            OUTPUT.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(OUTPUT / f"liquid-orb-unified-{name}.png"), animations="disabled")
            page.locator("#dialog-open").click()
            assert page.locator("#thinking-modal").evaluate("(el) => el.open"), "思考对话框未打开"
            assert page.locator("#thinking-modal #presentation canvas").count() == 1, "模态框复用了错误的渲染节点"
            if name == "desktop":
                page.screenshot(path=str(OUTPUT / "liquid-orb-modal-desktop.png"), animations="disabled")
            page.keyboard.press("Escape")
            assert not page.locator("#thinking-modal").evaluate("(el) => el.open"), "Esc 未关闭对话框"
            assert page.locator("#demo-viewport #presentation canvas").count() == 1, "Canvas 没有归还展示区"
            page.locator("#tab-orb").click()
            assert not page.locator("body").evaluate("(el) => el.classList.contains('dialog-mode')")
            assert not errors, f"{name}: 脚本运行错误: " + "; ".join(errors)
        finally:
            context.close()

    context = browser.new_context(viewport={"width": 900, "height": 640}, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(origin + "demos/components/liquid-orb-thinking-dialog/index.html", wait_until="domcontentloaded")
        page.wait_for_url("**/demos/components/liquid-orb/index.html#dialog", timeout=15000)
        assert page.locator("body").evaluate("(el) => el.classList.contains('dialog-mode')"), "旧链接没有进入思考对话框模式"
    finally:
        context.close()
    # UI-Vault React 实际嵌入采用 sandboxed iframe；再验证一次内部标签切换。
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page = context.new_page()
    embedded_errors = track_page_errors(page)
    try:
        page.goto(origin + "?asset=liquid-orb", wait_until="domcontentloaded")
        preview = page.frame_locator('iframe[data-preview-frame="local"]')
        preview.locator("#tab-dialog").click(timeout=30000)
        assert preview.locator("#quality-mode").input_value() == "auto", "工作台预览应使用自动画质"
        scale = preview.locator("#orb").evaluate("(el) => el.ownerDocument.defaultView.liquidOrb.getPerformance().displayScale")
        assert 0.2 <= scale <= 2, "预览缩放参数不合法"
        assert preview.locator("body").evaluate("(el) => el.classList.contains('dialog-mode')"), "主站沙箱中标签切换无效"
        preview.locator("#dialog-size-trigger").click()
        assert preview.locator("#dialog-size-menu").is_visible(), "沙箱预览内下拉菜单无法展开"
        preview.locator('#dialog-size-menu [data-size="compact"]').click()
        assert preview.locator("#dialog-size").input_value() == "compact", "沙箱预览内尺寸无法选择"
        assert preview.locator(".source-credit").count() == 0, "来源说明不应继续显示在受限 iframe 中"
        # 来源链接由主站 React Dialog 渲染，不依赖 iframe 的 allow-popups 权限。
        frame_sandbox = page.locator('iframe[data-preview-frame="local"]').get_attribute("sandbox")
        assert frame_sandbox == "allow-scripts", "不能为外链放宽 WebGPU 预览沙箱"
        page.locator("#preview-info").click()
        info = page.locator("#project-info")
        credit = info.locator(".project-credit")
        credit.wait_for(state="visible")
        links = credit.locator("a")
        assert links.count() == 2, "项目说明应提供原版仓库与原版编辑器两个链接"
        assert links.nth(0).get_attribute("href") == "https://github.com/LerSent001/orb"
        assert links.nth(1).get_attribute("href") == "https://lersent001.github.io/orb/"
        assert links.nth(0).get_attribute("target") == "_blank"
        assert "noopener" in links.nth(0).get_attribute("rel")
        with page.expect_popup(timeout=12000) as popup_event:
            links.nth(0).click()
        popup = popup_event.value
        assert popup, "主站来源链接没有打开新标签页"
        popup.close()
        page.locator("#dialog-close").click()
        assert not embedded_errors, "主站沙箱错误：" + "; ".join(embedded_errors)
    finally:
        context.close()
    print("液态玻璃单页回归通过：桌面/移动端尺寸、同一 Canvas、模态焦点、旧链接及沙箱预览。")



def verify_glass_materials(browser, origin):
    """验证 Glass Lab 的外站地址、沙箱交互、原站入口和顶栏布局。"""
    site = "https://weepwood.github.io/glass-lab/"
    for name, width, height in [("desktop", 1440, 1000), ("mobile", 390, 844)]:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=1,
            color_scheme="light",
            reduced_motion="reduce",
            locale="zh-CN",
        )
        page = context.new_page()
        try:
            # 只替换这次外站导航的响应。上游可自行改版，工作台仍须允许渲染和真实点击。
            serve_stub(page, site, GLASS_LAB_FIXTURE)
            page.goto(origin + "?asset=glass-panel", wait_until="domcontentloaded")
            title = page.get_by_role("heading", name="Glass Lab · 玻璃材质实验室")
            title.wait_for(state="visible", timeout=30000)
            assert title.inner_text() == "Glass Lab · 玻璃材质实验室"
            preview = page.locator('#preview-stage iframe[data-preview-frame="external"]')
            preview.wait_for(state="visible")
            assert preview.get_attribute("src") == site
            assert preview.get_attribute("sandbox") == "allow-scripts allow-forms", "Emboss Lab 下载权限不应扩展给 Glass Lab"
            assert preview.get_attribute("referrerpolicy") == "no-referrer"
            original = page.locator("#preview-open")
            expect(original).to_be_visible()
            assert original.get_attribute("href") == site
            assert original.get_attribute("target") == "_blank"
            assert {"noopener", "noreferrer"} <= set((original.get_attribute("rel") or "").split())
            embedded = preview.content_frame
            control = embedded.get_by_role("button")
            result = embedded.locator("output")
            expect(control).to_be_visible()
            assert control.evaluate("el => el.ownerDocument.URL") == site
            expect(result).to_be_hidden()
            control.click()
            expect(result).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), name + ": 主站横向溢出"
            OUTPUT.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(OUTPUT / ("glass-lab-embed-" + name + ".png")), full_page=True, animations="disabled")
            external_height=page.locator('.topbar').bounding_box()['height']
            assert page.locator('.topbar-embed-notice').count()==0
            page.goto(origin + "?asset=warm-workbench", wait_until="domcontentloaded")
            page.locator('#preview-title').filter(has_text="暖色工作台").wait_for(state="attached")
            page.locator('.topbar').wait_for(state="visible")
            page.evaluate("() => document.fonts.ready")
            page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            local_height=page.locator('.topbar').bounding_box()['height']
            assert abs(local_height-external_height)<=1, f"{name}: 顶栏切换高度变化 {external_height} → {local_height}"
            assert page.locator('.topbar-embed-notice').count()==0

        finally:
            context.close()
    print("Glass Lab 回归通过：旧资产深链接、外站沙箱夹具交互、原站入口及桌面/移动端顶栏高度。")

def verify_curated_asset_polish(browser, origin):
    """Guard actual asset behavior without adding another testing platform."""
    for width in (1440,390,320):
        context=browser.new_context(viewport={"width":width,"height":844},reduced_motion="reduce")
        try:
            page=context.new_page()
            for asset in ("command-palette","message-motion-lab","desktop-shell-lab"):
                page.goto(origin+"?asset="+asset,wait_until="domcontentloaded")
                f=page.frame_locator("#preview-stage iframe")
                expect(f.locator("body")).to_be_visible()
                assert f.locator("html").evaluate("e=>e.scrollWidth<=innerWidth+1")
                if asset=="command-palette":
                    q=f.locator("#q")
                    q.fill("设置")
                    expect(f.locator("#count")).to_have_text("1")
                    q.press("Escape")
                    expect(q).to_have_value("")
                    q.press("Tab")
                    assert not q.evaluate("e=>document.activeElement===e"),"Tab must leave the input"
                elif asset=="message-motion-lab":
                    reply=f.locator("#reply-block")
                    expect(reply).to_be_hidden()
                    f.get_by_role("button",name="回复这条消息").first.click()
                    expect(reply).to_be_visible()
                    f.locator("#clear-reply").click()
                    expect(reply).to_be_hidden()
                    f.locator("#message-input").fill("验收消息")
                    f.locator("#message-input").press("Enter")
                    expect(f.locator("#messages")).to_contain_text("验收消息")
                    expect(reply).to_be_hidden()
                    assert f.locator(".motion-ghost").count()==0
                    f.locator("#change-chat").click()
                    expect(f.locator("#messages")).not_to_contain_text("验收消息")
                    f.locator("#change-chat").click()
                    expect(f.locator("#messages")).to_contain_text("验收消息")
                    if width==1440:
                        r=f.locator(".bubble").first.bounding_box()
                        x,y=r["x"]+20,r["y"]+15
                        page.mouse.move(x,y)
                        page.mouse.down()
                        page.mouse.move(x+70,y,steps=5)
                        page.mouse.move(x+5,y,steps=5)
                        page.mouse.up()
                        expect(reply).to_be_hidden()
                        page.mouse.move(x,y)
                        page.mouse.down()
                        page.mouse.move(x+70,y,steps=5)
                        page.mouse.up()
                        expect(reply).to_be_visible()
                else:
                    left,right=f.locator("#toggle-side"),f.locator("#toggle-inspector")
                    if width<=390:
                        expect(left).to_have_attribute("aria-pressed","false")
                        expect(right).to_have_attribute("aria-pressed","false")
                        left.click()
                        expect(left).to_have_attribute("aria-pressed","true")
                        right.click()
                        expect(left).to_have_attribute("aria-pressed","false")
                        expect(right).to_have_attribute("aria-pressed","true")
                        right.click()
                        expect(right).to_have_attribute("aria-pressed","false")
                        expect(f.locator("#side")).to_be_hidden()
                        expect(f.locator("#inspector")).to_be_hidden()
                    else:
                        bar=f.locator("[data-edge=left]")
                        bar.focus()
                        bar.press("ArrowRight")
                        expect(bar).to_have_attribute("aria-valuenow","198")
                    f.locator("#open-commands").click()
                    expect(f.locator("#command-dialog")).to_be_visible()
                    f.locator("#command-search").press("Escape")
                    expect(f.locator("#command-dialog")).to_be_hidden()
        finally:
            context.close()


def verify_anchored_overlays(browser,origin,*,read_clipboard=True):
    import time
    # Hoverable description, Escape dismissal, re-entry and a short viewport.
    with browser.new_context(viewport={"width":320,"height":300},reduced_motion="reduce") as c:
        page=c.new_page()
        page.goto(origin+"demos/components/anchored-overlays/index.html",wait_until="domcontentloaded")
        tip,tooltip=page.locator("#tip"),page.locator("#tooltip")
        tip.scroll_into_view_if_needed()
        tip.hover()
        expect(tooltip).to_be_visible()
        tooltip.hover()
        expect(tooltip).to_be_visible()
        page.keyboard.press("Escape")
        expect(tooltip).to_be_hidden()
        page.mouse.move(1,1)
        tip.hover()
        expect(tooltip).to_be_visible()
        # Extend only the test document to put the real anchor near the top edge.
        page.evaluate("()=>{document.body.style.paddingBottom='500px';window.scrollTo(0,document.querySelector('#tip').getBoundingClientRect().top+scrollY-12)}")
        tip.focus()
        expect(tooltip).to_have_class("tooltip opens-down")
        assert tooltip.evaluate("e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}")
    out=OUTPUT
    OUTPUT.mkdir(parents=True,exist_ok=True)
    for w,h,t in [(1440,900,'light'),(390,844,'dark'),(320,460,'light')]:
        with browser.new_context(viewport={'width':w,'height':h},color_scheme=t,reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'] if read_clipboard else []) as c:
            page=c.new_page()
            errors=track_page_errors(page)
            page.goto(origin+'?asset=anchored-overlays',wait_until='domcontentloaded')
            f=page.frame_locator('#preview-stage iframe')
            trigger=f.locator('#open');panel=f.locator('#popover');tip=f.locator('#tip');tooltip=f.locator('#tooltip')
            trigger.click();expect(panel).to_be_visible()
            assert panel.evaluate("e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}"),w
            page.screenshot(path=f'{out}/popover-{w}-{t}-{browser.browser_type.name}.png')
            f.get_by_role('radio',name='舒展').check()
            f.locator('#cancel').click()
            expect(panel).to_be_hidden();expect(trigger).to_be_focused()
            expect(f.locator('#density')).to_have_text('当前：标准')
            trigger.click();f.get_by_role('radio',name='紧凑').check();f.locator('#apply').click()
            expect(f.locator('#density')).to_have_text('当前：紧凑');expect(trigger).to_be_focused()
            trigger.click();page.keyboard.press('Escape');expect(panel).to_be_hidden();expect(trigger).to_be_focused()
            trigger.click();box=page.locator('#preview-stage iframe').bounding_box();page.mouse.click(box['x']+3,box['y']+3);expect(panel).to_be_hidden();tip.focus();expect(tooltip).to_be_visible()
            page.keyboard.press('Escape');expect(tooltip).to_be_hidden()
            tip.focus();f.locator('h1').click();tip.focus();expect(tooltip).to_be_visible()
            page.screenshot(path=f'{out}/tooltip-{w}-{t}-{browser.browser_type.name}.png')
            trigger.click();expect(panel).to_be_visible();page.keyboard.press('Shift+Tab');expect(panel).to_be_hidden();expect(trigger).to_be_focused()
            trigger.click();expect(panel).to_be_visible();page.keyboard.press('Tab');page.keyboard.press('Tab');page.keyboard.press('Tab');expect(panel).to_be_hidden();expect(tip).to_be_focused()
            sample=f.locator('#sample li').first
            compact=sample.bounding_box()['height']
            trigger.click();f.get_by_role('radio',name='舒展').check()
            assert sample.bounding_box()['height']==compact
            f.locator('#cancel').click()
            assert sample.bounding_box()['height']==compact
            trigger.click();f.get_by_role('radio',name='舒展').check();f.locator('#apply').click()
            assert abs(sample.bounding_box()['height']-compact-20)<.1
            assert f.locator('html').evaluate('e=>e.scrollWidth<=innerWidth+1')
            page.bring_to_front();page.locator('#preview-ai-copy').focus()
            if read_clipboard:page.evaluate("()=>navigator.clipboard.writeText('')")
            page.locator('#preview-ai-copy').click()
            if read_clipboard:
                until=time.monotonic()+15
                while time.monotonic()<until:
                    text=page.evaluate('()=>navigator.clipboard.readText()')
                    if '- ID：anchored-overlays' in text and '## 参考文件：demos/components/anchored-overlays/index.html' in text:break
                    time.sleep(.1)
                assert 'demos/components/anchored-overlays/DESIGN.md' in text and '## 参考文件：demos/components/anchored-overlays/index.html' in text
                print('PASS clipboard',w,len(text.encode()),flush=True)
            else:expect(page.locator('#toast')).to_contain_text('AI 参考资料已复制',timeout=15000)
            assert not errors,errors
            print('PASS overlays',browser.browser_type.name,w,flush=True)
def verify_overlay_lifecycle(browser,origin):
    with browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce') as c:
        page=c.new_page()
        page.goto(origin+'?asset=command-palette',wait_until='domcontentloaded')
        trigger=page.locator('#preview-info');trigger.click()
        dialog=page.locator('#project-dialog');expect(dialog).to_be_visible()
        r=dialog.bounding_box();x=r['x']+40;y=r['y']+35
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(5,5,steps=8);page.mouse.up()
        expect(dialog).to_be_visible()
        page.mouse.click(5,5);expect(dialog).to_be_hidden();expect(trigger).to_be_focused()
        trigger.click();page.keyboard.press('Escape');expect(dialog).to_be_hidden()
        trigger.click();expect(dialog).to_be_visible();page.keyboard.press('Escape');expect(dialog).to_be_hidden()
        print('PASS dialog gesture and focus',flush=True)
        page.goto(origin+'demos/curated/rare-interactions/index.html',wait_until='domcontentloaded')
        model=page.locator('#modelTrigger');model.click();expect(page.locator('#modelList')).to_be_visible()
        page.keyboard.press('Tab');expect(page.locator('#modelList')).to_be_hidden()
        model.click();page.locator('#counterPlus').focus();expect(page.locator('#modelList')).to_be_hidden()
        btn=page.locator('[data-toast="info"]')
        for _ in range(5):btn.click()
        expect(page.locator('.toast-item')).to_have_count(3)
        close=page.locator('.toast-close').first;close.focus();page.wait_for_timeout(4500);expect(close).to_be_focused()
        close.click();expect(btn).to_be_focused()
        print('PASS model and toast lifecycle',flush=True)

def verify_rare_interactions(browser, origin):
    """Rare UI 启发的原创 Demo：桌面和手机均须完整交互，不依赖外部组件源码。"""
    for name, width, height in [("desktop", 1280, 800), ("mobile", 390, 844)]:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion="reduce", locale="zh-CN",
        )
        page = context.new_page()
        errors = track_page_errors(page)
        try:
            page.goto(origin + "demos/curated/rare-interactions/index.html", wait_until="domcontentloaded")
            assert page.locator(".sample").count() == 8, "未找到八组交互组件"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), name + ": 页面横向溢出"
            page.locator("#themeToggle").click()
            assert page.locator("html").get_attribute("data-theme") == "dark", "主题切换未生效"
            page.locator(".pill-nav [data-route='assets']").click()
            assert "素材" in page.locator("#navStatus").inner_text(), "分段导航状态未切换"

            trigger = page.locator("#modelTrigger")
            trigger.click()
            assert page.locator("#modelList").is_visible(), "模型选择菜单未展开"
            page.locator("[data-model='Focused']").click()
            assert "Focused" in trigger.inner_text(), "模型选择未更新"
            trigger.focus()
            page.keyboard.press("ArrowDown")
            page.keyboard.press("Escape")
            assert not page.locator("#modelList").is_visible(), "模型选择的 Escape 无效"

            page.locator("#counterPlus").click()
            assert page.locator("#counterValue").inner_text() == "2,600", "数字变化未更新"
            page.locator("#pushNotification").click()
            page.locator("#bellButton").click()
            assert page.locator("#notificationPanel").is_visible(), "通知面板未展示"
            page.locator("#markRead").click()
            assert page.locator("#unreadBadge").is_hidden(), "通知角标未清理"

            page.locator("#taskList input").first.check()
            assert "已完成 2 / 3" in page.locator("#taskStatus").inner_text(), "任务进度未更新"
            page.locator("#promptText").fill("测试一个演示交互")
            page.locator("[data-effort='深入']").click()
            page.locator("#sendPrompt").click()
            page.wait_for_function("document.querySelector(\"#promptResult\")?.textContent.startsWith(\"模拟完成\")", timeout=5000)

            page.locator("#deleteTrigger").click()
            page.locator("#cancelDelete").click()
            assert not page.locator("#deleteConfirm").is_visible(), "取消删除未生效"
            page.locator("#deleteTrigger").click()
            page.locator("#confirmDelete").click()
            assert page.locator("#fileRow").is_hidden(), "模拟删除未完成"
            page.locator("#restoreDelete").click()
            assert page.locator("#fileRow").is_visible(), "撤销删除未恢复"
            page.locator('[data-toast="info"]').click()
            assert page.locator(".toast-item").count() >= 1, "Toast 未显示"

            page.locator('[data-filter="navigation"]').click()
            assert page.locator(".sample:visible").count() == 2, "分类筛选不正确"
            page.locator('[data-filter="all"]').click()
            OUTPUT.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(OUTPUT / ("rare-interactions-" + name + ".png")), full_page=True, animations="disabled")
            assert not errors, name + ": JavaScript 异常: " + "; ".join(errors)
        finally:
            context.close()
    print("Rare UI 启发交互精选通过：桌面、手机、八组组件、键盘和反馈交互。")



def verify_directory_filter_motion(browser, origin):
    """目录筛选在真实文档流中过渡高度与内容：无空白底板、语义即时、反向连续、降级即时。"""
    for touch, width, open_duration, close_duration in ((False,1440,200,140),(True,390,300,200)):
        context=browser.new_context(viewport={"width":width,"height":844},
                                    is_mobile=touch,has_touch=touch,reduced_motion="no-preference")
        page=context.new_page()
        try:
            page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
            if touch:
                page.locator("#menu-toggle").tap()
            button=page.locator(".directory-filter-toggle")
            button.wait_for(state="visible")
            if touch:
                page.wait_for_function("""() => document.querySelector('#library-rail').getAnimations().length===0""")
            panel=page.locator("#directory-facets")
            row_before=page.locator("#gallery .project-row").first.bounding_box()["y"]
            button.tap() if touch else button.click()
            sample=button.evaluate("""async (trigger,{touch,rowBefore})=>{
              const form=document.querySelector('#directory-facets');
              const box=node=>{const {left,top,width,height}=node.getBoundingClientRect();return [left,top,width,height];};
              const frame=()=>new Promise(requestAnimationFrame);
              const numbers=value=>String(value).match(/-?\\d*\\.?\\d+(?:e[-+]?\\d+)?/gi)?.map(Number)??[];
              const sameMatrix=(a,b)=>{
                if(a===b)return true;
                if(a==='none'||b==='none')return a===b;
                const x=numbers(a),y=numbers(b);
                return x.length===y.length&&x.every((n,i)=>Math.abs(n-y[i])<0.003);
              };
              const read=()=>{
                const style=getComputedStyle(form);
                return {height:form.getBoundingClientRect().height,opacity:Number(style.opacity),transform:style.transform,
                  marginTop:style.marginTop,paddingTop:style.paddingTop,paddingBottom:style.paddingBottom,borderTopWidth:style.borderTopWidth};
              };
              const sameState=(a,b)=>Math.abs(a.height-b.height)<1&&Math.abs(a.opacity-b.opacity)<0.03&&
                sameMatrix(a.transform,b.transform)&&
                ['marginTop','paddingTop','paddingBottom','borderTopWidth'].every(key=>Math.abs(parseFloat(a[key])-parseFloat(b[key]))<0.05);
              const rowTop=()=>{const row=document.querySelector('#gallery .project-row');return row?row.getBoundingClientRect().top:null;};
              const plate=Boolean(document.querySelector('.directory-facet-surface'));
              const widthBefore=box(form)[2];
              const enter=form.getAnimations()[0];
              if(!enter)throw Error('Filter form did not animate');
              enter.pause();await enter.ready;enter.currentTime=0;
              const openTiming=enter.effect.getTiming(),target=enter.effect.target===form;
              const start=read();
              enter.currentTime=openTiming.duration*.25;
              const quarter=read(),rowQuarter=rowTop();
              const animatingDuringOpen=form.hasAttribute('data-directory-animating');
              const heldDuringOpen=trigger.dataset.filterVisible??null;
              const click=()=>trigger.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerType:touch?'touch':'mouse'}));
              click();await frame();
              const leave=form.getAnimations()[0];
              if(!leave)throw Error('Filter form did not animate on close');
              leave.pause();await leave.ready;leave.currentTime=0;
              const closeTiming=leave.effect.getTiming();
              const leaveStart=read();
              const closed=form.hidden&&form.inert&&form.getAttribute('aria-hidden')==='true';
              const buttonHeld=trigger.getAttribute('aria-expanded')==='false'&&trigger.dataset.filterVisible==='true';
              leave.currentTime=closeTiming.duration*.25;
              const outgoing=read();
              click();await frame();
              const reopened=form.getAnimations()[0];
              if(!reopened)throw Error('Filter form did not animate on reopen');
              reopened.pause();await reopened.ready;reopened.currentTime=0;
              const reopenTiming=reopened.effect.getTiming();
              const reentry=read();
              reopened.finish();await frame();await frame();
              const settled={animations:form.getAnimations().length,animating:form.hasAttribute('data-directory-animating'),
                hidden:form.hidden,filterVisible:trigger.dataset.filterVisible??null,box:box(form),opacity:Number(getComputedStyle(form).opacity)};
              return {plate,target,rowBefore,rowQuarter,rowAfter:rowTop(),widthBefore,start,quarter,leaveStart,outgoing,reentry,
                animatingDuringOpen,heldDuringOpen,closed,buttonHeld,settled,
                openDuration:openTiming.duration,openEase:openTiming.easing,closeDuration:closeTiming.duration,
                closeEase:closeTiming.easing,reopenDuration:reopenTiming.duration,reopenEase:reopenTiming.easing,
                restart:sameState(quarter,leaveStart),continuous:sameState(outgoing,reentry)};
            }""",{"touch":touch,"rowBefore":row_before})
            assert not sample["plate"] and sample["target"], sample
            assert sample["openDuration"]==open_duration and sample["reopenDuration"]==open_duration, sample
            assert sample["closeDuration"]==close_duration, sample
            assert sample["openEase"]=="cubic-bezier(0.2, 0.8, 0.2, 1)", sample
            assert sample["closeEase"]=="cubic-bezier(0.4, 0, 1, 1)", sample
            # 首帧从 0 高度/透明起始，25% 时内容已可见且在真实文档流中让位。
            assert sample["start"]["height"]<0.5 and sample["start"]["opacity"]<0.01, sample
            assert sample["quarter"]["height"]>0 and 0.3<sample["quarter"]["opacity"]<1, sample
            assert sample["quarter"]["transform"]!="none", sample
            assert sample["animatingDuringOpen"] and sample["heldDuringOpen"]=="true", sample
            assert abs(sample["quarter"]["height"]-sample["settled"]["box"][3])>1, sample
            assert sample["rowBefore"] is not None, sample
            assert sample["rowBefore"]+1<sample["rowQuarter"]<sample["rowAfter"]-1, sample
            # 关闭：语义立即隐藏，但退场动画继续把真实内容收回，按钮激活态保持到动画结束。
            assert sample["closed"] and sample["buttonHeld"], sample
            assert sample["restart"] and sample["continuous"], sample
            assert sample["settled"]["hidden"] is False and sample["settled"]["animating"] is False, sample
            assert sample["settled"]["animations"]==0 and sample["settled"]["filterVisible"] is None, sample
            assert sample["settled"]["opacity"]==1, sample
            assert abs(sample["settled"]["box"][2]-sample["widthBefore"])<1, sample
            rest_height=sample["settled"]["box"][3]
            assert rest_height>sample["quarter"]["height"]+1, sample
            # 退场仅 100 ms。在按键前监听本次动效，避免几次跨进程读取后已自然收尾。
            def watch_keyboard_motion():
                panel.evaluate("""form=>{
                  window.__filterMotion=null;
                  const observer=new MutationObserver(()=>{
                    const animation=form.getAnimations()[0];
                    if(!animation)return;
                    observer.disconnect();
                    const {duration,easing}=animation.effect.getTiming();
                    window.__filterMotion={duration,easing,animating:form.hasAttribute('data-directory-animating'),
                      inert:form.inert,hidden:form.hidden,held:document.querySelector('.directory-filter-toggle').dataset.filterVisible??null};
                  });
                  observer.observe(form,{attributes:true,attributeFilter:['data-directory-animating']});
                }""")
            source=page.locator("#source-filter")
            source.focus()
            watch_keyboard_motion()
            source.press("Escape")
            assert button.get_attribute("aria-expanded")=="false"
            assert button.evaluate("el => el===document.activeElement")
            keyboard=page.evaluate("window.__filterMotion")
            assert keyboard=={"duration":100,"easing":"cubic-bezier(0.4, 0, 1, 1)","animating":True,"inert":True,"hidden":True,"held":"true"}, keyboard
            panel.wait_for(state="hidden")
            assert button.get_attribute("data-filter-visible") is None
            assert abs(page.locator("#gallery .project-row").first.bounding_box()["y"]-sample["rowBefore"])<1
            assert not panel.evaluate("form => form.getAnimations().length")
            button.focus()
            watch_keyboard_motion()
            button.press("Enter")
            opened=page.evaluate("window.__filterMotion")
            assert opened=={"duration":160,"easing":"cubic-bezier(0.2, 0.8, 0.2, 1)","animating":True,"inert":False,"hidden":False,"held":"true"}, opened
            panel.wait_for(state="visible")
            page.wait_for_function("!document.querySelector('#directory-facets').hasAttribute('data-directory-animating')")
            assert button.get_attribute("data-filter-visible") is None
            page.emulate_media(reduced_motion="reduce")
            button.click()
            panel.wait_for(state="hidden")
            assert not panel.evaluate("form => form.getAnimations().length")
            assert button.get_attribute("data-filter-visible") is None
            button.click()
            panel.wait_for(state="visible")
            assert panel.get_attribute("data-directory-animating") is None
            assert not panel.evaluate("form => form.getAnimations().length")
            page.emulate_media(reduced_motion="no-preference")
            page.evaluate("document.documentElement.dataset.motion='reduced'")
            button.click()
            panel.wait_for(state="hidden")
            assert not panel.evaluate("form => form.getAnimations().length")
        finally:
            context.close()
    print("目录筛选动效：无空白底板、首帧内容可见、反向连续与减少动效即时降级通过。",flush=True)


def verify_directory_facets(browser, origin):
    """目录标题不拥挤、组合筛选可操作，分面切换不影响全局搜索入口。"""
    assets = decode_asset_manifest(json.loads((DIST / "content/assets.json").read_text(encoding="utf-8")))
    expected_local = sum(item["source"] == "local" for item in assets)
    for width in (1440, 820, 390):
        context = browser.new_context(viewport={"width": width, "height": 844},
                                      reduced_motion="reduce", locale="zh-CN")
        try:
            page = context.new_page()
            page.goto(origin, wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached", timeout=30000)
            if width < 761:
                page.locator("#menu-toggle").click()
            toggle = page.locator(".directory-filter-toggle")
            toggle.wait_for(state="visible")
            assert page.evaluate("""() => {
                const root=document.querySelector('#project-panel');
                const header=root.querySelector('.list-controls');
                const tools=root.querySelector('.directory-tools');
                const button=tools.querySelector('.directory-filter-toggle');
                return header.getBoundingClientRect().bottom <= tools.getBoundingClientRect().top+1
                  && button.getBoundingClientRect().right <= root.getBoundingClientRect().right+1;
            }"""), "目录工具栏越界或覆盖标题"
            before = int(page.locator("#results-count").inner_text())
            similar = page.locator(".directory-similar button")
            similar.click()
            expect(page.locator("#results-count")).to_have_text(str(len(assets)))
            similar.click()
            expect(page.locator("#results-count")).to_have_text(str(before))
            toggle.click()
            source = page.locator("#source-filter")
            source.select_option("local")
            local_count = int(page.locator("#results-count").inner_text())
            # 默认目录按同类折叠，显式筛选按单项显示。两者的行数不能直接比较。
            assert local_count == expected_local and 0 < local_count < len(assets), (
                f"本地资源筛选结果与发布清单不符：{local_count} / {expected_local}"
            )
            tech = page.locator("#technology-filter")
            value = tech.locator("option").nth(1).get_attribute("value")
            tech.select_option(value)
            assert 0 < int(page.locator("#results-count").inner_text()) <= local_count
            assert page.locator(".directory-active-filters button").count() == 3
            reset=page.locator(".directory-reset")
            reset.focus()
            reset.press("Enter")
            assert int(page.locator("#results-count").inner_text()) == before
            assert toggle.evaluate("el => el===document.activeElement")
            toggle.press("Escape")
            assert toggle.get_attribute("aria-expanded") == "false"
            if width<761:
                assert page.locator("#library-rail").evaluate("el => el.classList.contains('is-open')")
            toggle.press("Enter")
            source.focus()
            source.press("Escape")
            assert toggle.get_attribute("aria-expanded") == "false"
            assert toggle.evaluate("el => el===document.activeElement")
            if width<761:
                toggle.press("Escape")
                assert not page.locator("#library-rail").evaluate("el => el.classList.contains('is-open')")
        finally:
            context.close()
    print("目录组合筛选通过：桌面、窄屏、手机、计数、组合清除与 Escape。")


def verify_directory_workspace(browser, origin):
    """独立风格、分组与排序、方案持久化，以及长目录的窗口与键盘边界。"""
    context = browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        page.goto(origin,wait_until="domcontentloaded")
        virtual=page.locator(".directory-virtual-list")
        virtual.wait_for(state="visible",timeout=30000)
        total=int(virtual.get_attribute("data-total"))
        assert total>120 and page.locator("#gallery .project-row").count()<60
        print(f"目录性能采样：资产总量 {total}，首屏 DOM 行 {page.locator('#gallery .project-row').count()}",flush=True)
        page.locator("#gallery .project-row").first.focus()
        page.keyboard.press("End")
        page.wait_for_function("() => document.activeElement.closest('[data-virtual-index]')?.dataset.virtualIndex === String(Number(document.querySelector('.directory-virtual-list').dataset.total)-1)")
        page.keyboard.press("Home")
        page.wait_for_function("() => document.activeElement.closest('[data-virtual-index]')?.dataset.virtualIndex === '0'")
        page.locator(".directory-filter-toggle").click()
        page.locator(".directory-management summary").click()
        page.locator(".directory-full-list input").check()
        assert page.locator("#gallery .project-row").count()==total
        print(f"目录性能采样：完整模式 DOM 行 {page.locator('#gallery .project-row').count()}",flush=True)
        page.locator(".directory-full-list input").uncheck()
        page.locator("#style-filter").select_option(index=1)
        style=page.locator("#style-filter").input_value()
        assert style
        first_count=int(page.locator("#results-count").inner_text())
        assert first_count>0
        second=page.locator("#style-filter option").evaluate_all("(els,first)=>els.find(el=>el.value && el.value!==first)?.value",style)
        page.locator("#style-filter").select_option(second)
        assert page.locator(".directory-active-filters button").count()==3
        assert int(page.locator("#results-count").inner_text())>=first_count
        page.locator(".directory-active-filters button").nth(1).click()
        assert page.locator(".directory-active-filters button").count()==2
        assert int(page.locator("#results-count").inner_text())==first_count
        page.locator("#directory-group").select_option("technology")
        assert page.locator(".asset-project-group").count()>0
        assert page.locator("#sort").input_value()=="featured"
        page.locator("#directory-preset-name").fill("测试风格方案")
        page.locator(".directory-preset-editor button").first.click()
        page.reload(wait_until="domcontentloaded")
        page.locator("#directory-preset").wait_for(state="visible",timeout=30000)
        page.locator("#directory-preset").select_option("测试风格方案")
        page.locator(".directory-filter-toggle").click()
        assert page.locator("#style-filter").input_value()==style
        assert page.locator("#directory-group").input_value()=="technology"
        assert page.locator(".asset-project-group").count()>0
    finally:
        context.close()
    print("目录工作台回归通过：风格、独立分组、预设恢复、虚拟列表键盘与完整列表回退。")


def verify_large_directory_groups(browser, origin):
    """使用真实目录按资源形式分组，验证超大分组窗口化与折叠卸载。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        page.goto(origin,wait_until="domcontentloaded")
        page.locator(".directory-virtual-list").wait_for(state="visible",timeout=30000)
        page.locator(".directory-filter-toggle").click()
        page.locator("#directory-group").select_option("source")
        page.locator(".directory-filter-toggle").click()
        candidate=page.locator(".asset-project-group").filter(has=page.locator(".directory-virtual-list")).first
        candidate.wait_for(state="attached")
        group_id=candidate.get_attribute("data-group-id")
        group=page.locator(".asset-project-group").filter(has=page.locator("summary")).and_(page.locator(f'[data-group-id="{group_id}"]'))
        window=group.locator(".directory-virtual-list")
        total=int(window.get_attribute("data-total"))
        assert total>120
        assert group.locator(".project-row").count()<60
        group.locator("summary").click()
        page.wait_for_function("(id)=>!document.querySelector('[data-group-id='+JSON.stringify(id)+'] .project-row')",arg=group_id)
        group.locator("summary").click()
        window.wait_for(state="visible")
        page.locator(".directory-filter-toggle").click()
        page.locator(".directory-management summary").click()
        page.locator(".directory-full-list input").check()
        assert page.locator(".directory-virtual-list").count()==0
        print(f"大型分组性能采样：组资产 {total}，折叠 DOM 0，完整模式 {page.locator('#gallery .project-row').count()}",flush=True)
    finally:
        context.close()


def detail_bucket(asset_id):
    value=2166136261
    for char in asset_id:
        value^=ord(char)
        value=(value*16777619)&0xFFFFFFFF
    return value%16


def verify_synthetic_grouped_directory(browser, origin):
    """5000 个合成目录条目只用于测试，不写入真实资产或发布内容。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        source=decode_asset_manifest(json.loads((ROOT/"content/assets.json").read_text(encoding="utf-8")))
        sample=next(item for item in source if item["id"]=="ui-foundation-kit")
        assets=[dict(sample,id=f"stress-{i}",title=f"Stress {i:04d}",technologies=[f"Tech {i//50:03d}"]) for i in range(5000)]
        page=context.new_page()
        fields=("description","reuseNotes","tuningPoints")
        index={"format":"ui-vault-assets-index/2","strings":[],"assets":[{k:v for k,v in a.items() if k not in fields} for a in assets]}
        requests=[]
        def serve_shard(route):
            bucket=int(route.request.url.split("assets.detail-")[1][:2])
            body={a["id"]:{k:a[k] for k in fields if k in a} for a in assets if detail_bucket(a["id"])==bucket}
            route.fulfill(json={"format":"ui-vault-asset-detail/1","bucket":bucket,"assets":body})
        page.on("request",lambda r:requests.append(r.url.split("/content/")[-1].split("?")[0]) if "/content/" in r.url else None)
        context.route("**/content/assets.json*",lambda route:route.fulfill(json=assets))
        context.route("**/content/assets.index.json*",lambda route:route.fulfill(json=index))
        context.route("**/content/assets.detail-*.json*",serve_shard)
        page.goto(origin,wait_until="domcontentloaded")
        page.locator(".directory-virtual-list").wait_for(state="visible",timeout=30000)
        page.locator(".directory-filter-toggle").click()
        page.locator("#directory-group").select_option("technology")
        window=page.locator(".directory-virtual-list")
        page.wait_for_function("() => document.querySelector('.directory-virtual-list')?.dataset.total === '5100'")
        assert page.locator("#gallery .project-row").count()<60
        first=page.locator("[data-virtual-group]").first
        first.focus()
        page.keyboard.press("Enter")
        page.wait_for_function("() => document.querySelector('.directory-virtual-list')?.dataset.total === '5050'")
        assert first.get_attribute("aria-expanded")=="false"
        page.keyboard.press("End")
        page.wait_for_function("() => document.activeElement.closest('[data-virtual-index]')?.dataset.virtualIndex === '5049'")
        page.keyboard.press("Home")
        page.wait_for_function("() => document.activeElement.closest('[data-virtual-index]')?.dataset.virtualIndex === '0'")
        page.keyboard.press("Enter")
        page.wait_for_function("() => document.querySelector('.directory-virtual-list')?.dataset.total === '5100'")
        assert window.get_attribute("data-total")=="5100"
        # 首个组标题保持焦点挂载；滚动到后续组，再折叠上方组，验证同一资产锚点。
        page.locator('[data-virtual-group]').first.focus()
        page.evaluate("() => document.querySelector('.project-scroll').scrollTo({top:7200})")
        page.wait_for_function("() => document.querySelector('[data-virtual-index=\"120\"]') !== null")
        before=page.evaluate("() => document.querySelector('.project-scroll').scrollTop")
        page.locator('[data-virtual-group]').first.evaluate("(button)=>button.click()")
        page.wait_for_function("() => document.querySelector('.directory-virtual-list')?.dataset.total === '5050'")
        page.wait_for_function("(before)=>Math.abs(document.querySelector('.project-scroll').scrollTop-(before-3000))<3",arg=before)
        print("上方分组折叠后恢复首行滚动锚点通过",flush=True)
        # 记录实际连续滚动 rAF 间隔，不把 CI 机器帧率外推至用户设备。
        frames=page.evaluate("""async()=>{
          const root=document.querySelector('.project-scroll'),intervals=[];let last=performance.now();
          for(let i=0;i<90;i++){await new Promise(requestAnimationFrame);const now=performance.now();intervals.push(now-last);last=now;root.scrollTop+=240;}
          return intervals.sort((a,b)=>a-b);
        }""")
        report={"assets":5000,"groups":100,"mountedRows":page.locator("#gallery .project-row").count(),"frameP50Ms":round(frames[44],2),"frameP95Ms":round(frames[85],2),"samples":len(frames)}
        assert report["mountedRows"]<60
        expect(page.locator("#preview-ai-copy")).to_be_enabled()
        assert requests.count("assets.index.json")==1 and "assets.json" not in requests,requests
        assert len([name for name in requests if name.startswith("assets.detail-")])==1,requests
        (OUTPUT/"grouped-directory-performance.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
        print("GROUPED_DIRECTORY_PERFORMANCE="+json.dumps(report),flush=True)
    finally:
        context.close()


def verify_directory_session_and_search_limit(browser, origin):
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        page.goto(origin,wait_until="domcontentloaded")
        page.locator(".directory-virtual-list").wait_for(state="visible",timeout=30000)
        page.evaluate("() => document.querySelector('.project-scroll').scrollTo({top:3600})")
        page.wait_for_function("() => !!sessionStorage.getItem('ui-vault:directory-session:v1') && JSON.parse(sessionStorage.getItem('ui-vault:directory-session:v1')).flat?.index > 40")
        before=page.evaluate("() => document.querySelector('.project-scroll').scrollTop")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("(before)=>Math.abs(document.querySelector('.project-scroll').scrollTop-before)<3",arg=before,timeout=30000)
        page.locator("#preview-search").click()
        field=page.locator("#compact-search-input")
        field.fill("设计")
        expect(field).not_to_have_attribute("aria-busy","true")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length===60")
        more=page.get_by_role("button",name="显示更多")
        more.focus()
        page.keyboard.press("Enter")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length===120")
        expect(field).to_be_focused()
        expect(field).to_have_attribute("aria-activedescendant", "command-result-60")
        page.wait_for_function("""() => {
          const row = document.getElementById('command-result-60').getBoundingClientRect();
          const list = document.querySelector('.command-palette-list').getBoundingClientRect();
          return row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
        }""")
        total=int("".join(ch for ch in page.locator(".command-palette-count").inner_text() if ch.isdigit()))
        assert total>240, f"分块渲染验证需要超过 240 条结果，当前 {total}"
        page.set_viewport_size({"width": 320, "height": 640})
        # 240 条硬上限已移除：每次「显示更多」追加 60 条，直到显示全部结果后按钮消失。
        shown=120
        while shown<total:
            more=page.get_by_role("button",name="显示更多")
            more.focus()
            page.keyboard.press("Enter")
            previous=shown
            shown=min(total,shown+60)
            expect(page.locator(".compact-search-result")).to_have_count(shown)
            expect(field).to_be_focused()
            expect(field).to_have_attribute("aria-activedescendant", f"command-result-{previous}")
        expect(page.locator(".command-palette-more")).to_have_count(0)
        assert page.locator(".command-palette-pagination").count()==0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
        page.screenshot(path=str(OUTPUT / "command-search-chunked-mobile.png"))
        for width,height in ((667,300),(390,280)):
            page.set_viewport_size({"width":width,"height":height})
            field.press("Control+Home")
            field.press("Control+End")
            expect(field).to_have_attribute("aria-activedescendant",f"command-result-{total-1}")
            page.wait_for_function("""(last) => {
              const list=document.querySelector('.command-palette-list').getBoundingClientRect();
              const row=document.getElementById('command-result-'+last).getBoundingClientRect();
              const panel=document.querySelector('.command-palette-panel').getBoundingClientRect();
              const footer=document.querySelector('.command-palette-footer:last-child').getBoundingClientRect();
              return panel.top>=0&&panel.bottom<=innerHeight&&footer.bottom<=panel.bottom
                &&list.height>=row.height&&row.top>=list.top-1&&row.bottom<=list.bottom+1;
            }""", arg=total-1)
            page.screenshot(path=str(OUTPUT / f"command-search-short-{width}x{height}.png"))
        page.set_viewport_size({"width":320,"height":640})
        field.fill("bauhaus")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length<60")
        expect(field).to_have_attribute("aria-activedescendant", "command-result-0")
        assert page.locator('.command-palette-list').evaluate("(el)=>el.scrollTop") == 0
        print("同标签页目录刷新恢复及搜索分批展开通过",flush=True)
    finally:
        context.close()


def verify_startup_and_short_shell(browser, origin):
    """核心目录未返回时不请求健康快照；短窗口保持工作台内部滚动。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    held=[]
    requests=[]
    try:
        context.route("**/content/assets.index.json*",lambda route:held.append(route))
        page=context.new_page()
        page.on("request",lambda request:requests.append(request.url))
        page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
        page.locator(".project-skeleton").first.wait_for(state="attached")
        page.wait_for_function("""() => ['categories.json','projects.json'].every(name => performance.getEntriesByType('resource').some(entry=>entry.name.includes('/content/'+name)))""")
        assert held
        assert not any("/content/project-health.json" in url or "/content/preview-health.json" in url for url in requests)
        held.pop().continue_()
        page.locator("#preview-stage iframe").wait_for(state="attached")
        # wait_for_function uses the browser resource timing buffer, so no missed event race.
        page.wait_for_function("""() => ['preview-health.json'].every(name =>
          performance.getEntriesByType('resource').some(entry=>entry.name.includes('/content/'+name)))""")
        for width,height in ((1440,900),(1024,400),(667,300),(390,280)):
            page.set_viewport_size({"width":width,"height":height})
            page.wait_for_function("""() => {
              const shell=document.querySelector('.app-shell').getBoundingClientRect();
              const stage=document.querySelector('#preview-stage').getBoundingClientRect();
              return Math.abs(shell.height-innerHeight)<=1&&document.documentElement.scrollHeight<=innerHeight+1
                &&stage.height>0&&stage.bottom<=innerHeight+1;
            }""")
            page.screenshot(path=str(OUTPUT/f"workbench-shell-{width}x{height}.png"))
        print("核心目录优先与四种工作台视口边界通过",flush=True)
    finally:
        for route in held:
            try: route.abort()
            except Exception: pass
        context.close()


def verify_preview_timeout_ready(browser, origin):
    """真实浏览器阻塞首次 iframe 请求，确认超时、重试、初始化握手与节点不被普通操作重建。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    held=[]
    try:
        def defer_first(route):
            if "ui-vault-retry=" in route.request.url:
                route.continue_()
            else:
                held.append(route)
        context.route("**/demos/experiments/ui-foundation-kit/index.html*",defer_first)
        page=context.new_page()
        page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-frame="local"]')
        frame.wait_for(state="attached",timeout=30000)
        expect(frame).to_have_attribute("data-preview-status", "pending")
        progress = page.locator("#preview-stage .preview-progress")
        status = page.locator('#preview-stage .sr-only[role="status"]')
        expect(status).to_have_text("正在加载预览…")
        expect(page.locator(".preview-loading-label, .preview-recovery")).to_have_count(0)
        assert status.evaluate("""el => el.offsetWidth === 1 && el.offsetHeight === 1 &&
            getComputedStyle(el).clipPath === 'inset(50%)'""")
        assert progress.evaluate("""el => el.offsetHeight === 2 && el.offsetTop === 0 &&
            getComputedStyle(el).pointerEvents === 'none' && getComputedStyle(el,'::after').animationName === 'none'""")
        page.locator(".preview-recovery").wait_for(state="visible",timeout=20000)
        expect(progress).to_have_count(0)
        expect(status).to_be_empty()
        assert frame.get_attribute("data-preview-status")=="timeout"
        assert frame.get_attribute("data-preview-ready")=="unverified"
        # 伪造非当前 iframe 的消息不能被接受。
        page.evaluate("() => window.postMessage({channel:'ui-vault:preview-ready',version:1,action:'ready',assetId:'ui-foundation-kit',nonce:'0'.repeat(32)},'*')")
        assert frame.get_attribute("data-preview-ready")=="unverified"
        page.locator(".preview-recovery button").click()
        page.wait_for_function("() => document.querySelector('#preview-stage iframe')?.dataset.previewReady === 'verified'",timeout=30000)
        assert frame.get_attribute("data-preview-status")=="loaded"
        assert page.locator(".preview-recovery").count()==0
        page.evaluate("() => window.__readyFrame=document.querySelector('#preview-stage iframe')")
        page.locator("#preview-favorite").click()
        assert page.evaluate("() => window.__readyFrame===document.querySelector('#preview-stage iframe')")
        print("预览超时、真实重试、合作 Demo ready 与伪造消息拒绝通过",flush=True)
    finally:
        for route in held:
            try:
                route.abort()
            except Exception:
                pass
        context.close()


def verify_parameter_readiness(browser, origin):
    context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",locale="zh-CN",color_scheme="dark")
    held=[]
    try:
        context.route("**/demos/layouts/warm-workbench/index.html*",lambda route:held.append(route))
        page=context.new_page()
        page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
        page.locator("#preview-parameters").click()
        dock=page.locator("#parameter-dock")
        read=dock.get_by_role("button",name="读取当前参数",exact=True)
        dock.get_by_text("预览加载中 · 完成后可读取参数",exact=True).wait_for()
        assert read.is_disabled()
        assert dock.get_by_role("button",name="恢复默认",exact=True).is_disabled()
        assert held
        held.pop().continue_()
        page.wait_for_function("()=>document.querySelector('#preview-stage iframe')?.dataset.previewStatus==='loaded'")
        read.click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert page.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
        assert dock.locator(".parameter-main-actions").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        dock.get_by_role("button",name="表面渐变",exact=True).click()
        dock.get_by_role("button",name="快速启用渐变",exact=True).click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        page.screenshot(path=str(OUTPUT/"parameter-compact-dark-390.png"))
    finally:
        for route in held:
            try: route.abort()
            except Exception: pass
        context.close()


def verify_foundation_parameters(browser, origin):
    """实际 opaque sandbox：读取、应用、重置、不重建 iframe；独立 Demo 编辑和导出。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
        iframe=page.locator('#preview-stage iframe[data-preview-frame="local"]')
        iframe.wait_for(state="attached",timeout=30000)
        frame=page.frame_locator('#preview-stage iframe[data-preview-frame="local"]')
        frame.locator("#token-editor").wait_for(state="attached",timeout=30000)
        page.evaluate("() => { window.__parameterFrame=document.querySelector('#preview-stage iframe'); }")
        page.locator("#preview-info").click()
        page.locator("#tab-page-info").click()
        panel=page.locator(".demo-parameter-panel")
        panel.get_by_role("button",name="读取当前参数",exact=True).click()
        panel.get_by_label("基础圆角",exact=True).wait_for(state="visible")
        radius=panel.get_by_label("基础圆角",exact=True)
        initial=radius.input_value()
        radius.fill("")
        assert radius.get_attribute("aria-invalid")=="true"
        assert panel.get_by_role("button",name="应用参数",exact=True).is_disabled()
        radius.fill("33")
        assert panel.get_by_role("button",name="应用参数",exact=True).is_disabled()
        radius.fill("24")
        assert radius.get_attribute("aria-invalid") is None
        radius.focus()
        assert radius.evaluate("(el)=>el===document.activeElement")
        assert panel.get_by_role("button",name="应用参数",exact=True).is_enabled()
        panel.get_by_role("button",name="应用参数",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for(state="visible")
        assert frame.locator("html").evaluate("(el)=>el.style.getPropertyValue('--ui-radius-md')")=="24px"
        panel.get_by_role("button",name="恢复默认",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for(state="visible")
        assert panel.get_by_label("基础圆角",exact=True).input_value()==initial
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__parameterFrame")
        page.keyboard.press("Escape")
        frame.locator("#token-editor summary").click()
        frame.locator("#token-edit-radius").fill("20")
        assert frame.locator("html").evaluate("(el)=>el.style.getPropertyValue('--ui-radius-md')")=="20px"
        frame.locator("#token-editor-export").click()
        assert "--ui-radius-md: 20px;" in frame.locator("#token-editor-output").input_value()
        frame.locator("#token-editor-format").select_option("json")
        assert json.loads(frame.locator("#token-editor-output").input_value())["tokens"]["--ui-radius-md"]=="20px"
        frame.locator("#token-editor-reset").click()
        assert frame.locator("html").evaluate("(el)=>el.style.getPropertyValue('--ui-radius-md')")==""
    finally:
        context.close()
    print("Foundation 参数协议、真实 iframe、Token 编辑及导出通过。")


def verify_effect_parameters(browser, origin):
    """第二批参数接口真实交互；WebGPU 不可用时仅验证控制状态，不声称渲染通过。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        for asset,control,value,child,expected in [
            ("aurora-field","背景效果","mesh","#stage","mesh"),
            ("liquid-orb","流速（%）","150","#speed","1.5")
        ]:
            page.goto(origin+"?asset="+asset,wait_until="domcontentloaded")
            frame=page.frame_locator('#preview-stage iframe[data-preview-frame="local"]')
            frame.locator(child).wait_for(state="attached",timeout=30000)
            page.evaluate("() => { window.__effectFrame=document.querySelector('#preview-stage iframe'); }")
            page.locator("#preview-info").click()
            page.locator("#tab-page-info").click()
            panel=page.locator(".demo-parameter-panel")
            panel.get_by_role("button",name="读取当前参数",exact=True).click()
            field=panel.get_by_label(control,exact=True)
            field.wait_for(state="visible")
            if asset=="aurora-field":
                field.select_option(value)
                panel.get_by_label("颗粒纹理",exact=True).check()
            else:
                field.fill(value)
                panel.get_by_label("玻璃外壳",exact=True).uncheck()
            panel.get_by_role("button",name="应用参数",exact=True).click()
            panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for(state="visible")
            if asset=="aurora-field":
                assert frame.locator(child).get_attribute("data-fx")==expected
                assert frame.locator(child).evaluate("(el)=>el.classList.contains('g')")
            else:
                assert float(frame.locator(child).input_value())==float(expected)
            assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__effectFrame")
            panel.get_by_role("button",name="恢复默认",exact=True).click()
            panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for(state="visible")
            page.keyboard.press("Escape")
    finally:
        context.close()


def verify_warm_layout_parameters(browser, origin):
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
        frame=page.frame_locator('#preview-stage iframe[data-preview-frame="local"]')
        frame.locator(".stats").wait_for()
        page.evaluate("() => window.__layoutFrame=document.querySelector('#preview-stage iframe')")
        page.locator("#preview-info").click()
        page.locator("#tab-page-info").click()
        panel=page.locator(".demo-parameter-panel")
        panel.get_by_role("button",name="读取当前参数").click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        panel.get_by_role("spinbutton",name="卡片圆角").fill("24")
        panel.get_by_role("button",name="应用参数",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="24px"
        assert page.evaluate("() => window.__layoutFrame===document.querySelector('#preview-stage iframe')")
        panel.get_by_role("button",name="恢复默认",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="14px"
        panel.get_by_role("checkbox",name="启用表面渐变").check()
        panel.get_by_role("spinbutton",name="渐变角度").fill("90")
        panel.get_by_role("spinbutton",name="阴影不透明度",exact=True).fill("25")
        panel.get_by_role("checkbox",name="启用中间色标",exact=True).check()
        panel.get_by_role("spinbutton",name="中间色标位置",exact=True).fill("35")
        panel.get_by_role("checkbox",name="启用第二个中色标",exact=True).check()
        panel.get_by_role("spinbutton",name="第二个中色标位置",exact=True).fill("75")
        panel.get_by_role("spinbutton",name="第二层阴影不透明度",exact=True).fill("23")
        panel.get_by_role("spinbutton",name="第二层阴影横向偏移",exact=True).fill("-4")
        panel.get_by_role("button",name="表面渐变",exact=True).click()
        assert panel.get_by_role("heading",name="表面渐变",exact=True).evaluate("(el)=>el===document.activeElement")
        panel.get_by_role("button",name="移除 第二中色标",exact=True).click()
        assert panel.locator("[data-gradient-stop='gradientMid2Position']").count()==0
        panel.get_by_role("button",name="添加 第二中色标",exact=True).click()
        stop=panel.locator("[data-gradient-stop='gradientMidPosition']")
        stop.scroll_into_view_if_needed()
        stop.focus()
        page.keyboard.press("Home")
        assert panel.get_by_role("spinbutton",name="中间色标位置",exact=True).input_value()=="0"
        page.keyboard.press("End")
        assert panel.get_by_role("spinbutton",name="中间色标位置",exact=True).input_value()=="100"
        panel.get_by_role("spinbutton",name="中间色标位置",exact=True).fill("35")
        stop.focus()
        page.keyboard.press("ArrowRight")
        assert panel.get_by_role("spinbutton",name="中间色标位置",exact=True).input_value()=="36"
        box=stop.bounding_box()
        page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        page.mouse.down()
        page.mouse.move(box["x"]+box["width"]/2+20,box["y"]+box["height"]/2,steps=5)
        page.mouse.up()
        assert int(panel.get_by_role("spinbutton",name="中间色标位置",exact=True).input_value())>36
        panel.get_by_role("spinbutton",name="中间色标位置",exact=True).fill("35")
        panel.get_by_role("button",name="第二层阴影 · 启用",exact=True).click()
        assert panel.get_by_role("spinbutton",name="第二层阴影不透明度",exact=True).input_value()=="0"
        panel.get_by_role("button",name="第二层阴影 · 关闭",exact=True).click()
        assert panel.get_by_role("spinbutton",name="第二层阴影不透明度",exact=True).input_value()=="23"
        panel.get_by_role("button",name="线性",exact=True).click()
        assert panel.get_by_role("spinbutton",name="控制点 X1",exact=True).input_value()=="0"
        panel.get_by_role("button",name="柔和",exact=True).click()
        handle=panel.locator("[data-curve-handle='1']")
        handle.scroll_into_view_if_needed()
        point=handle.bounding_box()
        page.mouse.move(point["x"]+point["width"]/2,point["y"]+point["height"]/2)
        page.mouse.down()
        page.mouse.move(point["x"]+point["width"]/2+15,point["y"]+point["height"]/2+10,steps=5)
        page.mouse.up()
        assert int(panel.get_by_role("spinbutton",name="控制点 X1",exact=True).input_value())>20
        assert int(panel.get_by_role("spinbutton",name="控制点 Y1",exact=True).input_value())<80
        panel.get_by_role("spinbutton",name="悬停动效时长").fill("200")
        panel.get_by_role("spinbutton",name="悬停抬升距离").fill("3")
        panel.get_by_role("button",name="应用参数",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        card=frame.locator(".stat").first
        gradient=card.evaluate("(el)=>getComputedStyle(el).backgroundImage")
        assert "linear-gradient(90deg" in gradient and "35%" in gradient and "75%" in gradient,gradient
        shadow=card.evaluate("(el)=>getComputedStyle(el).boxShadow")
        assert shadow.count("rgba(")==2,shadow
        panel.get_by_role("button",name="交换阴影层顺序",exact=True).click()
        assert panel.get_by_role("spinbutton",name="第二层阴影横向偏移",exact=True).input_value()=="-4"
        panel.get_by_role("button",name="应用参数",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        reversed_shadow=card.evaluate("(el)=>getComputedStyle(el).boxShadow")
        assert reversed_shadow.startswith("rgba(73, 58, 50, 0.23)"),reversed_shadow
        panel.get_by_role("button",name="撤销",exact=True).click()
        panel.get_by_role("button",name="应用参数",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert card.evaluate("(el)=>getComputedStyle(el).boxShadow")==shadow

        assert card.evaluate("(el)=>getComputedStyle(el).transitionDuration")=="0s", "减少动画必须禁用悬停动画"
        assert page.evaluate("() => window.__layoutFrame===document.querySelector('#preview-stage iframe')")
        page.screenshot(path=str(OUTPUT/"advanced-parameter-dialog.png"))
        panel.get_by_role("button",name="恢复默认",exact=True).click()
        panel.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert card.evaluate("(el)=>getComputedStyle(el).backgroundImage")=="none"
        assert card.evaluate("(el)=>getComputedStyle(el).boxShadow")=="none"
        print("暖色布局参数应用、渐变阴影、减少动画、重置及 iframe 稳定性通过",flush=True)
    finally:
        context.close()


def verify_live_parameter_dock(browser, origin):
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        # Install the capture listener before application listeners, not after a
        # live request. The test drops real acknowledgments without changing the app.
        page.add_init_script("""(() => {
          if(window!==window.top)return;
          window.__parameterFaultHookInstalled=true;
          window.__heldParameterReplies=[];
          window.__holdParameterReplies=false;
          window.addEventListener('message',event=>{
            const frame=document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
            if(window.__holdParameterReplies&&frame&&event.source===frame.contentWindow&&event.origin==='null'&&event.data?.channel==='ui-vault:demo-parameters'&&event.data.action==='state'){
              window.__heldParameterReplies.push({data:event.data,origin:event.origin,source:event.source});
              event.stopImmediatePropagation();
            }
          },true);
        })();""")
        page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
        assert page.evaluate("()=>window.__parameterFaultHookInstalled===true"), "故障注入监听器必须已执行"
        frame=page.frame_locator('#preview-stage iframe[data-preview-frame="local"]')
        frame.locator(".stats").wait_for()
        page.evaluate("() => window.__liveFrame=document.querySelector('#preview-stage iframe')")
        page.locator("#preview-info").click()
        page.locator("#tab-page-info").click()
        page.get_by_role("button",name="在预览旁实时编辑").click()
        dock=page.locator("#parameter-dock")
        dock.wait_for(state="visible")
        assert page.locator("#preview-stage").is_visible()
        dock.get_by_role("button",name="读取当前参数").click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        radius=dock.get_by_role("spinbutton",name="卡片圆角")
        radius.fill("21")
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        radius.fill("24")
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="24px"
        radius.fill("999")
        expect(radius).to_have_attribute("aria-invalid","true")
        # The error state must override focus-visible, including after CSS transitions settle.
        page.wait_for_function("""() => {
          const e=document.querySelector('#parameter-dock input[aria-label="卡片圆角"]');
          const p=e.closest('.demo-parameter-panel'),style=getComputedStyle(e);
          const status=getComputedStyle(p.querySelector('.parameter-status'));
          const probe=document.createElement('span');probe.style.color='var(--parameter-error)';
          p.append(probe);const expected=getComputedStyle(probe).color;probe.remove();
          return e.matches('[aria-invalid=true]')&&style.outlineStyle==='solid'&&
            style.outlineColor===expected&&style.borderTopColor===expected&&status.color===expected;
        }""")
        page.screenshot(path=str(OUTPUT/"parameter-invalid-desktop.png"))
        expect(dock.get_by_role("button",name="应用参数")).to_be_disabled()
        radius.press("Escape")
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        expect(radius).to_have_value("24")
        expect(dock).to_be_visible()
        dock.get_by_role("textbox",name="预设名称").fill("圆角24")
        dock.get_by_role("button",name="保存预设").click()
        dock.get_by_role("button",name="撤销",exact=True).click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="14px"
        dock.get_by_role("button",name="重做",exact=True).click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="24px"
        dock.get_by_role("combobox",name="参数预设").select_option("圆角24")
        dock.get_by_role("button",name="应用预设",exact=True).click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="24px"
        assert page.evaluate("() => window.__liveFrame===document.querySelector('#preview-stage iframe')")
        dock.get_by_role("slider",name="卡片圆角滑块").focus()
        page.keyboard.press("Home")
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="0px"
        slider=dock.get_by_role("slider",name="卡片圆角滑块")
        slider.scroll_into_view_if_needed()
        page.evaluate("""() => {
          const probe={frames:[],inputs:[],acks:[],running:true,last:0};
          window.__parameterProbe=probe;
          const frame=document.querySelector('#preview-stage iframe[data-preview-frame="local"]');
          const slider=document.querySelector('#parameter-dock input[aria-label="卡片圆角滑块"]');
          slider.addEventListener('input',()=>probe.inputs.push({t:performance.now(),value:Number(slider.value)}));
          window.addEventListener('message',event=>{
            if(event.source===frame.contentWindow&&event.origin==='null'&&event.data?.channel==='ui-vault:demo-parameters'&&event.data.action==='state')
              probe.acks.push({t:performance.now(),value:event.data.values.radius});
          },true);
          function sample(t){if(!probe.running)return;if(probe.last)probe.frames.push(t-probe.last);probe.last=t;requestAnimationFrame(sample);}
          requestAnimationFrame(sample);
        }""")
        box=slider.bounding_box()
        x,y=box["x"],box["y"]+box["height"]/2
        page.mouse.move(x+4,y)
        page.mouse.down()
        for step in range(1,25):
            page.mouse.move(x+4+(box["width"]-8)*step/24,y)
            page.wait_for_timeout(12)
        page.mouse.up()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        final_value=slider.input_value()
        assert int(final_value)>0
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")==final_value+"px"
        report=page.evaluate("""() => {
          const p=window.__parameterProbe;p.running=false;
          const frames=p.frames.slice().sort((a,b)=>a-b),last=p.inputs.at(-1),ack=p.acks.filter(x=>x.value===last?.value&&x.t>=last.t).at(-1);
          return {inputs:p.inputs.length,acknowledgments:p.acks.length,frames:frames.length,frameP50Ms:frames[Math.floor(frames.length*.5)]??null,frameP95Ms:frames[Math.floor(frames.length*.95)]??null,finalInputToAckMs:ack?ack.t-last.t:null,finalValue:last?.value??null};
        }""")
        assert report["inputs"]>=5 and report["frames"]>=5 and report["acknowledgments"]>=1,report
        assert report["finalInputToAckMs"] is not None and report["finalInputToAckMs"]<1500,report
        (OUTPUT/"parameter-drag-performance.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
        print("PARAMETER_DRAG_PERFORMANCE="+json.dumps(report),flush=True)
        dock.get_by_role("button",name="撤销",exact=True).click()
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="0px"
        page.evaluate("()=>{window.__heldParameterReplies=[];window.__holdParameterReplies=true}")
        number=dock.get_by_role("spinbutton",name="卡片圆角")
        number.fill("18")
        try:
            page.wait_for_function("()=>window.__heldParameterReplies.length===1",timeout=2000)
        except Exception:
            print("PARAMETER_FAULT_INJECTION="+json.dumps({"installed":page.evaluate("()=>window.__parameterFaultHookInstalled===true"),"held":page.evaluate("()=>window.__heldParameterReplies.length"),"status":dock.locator(".parameter-status").inner_text()},ensure_ascii=False),flush=True)
            raise
        assert number.is_enabled()
        assert dock.locator(".demo-parameter-panel").get_attribute("aria-busy")=="true", "被拦截的响应不得提前完成请求"
        number.fill("22")
        try:
            dock.get_by_text("编辑值已保留",exact=False).wait_for(timeout=6000)
        except Exception:
            print("PARAMETER_TIMEOUT_DIAGNOSTIC="+json.dumps({
                "status":dock.locator(".parameter-status").inner_text(),
                "value":number.input_value(),
                "busy":dock.locator(".demo-parameter-panel").get_attribute("aria-busy"),
                "held":page.evaluate("()=>window.__heldParameterReplies.length"),
                "autoApply":dock.get_by_role("checkbox",name="实时应用").is_checked()
            },ensure_ascii=False),flush=True)
            raise
        assert dock.locator(".demo-parameter-panel").get_attribute("aria-busy")=="false"
        assert number.input_value()=="22"
        assert not dock.get_by_role("checkbox",name="实时应用").is_checked()
        page.evaluate("()=>{window.__holdParameterReplies=false}")
        dock.get_by_role("button",name="应用参数",exact=True).click()
        page.evaluate("()=>{for(const event of window.__heldParameterReplies)window.dispatchEvent(new MessageEvent('message',{data:event.data,origin:event.origin,source:event.source}));}")
        dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
        assert number.input_value()=="22"
        assert frame.locator(".stat").first.evaluate("(el)=>getComputedStyle(el).borderRadius")=="22px"
        assert page.evaluate("()=>window.__liveFrame===document.querySelector('#preview-stage iframe')")
        print("参数响应丢失、最新值保留、自动应用暂停、旧请求重放与手动恢复通过",flush=True)
        page.screenshot(path=str(OUTPUT/"parameter-dock-desktop.png"))
        dock.get_by_role("button",name="关闭实时参数").click()
        dock.wait_for(state="hidden")
        print("实时编辑、预设保存/恢复、撤销、iframe 稳定性通过",flush=True)
    finally:
        context.close()


def verify_expanded_workbench_screenshots(browser, origin):
    for width,height in ((1440,900),(390,844)):
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator("#preview-parameters").wait_for()
            page.locator("#preview-parameters").click()
            dock=page.locator("#parameter-dock")
            dock.get_by_role("button",name="读取当前参数").click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert page.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
            assert page.locator("#preview-stage").bounding_box()["height"]>0
            assert dock.locator(".demo-parameter-fields").bounding_box()["y"] < dock.locator(".parameter-presets").bounding_box()["y"]
            page.screenshot(path=str(OUTPUT/f"expanded-parameters-{width}.png"))
            resize=dock.get_by_role("separator",name="调整参数面板高度")
            before=dock.bounding_box()["height"]
            resize.focus()
            resize.press("End")
            page.wait_for_function("before=>document.querySelector('#parameter-dock').getBoundingClientRect().height>before+30",arg=before)
            assert page.locator("#preview-stage").bounding_box()["height"]>0
            page.screenshot(path=str(OUTPUT/f"parameter-resized-{width}.png"))
            resize.press("Enter")
            page.wait_for_function("before=>Math.abs(document.querySelector('#parameter-dock').getBoundingClientRect().height-before)<2",arg=before)
            dock.get_by_role("button",name="表面渐变",exact=True).click()
            assert dock.get_by_role("heading",name="表面渐变",exact=True).evaluate("(el)=>el===document.activeElement")
            dock.locator('.parameter-section-nav button[data-selected="true"]').filter(has_text="表面渐变").wait_for()
            page.screenshot(path=str(OUTPUT/f"parameter-gradient-group-{width}.png"))
            nav=dock.locator(".parameter-section-nav")
            header=dock.locator(".parameter-dock-header")
            assert nav.bounding_box()["y"]>=header.bounding_box()["y"]+header.bounding_box()["height"]-2
            assert nav.bounding_box()["y"]+nav.bounding_box()["height"]<=height
            dock.get_by_role("button",name="阴影",exact=True).click()
            assert dock.get_by_role("heading",name="阴影",exact=True).evaluate("(el)=>el===document.activeElement")
            dock.locator('.parameter-section-nav button[data-selected="true"]').filter(has_text="阴影").wait_for()
            page.screenshot(path=str(OUTPUT/f"parameter-shadow-group-{width}.png"))
            toolbar=dock.locator(".parameter-fixed-controls")
            assert toolbar.bounding_box()["y"]>=header.bounding_box()["y"]+header.bounding_box()["height"]-2
            assert dock.get_by_role("heading",name="阴影",exact=True).bounding_box()["y"]>=toolbar.bounding_box()["y"]+toolbar.bounding_box()["height"]-2
            dock.get_by_role("button",name="布局基础",exact=True).click()
            dock.get_by_role("button",name="双层柔光",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            dock.get_by_role("button",name="表面渐变",exact=True).click()
            dock.get_by_role("button",name="第一中色标 48%",exact=True).click()
            dock.get_by_label("当前色标颜色",exact=True).fill("#aabbcc")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_label("中间色标颜色",exact=True).input_value()=="#aabbcc"
            hex_input=dock.get_by_label("当前色标 HEX",exact=True)
            hex_input.fill("#123456")
            hex_input.press("Enter")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_label("中间色标颜色",exact=True).input_value()=="#123456"
            hex_input.fill("#bad")
            hex_input.press("Escape")
            assert hex_input.input_value().lower()=="#123456"
            position=dock.get_by_label("当前色标位置",exact=True)
            position.fill("")
            expect(position).to_have_attribute("aria-invalid","true")
            expect(dock.get_by_role("spinbutton",name="中间色标位置",exact=True)).to_have_value("")
            position.fill("61")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.locator('[data-gradient-stop="gradientMidPosition"]').get_attribute("aria-valuenow")=="61"
            dock.get_by_role("button",name="渐变方向 90 度",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_role("spinbutton",name="渐变角度",exact=True).input_value()=="90"
            page.screenshot(path=str(OUTPUT/f"parameter-angle-{width}.png"))

            page.screenshot(path=str(OUTPUT/f"parameter-selected-stop-{width}.png"))
            dock.get_by_role("button",name="阴影",exact=True).click()
            dock.get_by_role("button",name="编辑第二层阴影",exact=True).click()
            dock.get_by_label("选中阴影层模糊",exact=True).fill("27")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_role("spinbutton",name="第二层阴影模糊",exact=True).input_value()=="27"
            page.screenshot(path=str(OUTPUT/f"parameter-shadow-layer-{width}.png"))
            blur=dock.get_by_label("选中阴影层模糊",exact=True)
            blur.fill("29")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            blur.fill("31")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            dock.get_by_role("button",name="撤销",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert blur.input_value()!="29", "连续输入不应逐次撤销"
            dock.get_by_role("button",name="重做",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert blur.input_value()=="31"
            offset=dock.get_by_label("选中阴影层横向偏移",exact=True)
            mirror=dock.get_by_role("spinbutton",name="第二层阴影横向偏移",exact=True)
            offset.fill("")
            expect(offset).to_have_value("")
            expect(mirror).to_have_attribute("aria-invalid","true")
            offset.press_sequentially("-12")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            expect(mirror).to_have_value("-12")
            offset.fill("-99")
            expect(offset).to_have_attribute("aria-invalid","true")
            offset.fill("-12")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            offset.fill("")
            offset.press("Escape")
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            expect(offset).to_have_value("-12")
            expect(dock).to_be_visible()

            dock.get_by_role("button",name="复位阴影",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_role("spinbutton",name="阴影不透明度",exact=True).input_value()=="0"
            assert dock.get_by_role("checkbox",name="启用表面渐变",exact=True).is_checked()
            dock.get_by_role("button",name="撤销",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_role("spinbutton",name="阴影不透明度",exact=True).input_value()=="10"
            dock.get_by_role("button",name="表面渐变",exact=True).click()
            dock.get_by_role("button",name="关闭渐变",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            dock.get_by_role("button",name="快速启用渐变",exact=True).click()
            dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
            assert dock.get_by_role("checkbox",name="启用表面渐变",exact=True).is_checked()



            dock.evaluate("el=>el.scrollTop=el.scrollHeight")
            dock.locator('.parameter-section-nav button[aria-current="location"]').filter(has_text="预设与文件").wait_for()
            dock.evaluate("el=>el.scrollTop=0")
            dock.locator('.parameter-section-nav button[aria-current="location"]').filter(has_text="布局基础").wait_for()
            if width<761:
                # Compact mode must depend on actual dock capacity, including user resizing.
                for short_width,short_height in ((667,300),(390,400),(390,280)):
                    page.set_viewport_size({"width":short_width,"height":short_height})
                    expect(dock).to_have_attribute("data-compact-controls","true")
                    assert toolbar.evaluate("(el)=>getComputedStyle(el).position")=="static"
                    dock.evaluate("el=>el.scrollTop=0")
                    dock.get_by_role("button",name="阴影",exact=True).click()
                    expect(dock.get_by_role("heading",name="阴影",exact=True)).to_be_focused()
                    page.wait_for_function("""() => {
                      const d=document.querySelector('#parameter-dock'),h=d.querySelector('.parameter-dock-header');
                      const r=document.activeElement.getBoundingClientRect();
                      return r.top>=h.getBoundingClientRect().bottom-1&&r.bottom<=d.getBoundingClientRect().bottom+1;
                    }""")
                    radius=dock.get_by_role("spinbutton",name="卡片圆角",exact=True)
                    radius.focus()
                    radius.scroll_into_view_if_needed()
                    page.wait_for_function("""() => {
                      const d=document.querySelector('#parameter-dock'),h=d.querySelector('.parameter-dock-header');
                      const r=document.activeElement.getBoundingClientRect();
                      return r.top>=h.getBoundingClientRect().bottom-1&&r.bottom<=d.getBoundingClientRect().bottom+1;
                    }""")
                    radius.fill("24")
                    dock.get_by_text("已连接 · 参数已同步",exact=True).wait_for()
                    assert page.locator("#preview-stage").bounding_box()["height"]>0
                    page.screenshot(path=str(OUTPUT/f"parameter-short-{short_width}x{short_height}.png"))
                page.set_viewport_size({"width":width,"height":height})
                expect(dock).not_to_have_attribute("data-compact-controls","true")
                assert toolbar.evaluate("(el)=>getComputedStyle(el).position")=="sticky"
            dock.get_by_role("button",name="关闭实时参数").click()
            if width<761: page.locator("#menu-toggle").click()
            page.locator(".directory-filter-toggle").click()
            page.locator("#directory-facets").wait_for()
            page.screenshot(path=str(OUTPUT/f"expanded-facets-{width}.png"))
            if width<761: page.locator("#sidebar-dismiss").click()
            page.locator("#preview-search").click()
            page.locator("#compact-search-input").fill("设计")
            page.get_by_role("button",name="显示更多").wait_for()
            page.screenshot(path=str(OUTPUT/f"expanded-search-{width}.png"))
            page.keyboard.press("Escape")
            page.keyboard.press("Escape")
            page.locator("#preview-info").click()
            page.locator("#tab-source").click()
            page.locator("#source-copy").wait_for(state="visible")
            page.screenshot(path=str(OUTPUT/f"expanded-source-{width}.png"))
            if width==1440:
                page.goto(origin+"?asset=notion-design-demo",wait_until="domcontentloaded")
                page.locator("#preview-info").click()
                page.locator("#tab-source").click()
                page.locator(".source-file-browser summary").click()
                page.locator(".source-file-browser").get_by_role("button",name="styles.css",exact=False).click()
                page.wait_for_function("()=>document.querySelector('#source-status')?.textContent.startsWith('CSS ·')")
                assert page.locator(".source-current-path").inner_text().endswith("/styles.css")
                page.get_by_role("checkbox",name="自动换行").check()
                assert page.locator(".source-view").evaluate("(el)=>getComputedStyle(el).whiteSpace")=="pre-wrap"
                assert page.locator("#source-copy").is_enabled()
                tree_box=page.locator(".source-file-browser").bounding_box()
                code_box=page.locator(".source-view").bounding_box()
                assert code_box["width"]>tree_box["width"] and code_box["height"]>=88
                assert code_box["x"]>=tree_box["x"]+tree_box["width"]-1, "目录与源码应并排"
                assert abs(code_box["y"]-tree_box["y"])<=2
                page.screenshot(path=str(OUTPUT/"source-file-browser-desktop.png"))
                raw=page.locator("#source-code").text_content()
                page.get_by_role("checkbox",name="语法高亮").check()
                page.locator("#source-code[data-highlight-state=ready] span[class^=syntax-]").first.wait_for()
                assert page.locator("#source-code").text_content()==raw
                assert page.locator("#source-copy").is_enabled()
                page.screenshot(path=str(OUTPUT/"source-highlight-desktop.png"))
                page.get_by_role("checkbox",name="语法高亮").uncheck()
                assert page.locator("#source-code span").count()==0
        finally:
            context.close()


def verify_related_navigation(browser, origin):
    """预览、源码占满可用高度，家族导航只在项目说明中出现。"""
    for width, height, theme in ((1440, 900, "light"), (1280, 800, "light"), (768, 900, "dark"),
                                 (390, 844, "dark"), (320, 640, "light")):
        context = browser.new_context(viewport={"width": width, "height": height}, color_scheme=theme,
                                      reduced_motion="reduce", locale="zh-CN", has_touch=width <= 768)
        try:
            page = context.new_page()
            errors = track_page_errors(page)
            page.goto(origin + "?asset=accordion-lab", wait_until="domcontentloaded")
            mode = page.frame_locator("#preview-stage iframe").locator("#mode-multi")
            mode.click()
            expect(mode).to_have_attribute("aria-pressed", "true")
            page.evaluate("window.initialFrame=document.querySelector('#preview-stage iframe')")
            if width <= 760:
                page.locator("#menu-toggle").click()
            category = page.locator('#category-nav [data-category="cards"]')
            expect(category).to_be_visible()
            page.wait_for_function("""() => {
                const counts = [...document.querySelectorAll('#category-nav .filter-count')];
                const touch = matchMedia('(any-pointer: coarse)').matches || innerWidth <= 760;
                return counts.length && counts.every(el => getComputedStyle(el).fontVariantNumeric === 'tabular-nums' &&
                    el.scrollWidth <= el.clientWidth + 1 && (!touch || el.parentElement.getBoundingClientRect().height >= 44)) &&
                    counts.reduce((sum, el) => sum + Number(el.textContent), 0) === Number(document.querySelector('#total-count').textContent);
            }""")
            if width <= 768:
                for selector in (".workbench-shortcut", "#sort + button", ".directory-filter-toggle",
                                 ".directory-similar :is(button, select)", ".topbar :is(button, a)"):
                    controls = page.locator(selector + ":visible")
                    assert controls.count() > 0, (width, selector)
                    assert controls.evaluate_all("""els => els.every(el => {
                        const r=el.getBoundingClientRect();
                        return r.width >= 44 && r.height >= 44;
                    })"""), (width, selector)
            category.press("Enter")
            expect(category).to_have_attribute("aria-pressed", "true")
            if width <= 760:
                expect(page.locator("#menu-toggle")).to_have_attribute("aria-expanded", "true")
                expect(category).to_be_focused()
                page.locator("#sidebar-dismiss").click()
                expect(page.locator("#menu-toggle")).to_be_focused()
            related = page.locator("#main .related-components")
            expect(related).to_have_count(0)
            page.locator("#code-tab").click()
            expect(page.locator("#preview-source")).to_be_visible()
            expect(related).to_have_count(0)
            page.wait_for_function("""() => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                const source = rect('#preview-source');
                return Math.abs(source.bottom-rect('#main').bottom) < 1 &&
                    Math.abs(source.top-rect('.topbar').bottom) < 1;
            }""")
            page.locator("#preview-tab").click()
            expect(related).to_have_count(0)
            # 分别测量主栏的外边距和舞台内部的空隙。等 ResizeObserver 应用真实尺寸。
            page.wait_for_function("""() => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                const m=rect('#main'), bar=rect('.topbar'), s=rect('#preview-stage'), f=rect('#preview-stage iframe');
                const margins=[s.left-m.left,s.top-bar.bottom,m.right-s.right,m.bottom-s.bottom];
                return f.height > 0 && f.width > 0 && (innerWidth !== 1280 || f.width >= 768) &&
                    margins.every(v => v >= 0 && v <= (innerWidth <= 760 ? 0 : 8)) &&
                    ['top','right','bottom','left'].every(side => Math.abs(f[side]-s[side]) < 1) &&
                    document.documentElement.scrollWidth <= innerWidth && bar.right <= innerWidth;
            }""")
            assert page.evaluate("window.initialFrame===document.querySelector('#preview-stage iframe')")
            expect(mode).to_have_attribute("aria-pressed", "true")
            info = page.locator("#preview-info")
            info.press("Enter")
            implementation = page.locator("#dialog-overview .related-implementations button")
            expect(implementation).to_have_count(1)
            implementation.press("Enter")
            expect(page.locator("#project-dialog")).not_to_be_visible()
            page.wait_for_function("""() => {
                const params = new URL(location.href).searchParams;
                return params.get('asset') === 'bouncy-accordion' && params.get('category') === 'cards';
            }""")
            expect(related).to_have_count(0)
            # 手机选择项目后焦点跟随标题，桌面弹窗关闭后回到原入口。
            expect(page.locator("#preview-title") if width <= 760 else info).to_be_focused()
            target = page.frame_locator("#preview-stage iframe").locator("#head-1")
            target.click()
            expect(target).to_have_attribute("aria-expanded", "true")
            page.go_back()
            page.wait_for_function("() => new URL(location.href).searchParams.get('asset') === 'accordion-lab'")
            expect(mode).to_be_visible()
            assert not errors, errors
        finally:
            context.close()


def verify_preview_source_tabs(browser, origin):
    """截图不能证明切换后子页面仍保留交互状态，也不能核对剪贴板实际内容。"""
    for width, height, theme in ((1440, 900, "light"), (768, 900, "dark"), (390, 844, "dark"), (320, 640, "light")):
        context = browser.new_context(viewport={"width": width, "height": height}, color_scheme=theme,
                                      reduced_motion="reduce", locale="zh-CN", permissions=["clipboard-read", "clipboard-write"])
        try:
            context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
            page = context.new_page()
            errors = track_page_errors(page)
            page.goto(origin + "?asset=accordion-lab", wait_until="domcontentloaded")
            mode = page.frame_locator("#preview-stage iframe").locator("#mode-multi")
            mode.click()
            expect(mode).to_have_attribute("aria-pressed", "true")
            page.evaluate("window.originalFrame=document.querySelector('#preview-stage iframe')")
            preview = page.get_by_role("tab", name="预览", exact=True)
            source = page.get_by_role("tab", name="源码", exact=True)
            preview.press("End")
            expect(source).to_be_focused()
            expect(source).to_have_attribute("aria-selected", "true")
            expect(page.locator("#preview-stage")).to_be_hidden()
            panel = page.locator("#preview-source")
            copy = panel.get_by_role("button", name="复制源码")
            expect(copy).to_be_enabled()
            assert source.evaluate("el=>getComputedStyle(el).outlineStyle!='none'")
            assert panel.evaluate("el=>parseFloat(getComputedStyle(el).animationDuration)<0.001")
            copy.click()
            expect(page.locator("#toast")).to_have_text("已复制 index.html")
            assert page.evaluate("()=>navigator.clipboard.readText()") == (ROOT / "demos/curated/accordion-lab/index.html").read_text("utf-8")
            page.locator("#preview-favorite").click()
            source.press("Home")
            expect(preview).to_be_focused()
            expect(mode).to_be_visible()
            expect(mode).to_have_attribute("aria-pressed", "true")
            assert page.evaluate("window.originalFrame===document.querySelector('#preview-stage iframe')")
            page.frame_locator("#preview-stage iframe").locator("#mode-single").click()
            expect(mode).to_have_attribute("aria-pressed", "false")

            page.goto(origin + "?asset=workbench-components", wait_until="domcontentloaded")
            source.click()
            panel.locator("summary").click()
            panel.get_by_role("button", name=re.compile("SearchField[.]jsx")).click()
            expect(panel.locator("code")).to_contain_text("export function SearchField")
            page.wait_for_function("""() => {
                const bar=document.querySelector('.topbar'), panel=document.querySelector('#preview-source');
                const code=panel.querySelector('pre'), tabs=bar.querySelector('.preview-tabs');
                const r=tabs.getBoundingClientRect(), title=bar.querySelector('h1').getBoundingClientRect();
                return code.clientHeight>=80 && panel.scrollWidth<=panel.clientWidth+1 &&
                  bar.scrollWidth<=bar.clientWidth+1 && title.width>0 && title.right<=r.left &&
                  [...tabs.children].every(b=>b.clientHeight>=(innerWidth<=480?44:32));
            }""")
            page.locator("#preview-info").click()
            page.locator("#tab-source").click()
            expect(page.locator("#dialog-source .source-tree-current")).to_have_text("index.html")
            page.keyboard.press("Escape")
            expect(panel.locator(".source-tree-current")).to_have_text("SearchField.jsx")
            assert not errors, errors
        finally:
            context.close()


def verify_compact_source_reader(browser, origin):
    """窄屏/短屏优先阅读源码，完整交付工具仍可展开，外框稳定。"""
    for width,height,theme in ((320,640,"dark"),(667,300,"light"),(390,280,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
            trigger=page.locator("#preview-info")
            trigger.click()
            dialog=page.locator(".project-dialog")
            expect(dialog).to_be_visible()
            before=dialog.bounding_box()["height"]
            page.locator("#tab-source").click()
            code=page.locator(".source-view")
            expect(code).to_be_visible()
            page.wait_for_function("""() => {
              const p=document.querySelector('.dialog-source-pane'),s=document.querySelector('.source-view');
              const r=s.getBoundingClientRect(),b=p.getBoundingClientRect();
              return s.clientHeight>=80&&s.clientHeight<=innerHeight&&
                Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>=80;
            }""")
            assert abs(dialog.bounding_box()["height"]-before)<=2
            page.screenshot(path=str(OUTPUT/f"source-compact-{width}x{height}-{theme}.png"))
            page.get_by_role("button",name="交付与阅读工具").click()
            expect(page.locator("#source-copy")).to_be_visible()
            expect(page.locator("#source-reuse-manifest,#source-foundation-project")).to_have_count(0)
            page.get_by_role("button",name="收起交付工具").click()
            expect(page.locator("#source-reuse-manifest")).to_have_count(0)
            code.focus()
            expect(code).to_be_focused()
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            expect(trigger).to_be_focused()
        finally:
            context.close()


def verify_notion_storage_fallback(browser, origin):
    """受限 iframe 不读取受禁止的存储，独立页仍能保存真实内容。"""
    for width,height,embed in ((1440,900,True),(390,844,True),(1440,900,False)):
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+("?asset=notion-design-demo" if embed else "demos/experiments/notion-design-demo/index.html"),wait_until="domcontentloaded")
            target=page.frame_locator("#preview-stage iframe") if embed else page
            note=target.locator('[data-page="notes"]')
            note.click()
            field=target.locator("#note-input")
            field.fill("存储兼容验收")
            expect(target.locator("#note-status")).to_contain_text("仅保留会话" if embed else "已保存到浏览器")
            target.locator('[data-page="home"]').click()
            note.click()
            expect(field).to_have_value("存储兼容验收")
            if not embed:
                page.reload()
                note.click()
                expect(field).to_have_value("存储兼容验收")
                field.fill("")
                page.reload()
                note.click()
                expect(field).to_have_value("")
            page.screenshot(path=str(OUTPUT/f"notion-storage-{width}-{'sandbox' if embed else 'standalone'}.png"))
            target.locator('a[href="patterns.html"]').first.evaluate("e=>e.click()")
            switch=target.locator('[data-preference="sounds"]')
            switch.click()
            expect(switch).to_have_attribute("aria-checked","true")
            expect(target.locator("#toast")).to_contain_text("仅当前会话" if embed else "偏好已保存")
            task=target.locator('[data-task-index]').first
            task.uncheck()
            expect(task).not_to_be_checked()
            assert not errors,errors
        finally:
            context.close()


def verify_material_import_order(browser, origin):
    """受控文件读取顺序：旧文件不覆盖新选择、编辑或主动读取。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",accept_downloads=True)
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.add_init_script("""(()=>{const original=File.prototype.text;window.testReads={};
                File.prototype.text=function(){if(!this.name.startsWith('hold-'))return original.call(this);
                return new Promise((resolve,reject)=>{window.testReads[this.name]=()=>original.call(this).then(resolve,reject)})}})()""")
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator("#preview-parameters").click()
            dock=page.locator("#parameter-dock")
            frame=page.frame_locator("#preview-stage iframe")
            def button(name):return dock.get_by_role("button",name=name,exact=True)
            def sync():expect(dock.get_by_text("已连接 · 参数已同步",exact=True)).to_be_visible()
            def surface():return frame.locator("html").evaluate("e=>getComputedStyle(e).getPropertyValue('--warm-surface').trim()")
            button("读取当前参数").click()
            sync()
            button("双层柔光").click()
            sync()
            with page.expect_download() as info:button("导出材质 JSON").click()
            base=json.loads(info.value.path().read_text("utf-8"))
            upload=dock.get_by_label("导入材质 JSON",exact=True)
            def queue(name,color):
                doc={**base,"values":{**base["values"],"surface":color}}
                upload.set_input_files({"name":name,"mimeType":"application/json","buffer":json.dumps(doc).encode()})
                page.wait_for_function("n=>typeof window.testReads[n]==='function'",arg=name)
            def release(name):
                page.evaluate("n=>{const done=window.testReads[n]();delete window.testReads[n];return done}",name)
                page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            initial=surface()
            queue("hold-old.json","#112233")
            queue("hold-new.json","#445566")
            release("hold-old.json")
            assert surface()==initial
            expect(dock.get_by_text("材质已导入 · 布局与动效保留 · 尚未应用",exact=True)).to_be_hidden()
            release("hold-new.json")
            expect(dock.get_by_text("材质已导入 · 布局与动效保留 · 尚未应用",exact=True)).to_be_visible()
            assert surface()==initial
            button("应用参数").click()
            sync()
            assert surface()=="#445566"
            queue("hold-edit.json","#aa9988")
            radius=dock.get_by_role("spinbutton",name="卡片圆角",exact=True)
            radius.fill("29")
            sync()
            release("hold-edit.json")
            expect(dock.get_by_text("读取期间参数已变化，请重新导入",exact=True)).to_be_visible()
            assert surface()=="#445566"
            expect(radius).to_have_value("29")
            queue("hold-read.json","#abcdef")
            button("读取当前参数").click()
            sync()
            release("hold-read.json")
            button("应用参数").click()
            sync()
            assert surface()=="#445566"
            assert not errors,errors
        finally:
            context.close()


def verify_material_tokens_and_registry_link(browser, origin):
    """解析后的材质 Token 与真实渲染一致，通用 Registry 和原始源码之间可往返。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",accept_downloads=True)
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator("#preview-parameters").click()
            dock=page.locator("#parameter-dock")
            frame=page.frame_locator("#preview-stage iframe")
            def button(name):return dock.get_by_role("button",name=name,exact=True)
            def sync():expect(dock.get_by_text("已连接 · 参数已同步",exact=True)).to_be_visible()
            def download(name):
                with page.expect_download() as info:button(name).click()
                return info.value.path().read_text("utf-8")
            button("读取当前参数").click()
            sync()
            for preset in ("双层柔光","平面纯色"):
                button(preset).click()
                sync()
                expected=frame.locator("html").evaluate("e=>['--warm-surface','--warm-card-gradient','--warm-card-shadow'].map(k=>getComputedStyle(e).getPropertyValue(k).trim())")
                css=download("Token CSS")
                doc=json.loads(download("Token JSON"))
                assert doc["format"]=="ui-vault-material-tokens" and doc["version"]==1
                assert [doc["tokens"][k]["value"] for k in ("surface","gradient","shadow")]==expected
                independent=context.new_page()
                try:
                    independent.set_content('<style>'+css+'</style><section class="ui-vault-material-tokens"><div class="ui-vault-material" style="border-radius:29px;padding:15px">sample</div></section><div id="outside">outside</div>')
                    actual=independent.locator(".ui-vault-material").evaluate("e=>{const s=getComputedStyle(e);return [s.backgroundImage,s.boxShadow,s.borderRadius,s.paddingTop]}")
                    assert actual[2:]==["29px","15px"]
                    assert (actual[0]=="none")== (preset=="平面纯色")
                    assert (actual[1]=="none")== (preset=="平面纯色")
                    assert not independent.locator("#outside").evaluate("e=>getComputedStyle(e).getPropertyValue('--uv-material-surface').trim()")
                finally:
                    independent.close()
            page.goto(origin+"?asset=workbench-components",wait_until="domcontentloaded")
            page.locator("#preview-info").click()
            page.locator("#tab-source").click()
            page.locator(".source-file-browser summary").click()
            page.locator(".source-file-browser").get_by_role("button",name="SearchField.jsx",exact=False).click()
            expect(page.locator("#source-code")).to_contain_text("export function SearchField")
            source=page.locator("#source-code").text_content()
            assert page.locator("#source-code").text_content()==source
            page.keyboard.press("Escape")
            page.goto(origin+"?asset=interaction-examples",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            frame.get_by_label("组件",exact=True).select_option("foundation-react-gradient-editor")
            expect(frame.get_by_role("slider",name="第一中色标",exact=True)).to_be_visible()
            assert not errors,errors
        finally:
            context.close()


def verify_material_library(browser, origin):
    """独立 CSS 真正可用，材质预设跨刷新恢复且不覆盖布局/动效。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",accept_downloads=True)
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            dock=page.locator("#parameter-dock")
            frame=page.frame_locator("#preview-stage iframe")
            def button(name):return dock.get_by_role("button",name=name,exact=True)
            def field(name):return dock.get_by_role("spinbutton",name=name,exact=True)
            def sync():expect(dock.get_by_text("已连接 · 参数已同步",exact=True)).to_be_visible()
            def open_dock():
                page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
                page.locator("#preview-parameters").click()
                button("读取当前参数").click()
                sync()
                dock.locator(".material-custom-presets summary").click()
            def current_css():
                return frame.locator("html").evaluate("e=>['--warm-surface','--warm-card-gradient','--warm-card-shadow'].map(k=>getComputedStyle(e).getPropertyValue(k).trim())")
            open_dock()
            button("双层柔光").click()
            sync()
            expected=current_css()
            with page.expect_download() as info:
                button("导出材质 CSS").click()
            css=info.value.path().read_text("utf-8")
            assert ".ui-vault-material" in css and all(value in css for value in expected)
            assert not any(key in css for key in ("border-radius","padding:","transition:","--warm-"))
            independent=context.new_page()
            try:
                independent.set_content('<style>'+css+'</style><div class="ui-vault-material" style="border-radius:29px;padding:15px">sample</div>')
                assert independent.locator(".ui-vault-material").evaluate("e=>getComputedStyle(e).backgroundImage.includes('linear-gradient')&&getComputedStyle(e).boxShadow!=='none'&&getComputedStyle(e).borderRadius==='29px'")
            finally:
                independent.close()
            name=dock.get_by_label("材质预设名称",exact=True)
            name.fill("验收柔光")
            button("保存当前材质").click()
            expect(dock.get_by_text("材质预设已保存",exact=True)).to_be_visible()
            name.fill("验收柔光")
            button("保存当前材质").click()
            expect(dock.get_by_text("材质预设名称重复、无效或已达 8 项上限",exact=True)).to_be_visible()
            open_dock()
            choice=dock.get_by_label("自定义材质预设",exact=True)
            choice.select_option("验收柔光")
            field("卡片圆角").fill("29")
            sync()
            field("悬停动效时长").fill("200")
            sync()
            button("平面纯色").click()
            sync()
            button("应用材质预设").click()
            sync()
            expect(field("卡片圆角")).to_have_value("29")
            expect(field("悬停动效时长")).to_have_value("200")
            assert current_css()==expected
            dock.locator(".material-custom-presets").scroll_into_view_if_needed()
            page.screenshot(path=str(OUTPUT/f"material-library-{width}-{theme}.png"))
            button("删除材质预设").click()
            expect(dock.get_by_text("材质预设已删除",exact=True)).to_be_visible()
            expect(choice.locator("option")).to_have_count(1)
            assert not errors,errors
        finally:
            context.close()


def verify_material_snapshot_and_reuse(browser, origin):
    """仅恢复材质组，验证实际 CSS、非法文件保护及真实源码内容。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",accept_downloads=True)
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator("#preview-parameters").click()
            dock=page.locator("#parameter-dock")
            frame=page.frame_locator("#preview-stage iframe")
            def button(name):return dock.get_by_role("button",name=name,exact=True)
            def field(name):return dock.get_by_role("spinbutton",name=name,exact=True)
            def sync():expect(dock.get_by_text("已连接 · 参数已同步",exact=True)).to_be_visible()
            button("读取当前参数").click()
            sync()
            button("双层柔光").click()
            sync()
            expect(button("双层柔光")).to_have_attribute("aria-pressed","true")
            with page.expect_download() as info:
                button("导出材质 JSON").click()
            data=json.loads(info.value.path().read_text("utf-8"))
            assert data["format"]=="ui-vault-material" and data["values"]["gradient"]
            assert not {"radius","motionDuration"}.intersection(data["values"])
            field("卡片圆角").fill("29")
            sync()
            field("悬停动效时长").fill("200")
            sync()
            button("平面纯色").click()
            sync()
            expect(button("平面纯色")).to_have_attribute("aria-pressed","true")
            before=frame.locator("html").evaluate("e=>getComputedStyle(e).getPropertyValue('--warm-card-gradient').trim()")
            assert before=="none"
            upload=dock.get_by_label("导入材质 JSON",exact=True)
            invalid={**data,"values":{**data["values"],"radius":4}}
            upload.set_input_files({"name":"material.json","mimeType":"application/json","buffer":json.dumps(invalid).encode()})
            expect(dock.get_by_text("材质文件无效，当前参数未改变",exact=True)).to_be_visible()
            expect(field("卡片圆角")).to_have_value("29")
            upload.set_input_files({"name":"material.json","mimeType":"application/json","buffer":json.dumps(data).encode()})
            expect(dock.get_by_text("材质已导入 · 布局与动效保留 · 尚未应用",exact=True)).to_be_visible()
            expect(field("卡片圆角")).to_have_value("29")
            expect(field("悬停动效时长")).to_have_value("200")
            assert frame.locator("html").evaluate("e=>getComputedStyle(e).getPropertyValue('--warm-card-gradient').trim()")==before
            button("应用参数").click()
            sync()
            css=frame.locator("html").evaluate("e=>[getComputedStyle(e).getPropertyValue('--warm-card-gradient'),getComputedStyle(e).getPropertyValue('--warm-card-shadow')]")
            assert "linear-gradient" in css[0] and "rgba" in css[1]
            button("布局基础").click()
            page.screenshot(path=str(OUTPUT/f"material-snapshot-{width}-{theme}.png"))
            page.goto(origin+"?asset=workbench-components",wait_until="domcontentloaded")
            page.locator("#preview-info").click()
            page.locator("#tab-source").click()
            page.locator(".source-file-browser summary").click()
            page.locator(".source-file-browser").get_by_role("button",name="SearchField.jsx",exact=False).click()
            expect(page.locator("#source-code")).to_contain_text("export function SearchField")
            assert page.locator("#source-code").text_content()==(ROOT/"src/components/SearchField.jsx").read_text("utf-8")
            expect(page.locator("#source-download")).to_be_enabled()
            page.locator(".source-file-browser").get_by_role("button",name="REUSE.md",exact=False).click()
            expect(page.locator("#source-code")).to_contain_text("React 工程")
            page.screenshot(path=str(OUTPUT/f"workbench-reuse-source-{width}-{theme}.png"))
            assert not errors,errors
        finally:
            context.close()


def verify_notion_header_quality(browser, origin):
    """内部实际视口宽度，而非外层主站宽度决定演示导航。"""
    for width in (1440,1100,940,820,390,320):
        context=browser.new_context(viewport={"width":width,"height":900},reduced_motion="reduce")
        page=context.new_page()
        try:
            page.goto(origin+"demos/experiments/notion-design-demo/index.html",wait_until="domcontentloaded")
            assert page.locator(".site-header").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            if width>900:
                expect(page.locator(".desktop-nav")).to_be_visible()
                assert page.locator(".desktop-nav a").evaluate_all("links=>links.every(e=>getComputedStyle(e).whiteSpace==='nowrap'&&e.getBoundingClientRect().height<42)")
            else:
                toggle=page.locator(".mobile-toggle")
                toggle.click()
                expect(page.locator("#mobile-nav")).to_be_visible()
                page.keyboard.press("Escape")
                expect(page.locator("#mobile-nav")).to_be_hidden()
                expect(toggle).to_be_focused()
            page.locator('[data-page="notes"]').click()
            expect(page.locator('[data-page="notes"]')).to_have_attribute("aria-current","page")
            assert page.locator('[data-page="home"]').get_attribute("aria-current") is None
            if width in (940,390):
                page.screenshot(path=str(OUTPUT/f"notion-header-quality-{width}.png"))
        finally:
            context.close()


def verify_native_form_controls(browser, origin, *, clipboard_read=True):
    """Native date/time/number/switch, draft validation and real AI handoff."""
    import time
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,720,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,
                                    reduced_motion="reduce",permissions=["clipboard-read","clipboard-write"] if clipboard_read else [])
        try:
            page=context.new_page()
            errors=track_page_errors(page)
            page.goto(origin+"?asset=form-controls",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            date,clock,minutes,enabled=[frame.locator("#"+key) for key in ("date","time","minutes","enabled")]
            expect(date).to_be_visible()
            assert frame.locator("html").evaluate("e=>e.scrollWidth<=innerWidth+1")
            page.screenshot(path=str(OUTPUT/f"native-form-{width}-{theme}.png"))
            date.fill("")
            frame.locator("#apply").click()
            expect(date).to_have_attribute("aria-invalid","true")
            expect(date).to_be_focused()
            date.fill("2026-12-04")
            clock.fill("08:30")
            minutes.fill("13")
            frame.locator("#apply").click()
            expect(minutes).to_have_attribute("aria-invalid","true")
            expect(minutes).to_be_focused()
            expect(frame.locator("#minutes-error")).to_contain_text("5 的倍数")
            minutes.fill("125")
            expect(frame.locator("#minutes-error")).to_contain_text("0–120")
            minutes.fill("25")
            expect(frame.locator("#minutes-error")).to_be_empty()
            enabled.focus()
            enabled.press("Space")
            expect(enabled).not_to_be_checked()
            frame.locator("#apply").click()
            expect(frame.locator("#result")).to_contain_text("2026-12-04 08:30 · 提前 25 分钟 · 关闭")
            frame.locator("#reset").click()
            expect(minutes).to_have_value("15")
            expect(clock).to_have_value("09:00")
            expect(enabled).to_be_checked()
            expect(frame.locator("#result")).to_have_text("尚未应用设置。")
            page.bring_to_front()
            page.locator("#preview-ai-copy").focus()
            if clipboard_read:
                page.evaluate("()=>navigator.clipboard.writeText('')")
            page.locator("#preview-ai-copy").click()
            if clipboard_read:
                deadline=time.monotonic()+15
                copied=""
                while time.monotonic()<deadline:
                    copied=page.evaluate("()=>navigator.clipboard.readText()")
                    if "- ID：form-controls" in copied and "## 参考文件：demos/components/form-controls/index.html" in copied:break
                    time.sleep(.1)
                assert "- ID：form-controls" in copied and "## 参考文件：demos/components/form-controls/index.html" in copied
                assert "demos/components/form-controls/DESIGN.md" in copied
                print("Native forms and AI clipboard:",width,theme,len(copied.encode("utf-8")))
            else:
                expect(page.locator("#toast")).to_contain_text("AI 参考资料已复制",timeout=15000)
                print("Native forms and clipboard success feedback:",width,theme)
            assert not errors,errors
        finally:
            context.close()


def verify_showcase_form_states(browser, origin):
    """真实共享控件的错误、禁用、加载、键盘与焦点恢复。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=workbench-components",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            frame.locator("#story-tab-forms").click()
            search=frame.locator("#wb-play-search")
            trigger=frame.locator("#wb-form-playground .select-trigger")
            mode=frame.locator("#wb-play-state")
            slider=frame.locator("#wb-play-range")
            search.fill("玻璃")
            search.dispatch_event("keydown",{"key":"Escape","isComposing":True})
            expect(search).to_have_value("玻璃")
            search.dispatch_event("keydown",{"key":"Enter","isComposing":True})
            expect(search).to_have_value("玻璃")
            mode.select_option("error")
            expect(search).to_have_attribute("aria-invalid","true")
            expect(trigger).to_have_attribute("aria-invalid","true")
            expect(search).to_have_attribute("aria-describedby","wb-search-hint")
            expect(frame.locator("#wb-search-hint")).to_contain_text("示例错误")
            search.focus()
            expect(search).to_be_focused()
            frame.locator("#wb-form-playground").scroll_into_view_if_needed()
            page.screenshot(path=str(OUTPUT/f"showcase-error-{width}-{theme}.png"))
            mode.select_option("disabled")
            for element in (search,trigger,slider,frame.locator("#wb-form-playground .search-clear")):
                expect(element).to_be_disabled()
            trigger.evaluate("e=>e.click()")
            expect(frame.locator("#wb-play-select-listbox")).to_be_hidden()
            expect(search).to_have_value("玻璃")
            mode.select_option("loading")
            expect(frame.locator(".wb-form-stage")).to_have_attribute("aria-busy","true")
            expect(search).to_be_disabled()
            assert json.loads(frame.locator("#wb-form-code").inner_text())["state"]=="loading"
            page.screenshot(path=str(OUTPUT/f"showcase-loading-{width}-{theme}.png"))
            mode.select_option("normal")
            expect(trigger).to_be_enabled()
            trigger.press("ArrowDown")
            expect(frame.locator("#wb-play-select-listbox")).to_be_visible()
            page.keyboard.press("End")
            page.keyboard.press("Enter")
            expect(frame.locator("#wb-play-select")).to_have_value("comfortable")
            expect(trigger).to_be_focused()
            frame.locator("#wb-form-playground .search-clear").click()
            expect(search).to_have_value("")
            frame.locator("#wb-reset-story").click()
            expect(mode).to_have_value("normal")
            expect(search).to_be_enabled()
            assert not errors,errors
        finally:
            context.close()


def verify_showcase_discovery(browser, origin):
    """主站直达真实组件、沙箱内图标及操作反馈，不运行外部代码。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached")
            if width<=760:page.locator("#menu-toggle").click()
            page.locator("#shortcut-components").click()
            page.wait_for_url("**/?asset=workbench-components")
            frame=page.frame_locator("#preview-stage iframe")
            expect(frame.locator("html")).to_have_attribute("data-theme",theme)
            expect(page.locator("#shortcut-components")).to_have_attribute("aria-current","page")
            assert frame.locator(".wb-brand-icon svg use").evaluate("e=>e.getBBox().width>0&&e.getBBox().height>0")
            frame.locator("#wb-source-toggle").click()
            expect(frame.locator("#wb-source-code")).to_contain_text("open-action")
            expect(frame.locator("#wb-source-address")).to_be_visible()
            expect(frame.locator("#wb-source-link")).to_be_hidden()
            frame.locator("#wb-source-toggle").click()
            frame.get_by_role("button",name="主要操作",exact=True).click()
            expect(frame.locator("#wb-interaction-status")).to_contain_text("主要操作")
            frame.locator("#wb-live-variant").select_option("info-action")
            frame.locator("#wb-live-label").fill("提交表单")
            live=frame.locator("#wb-live-button")
            expect(live).to_have_text("提交表单")
            expect(live).to_have_class("info-action")
            frame.locator("#wb-live-disabled").check()
            expect(live).to_be_disabled()
            expect(frame.locator("#wb-live-code")).to_contain_text('disabled')
            frame.locator("#wb-live-disabled").uncheck()
            frame.locator("#wb-live-loading").check()
            expect(live).to_have_attribute("aria-busy","true")
            expect(live).to_be_disabled()
            expect(live).to_have_text("处理中…")
            frame.locator("#wb-reset-story").click()
            expect(live).to_be_enabled()
            expect(live).to_have_text("确认操作")
            expect(live).to_have_class("open-action")
            frame.locator("#story-tab-forms").click()
            frame.locator("#wb-play-placeholder").fill("搜索设计")
            expect(frame.locator("#wb-play-search")).to_have_attribute("placeholder","搜索设计")
            frame.locator("#wb-play-search").fill("玻璃")
            frame.locator("#wb-play-select-label").fill("布局密度")
            frame.locator("#wb-play-icon").select_option("layers")
            frame.locator("#wb-form-playground .select-trigger").click()
            frame.locator('#wb-play-select-listbox [data-value="comfortable"]').click()
            frame.locator("#wb-play-step").select_option("5")
            slider=frame.locator("#wb-play-range")
            expect(slider).to_have_attribute("step","5")
            slider.press("End")
            expect(frame.locator(".wb-gap-preview")).to_have_css("gap","40px")
            cfg=json.loads(frame.locator("#wb-form-code").inner_text())
            assert cfg["SearchField"]["value"]=="玻璃"
            assert cfg["WorkbenchSelect"]["value"]=="comfortable"
            assert cfg["range"]["value"]==40 and cfg["range"]["step"]==5
            frame.locator("#wb-form-playground").scroll_into_view_if_needed()
            page.screenshot(path=str(OUTPUT/f"showcase-properties-{width}-{theme}.png"))
            frame.locator("#wb-reset-story").click()
            expect(frame.locator("#wb-play-search")).to_have_value("")
            expect(slider).to_have_value("16")
            frame.locator("#wb-demo-search").fill("玻璃")
            assert frame.locator("#wb-search-mount svg use").first.evaluate("e=>e.getBBox().width>0")
            expect(frame.locator("#wb-interaction-status")).to_contain_text("玻璃")
            frame.locator("#wb-source-toggle").click()
            expect(frame.locator("#wb-source-code")).to_contain_text("WorkbenchSelect")
            frame.locator("#wb-select-source").click()
            assert "SearchField" in frame.locator("#wb-source-code").evaluate("e=>window.getSelection().toString()")
            frame.locator("#story-tab-navigation").click()
            expect(frame.locator("#wb-project-list .project-row")).to_have_count(1)
            frame.locator("#wb-reset-story").click()
            expect(frame.locator("#wb-project-list .project-row")).to_have_count(4)
            frame.locator("#story-tab-feedback").click()
            frame.locator("#wb-dialog-label").fill("确认删除示例")
            frame.locator("#wb-dialog-action-label").fill("确定")
            frame.locator("#wb-dialog-backdrop").uncheck()
            frame.locator("#wb-open-dialog").click()
            expect(frame.locator("#wb-dialog-title")).to_have_text("确认删除示例")
            expect(frame.locator("#wb-dialog-confirm")).to_have_text("确定")
            frame.locator("#wb-dialog").evaluate("e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
            expect(frame.locator("#wb-dialog")).to_be_visible()
            expect(frame.locator("#wb-dialog")).to_be_visible()
            page.keyboard.press("Escape")
            expect(frame.locator("#wb-dialog")).to_be_hidden()
            expect(frame.locator("#wb-interaction-status")).to_have_text("对话框已关闭")
            frame.locator("#wb-reset-story").click()
            expect(frame.locator("#wb-dialog-backdrop")).to_be_checked()
            frame.locator("#story-tab-viewport").press("End")
            expect(frame.locator("#story-tab-tokens")).to_have_attribute("aria-selected","true")
            assert frame.locator("body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            frame.locator("#story-tab-foundation").click()
            frame.locator("#wb-source-toggle").click()
            page.screenshot(path=str(OUTPUT/f"showcase-discovery-{width}-{theme}.png"))
            if width<=760:page.locator("#menu-toggle").click()
            page.locator("#shortcut-recipe-lab").click()
            page.wait_for_url("**/?asset=design-recipe-lab")
            expect(page.frame_locator("#preview-stage iframe").locator("#recipe-nav button")).to_have_count(6)
        finally:
            context.close()


def verify_recipe_replay(browser, origin):
    """版本化配置跨配方重放，旧 JSON 兼容，错误输入不改变现有状态。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            tabs=frame.locator("#recipe-nav button")
            expect(tabs).to_have_count(6)
            transfer=frame.locator("#recipe-transfer-json")
            for i in range(6):
                tabs.nth(i).click()
                frame.locator('[data-material-preset="frosted"]' if i==1 else '[data-study-preset="2"]').click()
                if not frame.locator("#recipe-transfer").evaluate("e=>e.open"):
                    frame.locator("#recipe-transfer summary").click()
                frame.locator("#export-recipe").click()
                raw=transfer.input_value()
                doc=json.loads(raw)
                assert doc["version"]==1
                values=doc["values"]
                before=frame.locator("#snippet").inner_text()
                tabs.nth((i+1)%6).click()
                transfer.fill(raw)
                frame.locator("#import-recipe").click()
                expect(tabs.nth(i)).to_have_attribute("aria-pressed","true")
                assert json.loads(frame.locator("#material-json" if i==1 else "#study-json").inner_text())==values
                expect(frame.locator("#snippet")).to_have_text(before)
                expect(transfer).to_have_attribute("aria-invalid","false")
                bad=[json.dumps({**doc,"version":2}),json.dumps({**doc,"recipe":"missing"}),json.dumps({**doc,"values":{**values,"extra":1}}),json.dumps({**doc,"values":{**values,next(iter(values)):999}}),'{"__proto__":{}}',"not json"]
                for item in bad:
                    transfer.fill(item)
                    frame.locator("#import-recipe").click()
                    expect(transfer).to_have_attribute("aria-invalid","true")
                    expect(frame.locator("#snippet")).to_have_text(before)
                    expect(tabs.nth(i)).to_have_attribute("aria-pressed","true")
                transfer.fill(json.dumps(values))
                frame.locator("#import-recipe").click()
                expect(transfer).to_have_attribute("aria-invalid","false")
                if i==4:
                    frame.locator("#export-recipe").click()
                    frame.locator("#recipe-transfer").scroll_into_view_if_needed()
                    page.screenshot(path=str(OUTPUT/f"recipe-replay-{width}-{theme}.png"))
                frame.locator("#clear-recipe-transfer").click()
                expect(transfer).to_have_value("")
                expect(frame.locator("#snippet")).to_have_text(before)
            assert not errors,errors
        finally:
            context.close()


def verify_recipe_file_replay(browser, origin):
    """新会话读取本地文件，必须显式应用；超限、字段/类型/步长错误不改变样品。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            tabs=frame.locator("#recipe-nav button")
            expect(tabs).to_have_count(6)
            frame.locator("#recipe-transfer summary").click()
            transfer=frame.locator("#recipe-transfer-json")
            file=frame.locator("#recipe-transfer-file")
            values={"lineWidth":44,"fontSize":17,"lineHeight":2.1}
            raw=json.dumps({"version":1,"recipe":"restrained-reading","values":values})
            file.set_input_files({"name":"recipe.json","mimeType":"application/json","buffer":("\ufeff"+raw).encode("utf-8")})
            expect(transfer).to_have_value(raw)
            expect(tabs.first).to_have_attribute("aria-pressed","true")
            frame.locator("#import-recipe").click()
            expect(tabs.nth(4)).to_have_attribute("aria-pressed","true")
            expect(frame.locator(".reading-study p")).to_have_css("font-size","17px")
            css=frame.locator("#snippet").inner_text()
            file.set_input_files({"name":"oversize.json","mimeType":"application/json","buffer":b" "*8193})
            expect(frame.locator("#recipe-transfer-feedback")).to_contain_text("文件超过 8 KiB")
            expect(transfer).to_have_value(raw)
            expect(frame.locator("#snippet")).to_have_text(css)
            for invalid in ({**values,"lineHeight":2.11},{**values,"lineWidth":"44"},{**values,"lineHeight":None},{"lineWidth":44,"fontSize":17}):
                transfer.fill(json.dumps({"version":1,"recipe":"restrained-reading","values":invalid}))
                frame.locator("#import-recipe").click()
                expect(transfer).to_have_attribute("aria-invalid","true")
                expect(frame.locator("#snippet")).to_have_text(css)
            transfer.fill(raw)
            frame.locator("#import-recipe").click()
            frame.locator("#export-recipe").click()
            assert json.loads(transfer.input_value())["values"]==values
            assert frame.locator("body").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            frame.locator("#recipe-transfer").scroll_into_view_if_needed()
            page.screenshot(path=str(OUTPUT/f"recipe-file-replay-{width}-{theme}.png"))
            assert not errors,errors
        finally:
            context.close()


def verify_recipe_parameter_contract(browser, origin):
    """五类新增参数实验：预设必须改变真实 CSS，JSON 与默认值保持一致。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            buttons=frame.locator("#recipe-nav button")
            expect(buttons).to_have_count(6)
            cases=(
                (0,{"gap":24,"padding":24,"radius":16},((".grid-study","gap","24px"),(".grid-study>div","borderRadius","16px"),(".grid-study>div","paddingTop","10px" if width<=430 else "24px")),{"gap":12,"padding":16,"radius":7},"border-radius: 16px","padding",6),
                (2,{"x":68,"y":65,"spread":80},((".mesh-study","backgroundImage","68% 65%"),(".mesh-study","backgroundImage","80%")),{"x":28,"y":30,"spread":55},"transparent 80%","y",0),
                (3,{"fontSize":16,"lineHeight":2.1,"gap":16},((".terminal-study","fontSize","16px"),(".terminal-study","lineHeight","33.6px"),(".terminal-study .row","gap","16px")),{"fontSize":13,"lineHeight":1.7,"gap":8},"16px/2.1","lineHeight",1.2),
                (4,{"lineWidth":44,"fontSize":17,"lineHeight":2.1},((".reading-study p","fontSize","17px"),(".reading-study p","lineHeight","35.7px")),{"lineWidth":34,"fontSize":13,"lineHeight":1.85},"font-size: 17px; line-height: 2.1","fontSize",12),
                (5,{"duration":420,"lift":36,"tilt":14},((".motion-tile","transitionDuration","0s"),),{"duration":220,"lift":22,"tilt":7},"translateY(-36px) rotateY(-14deg)","lift",0),
            )
            for index,values,styles,defaults,fragment,key,minimum in cases:
                buttons.nth(index).click()
                assert json.loads(frame.locator("#study-json").inner_text())==defaults
                preset=frame.locator('[data-study-preset="2"]')
                preset.click()
                expect(preset).to_have_attribute("aria-pressed","true")
                assert json.loads(frame.locator("#study-json").inner_text())==values
                for selector,prop,value in styles:
                    actual=frame.locator(selector).first.evaluate("(el,p)=>getComputedStyle(el)[p]",prop)
                    assert value in actual,(width,index,prop,actual,value)
                expect(frame.locator("#snippet")).to_contain_text(fragment)
                frame.locator("#select-study-json").click()
                assert json.loads(frame.locator("#study-json").evaluate("e=>window.getSelection().toString()"))==values
                if index==5:
                    frame.locator("#motion-toggle").click()
                    expect(frame.locator(".motion-tile")).to_have_css("transform","none")
                if index==4:
                    frame.locator("#study-fields").scroll_into_view_if_needed()
                    page.screenshot(path=str(OUTPUT/f"recipe-reading-properties-{width}-{theme}.png"))
                frame.locator("#study-"+key).press("Home")
                assert json.loads(frame.locator("#study-json").inner_text())[key]==minimum
                expect(preset).to_have_attribute("aria-pressed","false")
                frame.locator("#reset").click()
                assert json.loads(frame.locator("#study-json").inner_text())==defaults
                assert frame.locator("body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            buttons.nth(1).click()
            expect(frame.locator("#study-fields")).to_be_hidden()
            frame.locator('[data-material-preset="frosted"]').click()
            expect(frame.locator('[data-material-preset="frosted"]')).to_have_attribute("aria-pressed","true")
            assert not errors,errors
        finally:
            context.close()
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="no-preference")
    page=context.new_page()
    try:
        page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
        frame=page.frame_locator("#preview-stage iframe")
        frame.locator("#recipe-nav button").nth(5).click()
        frame.locator('[data-study-preset="2"]').click()
        frame.locator("#motion-toggle").click()
        frame.locator(".motion-tile").evaluate("""async e=>{
            for(let i=0;i<90;i++){const m=new DOMMatrix(getComputedStyle(e).transform);
                if(Math.abs(m.m42+36)<.2&&Math.abs(m.m13)>.2)return;
                await new Promise(r=>requestAnimationFrame(r));}
            throw Error('motion not applied '+getComputedStyle(e).transform);
        }""")
    finally:
        context.close()


def verify_design_recipe_lab(browser, origin):
    """真实沙箱中运行六个配方，验证参数、代码及恢复行为。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(320,640,"light")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            buttons=frame.locator("#recipe-nav button")
            expect(buttons).to_have_count(6)
            if width<=430:
                assert buttons.first.bounding_box()["height"]>=44
                assert frame.locator(".hero h1").evaluate("e=>parseFloat(getComputedStyle(e).fontSize)")>=25
                assert frame.locator(".canvas").bounding_box()["y"]<640
            assert buttons.first.evaluate("e=>getComputedStyle(e).transitionDuration")=="0s"

            expect(page.locator(".topbar #preview-title")).to_have_text("设计配方实验室")
            frame.locator(".lab-directory summary").click()
            expect(frame.locator(".lab-links a")).to_have_count(5)
            frame.locator('[data-local-recipe="4"]').click()
            expect(buttons.nth(4)).to_have_attribute("aria-pressed","true")
            frame.locator('[data-local-recipe="5"]').click()
            expect(buttons.nth(5)).to_have_attribute("aria-pressed","true")
            for asset in ("aurora-field","glass-panel","frame-design-lab"):
                expect(frame.locator(f'.lab-links a[href="../../../?asset={asset}"]')).to_have_count(1)
            frame.locator(".lab-directory summary").click()
            for i,(selector,prop,value,expected,default) in enumerate((
                (".grid-study","gap","24","24px","12"),
                (".glass-sheet","backdropFilter","24","blur(24px)","14"),
                (".mesh-study","backgroundImage","75","75% 30%","28"),
                (".terminal-study","fontSize","16","16px","13"),
                (".reading-study article","maxWidth","44",None,"34"),
                (".motion-tile","transitionDuration","400","0s","220"),
            )):
                buttons.nth(i).click()
                control=frame.locator("#value")
                expect(control).to_have_value(default)
                before=frame.locator(selector).evaluate("(el,p)=>getComputedStyle(el)[p]",prop)
                control.evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}",value)
                rendered=frame.locator(selector).evaluate("(el,p)=>getComputedStyle(el)[p]",prop)
                if expected is not None:
                    assert expected in rendered, (selector,rendered)
                elif width>=761:
                    assert rendered!=before
                expect(frame.locator("#snippet")).to_contain_text(value)
                assert frame.locator("body").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
                expect(frame.locator("#recipe-nav button[aria-pressed=true]")).to_have_count(1)
                if i==5:
                    motion=frame.locator("#motion-toggle")
                    motion.click()
                    expect(motion).to_have_attribute("aria-pressed","true")
                    assert frame.locator(".motion-tile").evaluate("el=>getComputedStyle(el).transform")=="none"
                frame.locator("#reset").click()
                expect(control).to_have_value(default)
                expect(frame.locator("#feedback")).to_contain_text("恢复")
            buttons.nth(1).click()
            frame.locator('[data-material-preset="frosted"]').click()
            sheet=frame.locator(".glass-sheet")
            expect(sheet).to_have_css("backdrop-filter","blur(22px)")
            expect(sheet).to_have_css("background-color","rgba(255, 255, 255, 0.68)")
            expect(sheet).to_have_css("border-radius","20px")
            assert json.loads(frame.locator("#material-json").inner_text())=={"blur":22,"opacity":68,"radius":20}
            frame.locator("#material-opacity").press("End")
            expect(sheet).to_have_css("background-color","rgba(255, 255, 255, 0.95)")
            frame.locator("#material-radius").press("End")
            expect(sheet).to_have_css("border-radius","36px")
            expect(frame.locator("#snippet")).to_contain_text("0.95")
            expect(frame.locator("#snippet")).to_contain_text("36px")
            frame.locator("#select-material-json").click()
            assert json.loads(frame.locator("#material-json").evaluate("e=>window.getSelection().toString()"))=={"blur":22,"opacity":95,"radius":36}
            page.screenshot(path=str(OUTPUT/f"recipe-material-properties-{width}-{theme}.png"))
            frame.locator("#reset").click()
            assert json.loads(frame.locator("#material-json").inner_text())=={"blur":14,"opacity":68,"radius":15}
            buttons.first.click()
            expect(frame.locator("#material-fields")).to_be_hidden()
            expect(frame.locator("#value")).to_have_value("12")
            if width<=430:
                assert len(frame.locator(".grid-study").evaluate("el=>getComputedStyle(el).gridTemplateColumns").split())==1
            buttons.nth(0 if width>=761 else 1).click()
            page.screenshot(path=str(OUTPUT/f"design-recipe-lab-{width}-{theme}.png"))
        finally:
            context.close()


def verify_catalog_and_source_recovery(browser, origin):
    """Catalog errors must not erase deep links; failed sources can retry in place."""
    context=browser.new_context(viewport={"width":1440,"height":900},permissions=["clipboard-read","clipboard-write"])
    try:
        page=context.new_page()
        target=origin+"?asset=website-style-bauhaus&variant=landfolio-bauhaus"
        manifest_glob="**/content/assets*.json*"
        for body in ("unavailable","[null]"):
            context.route(manifest_glob,lambda route:route.fulfill(status=503 if body=="unavailable" else 200,content_type="application/json",body=body))
            page.goto(target,wait_until="domcontentloaded")
            retry=page.get_by_role("button",name="重新加载目录",exact=True)
            expect(retry).to_be_visible()
            assert page.url==target,page.url
            context.unroute(manifest_glob)
            retry.click()
            expect(page.locator("#preview-stage iframe")).to_have_attribute("src",re.compile("landfolio/themes/bauhaus.html"))
            assert page.url==target,page.url
        page.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
        page.locator("#preview-stage iframe").wait_for(state="attached")
        page.locator("#preview-info").click()
        # Only intercept after opening the overview, so the live preview is not blocked.
        context.route("**/demos/curated/command-palette/index.html",lambda route:route.fulfill(status=503,body="unavailable"))
        page.locator("#tab-source").click()
        retry=page.get_by_role("button",name="重新读取源码",exact=True)
        expect(retry).to_be_visible()
        expect(page.locator("#source-copy")).to_be_disabled()
        context.unroute("**/demos/curated/command-palette/index.html")
        retry.click()
        expect(page.locator("#source-copy")).to_be_enabled()
        page.locator("#source-copy").click()
        page.wait_for_function("async()=> (await navigator.clipboard.readText()).includes('<!DOCTYPE html>') || (await navigator.clipboard.readText()).includes('<!doctype html>')")
        expect(page.get_by_role("button",name="重新读取源码",exact=True)).to_have_count(0)
    finally:
        context.close()


def verify_ai_reference(browser, origin):
    """Actual clipboard, current source/variant, preserved iframe and responsive bounds."""
    import time
    def await_clipboard(page,predicate):
        deadline=time.monotonic()+15
        while time.monotonic()<deadline:
            value=page.evaluate("()=>navigator.clipboard.readText()")
            if predicate(value):return value
            time.sleep(.1)
        raise AssertionError("Clipboard did not contain the expected current reference")
    for width,theme in ((1440,"light"),(768,"dark"),(390,"dark"),(320,"light")):
        context=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,
                                    reduced_motion="reduce",permissions=["clipboard-read","clipboard-write"],accept_downloads=True)
        try:
            page=context.new_page()
            errors=track_page_errors(page)
            requests=[]
            page.on("request",lambda request:requests.append(request.url))
            page.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
            frame=page.locator("#preview-stage iframe")
            frame.wait_for(state="attached")
            page.evaluate("window.__aiFrame=document.querySelector('#preview-stage iframe')")
            action=page.locator("#preview-ai-copy")
            expect(action).to_be_enabled()
            page.bring_to_front()
            action.focus()
            page.evaluate("()=>navigator.clipboard.writeText('')")
            action.click()
            copied=await_clipboard(page,lambda text:"## 参考文件：demos/curated/command-palette/index.html" in text)
            assert "## 参考文件：demos/curated/command-palette/index.html" in copied
            assert page.evaluate("window.__aiFrame===document.querySelector('#preview-stage iframe')")
            box=action.bounding_box()
            assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1,box
            page.locator("#preview-info").click()
            expect(page.get_by_role("button",name="仅复制提示词",exact=True)).to_be_enabled()
            page.get_by_role("button",name="仅复制提示词",exact=True).click()
            prompt=await_clipboard(page,lambda text:"# PROMPT.md" in text and "## 参考文件：demos/curated/command-palette/index.html" not in text)
            assert "# PROMPT.md" in prompt and "## 参考文件：demos/curated/command-palette/index.html" not in prompt
            page.get_by_text("查看资料与下载",exact=True).click()
            with page.expect_download() as download:
                page.get_by_role("button",name="PROMPT.md",exact=True).click()
            assert download.value.path().read_text("utf-8")==prompt
            page.keyboard.press("Escape")
            expect(page.locator("#project-dialog")).to_be_hidden()
            assert page.evaluate("window.__aiFrame===document.querySelector('#preview-stage iframe')")
            page.goto(origin+"?asset=website-style-bauhaus&variant=landfolio-bauhaus",wait_until="domcontentloaded")
            page.locator("#preview-ai-copy").click()
            variant=await_clipboard(page,lambda text:"- 版本：landfolio-bauhaus" in text)
            assert "demos/experiments/landfolio/designs/bauhaus.md" in variant
            assert "## 参考文件：demos/experiments/website-designs/examples/Bauhaus.html" not in variant
            assert not any("/registry/" in url or "knowledge-index.json" in url for url in requests)
            page.screenshot(path=str(OUTPUT/f"ai-reference-{width}-{theme}.png"))
            assert not errors,errors
        finally:
            context.close()


def verify_shared_element_continuity(browser, origin):
    """Measure the same painted rectangle before and after a FLIP interruption."""
    for width,height in ((1440,900),(390,844),(320,720)):
        with browser.new_context(viewport={"width":width,"height":height},reduced_motion="no-preference") as context:
            page=context.new_page()
            page.goto(origin+"?asset=shared-element-motion",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            expect(frame.locator("[data-id=design]")).to_be_visible()
            toggle=frame.locator("[data-id=design] button")
            toggle.focus()
            expect(toggle).to_be_focused()
            assert toggle.evaluate("e=>parseFloat(getComputedStyle(e).outlineOffset)<0")
            result=frame.locator("#stage").evaluate("""stage=>{
              const card=stage.querySelector('[data-id=design]'),button=card.querySelector('button');
              document.querySelector('#duration').value='500';
              button.click();const first=card.getAnimations()[0];first.pause();first.currentTime=180;
              const before=card.getBoundingClientRect();
              button.click();const second=card.getAnimations()[0];second.pause();second.currentTime=0;
              const after=card.getBoundingClientRect();
              const delta=Math.max(...['x','y','width','height'].map(k=>Math.abs(before[k]-after[k])));
              second.finish();return {delta,same:card===stage.querySelector('[data-id=design]'),expanded:button.getAttribute('aria-expanded')};
            }""")
            assert result["delta"]<1.5 and result["same"] and result["expanded"]=="false",result
            page.emulate_media(reduced_motion="reduce")
            frame.locator("[data-id=motion] button").click()
            expect(frame.locator("#detail-motion")).to_be_visible()
            assert frame.locator("html").evaluate("e=>e.scrollWidth<=innerWidth+1")
    with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="no-preference") as context:
        page=context.new_page()
        page.goto(origin+"?asset=interaction-examples",wait_until="domcontentloaded")
        frame=page.frame_locator("#preview-stage iframe")
        frame.get_by_label("组件",exact=True).select_option("foundation-react-spring-disclosure")
        fold=frame.locator(".ui-spring-fold")
        grip=frame.locator(".ui-spring-grip")
        trigger=frame.get_by_role("button",name="进度面板",exact=True)
        expect(fold).to_have_attribute("data-motion-state","idle")
        trigger.click()
        r=grip.bounding_box()
        page.mouse.move(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
        page.mouse.down()
        page.wait_for_timeout(50)
        page.mouse.up()
        expect(trigger).to_have_attribute("aria-expanded","false")
        expect(fold).to_have_attribute("data-motion-state","idle")
        assert fold.evaluate("e=>e.getBoundingClientRect().height")<1
        r=grip.bounding_box()
        x,y=r["x"]+r["width"]/2,r["y"]+r["height"]/2
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x,y+120,steps=8)
        page.mouse.up()
        expect(trigger).to_have_attribute("aria-expanded","true")
        expect(fold).to_have_attribute("data-motion-state","idle")


def verify_interaction_examples(browser, origin):
    """Every retained component is accessible as a normal standalone asset."""
    for width,theme in ((1440,"light"),(390,"dark")):
        context=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,reduced_motion="reduce")
        try:
            page=context.new_page()
            errors=track_page_errors(page)
            page.goto(origin+"?asset=interaction-examples",wait_until="domcontentloaded")
            frame=page.frame_locator("#preview-stage iframe")
            chooser=frame.get_by_label("组件",exact=True)
            expect(chooser).to_be_visible()
            assert chooser.locator("option").count()==7
            for asset in ("hex-color","gradient-editor","shadow-editor","continuous-disclosure","spring-disclosure","animated-tabs","sortable-list"):
                chooser.select_option("foundation-react-"+asset)
                expect(frame.locator(".registry-preview-stage")).to_be_visible()
                frame.get_by_label("预览主题").select_option(theme)
                if asset=="hex-color":
                    field=frame.get_by_label("表面 HEX")
                    field.fill("#aabbcc")
                    field.press("Enter")
                    expect(field).to_have_value("#AABBCC")
                elif asset=="gradient-editor":
                    stop=frame.get_by_role("slider",name="第一中色标",exact=True)
                    stop.press("ArrowRight")
                    expect(stop).to_have_attribute("aria-valuenow","51")
                elif asset=="shadow-editor":
                    frame.get_by_role("button",name="交换阴影层顺序").click()
                    expect(frame.get_by_role("button",name="撤销",exact=True)).to_be_enabled()
                elif asset in ("continuous-disclosure","spring-disclosure"):
                    button=frame.get_by_role("button",name="进度面板",exact=True)
                    button.click()
                    expect(button).to_have_attribute("aria-expanded","false")
                elif asset=="animated-tabs":
                    tab=frame.get_by_role("tab",name="活动记录")
                    tab.click()
                    expect(tab).to_have_attribute("aria-selected","true")
                else:
                    frame.get_by_role("button",name="下移 起草方案").click()
                    expect(frame.locator("[data-sortable-id]").first).to_have_attribute("data-sortable-id","review")
            assert frame.locator("html").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            page.screenshot(path=str(OUTPUT/f"interaction-examples-{width}-{theme}.png"))
            assert not errors,errors
        finally:
            context.close()


def verify_standalone_delivery(browser):
    """在不含主站文件的临时 HTTP 根目录运行真实发布文件与 ZIP。"""
    assets=decode_asset_manifest(json.loads((DIST/"content/assets.json").read_text(encoding="utf-8")))
    by_id={item["id"]:item for item in assets}
    with tempfile.TemporaryDirectory(prefix="ui-vault-delivery-") as temp:
        root=Path(temp)
        ids=("ui-foundation-kit","aurora-field","liquid-orb","editor-shell","warm-workbench")
        for identifier in (*ids,"notion-design-demo"):
            entry=by_id[identifier]
            target=root/identifier
            target.mkdir()
            if entry.get("bundleFiles"):
                with zipfile.ZipFile(DIST/"downloads"/(identifier+".zip")) as archive:
                    manifest=json.loads(archive.read("MANIFEST.json"))
                    assert manifest["assetId"]==identifier
                    for member in archive.infolist():
                        path=target/member.filename
                        assert path.resolve().is_relative_to(target.resolve()), "ZIP 越界路径"
                        path.parent.mkdir(parents=True,exist_ok=True)
                        path.write_bytes(archive.read(member))
            else:
                shutil.copyfile(DIST/entry["code"],target/"index.html")
        server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(root)))
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        origin=f"http://127.0.0.1:{server.server_port}/"
        context=browser.new_context(viewport={"width":1280,"height":900},reduced_motion="reduce",locale="zh-CN",service_workers="block")
        external=[]
        def route_request(route):
            url=route.request.url
            if url.startswith(origin) or url.startswith(("data:","blob:")):
                route.continue_()
            else:
                external.append(url)
                route.abort()
        # 独立交付禁止外部运行依赖。使用上下文拦截，不与外站页面夹具混用。
        context.route("**/*",route_request)
        try:
            for identifier in (*ids,"notion-design-demo"):
                page=context.new_page()
                failed=[]
                external.clear()
                errors=track_page_errors(page)
                page.on("response",lambda response: failed.append(response.url) if response.status>=400 and response.url.startswith(origin) and not response.url.endswith("/favicon.ico") else None)
                response=page.goto(origin+identifier+"/index.html",wait_until="load",timeout=30000)
                assert response and response.ok, identifier
                assert page.locator("body").inner_text().strip(), identifier+" 页面没有可读内容"
                page.evaluate("document.fonts.ready")
                if identifier=="ui-foundation-kit":
                    page.locator("#token-editor summary").click()
                    page.locator("#token-edit-radius").fill("20")
                    assert page.locator("html").evaluate("(el)=>el.style.getPropertyValue('--ui-radius-md')")=="20px"
                elif identifier=="aurora-field":
                    assert page.locator("#stage").get_attribute("data-fx")
                elif identifier=="liquid-orb":
                    assert page.locator("#speed").count()==1
                elif identifier=="notion-design-demo":
                    for name in ("components.html","patterns.html","tokens.html"):
                        response=page.goto(origin+identifier+"/"+name,wait_until="load",timeout=30000)
                        assert response and response.ok and page.locator("body").inner_text().strip()
                assert not failed, f"{identifier} 缺少独立文件：{failed}"
                assert not external, f"{identifier} 运行依赖外部网络：{external}"
                assert not errors, f"{identifier} 运行异常：{errors}"
                page.close()
                print("独立运行通过："+identifier,flush=True)
        finally:
            context.close()
            server.shutdown()
            server.server_close()


def verify_release_keyboard_and_performance(browser, origin):
    """验证真实浏览器键盘与参数面板，记录时延样本而不伪造硬件无关阈值。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN")
    try:
        page=context.new_page()
        started=time.perf_counter()
        page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
        page.locator(".project-row").first.wait_for(state="visible",timeout=30000)
        elapsed=round((time.perf_counter()-started)*1000,1)
        total=int(page.locator("#results-count").inner_text())
        rows=page.locator("#gallery .project-row").count()
        assert 0<rows<=total
        if total>120:
            assert rows<60
        page.locator("#preview-info").focus()
        page.keyboard.press("Enter")
        dialog=page.locator("#project-dialog")
        dialog.wait_for(state="visible")
        page.locator("#tab-overview").click()
        page.locator("#tab-overview").focus()
        page.keyboard.press("ArrowRight")
        assert page.locator("#tab-source").get_attribute("aria-selected")=="true"
        page.keyboard.press("ArrowRight")
        assert page.locator("#tab-page-info").get_attribute("aria-selected")=="true"
        panel=page.locator(".demo-parameter-panel")
        panel.get_by_role("button",name="读取当前参数",exact=True).click()
        panel.get_by_label("基础圆角",exact=True).wait_for(state="visible")
        assert panel.evaluate("(el)=>el.scrollWidth<=el.clientWidth+2")
        for control in panel.locator("input,select,button").all():
            if control.is_enabled():
                assert control.get_attribute("aria-label") or control.evaluate("(el)=>!!el.labels?.length || !!el.textContent.trim()")
        page.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        page.wait_for_function("() => document.activeElement===document.querySelector('#preview-info')")
        print("发布性能采样："+json.dumps({"catalogAssets":total,"initialRows":rows,"initialDirectoryMs":elapsed},ensure_ascii=False),flush=True)
    finally:
        context.close()
    mobile=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",locale="zh-CN")
    try:
        page=mobile.new_page()
        page.goto(origin+"?asset=ui-foundation-kit",wait_until="domcontentloaded")
        page.frame_locator('#preview-stage iframe[data-preview-frame="local"]').locator("#token-editor").wait_for(state="attached",timeout=30000)
        page.locator("#preview-info").click()
        page.locator("#tab-page-info").click()
        panel=page.locator(".demo-parameter-panel")
        panel.get_by_role("button",name="读取当前参数",exact=True).click()
        panel.get_by_label("基础圆角",exact=True).wait_for(state="visible")
        assert panel.evaluate("(el)=>el.scrollWidth<=el.clientWidth+2")
        page.keyboard.press("Escape")
        page.locator("#project-dialog").wait_for(state="hidden")
    finally:
        mobile.close()
    print("键盘、焦点恢复、参数命名与手机溢出专项通过。",flush=True)


def verify_directory_visual_density(browser, origin):
    """宽屏标准/窄栏、双主题和大字号紧凑模式的真实布局。"""
    for width,height,theme,density,font_size,sidebar in (
        (1440,900,"light","comfortable","13","standard"),
        (1440,900,"dark","comfortable","13","standard"),
        (1920,1080,"light","comfortable","13","standard"),
        (1920,1080,"dark","compact","15","standard"),
        (1920,1080,"light","comfortable","13","narrow"),
        (820,844,"dark","compact","15","standard"),
        (390,844,"light","comfortable","13","standard"),
    ):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            settings=json.dumps({"theme":theme,"density":density,"fontSize":font_size,"sidebar":sidebar})
            page.add_init_script("localStorage.setItem('ui-vault:preferences:v1',"+json.dumps(settings)+")")
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached")
            if width<761:page.locator("#menu-toggle").click()
            page.locator(".project-row").first.wait_for()
            geometry=page.evaluate("""() => {
                const $=s=>document.querySelector(s),r=s=>$(s).getBoundingClientRect();
                const row=$('.project-row'),copy=$('.project-row-copy'),title=$('.project-item.is-selected .project-row-title');
                const root=getComputedStyle(document.documentElement),style=getComputedStyle(title);
                const probe=document.createElement('span');probe.style.color='var(--accent)';title.append(probe);
                const accent=getComputedStyle(probe).color;probe.remove();
                return {directory:r('#project-panel').width,preview:r('#preview-stage').width,
                  title:parseFloat(style.fontSize),selected:style.color===accent,
                  row:row.clientHeight,copy:copy.getBoundingClientRect().height,
                  document:document.documentElement.scrollWidth,
                  headerHeight:r('.list-controls').height,
                  expectedHeaderHeight:innerWidth<=480
                    ?parseFloat(getComputedStyle($('.list-controls')).getPropertyValue('--workbench-toolbar-height'))
                    :r('.topbar').height};
            }""")
            assert geometry["document"]<=width+1, (width, geometry)
            assert abs(geometry["headerHeight"]-geometry["expectedHeaderHeight"])<=1, (width, geometry)
            assert geometry["selected"] and geometry["copy"]<=geometry["row"]
            assert geometry["title"]==(14 if density=="compact" else 13)
            if width==1920:
                assert geometry["directory"]>=340 if sidebar=="standard" else abs(geometry["directory"]-270)<=1
            if width>=761:assert geometry["preview"]>0
            page.screenshot(path=str(OUTPUT/f"directory-visual-{width}-{theme}-{density}-{sidebar}.png"))
        finally:
            context.close()


def verify_topbar_alignment(browser, origin):
    """并排时目录与 Topbar 对齐；堆叠抽屉不继承预览工具栏的高度。"""
    for width in (1440, 1024, 820, 590, 390):
        context = browser.new_context(
            viewport={"width": width, "height": 844},
            reduced_motion="reduce", locale="zh-CN",
        )
        try:
            page = context.new_page()
            page.goto(origin, wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached", timeout=30000)
            print(f"CHECK toolbar alignment viewport={width}", flush=True)
            aligned = """() => {
                const left = document.querySelector('#project-panel .list-controls');
                const right = document.querySelector('.topbar');
                if (!left || !right) return false;
                const a = left.getBoundingClientRect(), b = right.getBoundingClientRect();
                const sameHeight = a.height > 0 && Math.abs(a.height - b.height) <= 1;
                // 480px 以下目录抽屉上下堆叠，项目栏不与右侧主顶栏同起点。
                if (innerWidth <= 480) {
                    const compactHeight = parseFloat(getComputedStyle(left).getPropertyValue('--workbench-toolbar-height'));
                    return compactHeight > 0 && Math.abs(a.height - compactHeight) <= 1;
                }
                return sameHeight && Math.abs(a.top - b.top) <= 1 &&
                    Math.abs(a.bottom - b.bottom) <= 1;
            }"""
            page.wait_for_function(aligned, timeout=5000)
            page.locator(".topbar").evaluate("(el) => el.style.minHeight = '108px'")
            page.wait_for_function(aligned, timeout=5000)
            page.locator(".topbar").evaluate("(el) => el.style.removeProperty('min-height')")
            page.wait_for_function(aligned, timeout=5000)
            if width<=480:
                page.locator("#menu-toggle").click()
                page.wait_for_function("""() => {
                    const sidebar=document.querySelector('#library-rail .sidebar');
                    const last=sidebar.querySelector('#category-nav .nav-button:last-child');
                    const footer=sidebar.querySelector('.sidebar-footer');
                    sidebar.scrollTop=sidebar.scrollHeight;
                    const rect=last.getBoundingClientRect(), f=footer.getBoundingClientRect();
                    const target=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
                    return rect.bottom<=f.top+1 && last.contains(target) &&
                        Array.from(footer.querySelectorAll('.sidebar-destination')).every(el=>el.getBoundingClientRect().height>=44);
                }""",timeout=5000)
        finally:
            context.close()
    print("目录标题回归通过：并排对齐，堆叠模式不随预览工具栏变高。")


def verify_search_palette_motion(browser, origin):
    """搜索面板本体带内容从触发按钮中心展开与收回：无空白底板、首帧内容可见、反向连续、降级即时。"""
    for mode, width, open_duration, close_duration in (
        ("pointer",1440,200,150),("keyboard",1440,160,120),("touch",390,320,220)
    ):
        context=browser.new_context(viewport={"width":width,"height":844},
                                    is_mobile=mode=="touch",has_touch=mode=="touch",
                                    reduced_motion="no-preference")
        page=context.new_page()
        try:
            page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
            trigger=page.locator("#preview-search")
            trigger.wait_for(state="visible")
            panel=page.locator("#compact-search-dialog")
            field=page.locator("#compact-search-input")
            if mode=="keyboard":
                trigger.focus()
                page.keyboard.press("Control+k")
            elif mode=="touch":
                trigger.tap()
            else:
                trigger.click()
            sample=panel.evaluate("""async (panel,{openDuration,closeDuration})=>{
              const overlay=panel.parentElement,input=panel.querySelector('input'),trigger=document.querySelector('#preview-search');
              const numbers=value=>String(value).match(/-?\\d*\\.?\\d+(?:e[-+]?\\d+)?/gi)?.map(Number)??[];
              const sameMatrix=(a,b)=>{
                if(a===b)return true;
                if(a==='none'||b==='none')return a===b;
                const x=numbers(a),y=numbers(b);
                return x.length===y.length&&x.every((n,i)=>Math.abs(n-y[i])<0.003);
              };
              const read=()=>({transform:getComputedStyle(panel).transform,opacity:Number(getComputedStyle(panel).opacity)});
              const frame=()=>new Promise(requestAnimationFrame);
              const plate=Boolean(panel.querySelector('.command-palette-surface')??overlay.querySelector('.command-palette-surface'));
              const enter=panel.getAnimations()[0];
              if(!enter)throw Error('Missing panel motion');
              enter.pause();await enter.ready;enter.currentTime=0;
              const openTiming=enter.effect.getTiming(),target=enter.effect.target===panel;
              const box=panel.getBoundingClientRect(),anchor=trigger.getBoundingClientRect();
              // 由当前缩放矩阵反推未变换位置，再核对 transform-origin 是否就是触发按钮中心。
              const matrix=numbers(getComputedStyle(panel).transform);
              const scaleX=matrix[0]??1,scaleY=matrix[3]??1,translateX=matrix[4]??0,translateY=matrix[5]??0;
              const origin=getComputedStyle(panel).transformOrigin.split(' ').map(parseFloat);
              const expectedOrigin=[
                (anchor.left+anchor.width/2+translateX-box.left)/scaleX,
                (anchor.top+anchor.height/2+translateY-box.top)/scaleY
              ];
              const originMatches=Math.abs(origin[0]-expectedOrigin[0])<1&&Math.abs(origin[1]-expectedOrigin[1])<1;
              const start=read();
              const content=panel.querySelector('.command-palette-listcard');
              const movingDuring=overlay.hasAttribute('data-search-moving');
              const triggerDuring=trigger.dataset.searchVisible;
              const focused=document.activeElement===input;
              const offset={x:input.offsetLeft,y:input.offsetTop,w:input.offsetWidth,h:input.offsetHeight};
              enter.currentTime=openTiming.duration*.25;
              const quarter=read();
              const contentOpacity=Number(getComputedStyle(content).opacity);
              const layoutStable=input.offsetLeft===offset.x&&input.offsetTop===offset.y&&
                input.offsetWidth===offset.w&&input.offsetHeight===offset.h;
              enter.currentTime=openTiming.duration*.4;
              const middle=read();
              input.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true,isComposing:true}));
              const imeKeptOpen=overlay.dataset.searchOpen==='true';
              input.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
              await frame();
              const closing=panel.getAnimations()[0];
              if(!closing)throw Error('Missing close motion');
              closing.pause();await closing.ready;closing.currentTime=0;
              const closeTiming=closing.effect.getTiming();
              const closeFirst=closing.effect.getKeyframes()[0];
              const reverse={transform:closeFirst.transform,opacity:Number(closeFirst.opacity)};
              const semanticClosed=overlay.dataset.searchOpen==='false'&&overlay.inert&&overlay.getAttribute('aria-hidden')==='true';
              const buttonHeld=trigger.dataset.searchVisible==='true'&&trigger.getAttribute('aria-expanded')==='false';
              closing.currentTime=closeTiming.duration*.25;
              const beforeReopen=read();
              document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true,cancelable:true}));
              await frame();
              const reopened=panel.getAnimations()[0];
              if(!reopened)throw Error('Missing reopen motion');
              reopened.pause();await reopened.ready;reopened.currentTime=0;
              const reopenTiming=reopened.effect.getTiming();
              const reentered=read();
              reopened.finish();await frame();await frame();
              const settled={animations:panel.getAnimations().length,moving:overlay.hasAttribute('data-search-moving'),
                origin:panel.style.transformOrigin,triggerVisible:trigger.dataset.searchVisible,focused:document.activeElement===input};
              return {plate,target,originMatches,start,quarter,contentOpacity,layoutStable,focused,movingDuring,triggerDuring,
                imeKeptOpen,middle,reverse,semanticClosed,buttonHeld,beforeReopen,reentered,settled,
                openDuration:openTiming.duration,openEase:openTiming.easing,closeDuration:closeTiming.duration,
                closeEase:closeTiming.easing,reopenDuration:reopenTiming.duration,reopenEase:reopenTiming.easing,
                continuous:sameMatrix(middle.transform,reverse.transform)&&Math.abs(middle.opacity-reverse.opacity)<0.02,
                resumed:sameMatrix(beforeReopen.transform,reentered.transform)&&Math.abs(beforeReopen.opacity-reentered.opacity)<0.02};
            }""",{"openDuration":open_duration,"closeDuration":close_duration})
            assert not sample["plate"] and sample["target"] and sample["originMatches"], sample
            assert sample["openDuration"]==open_duration and sample["closeDuration"]==close_duration, sample
            assert sample["openEase"]=="cubic-bezier(0.2, 0.8, 0.2, 1)", sample
            assert sample["closeEase"]=="cubic-bezier(0.4, 0, 1, 1)", sample
            # 反向重开走 Control+K 的键盘时长。
            assert sample["reopenDuration"]==160 and sample["reopenEase"]=="cubic-bezier(0.2, 0.8, 0.2, 1)", sample
            assert sample["focused"] and sample["layoutStable"] and sample["imeKeptOpen"], sample
            assert sample["movingDuring"] and sample["triggerDuring"]=="true", sample
            assert sample["semanticClosed"] and sample["buttonHeld"], sample
            assert sample["start"]["opacity"]<0.05 and sample["quarter"]["opacity"]>0.5, sample
            assert sample["contentOpacity"]==1, sample
            assert sample["start"]["transform"]!="none" and sample["start"]["transform"]!=sample["quarter"]["transform"], sample
            assert sample["continuous"] and sample["resumed"], sample
            assert sample["settled"]=={"animations":0,"moving":False,"origin":"","triggerVisible":"true","focused":True}, sample
            field.fill("液态")
            field.press("Escape")
            assert field.input_value()==""
            field.press("Escape")
            panel.wait_for(state="detached")
            expect(trigger).to_be_focused()
            assert trigger.get_attribute("data-search-visible")=="false"
            assert trigger.get_attribute("aria-expanded")=="false"
            overlay=page.locator(".command-palette-overlay")
            page.emulate_media(reduced_motion="reduce")
            trigger.click()
            panel.wait_for(state="visible")
            assert overlay.get_attribute("data-search-moving") is None
            assert not panel.evaluate("el => el.getAnimations().length")
            assert trigger.get_attribute("data-search-visible")=="true"
            page.keyboard.press("Escape")
            panel.wait_for(state="detached")
            expect(trigger).to_be_focused()
            assert trigger.get_attribute("data-search-visible")=="false"
            page.emulate_media(reduced_motion="no-preference")
            page.evaluate("document.documentElement.dataset.motion='reduced'")
            trigger.focus()
            page.keyboard.press("Control+k")
            panel.wait_for(state="visible")
            assert overlay.get_attribute("data-search-moving") is None
            assert not panel.evaluate("el => el.getAnimations().length")
            page.keyboard.press("Escape")
            panel.wait_for(state="detached")
            page.evaluate("delete document.documentElement.dataset.motion")
        finally:
            context.close()
    print("全局搜索动效：面板本体带内容、锚点原点、首帧可见、反向连续与减少动效即时降级通过。",flush=True)


def verify_search_row_continuity(browser, origin):
    """Retained results move by asset ID; the real hit target and active option are not animated."""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="no-preference")
    page=context.new_page()
    try:
        page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
        page.locator("#preview-search").click()
        # The pending input also has an overlay but the real panel has not entered yet.
        # Result motion is intentionally disabled during the panel's own transform.
        field=page.locator("#compact-search-input")
        page.wait_for_function("""() => {
            const overlay=document.querySelector('#compact-search-input')?.closest('.command-palette-overlay');
            return Boolean(overlay)&&!overlay.hasAttribute('data-search-moving');
        }""")
        row=page.locator('[data-command-id="glass-panel"]')
        title=row.locator(".command-palette-item-copy")
        field.fill("glass")
        expect(field).not_to_have_attribute("aria-busy","true")
        row.wait_for(state="visible")
        row.evaluate("el => {window.retainedSearchRow=el}")
        old=title.bounding_box()["y"]
        field.fill("glass 系统")
        sample=title.evaluate("""async el=>{
          const a=el.getAnimations()[0];
          if(!a)throw Error('Retained visible result did not animate');
          a.pause();await a.ready;a.currentTime=0;
          const rect=el.getBoundingClientRect(),row=el.closest('[role="gridcell"]');
          const result={first:rect.top,hit:row.getBoundingClientRect().top,
            duration:a.effect.getTiming().duration,parentAnimations:row.getAnimations().length,
            same:row===window.retainedSearchRow};
          a.currentTime=90;
          result.middle=el.getBoundingClientRect().top;
          return result;
        }""")
        assert sample["same"] and sample["duration"]==180 and sample["parentAnimations"]==0, sample
        assert abs(sample["first"]-old)<1 and sample["middle"]>sample["first"], sample
        assert field.evaluate("el => document.activeElement===el && el.getAttribute('aria-activedescendant')==='command-result-0'")
        field.fill("glass")
        reversal=title.evaluate("""async el=>{
          const a=el.getAnimations()[0];a.pause();await a.ready;a.currentTime=0;
          return el.getBoundingClientRect().top;
        }""")
        assert abs(reversal-sample["middle"])<1, (reversal,sample)
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("document.querySelector('[data-command-id=glass-panel] .command-palette-item-copy').getAnimations().length===0")
        assert abs(title.bounding_box()["y"]-old)<1
        field.fill("glass 系统")
        assert title.evaluate("el => el.getAnimations().length")==0
        field.fill("no-matching-item-20261202")
        assert page.get_by_role("status").filter(has_text="没有找到").is_visible()
    finally:
        context.close()


def verify_asset_delivery_labels(browser, origin):
    """实际目录与全局搜索使用同一交付标注，保留键盘选择且文字不越界。"""
    samples = {
        "argus-ui": "仅参考",
        "continuous-progress-panel": "源码参考",
        "command-palette": "可独立交付",
        "batch-selection-table": "可独立交付",
    }
    for width, height, theme in ((1440, 900, "light"), (768, 900, "dark"), (390, 844, "dark")):
        context = browser.new_context(
            viewport={"width": width, "height": height}, color_scheme=theme, reduced_motion="reduce"
        )
        try:
            page = context.new_page()
            page.goto(origin+"?asset=argus-ui", wait_until="domcontentloaded")
            page.locator("#preview-search").wait_for(state="visible")
            if width < 761:
                page.locator("#menu-toggle").click()
            toggle = page.locator(".directory-filter-toggle")
            toggle.click()
            page.locator(".directory-management summary").click()
            page.locator(".directory-full-list input").check()
            toggle.click()
            if width < 761:
                page.keyboard.press("Escape")
            for asset, expected in samples.items():
                page.locator("#preview-search").click()
                field = page.locator("#compact-search-input")
                field.fill(asset)
                option = page.locator(f'[data-command-id="{asset}"]')
                option.locator(".asset-delivery-label").wait_for(state="visible")
                assert option.locator(".asset-delivery-label").inner_text() == expected
                assert option.locator(".asset-delivery-context").inner_text()
                assert field.get_attribute("aria-activedescendant") == option.get_attribute("id")
                field.press("Enter")
                page.locator("#compact-search-dialog").wait_for(state="hidden")
                if width < 761:
                    page.locator("#menu-toggle").click()
                row = page.locator(f'#gallery .project-row[data-open="{asset}"]')
                label = row.locator(".asset-delivery-label")
                label.scroll_into_view_if_needed(timeout=10000)
                assert label.is_visible()
                assert label.inner_text() == expected
                assert row.get_attribute("aria-current") == "true"
                assert expected in row.get_attribute("aria-label")
                assert label.evaluate("""el => {
                    const label = el.getBoundingClientRect(), line=el.parentElement.getBoundingClientRect();
                    return label.left >= line.left && label.right <= line.right + 1;
                }""")
                if width < 761:
                    page.keyboard.press("Escape")
            print(f"交付标签通过：{width}px / {theme} / 外部、源码、HTML、ZIP")
        finally:
            context.close()


def verify_search_experience(browser, origin):
    """Command Palette 全局搜索：居中、结果过滤、键盘导航、第二栏及 iframe 不变。"""
    for width,height in ((1440,900),(390,844)):
        context=browser.new_context(viewport={"width":width,"height":height},
                                    reduced_motion="reduce",locale="zh-CN")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=atlas-academia",wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached",timeout=30000)
            if width < 761:
                page.locator("#menu-toggle").click()
            page.locator(".project-row").first.wait_for(state="visible",timeout=30000)
            assert page.locator("#search").count()==0, "侧栏不应再存在独立搜索输入框"
            before=page.locator("#gallery .project-row").evaluate_all("(els)=>els.map(el=>el.dataset.id)")
            page.evaluate("() => window.__paletteFrame=document.querySelector('#preview-stage iframe')")
            if width < 761:
                # 移动抽屉覆盖了预览顶栏；用 Escape 关闭，不点击被遮挡的 menu-toggle。
                page.keyboard.press("Escape")
                assert not page.locator("#library-rail").evaluate("(el)=>el.classList.contains('is-open')")
            page.locator("#preview-search").click()
            # 入口位于设备控制组之后、项目说明之前；不随标题长度变更位置。
            viewport=page.locator("#viewport-controls").bounding_box()
            search_button=page.locator("#preview-search").bounding_box()
            separator=page.locator(".topbar-separator")
            info_button=page.locator("#preview-info").bounding_box()
            assert search_button["x"] > viewport["x"] + viewport["width"] - 1, "搜索按钮没有放在自适应选择器右侧"
            assert search_button["x"] + search_button["width"] < info_button["x"], "搜索按钮没有放在项目说明左侧"
            assert abs(search_button["y"] + search_button["height"]/2 - (viewport["y"] + viewport["height"]/2)) < 3, "搜索按钮与设备选择器未垂直居中"
            if separator.is_visible():
                line=separator.bounding_box()
                assert search_button["x"] + search_button["width"] < line["x"], "搜索按钮没有在竖向分隔线左侧"
            dialog=page.locator("#compact-search-dialog")
            dialog.wait_for(state="visible")
            field=page.locator("#compact-search-input")
            assert field.evaluate("(el)=>document.activeElement===el"), "全局搜索没有获得焦点"
            bounds=dialog.bounding_box()
            assert abs(bounds["x"]+bounds["width"]/2-width/2)<3, "搜索面板没有水平居中"
            assert abs(bounds["y"]+bounds["height"]/2-height/2)<3, "搜索面板没有垂直居中"
            assert field.evaluate("(el)=>getComputedStyle(el).outlineStyle")=="none", "全局搜索内层出现黑色焦点框"
            field.fill("liquid-orb")
            result=page.locator('#compact-search-results [data-command-index]').first
            result.wait_for(state="visible")
            # 搜索结果的选中高亮不能贴住滚动区域左右边界，也不再绘制勾号。
            gaps=result.evaluate("""el => {
                const row=el.getBoundingClientRect();
                const list=el.closest('.command-palette-list').getBoundingClientRect();
                return {left:row.left-list.left,right:list.right-row.right,
                        selected:el.getAttribute('aria-selected'),
                        background:getComputedStyle(el).backgroundColor};
            }""")
            assert gaps["left"] >= 7 and gaps["right"] >= 7, "搜索结果选中背景没有保留左右间距"
            assert gaps["selected"] == "true", "首项没有获得键盘导航选中态"
            assert gaps["background"] != "rgba(0, 0, 0, 0)", "选中项没有可见背景"
            assert page.locator(".command-palette-item-enter").count() == 0, "选中项仍出现多余勾号"
            result.hover()
            hover_background=result.evaluate("(el)=>getComputedStyle(el).backgroundColor")
            assert hover_background != gaps["background"], "鼠标悬停与键盘选中背景没有视觉差异"
            assert "liquid" in result.inner_text().lower() or "液态" in result.inner_text(), "搜索没有匹配到液态玻璃项目"
            assert page.locator("#gallery .project-row").evaluate_all("(els)=>els.map(el=>el.dataset.id)")==before, "输入时改变了第二栏排序或列表"
            assert page.evaluate("() => window.__paletteFrame===document.querySelector('#preview-stage iframe')"), "输入时 iframe 被重建"
            field.press("ArrowDown")
            assert field.get_attribute("aria-activedescendant").startswith("command-result-")
            field.press("Escape")
            assert field.input_value()=="", "首次 Esc 应清除查询"
            assert dialog.is_visible(), "首次 Esc 不应立即关闭面板"
            field.fill("missing-project-xyz-2026")
            assert page.locator(".compact-search-result").count()==0, "无结果状态仍显示项目"
            assert "没有找到" in page.locator(".command-palette-empty").inner_text()
            assert page.locator("#gallery .project-row").evaluate_all("(els)=>els.map(el=>el.dataset.id)")==before, "无结果查询清空了第二栏"
            page.locator(".command-palette-clear").click()
            assert field.input_value()=="", "清除搜索按钮失效"
            assert field.evaluate("(el)=>document.activeElement===el"), "清除后没有返回焦点"
            field.fill("mrr-admin")
            page.locator(".compact-search-result").first.wait_for(state="visible")
            field.press("Enter")
            dialog.wait_for(state="hidden")
            page.wait_for_function("() => document.querySelector('#preview-title')?.textContent?.toLowerCase().includes('mrr admin')")
            assert page.locator("#gallery .project-row").evaluate_all("(els)=>els.map(el=>el.dataset.id)")==before, "选择结果时错误重置了第二栏目录"
            page.keyboard.press("Control+k")
            dialog.wait_for(state="visible")
            assert page.locator("#compact-search-input").evaluate("(el)=>el===document.activeElement"), "快捷键未聚焦全局搜索"
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2"), "中央面板引起横向滚动"
            assert not errors, "全局搜索脚本异常："+ "; ".join(errors)
        finally:
            context.close()
    print("全局搜索回归通过：桌面/手机居中、搜索结果、键盘操作、清空与第二栏及 iframe 独立。")


def verify_search_syntax_and_actions(browser, origin):
    """搜索 2.0：语法芯片可移除、收藏不关闭面板、目录定位、拼音索引、空结果建议与最近搜索。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN",color_scheme="light")
    try:
        page=context.new_page()
        errors=track_page_errors(page)
        page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
        field=page.locator("#compact-search-input")
        dialog=page.locator("#compact-search-dialog")
        page.locator("#preview-search").click()
        dialog.wait_for(state="visible")
        field.fill("type:界面组件 theme:玻璃材质 玻璃")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length>0")
        chips=page.locator(".command-palette-token")
        expect(chips).to_have_count(2)
        assert chips.all_inner_texts()==["类型 · 界面组件","主题 · 玻璃材质"],chips.all_inner_texts()
        rows=page.locator(".compact-search-result")
        typed_count=rows.count()
        assert page.locator(".command-palette-row-action").count()==typed_count*2,"每个结果行应有两个独立第二动作"
        assert set(rows.locator(".command-palette-kind").all_inner_texts())=={"界面组件"},"type: 语法未限制结果类型"
        assert all("玻璃" in text for text in rows.locator(".command-palette-item-label").all_inner_texts()),"字面词未参与交集过滤"
        # 移除芯片：输入框文本同步去掉该 token，结果放宽但不关闭面板。
        chips.first.click()
        expect(chips).to_have_count(1)
        assert "type:" not in field.input_value() and "theme:玻璃材质" in field.input_value(),field.input_value()
        page.wait_for_function("(before) => document.querySelectorAll('.compact-search-result').length>=before",arg=typed_count)
        page.screenshot(path=str(OUTPUT/"search-syntax-chips.png"))
        # 收藏动作：不关闭面板、更新 aria-pressed 并持久化。
        field.fill("玻璃材质")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length>0")
        first=page.locator(".command-palette-row").filter(has=page.locator(".compact-search-result")).first
        target_id=first.locator(".compact-search-result").get_attribute("data-command-id")
        favorite_action=first.locator(".command-palette-row-action").first
        assert favorite_action.get_attribute("aria-pressed") in ("false",None)
        favorite_action.click()
        expect(first.locator(".command-palette-row-action").first).to_have_attribute("aria-pressed","true")
        assert dialog.is_visible(),"收藏第二动作不应关闭搜索面板"
        page.wait_for_function("(id) => { try { return JSON.parse(localStorage.getItem('ui-vault-favorites-v1')||'[]').includes(id); } catch { return false; } }",arg=target_id)
        # 在目录中定位：关闭面板、切到对应预览并在目录中选中/聚焦该行。
        first.locator(".command-palette-row-action").nth(1).click()
        dialog.wait_for(state="detached")
        page.wait_for_function("(id) => document.querySelector('.project-item.is-selected')?.dataset.id===id",arg=target_id)
        assert page.evaluate("(id) => document.activeElement?.matches('.project-row[data-open]') && document.activeElement.dataset.open===id",target_id),"定位后焦点应在目标目录行"
        assert f"asset={target_id}" in page.url,"在目录中定位未更新可分享链接"
        # 拼音：打开面板后按需加载离线索引，ytbl 命中液态玻璃。
        page.locator("#preview-search").click()
        dialog.wait_for(state="visible")
        field.fill("ytbl")
        page.wait_for_function("() => [...document.querySelectorAll('.compact-search-result .command-palette-item-label')].some(el=>el.textContent.includes('液态玻璃'))",timeout=15000)
        assert page.locator(".compact-search-result").count()>=1
        # 空结果建议：纠正错别字后可点击并恢复结果。
        field.fill("玻璃材制")
        suggestions=page.locator(".command-palette-suggestion")
        suggestions.first.wait_for(state="visible")
        assert 1<=suggestions.count()<=3,suggestions.count()
        texts=suggestions.all_inner_texts()
        assert "玻璃材质" in texts,texts
        page.screenshot(path=str(OUTPUT/"search-empty-suggestions.png"))
        suggestions.filter(has_text="玻璃材质").first.click()
        expect(field).to_have_value("玻璃材质")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length>0")
        assert page.locator(".command-palette-suggestions").count()==0,"恢复结果后仍显示空结果建议"
        # 选择结果后记录最近搜索；再次打开显示芯片并可重新应用。
        field.press("Enter")
        dialog.wait_for(state="detached")
        page.locator("#preview-search").click()
        dialog.wait_for(state="visible")
        recent=page.locator(".command-palette-recent-chip")
        recent.first.wait_for(state="visible")
        assert "玻璃材质" in recent.all_inner_texts(),recent.all_inner_texts()
        recent.filter(has_text="玻璃材质").first.click()
        expect(field).to_have_value("玻璃材质")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length>0")
        page.screenshot(path=str(OUTPUT/"search-recent.png"))
        # 手机宽度：芯片与行动作不引起横向滚动。
        page.set_viewport_size({"width":390,"height":844})
        field.fill("type:界面组件 玻璃")
        page.wait_for_function("() => document.querySelectorAll('.compact-search-result').length>0")
        assert page.locator(".command-palette-token").count()==1
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2"),"搜索 2.0 面板在手机宽度出现横向滚动"
        page.screenshot(path=str(OUTPUT/"search-syntax-mobile.png"))
        # 只让活动行的两个操作进入 Tab 顺序，保留 Enter 原生按钮行为。
        field.fill("ｔｙｐｅ：界面组件 玻璃")
        page.locator(".command-palette-token").first.click()
        expect(field).to_have_value("玻璃")
        field.fill("command-palette")
        field.press("ArrowDown")
        active=page.locator(".compact-search-result[aria-selected=true]")
        target_id=active.get_attribute("data-command-id")
        actions=active.locator("..").locator(".command-palette-row-action")
        for _ in range(6):
            page.keyboard.press("Tab")
            if actions.first.evaluate("el=>el===document.activeElement"):break
        expect(actions.first).to_be_focused()
        page.keyboard.press("Tab")
        expect(actions.nth(1)).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#library-rail.is-open")).to_be_visible()
        expect(page.locator(f'#gallery [data-open="{target_id}"]')).to_be_focused()
        page.keyboard.press("Escape")
        # 在已折叠的分组中定位，目标要重新挂载并获得焦点。
        page.set_viewport_size({"width":1440,"height":900})
        if not page.locator("#directory-group").is_visible():
            if not page.locator(".directory-management summary").is_visible():
                page.locator(".directory-filter-toggle").click()
            if not page.locator("#directory-group").is_visible():
                page.locator(".directory-management summary").click()
        page.locator("#directory-group").select_option("technology")
        group=page.locator("#gallery details").first
        target_id=group.locator("[data-open]").first.get_attribute("data-open")
        group.locator("summary").click()
        expect(group).not_to_have_attribute("open","")
        page.locator("#preview-search").click()
        field.fill(target_id)
        page.locator(f'[data-command-id="{target_id}"]').locator("..").locator(".command-palette-row-action").nth(1).click()
        expect(group.locator(f'[data-open="{target_id}"]')).to_be_focused()
        assert not errors,"搜索 2.0 脚本异常："+"; ".join(errors)
    finally:
        context.close()
    print("搜索 2.0 回归通过：语法芯片、收藏/定位第二动作、拼音、空结果建议、最近搜索与移动端无溢出。")


def verify_directory_url_state(browser, origin):
    """目录查询/筛选/排序/分组写入 URL：replaceState 不增条目、分享恢复、前进后退与旧链接兼容。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN",color_scheme="light")
    try:
        page=context.new_page()
        errors=track_page_errors(page)
        page.goto(origin+"?asset=editor-shell",wait_until="domcontentloaded")
        page.locator(".project-row").first.wait_for(state="visible",timeout=30000)
        entry1=page.url
        history_base=page.evaluate("history.length")
        # 排序、分组、分面与分类都使用 replaceState：历史条目数不变。
        page.locator("#sort").locator("xpath=following-sibling::button[1]").click()
        page.locator('.select-popover:not([hidden]) [role="option"][data-value="az"]').click()
        page.wait_for_function("() => new URL(location.href).searchParams.get('sort')==='az'")
        page.locator(".directory-filter-toggle").click()
        page.locator("#directory-group").select_option("style")
        page.locator("#category-nav [data-category='inspiration']").click()
        page.wait_for_function("() => new URL(location.href).searchParams.get('category')==='inspiration'")
        page.wait_for_function("() => new URL(location.href).searchParams.get('group')==='style'")
        style_select=page.locator("#style-filter")
        # 只选有多条真实命中的分面，后续需要切换另一条结果并恢复历史。
        styles=style_select.locator("option").evaluate_all("els=>els.map(el=>[el.value,el.textContent])")
        style_value=next((value for value,label in styles if value and
                          (match:=re.search(r"（(\d+)）$",label)) and int(match.group(1))>1),None)
        assert style_value,("缺少可切换项目的视觉风格分面",styles)
        style_select.select_option(style_value)
        page.wait_for_function("() => new URL(location.href).searchParams.getAll('style').length===1")
        assert page.evaluate("history.length")==history_base,"筛选/排序变化不应新增历史条目（应为 replaceState）"
        saved=page.url
        for key in ("category=inspiration","sort=az","group=style","style="):
            assert key in saved,(key,saved)
        assert page.locator("#results-count").inner_text().isdigit() and int(page.locator("#results-count").inner_text())>0
        page.screenshot(path=str(OUTPUT/"directory-url-state.png"))
        # 刷新与分享同一链接都恢复目录状态。
        page.reload(wait_until="domcontentloaded")
        page.locator(".project-row").first.wait_for(state="visible",timeout=30000)
        assert page.url==saved,(page.url,saved)
        assert page.locator("#sort").input_value()=="az"
        assert page.locator("#directory-group").input_value()=="style"
        assert page.locator("#style-filter").input_value()==style_value
        with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN") as share_context:
            share=share_context.new_page()
            share_errors=track_page_errors(share)
            share.goto(saved,wait_until="domcontentloaded")
            share.locator(".project-row").first.wait_for(state="visible",timeout=30000)
            assert share.locator("#sort").input_value()=="az"
            assert share.locator("#directory-group").input_value()=="style"
            assert share.locator("#style-filter").input_value()==style_value
            assert share.locator("#category-nav .nav-button.is-active").get_attribute("data-category")=="inspiration"
            assert not share_errors, "分享链接页面脚本异常："+"; ".join(share_errors)
        # 选中资产 pushState 新条目：新条目携带当前目录参数，后退/前进恢复各自目录与资产。
        current_asset=page.evaluate("() => new URL(location.href).searchParams.get('asset')")
        candidates=page.locator(".project-row").evaluate_all("(els)=>els.map(el=>el.dataset.open)")
        assert len(set(candidates))>1,(style_value,current_asset,candidates,saved)
        other_asset=next(item for item in candidates if item!=current_asset)
        page.locator(f'.project-row[data-open="{other_asset}"]').click()
        page.wait_for_function("(id)=>new URL(location.href).searchParams.get('asset')===id",arg=other_asset)
        selected_url=page.url
        assert page.evaluate("history.length")==history_base+1,"选中资产应新增历史条目"
        for key in ("category=inspiration","sort=az","group=style","style="):
            assert key in selected_url,(key,selected_url)
        page.go_back()
        page.wait_for_function("(target)=>location.href===target",arg=saved)
        assert page.locator("#sort").input_value()=="az"
        assert page.locator("#category-nav .nav-button.is-active").get_attribute("data-category")=="inspiration"
        assert page.locator("#preview-title").inner_text()!=""
        page.go_forward()
        page.wait_for_function("(target)=>location.href===target",arg=selected_url)
        assert page.locator("#sort").input_value()=="az"
        assert page.locator("#preview-title").inner_text()!=""
        # 查询词与旧参数：q 参与目录过滤并通过分享链接保留；失效分类/排序回落后清理 URL。
        with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN") as legacy_context:
            legacy=legacy_context.new_page()
            legacy_errors=track_page_errors(legacy)
            legacy.goto(origin+"?asset=editor-shell&view=operations&q=%E7%8E%BB%E7%92%83&category=retired&sort=bad&group=bad&reuse=bad&unknown=1",wait_until="domcontentloaded")
            legacy.locator(".project-row").first.wait_for(state="visible",timeout=30000)
            legacy.wait_for_function("""() => {
              const params=new URL(location.href).searchParams;
              return params.get('q')==='玻璃' && !params.has('category') && !params.has('sort') && !params.has('group') && !params.has('reuse');
            }""")
            legacy_url=legacy.url
            assert "unknown=1" in legacy_url and "view=" not in legacy_url
            assert legacy.locator("#sort").input_value()=="featured"
            assert legacy.locator("#directory-group").input_value()=="none"
            expect(legacy.locator("#results-count")).to_have_text(re.compile(r"^[1-9][0-9]*$"))
            # 在恢复的查询上继续筛选：q 保留且仍以 replaceState 更新。
            legacy.locator("#category-nav [data-category='inspiration']").click()
            legacy.wait_for_function("() => new URL(location.href).searchParams.get('category')==='inspiration'")
            assert "q=%E7%8E%BB%E7%92%83" in legacy.url and "unknown=1" in legacy.url
            assert not legacy_errors,"旧链接兼容页面脚本异常："+"; ".join(legacy_errors)
        assert not errors,"目录 URL 状态页面脚本异常："+"; ".join(errors)
    finally:
        context.close()
    print("目录 URL 状态回归通过：replaceState 筛选、分享/刷新恢复、pushState 选中与前进后退、旧链接兼容。")


def verify_directory_full_text(browser, origin):
    """目录直达链接也需要全文。首批失败时区分索引结果和最终命中，重试不挤占历史。"""
    # “无障碍”已能匹配 React Aria 的标题。保留该真实查询，另测只命中正文的场景。
    cases=((390,844,detail_only_query(DIST),""), (1440,900,"无障碍","animated-counter"),
           (1440,900,"布局","command-palette"))
    for width,height,query,asset in cases:
        with browser.new_context(viewport={"width":width,"height":height},locale="zh-CN",reduced_motion="reduce") as context:
            page=context.new_page()
            errors=track_page_errors(page)
            full=[]
            def record(request):
                if request.url.split("?")[0].endswith("/content/assets.json"):
                    full.append(request.url)
            page.on("request",record)
            context.route("**/content/assets.json*",lambda route:route.fulfill(status=503,body="unavailable"),times=1)
            url=origin+"?q="+query+("&asset="+asset if asset else "")
            page.goto(url,wait_until="domcontentloaded")
            count=page.locator("#results-count")
            expect(page.locator("#results-status")).to_contain_text("仅检索索引")
            expect(count).to_have_text(re.compile(r"仅索引 [0-9]+"))
            partial_count=int(count.text_content().split()[-1])
            history=page.evaluate("history.length")
            if not asset:
                assert partial_count==0,(query,partial_count)
                expect(page.locator("#preview-stage")).to_contain_text("全文加载失败")
                page.get_by_role("button",name="重新加载全文").click()
            else:
                assert partial_count>0,(query,partial_count)
                frame=page.locator('#preview-stage iframe[data-preview-status="loaded"]').element_handle()
                page.evaluate("el=>{window.reloads=0;el.addEventListener('load',()=>window.reloads++);}",frame)
                page.get_by_role("button",name="重试全文").click()
                expect(page.locator(".directory-filter-toggle")).to_be_focused()
            expect(count).to_have_text(re.compile(r"^[1-9][0-9]*$"))
            assert int(count.text_content())>partial_count,(query,partial_count,count.text_content())
            expect(page.locator("#empty")).to_be_hidden()
            expect(page.locator("#results-status")).to_contain_text("找到 ")
            assert len(full)==2,full
            if not asset:
                page.locator('#preview-stage iframe[data-preview-status="loaded"]').wait_for()
                asset=page.locator('#gallery [data-open][aria-current="true"]').get_attribute("data-open")
                assert asset
                assert page.locator("#preview-title").inner_text() not in ("没有匹配的项目","全文加载失败")
            else:
                assert page.evaluate("el=>el===document.querySelector('#preview-stage iframe')&&window.reloads===0",frame)
            page.wait_for_function("""([query,id])=>{
              const params=new URL(location.href).searchParams;
              return params.get('q')===query&&params.get('asset')===id;
            }""",arg=[query,asset])
            assert page.evaluate("history.length")==history
            assert not errors,errors
    print("目录全文直达回归通过：仅正文命中时恢复预览，索引命中时保留指定项目，失败可重试且不新增历史。")


def verify_favorites_backup(browser, origin):
    """设置「数据」页：收藏 JSON 导出带版本号、导入校验并合并去重、清空需二次确认。"""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN",color_scheme="light",accept_downloads=True)
    context.add_init_script("try{localStorage.setItem('ui-vault-favorites-v1', JSON.stringify(['editor-shell','glass-panel']))}catch{}")
    try:
        page=context.new_page()
        errors=track_page_errors(page)
        page.goto(origin+"?asset=editor-shell&view=settings",wait_until="domcontentloaded")
        page.locator("#settings-view").wait_for(state="visible",timeout=30000)
        page.locator('[data-settings-section="data"]').click()
        status=page.locator("#favorites-status")
        status.wait_for(state="visible")
        assert page.locator(".settings-favorites-copy strong").inner_text()=="我的收藏 · 2 项"
        with page.expect_download(timeout=10000) as download_info:
            page.locator("#favorites-export").click()
        download=download_info.value
        assert download.suggested_filename=="ui-vault-favorites.json",download.suggested_filename
        exported=json.loads(Path(download.path()).read_text(encoding="utf-8"))
        assert exported["version"]==1 and exported["favorites"]==["editor-shell","glass-panel"],exported
        # 第一次点击只进入确认态，不改变存储；取消后恢复原按钮。
        page.locator("#favorites-clear").click()
        page.locator("#favorites-clear-confirm").wait_for(state="visible")
        assert page.locator("#favorites-clear-confirm").evaluate("el=>document.activeElement===el")
        assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1')).length")==2
        assert "再次确认" in status.inner_text()
        page.locator("#favorites-clear-cancel").click()
        assert page.locator("#favorites-clear-confirm").count()==0
        page.wait_for_function("() => document.activeElement?.id==='favorites-clear'")
        # 二次确认后清空存储与界面计数。
        page.locator("#favorites-clear").click()
        page.locator("#favorites-clear-confirm").click()
        page.wait_for_function("() => JSON.parse(localStorage.getItem('ui-vault-favorites-v1')).length===0")
        expect(status).to_contain_text("已清空 2 项收藏")
        assert page.locator(".settings-favorites-copy strong").inner_text()=="我的收藏 · 0 项"
        assert page.locator("#favorite-count").inner_text()=="0"
        assert page.locator("#favorites-clear").is_disabled()
        page.wait_for_function("() => document.activeElement?.id==='settings-favorites'")
        with tempfile.TemporaryDirectory() as tmp:
            good=Path(tmp)/"favorites.json"
            good.write_text(json.dumps({"version":1,"favorites":["editor-shell","glass-panel","unknown-asset-xyz","glass-panel"]}),encoding="utf-8")
            page.locator("#favorites-import").set_input_files(str(good))
            page.wait_for_function("() => document.querySelector('#favorites-status').textContent.includes('已合并')")
            assert "已合并 2 项收藏，共 2 项" in status.inner_text(),status.inner_text()
            assert "跳过 1 项" in status.inner_text(),status.inner_text()
            assert sorted(page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1'))"))==["editor-shell","glass-panel"]
            assert page.locator("#favorite-count").inner_text()=="2"
            # 首次导出的文件也可直接导入，既有收藏顺序保持不变。
            page.locator("#favorites-import").set_input_files(str(download.path()))
            expect(status).to_contain_text("没有新增")
            assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1'))")==exported["favorites"]
            # 重复导入相同文件：合并不重复计数。
            page.locator("#favorites-import").set_input_files(str(good))
            page.wait_for_function("() => document.querySelector('#favorites-status').textContent.includes('没有新增')")
            assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1')).length")==2
            bad=Path(tmp)/"bad-version.json"
            bad.write_text('{"version":9,"favorites":["editor-shell"]}',encoding="utf-8")
            page.locator("#favorites-import").set_input_files(str(bad))
            page.wait_for_function("() => document.querySelector('#favorites-status').textContent.includes('导入失败')")
            assert "版本" in status.inner_text()
            assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1')).length")==2
            broken=Path(tmp)/"broken.json"
            broken.write_text('{not-json',encoding="utf-8")
            page.locator("#favorites-import").set_input_files(str(broken))
            page.wait_for_function("() => document.querySelector('#favorites-status').textContent.includes('有效的 JSON')")
            assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1')).length")==2
            huge=Path(tmp)/"too-big.json"
            huge.write_bytes(b" "*(256*1024+1))
            page.locator("#favorites-import").set_input_files(str(huge))
            expect(status).to_contain_text("256 KB")
            assert page.evaluate("JSON.parse(localStorage.getItem('ui-vault-favorites-v1'))")==exported["favorites"]
        # 另一页修改收藏之后，旧的确认按钮必须失效。
        page.locator("#favorites-clear").click()
        with context.new_page() as other:
            other.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
            other.locator("#preview-favorite").click()
            expect(page.locator(".settings-favorites-copy strong")).to_contain_text("3 项")
            expect(page.locator("#favorites-clear-confirm")).to_have_count(0)
        page.screenshot(path=str(OUTPUT/"settings-favorites.png"))
        # 手机宽度下数据页不引起横向滚动。
        page.set_viewport_size({"width":390,"height":844})
        page.wait_for_function("() => document.documentElement.scrollWidth <= innerWidth + 2")
        page.screenshot(path=str(OUTPUT/"settings-favorites-mobile.png"))
        assert not errors,"收藏备份页面脚本异常："+"; ".join(errors)
    finally:
        context.close()
    print("收藏备份回归通过：版本化导出、导入校验合并去重、清空二次确认与移动端无溢出。")


def verify_font_budget_and_delivery(browser, origin):
    """首屏字体只请求 latin + ui-core 两档四份 WOFF2：总字节 ≤ 500 KiB，长尾与常用字兜底不随首屏加载。"""
    expected=sorted(['975yuan-400-latin.woff2','975yuan-400-ui-core.woff2','975yuan-700-latin.woff2','975yuan-700-ui-core.woff2'])
    for width,height in ((1440,900),(390,844)):
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",locale="zh-CN",color_scheme="light")
        try:
            page=context.new_page()
            errors=track_page_errors(page)
            responses=[]
            page.on("response",lambda r:responses.append(r) if ".woff2" in r.url else None)
            page.goto(origin,wait_until="networkidle")
            page.evaluate("() => document.fonts.ready")
            names=sorted(r.url.rsplit("/",1)[-1].split("?",1)[0] for r in responses)
            assert names==expected,names
            assert all(r.status==200 for r in responses),[r.status for r in responses]
            total=sum(len(r.body()) for r in responses)
            assert 0<total<=500*1024,f"首屏字体 {total} B 超过 500 KiB"
            loaded=page.evaluate("""() => [...document.fonts].filter(f=>f.family.includes('975 Yuan')&&f.status==='loaded').map(f=>f.family+'|'+f.weight)""")
            assert len(loaded)==4,loaded
            assert page.evaluate("""() => ['400 14px "975 Yuan"','700 14px "975 Yuan"'].every(f=>document.fonts.check(f,'设计资料库 全部资源 精选工作台'))"""),"首屏字体未覆盖界面文案"
            assert "975 Yuan" in page.evaluate("getComputedStyle(document.body).fontFamily")
            assert not errors,"字体首屏加载脚本异常："+"; ".join(errors)
        finally:
            context.close()
    print("首屏字体回归通过：两档四份拉丁/核心分片，总字节低于 500 KiB。")


def verify_catalog_layering(browser, origin):
    """目录分层：首屏只拉索引，选中资产按 16 桶分片补齐详情；索引不可用时回退完整清单。"""
    full={a["id"]:a for a in decode_asset_manifest(json.loads((ROOT/"content/assets.json").read_text(encoding="utf-8")))}
    def shard_name(asset_id):
        return f"assets.detail-{detail_bucket(asset_id):02d}.json"
    for width,height in ((1440,900),(390,844)):
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",locale="zh-CN",color_scheme="light")
        try:
            page=context.new_page()
            errors=track_page_errors(page)
            requests=[]
            bodies={}
            page.on("request",lambda request:requests.append(request.url.rsplit("/content/",1)[-1].split("?",1)[0]) if "/content/" in request.url else None)
            def record(response):
                if "/content/" in response.url and response.status==200:
                    bodies[response.url.rsplit("/content/",1)[-1].split("?",1)[0]]=response.body()
            page.on("response",record)
            target="command-palette"
            page.goto(origin+f"?asset={target}",wait_until="domcontentloaded")
            page.wait_for_function("(title)=>document.querySelector('#preview-title')?.textContent.trim()===title",arg=full[target]["title"])
            expect(page.locator("#preview-ai-copy")).to_be_enabled(timeout=15000)
            page.wait_for_load_state("networkidle")
            if width>=760:
                assert page.locator(".project-scroll").evaluate("el=>el.scrollTop")==0,"补齐详情后目录顶部错位"
            assert requests.count("assets.index.json")==1,requests
            assert "assets.json" not in requests,requests
            assert requests.count(shard_name(target))==1,requests
            assert not [name for name in requests if name.startswith("assets.detail-") and name!=shard_name(target)],requests
            index=json.loads(bodies["assets.index.json"])
            assert all("description" not in asset and "reuseNotes" not in asset and "tuningPoints" not in asset for asset in index["assets"])
            assert len(index["assets"])==len(full)
            first_screen=[name for name in ("assets.index.json","categories.json","projects.json","preview-health.json") if name in bodies]
            assert len(first_screen)==4,(first_screen,list(bodies))
            assert sum(len(gzip.compress(bodies[name],9)) for name in first_screen)<=140*1024
            assert len(gzip.compress(bodies["assets.index.json"],9))<=80*1024
            snippet=full[target]["description"][:16].strip()
            page.locator("#preview-info").click()
            page.locator("#project-dialog").wait_for(state="visible")
            page.wait_for_function("(text)=>document.querySelector('#project-info')?.textContent.includes(text)",arg=snippet)
            page.keyboard.press("Escape")
            page.locator("#project-dialog").wait_for(state="hidden")
            # 切换另一个资产：只补它所在分片，首屏仍不请求完整清单。
            second="editor-shell"
            page.goto(origin+f"?asset={second}",wait_until="domcontentloaded")
            page.wait_for_function("(title)=>document.querySelector('#preview-title')?.textContent.trim()===title",arg=full[second]["title"])
            expect(page.locator("#preview-ai-copy")).to_be_enabled(timeout=15000)
            page.wait_for_load_state("networkidle")
            if width>=760:
                directory=page.locator(".project-scroll")
                assert directory.evaluate("el=>el.scrollTop")==0,"重新载入时首行锚点吞掉了目录内边距"
                directory.evaluate("el=>el.scrollTop=1285")
                page.wait_for_function("() => JSON.parse(sessionStorage.getItem('ui-vault:directory-session:v1'))?.flat?.index>10")
            assert requests.count("assets.index.json")==2,requests
            assert requests.count(shard_name(second))==1,requests
            assert requests.count(shard_name(target))==1,requests
            assert "assets.json" not in requests,requests
            if width<760:
                page.keyboard.press("Control+k")
            else:
                page.locator("#preview-search").click()
            field=page.locator("#compact-search-input")
            field.fill("fav:false")
            expect(page.locator(".command-palette-token")).to_have_count(1)
            assert "assets.json" not in requests,requests
            frame=page.locator("#preview-stage iframe").element_handle()
            # 用仅在说明中命中的实际记录验证全文。结果应与之前打开哪个分片无关。
            expected=[a["id"] for a in full.values() if "无障碍" in json.dumps([a.get(k) for k in ("description","reuseNotes","tuningPoints")],ensure_ascii=False)]
            assert expected
            field.fill("无障碍")
            expect(field).not_to_have_attribute("aria-busy","true")
            expect(page.locator(".command-palette-retry")).to_have_count(0)
            shown=page.locator("[data-command-id]").evaluate_all("rows=>rows.map(row=>row.dataset.commandId)")
            assert set(expected)<=set(shown),(expected,shown)
            field.fill("布局")
            expect(page.locator(".command-palette-count")).to_contain_text("匹配")
            assert requests.count("assets.json")==1,requests
            if width>=760:
                assert directory.evaluate("el=>el.scrollTop")==1285,"加载全文后目录锚点错位"
            assert page.evaluate("el=>document.querySelector('#preview-stage iframe')===el",frame)
            assert not errors,"目录分层页面脚本异常："+"; ".join(errors)
        finally:
            context.close()
    # 详情与完整清单都失败，预览仍可用。项目说明内重试当前桶，成功才恢复 AI。
    with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN") as context:
        page=context.new_page()
        errors=track_page_errors(page)
        target="command-palette"
        fail=lambda route:route.fulfill(status=503,body="unavailable")
        context.route("**/content/assets.json*",fail)
        context.route("**/content/"+shard_name(target)+"*",fail,times=1)
        page.goto(origin+f"?asset={target}",wait_until="domcontentloaded")
        frame=page.locator('#preview-stage iframe[data-preview-status="loaded"]').element_handle()
        page.locator("#preview-info").click()
        retry=page.get_by_role("button",name="重新加载详情")
        expect(retry).to_be_visible()
        expect(page.locator("#preview-ai-copy")).to_be_disabled()
        retry.click()
        expect(retry).to_have_count(0)
        expect(page.locator("#preview-ai-copy")).to_be_enabled()
        expect(page.locator("#project-info")).to_contain_text(full[target]["description"][:16].strip())
        assert page.evaluate("el=>document.querySelector('#preview-stage iframe')===el",frame)
        assert not errors,errors
    # 旧静态宿主仍只有完整 assets.json 时，索引 404 或格式不兼容都必须自动回退。
    for failure in ("missing","invalid"):
        context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN",color_scheme="light")
        try:
            if failure=="missing":
                context.route("**/content/assets.index.json*",lambda route:route.fulfill(status=404,content_type="application/json",body='{"error":"not found"}'))
            else:
                context.route("**/content/assets.index.json*",lambda route:route.fulfill(status=200,content_type="application/json",body='{"format":"broken"}'))
            page=context.new_page()
            errors=track_page_errors(page)
            requests=[]
            page.on("request",lambda request:requests.append(request.url.rsplit("/content/",1)[-1].split("?",1)[0]) if "/content/" in request.url else None)
            target="command-palette"
            page.goto(origin+f"?asset={target}",wait_until="domcontentloaded")
            page.wait_for_function("(title)=>document.querySelector('#preview-title')?.textContent.trim()===title",arg=full[target]["title"])
            expect(page.locator("#preview-ai-copy")).to_be_enabled(timeout=15000)
            page.wait_for_load_state("networkidle")
            assert requests.count("assets.index.json")==1,requests
            assert requests.count("assets.json")==1,requests
            assert not [name for name in requests if name.startswith("assets.detail-")],requests
            snippet=full[target]["description"][:16].strip()
            page.locator("#preview-info").click()
            page.locator("#project-dialog").wait_for(state="visible")
            page.wait_for_function("(text)=>document.querySelector('#project-info')?.textContent.includes(text)",arg=snippet)
            assert not errors,"单文件回退页面脚本异常："+"; ".join(errors)
        finally:
            context.close()
    print("目录分层回归通过：首屏只请求索引（gzip ≤ 140 KiB），按桶加载详情，首次自由文本检索补全正文，失败可回退和原位重试。")


def verify_slow_dialog_handoff(browser, origin):
    """在真实模块请求上控制慢加载，验证从占位到正式内容没有关闭、重开或焦点跳出。"""
    for cancel in (False,True):
        with browser.new_context(viewport={"width":1280,"height":840},locale="zh-CN",reduced_motion="reduce") as context:
            held=[]
            page=context.new_page()
            errors=track_page_errors(page)
            context.route("**/chunks/ProjectDialog-*",lambda route:held.append(route))
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            opener=page.locator("#preview-info")
            expect(opener).to_be_enabled()
            dialog=page.locator("#project-dialog")
            dialog.evaluate("""el=>{
              window.modalCalls={show:0,close:0};
              for(const [method,key] of [['showModal','show'],['close','close']]){
                const original=el[method].bind(el);
                el[method]=(...args)=>{window.modalCalls[key]++;return original(...args)};
              }
            }""")
            opener.press("Enter")
            expect(dialog.get_by_role("button",name="取消",exact=True)).to_be_visible()
            assert len(held)==1
            if cancel:
                page.keyboard.press("Escape")
                expect(dialog).to_be_hidden()
                expect(opener).to_be_focused()
            with page.expect_response("**/chunks/ProjectDialog-*"):
                held[0].continue_()
            if cancel:
                expect(dialog).to_be_hidden()
                opener.press("Enter")
            expect(dialog.locator("#dialog-overview")).to_be_visible()
            expect(dialog).to_have_attribute("data-stable-height","true")
            expect(dialog.locator("#dialog-close")).to_be_focused()
            assert page.evaluate("window.modalCalls")=={"show":1+int(cancel),"close":int(cancel)}
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            expect(opener).to_be_focused()
            assert len(held)==1 and not errors,errors


def verify_lazy_panel_recovery(browser, origin):
    """用真实 HTTP 503 验证面板和按需 AI 依赖可独立重试，同版本重试不得重建预览。"""
    verify_slow_dialog_handoff(browser, origin)
    cases=[
        ("CompactSearchPanel","#preview-search","#compact-search-input"),
        ("ProjectDialog","#preview-info","#project-dialog[open] #dialog-overview"),
        ("AIContext","#preview-info","#project-dialog[open] .ai-copy-primary"),
        ("ParameterDock","#preview-parameters","#parameter-dock-title"),
        ("SettingsPanel","#settings-open","#settings-title"),
    ]
    for name,trigger,target in cases:
        with browser.new_context(viewport={"width":1440,"height":900},locale="zh-CN",reduced_motion="reduce") as context:
            page=context.new_page()
            errors=track_page_errors(page)
            requests=[]
            def respond(route):
                requests.append(route.request.url)
                if len(requests)==1:
                    route.fulfill(status=503,body="temporarily unavailable")
                else:
                    route.continue_()
            context.route("**/chunks/"+name+"-*",respond)
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            expect(page.locator("#preview-ai-copy")).to_be_enabled()
            frame=page.locator('#preview-stage iframe[data-preview-status="loaded"]').element_handle()
            page.evaluate("""frame=>{window.retryLoads=0;frame.addEventListener("load",()=>window.retryLoads++)}""",frame)
            # 不经过 hover 或 focus 预取，覆盖从完全冷状态直接打开面板。
            page.locator(trigger).evaluate("el=>el.click()")
            retry=page.get_by_role("button",name="重试",exact=True)
            expect(retry).to_be_visible()
            assert len(requests)==1,requests
            retry.click()
            expect(page.locator(target)).to_be_visible(timeout=8000)
            assert len(requests)==2 and requests[1]==requests[0]+"&retry=1",requests
            assert page.evaluate("el=>document.querySelector('#preview-stage iframe')===el && window.retryLoads===0",frame)
            assert not errors,(name,errors)
    # 故意延迟搜索块，确认等候期间的输入不会丢，Esc 可取消而且迟到的模块不会重开面板。
    for cancel in (True,False):
        with browser.new_context(viewport={"width":390,"height":844},locale="zh-CN",reduced_motion="reduce") as context:
            held=[]
            page=context.new_page()
            errors=track_page_errors(page)
            context.route("**/chunks/CompactSearchPanel-*",lambda route:held.append(route))
            page.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
            expect(page.locator("#preview-ai-copy")).to_be_enabled()
            with page.expect_request("**/chunks/CompactSearchPanel-*"):
                page.keyboard.press("Control+k")
            waiting=page.locator("#pending-search-input")
            expect(waiting).to_be_focused()
            waiting.fill("无障碍")
            if cancel:
                page.keyboard.press("Escape")
                expect(waiting).to_have_count(0)
                assert not page.locator(".app-shell").evaluate("el=>el.inert")
            assert len(held)==1
            with page.expect_response("**/chunks/CompactSearchPanel-*"):
                held[0].continue_()
            if cancel:
                expect(page.locator("#preview-search")).to_have_attribute("data-search-visible","false")
                expect(page.locator("#compact-search-dialog")).to_have_count(0)
                page.keyboard.press("Control+k")
            field=page.locator("#compact-search-input")
            expect(field).to_be_focused()
            expect(field).to_have_value("" if cancel else "无障碍")
            if not cancel:
                expect(page.locator(".compact-search-result").first).to_be_visible()
                field.press("End")
                field.press("a")
                expect(field).to_have_value("无障碍a")
            assert not errors,errors
    # 使用 Chromium 的真实组词事件。普通 fill 无法模拟分块到达时仍在进行的中文选词。
    with browser.new_context(viewport={"width":1440,"height":900},locale="zh-CN",reduced_motion="reduce") as context:
        page=context.new_page()
        errors=track_page_errors(page)
        held=[]
        context.route("**/chunks/CompactSearchPanel-*",lambda route:held.append(route))
        page.goto(origin+"?asset=command-palette",wait_until="domcontentloaded")
        expect(page.locator("#preview-ai-copy")).to_be_enabled()
        with page.expect_request("**/chunks/CompactSearchPanel-*"):
            page.keyboard.press("Control+k")
        waiting=page.locator("#pending-search-input")
        expect(waiting).to_be_focused()
        waiting.press("Shift+Tab")
        cancel=page.get_by_role("button",name="取消",exact=True)
        expect(cancel).to_be_focused()
        cancel.press("Tab")
        expect(waiting).to_be_focused()
        ime=context.new_cdp_session(page)
        ime.send("Input.imeSetComposition",{"text":"wuzhangai","selectionStart":9,"selectionEnd":9})
        expect(waiting).to_have_value("wuzhangai")
        with page.expect_response("**/chunks/CompactSearchPanel-*"):
            held[0].continue_()
        page.wait_for_load_state("networkidle")
        expect(waiting).to_be_focused()
        ime.send("Input.insertText",{"text":"无障碍"})
        field=page.locator("#compact-search-input")
        expect(field).to_be_focused()
        expect(field).to_have_value("无障碍")
        expect(page.locator(".compact-search-result").first).to_be_visible()
        assert not errors,errors
    print("按需加载故障恢复通过：五块首次 503 后重试，慢加载保留输入、组词与键盘焦点，取消不重建预览。")


def verify_lazy_panel_chunks(browser, origin):
    """按需面板拆分：首屏不请求懒加载块；首次打开搜索、说明、参数、AI 复制与设置时才各取一次。"""
    lazy_prefixes=("SettingsPanel-","CompactSearchPanel-","ProjectDialog-","ParameterDock-","AIContext-")
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce",locale="zh-CN",color_scheme="light",permissions=["clipboard-read","clipboard-write"])
    try:
        page=context.new_page()
        errors=track_page_errors(page)
        chunks=[]
        page.on("request",lambda request:chunks.append(request.url.rsplit("/assets/chunks/",1)[-1].split("?",1)[0]) if "/assets/chunks/" in request.url else None)
        def hits(prefix):return [name for name in chunks if name.startswith(prefix)]
        page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
        expect(page.locator("#preview-ai-copy")).to_be_enabled(timeout=15000)
        page.wait_for_load_state("networkidle")
        assert chunks,"首屏应加载静态共享块"
        assert not [name for name in chunks if name.startswith(lazy_prefixes)],f"首屏不应提前请求按需面板块：{chunks}"
        # 搜索面板：首次打开才加载。
        page.locator("#preview-search").click()
        page.locator("#compact-search-dialog").wait_for(state="visible")
        expect(page.locator("#compact-search-input")).to_be_focused()
        page.keyboard.press("Escape")
        page.locator("#compact-search-dialog").wait_for(state="hidden")
        assert len(hits("CompactSearchPanel-"))==1,hits("CompactSearchPanel-")
        # 项目说明：首次打开才加载；随后切到资料页打开实时参数。
        page.locator("#preview-info").click()
        page.locator("#project-dialog").wait_for(state="visible")
        assert len(hits("ProjectDialog-"))==1,hits("ProjectDialog-")
        page.locator("#tab-page-info").click()
        page.get_by_role("button",name="在预览旁实时编辑").click()
        page.locator("#parameter-dock-title").wait_for(state="visible")
        assert len(hits("ParameterDock-"))==1,hits("ParameterDock-")
        page.locator("#parameter-dock").get_by_role("button",name="关闭实时参数").click()
        page.locator("#parameter-dock").wait_for(state="hidden")
        # AI 复制：提示词与参考校验按需加载，剪贴板仍在点击手势内写入。
        page.bring_to_front()
        page.evaluate("()=>navigator.clipboard.writeText('')")
        page.locator("#preview-ai-copy").click()
        expect(page.locator("#toast")).to_contain_text("AI 参考资料已复制",timeout=15000)
        assert len(hits("AIContext-"))==1,hits("AIContext-")
        # 设置页：首次打开才加载完整设置面板。
        page.locator("#settings-open").click()
        page.locator("#settings-title").wait_for(state="visible")
        assert len(hits("SettingsPanel-"))==1,hits("SettingsPanel-")
        for prefix in lazy_prefixes:assert len(hits(prefix))==1,(prefix,hits(prefix))
        assert len(chunks)==len(set(chunks)),f"按需面板块不应重复下载：{chunks}"
        assert not errors,"按需加载页面脚本异常："+"; ".join(errors)
    finally:
        context.close()
    print("按需面板分块回归通过：首屏不请求懒加载块，搜索/说明/参数/AI/设置首次打开各加载一次且功能可用。")


def verify_material_edit_boundaries(browser, origin):
    """Invalid persisted material settings and interrupted edit transactions."""
    with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce") as context:
        context.add_init_script("""try{localStorage.setItem('backdrop-studio',JSON.stringify({fx:'invalid',pal:9999,int:-50,spd:0,blr:1000,q:12,motion:'bad',skin:'glass',tpl:'bad'}))}catch{}""")
        page=context.new_page()
        page.goto(origin+"demos/effects/aurora-field/index.html",wait_until="domcontentloaded")
        expect(page.locator("#stage")).to_have_attribute("data-fx","aurora")
        expect(page.locator("#int")).to_have_value("20")
        expect(page.locator("#spd")).to_have_value("25")
        expect(page.locator("#blr")).to_have_value("70")
        page.locator("[data-motion=static]").click()
        assert page.locator("#appbg").evaluate("e=>e.classList.contains('static')")
        page.locator(".item[data-id=aurora]").hover()
        assert page.locator(".item[data-id=aurora] .l1").evaluate("e=>getComputedStyle(e).animationPlayState")=="paused"
    with browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce") as context:
        page=context.new_page()
        page.goto(origin+"?asset=interaction-examples",wait_until="domcontentloaded")
        frame=page.frame_locator("#preview-stage iframe")
        chooser=frame.get_by_label("组件",exact=True)
        chooser.select_option("foundation-react-hex-color")
        field=frame.get_by_label("表面 HEX")
        field.fill("#abcdef")
        field.dispatch_event("keydown",{"key":"Escape","isComposing":True})
        expect(field).to_have_value("#abcdef")
        field.press("Enter")
        expect(field).to_have_value("#ABCDEF")
        chooser.select_option("foundation-react-gradient-editor")
        stop=frame.get_by_role("slider",name="第一中色标",exact=True)
        expect(stop).to_be_visible()
        expect(stop).to_have_attribute("aria-valuenow","50")
        # 切换示例会重新挂载编辑器。由 hover 等待滑柄稳定、滚入视口并确认指针命中。
        stop.hover()
        rect=stop.bounding_box()
        x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
        page.mouse.down()
        try:
            # 按下应选中第一中色标。bounding_box 与 page.mouse 共用主视口坐标，不再乘 iframe 缩放。
            expect(stop).to_have_attribute("data-selected","true",timeout=3000)
            page.mouse.move(x+55,y,steps=5)
            expect(stop).not_to_have_attribute("aria-valuenow","50",timeout=3000)
        except AssertionError as exc:
            detail={"selected":stop.get_attribute("data-selected"),"aria":stop.get_attribute("aria-valuenow"),
                    "rect":rect,"iframe":page.locator("#preview-stage iframe").bounding_box(),
                    "hit":stop.evaluate("""el=>{
                        const r=el.getBoundingClientRect();
                        const hit=el.ownerDocument.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                        return hit?.dataset.gradientStop || hit?.tagName || null;
                    }""")}
            print("DEBUG_MATERIAL_DRAG",detail,flush=True)
            page.screenshot(path=str(OUTPUT/"debug-material-drag.png"))
            raise AssertionError(f"DEBUG_MATERIAL_DRAG {detail} | {exc}") from exc
        assert int(stop.get_attribute("aria-valuenow"))>50
        undo=frame.get_by_role("button",name="撤销",exact=True)
        expect(undo).to_be_disabled()
        frame.get_by_label("禁用编辑").evaluate("e=>e.click()")
        expect(stop).to_be_disabled()
        page.mouse.up()
        expect(undo).to_be_enabled()
        undo.click()
        expect(stop).to_have_attribute("aria-valuenow","50")


def verify_background_lab(browser, origin):
    """背景实验室：工作台布局、分类筛选、模板、参数与导出。"""
    for name, width, height, reduced in (
        ("desktop", 1280, 850, "no-preference"),
        ("tablet", 768, 600, "no-preference"),
        ("mobile", 390, 844, "reduce"),
        ("compact-mobile", 360, 640, "reduce"),
    ):
        context = browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion=reduced, locale="zh-CN",
        )
        page = context.new_page()
        errors = track_page_errors(page)
        try:
            page.goto(origin + "demos/effects/aurora-field/index.html", wait_until="domcontentloaded")
            page.locator("#stage").wait_for(state="visible")
            assert page.locator("#stage").is_visible(), "背景预览没有显示"
            stage_height = page.locator("#stage").evaluate("(el)=>el.getBoundingClientRect().height")
            assert stage_height >= 120, f"{name}: 画布高度异常 {stage_height}"
            assert page.evaluate("""() => {
                const ids=['stage','q','list','swatches','int','spd','blr','exportBtn'];
                const present=ids.every(id=>{
                    const el=document.getElementById(id),r=el.getBoundingClientRect();
                    return r.width>0&&r.height>0&&r.left>=-2&&r.right<=innerWidth+2;
                });
                const stage=document.querySelector('#stage').getBoundingClientRect();
                const exportButton=document.querySelector('#exportBtn').getBoundingClientRect();
                return present&&stage.top>=-2&&stage.bottom<=innerHeight+2&&exportButton.top>=-2&&exportButton.bottom<=innerHeight+2;
            }"""), f"{name}: 主要控件未完整显示在首屏"
            assert page.locator(".item").count() == 42, "背景条目数量错误"
            assert page.locator(".item[aria-pressed='true']").get_attribute("data-id") == "aurora"
            assert page.locator(".sw").count() == 10, "配色数量错误"
            if reduced == "reduce":
                assert page.locator("[data-motion='static']").is_visible(), "静态模式不可用"
            page.locator("#q").fill("silk")
            assert 0 < page.locator(".item").count() < 42, "搜索没有过滤背景"
            assert page.locator(".item[data-id='silk']").is_visible(), "搜索没有命中英文名称"
            page.locator("#q").fill("")
            page.locator("[data-cat='light']").click()
            assert 0 < page.locator(".item").count() < 42, "分类筛选没有生效"
            page.locator("[data-cat='all']").click()
            page.locator(".item[data-id='horizon']").click()
            page.wait_for_function("document.querySelector('#stage').dataset.fx === 'horizon'")
            assert page.locator("#stage").get_attribute("data-fx") == "horizon"
            page.locator(".tb[data-tpl='card']").click()
            page.locator("#stage .mock.login").wait_for(state="visible")
            assert page.locator("#stage .mock.login").is_visible(), "登录模板未显示"
            if width > 900:
                page.locator("#device").click()
                assert page.locator("#device").get_attribute("aria-pressed") == "true", "手机画布切换无效"
            else:
                assert not page.locator("#device").is_visible(), "窄屏应隐藏冗余的设备框切换"
            page.locator("[data-motion='static']").click()
            assert page.locator("#spd").is_disabled(), "静态模式下速度控制未禁用"
            page.locator("[data-motion='dynamic']").click()
            assert page.locator("#spd").is_enabled(), "动态模式下速度控制不可用"
            page.locator("#int").evaluate(
                "(el) => { el.value='65'; el.dispatchEvent(new Event('input', {bubbles: true})); }"
            )
            assert page.locator("#intV").inner_text() == "65"
            page.locator("#exportBtn").click()
            assert page.locator("#dlg").evaluate("(el)=>el.open"), "导出弹窗未打开"
            code = page.locator("#code").inner_text()
            assert "暮光地平线" in code, "导出内容没有对应当前效果"
            assert "/* CSS */" in code and ".bg" in code, "导出缺少可复用 CSS"
            page.locator("#dlgClose").click()
            assert not page.locator("#dlg").evaluate("(el)=>el.open")
            page.locator("#skinBtn").click()
            page.locator(".sk[data-k='editorial']").click()
            page.wait_for_function("document.documentElement.dataset.skin === 'editorial'")
            page.wait_for_function("document.querySelector('#skinPop').hidden")
            assert page.locator("html").get_attribute("data-skin") == "editorial"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), "页面横向溢出"
            assert not errors, name + ": 脚本错误：" + "; ".join(errors)
            page.evaluate("localStorage.removeItem('backdrop-studio')")
            page.reload(wait_until="domcontentloaded")
            page.locator("#stage").wait_for(state="visible")
            OUTPUT.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(OUTPUT / ("background-lab-" + name + ".png")),
                            full_page=True, animations="disabled")
        finally:
            context.close()
    embedded_context = browser.new_context(viewport={"width": 1280, "height": 850}, locale="zh-CN")
    embedded_page = embedded_context.new_page()
    try:
        embedded_page.goto(origin + "?asset=aurora-field", wait_until="domcontentloaded")
        embedded_frame = embedded_page.locator('iframe[data-preview-frame="local"]')
        embedded_frame.wait_for(state="visible")
        assert embedded_frame.get_attribute("sandbox") == "allow-scripts allow-downloads", "Backdrop Studio 只应额外获得下载权限"
        assert "fullscreen" in (embedded_frame.get_attribute("allow") or ""), "Backdrop Studio iframe 未获得全屏权限"
        assert embedded_frame.get_attribute("allowfullscreen") is not None, "缺少兼容的全屏属性"
        frame = embedded_page.frame_locator('iframe[data-preview-frame="local"]')
        with embedded_page.expect_download(timeout=12000) as download_info:
            frame.locator("#exportBtn").click()
            frame.locator("#dl").click()
        assert download_info.value.suggested_filename.startswith("bg-"), "HTML 导出文件名异常"
        frame.locator("#dlgClose").click()
        frame.locator("#full").click()
        assert frame.locator(".stage-wrap").evaluate(
            "(el) => el.ownerDocument.fullscreenElement === el"
        ), "嵌入式全屏请求未生效"
        frame.locator("#full").click()
        assert not frame.locator("body").evaluate("(el) => !!el.ownerDocument.fullscreenElement"), "全屏未能退出"
        embedded_page.goto(origin + "?asset=liquid-orb", wait_until="domcontentloaded")
        other_frame = embedded_page.locator('iframe[data-preview-frame="local"]')
        other_frame.wait_for(state="visible")
        assert other_frame.get_attribute("sandbox") == "allow-scripts", "其他本地 Demo 的沙箱不应放宽"
        assert other_frame.get_attribute("allowfullscreen") is None, "其他本地 Demo 不应额外获得全屏权限"
    finally:
        embedded_context.close()
    print("背景实验室回归通过：42 场景、搜索/筛选、模板、移动预览、参数与代码导出。")


def verify_project_health_and_grouping(browser, origin):
    """项目分组与状态元数据不应改变当前 iframe 或旧资产深链接。"""
    context = browser.new_context(viewport={"width": 1440, "height": 900},
                                  device_scale_factor=1, reduced_motion="reduce", locale="zh-CN")
    page = context.new_page()
    try:
        page.goto(origin + "?asset=atlas-academia", wait_until="domcontentloaded")
        page.locator(".project-row").first.wait_for(state="visible", timeout=30000)
        page.locator('#preview-stage iframe[data-preview-frame="local"]').wait_for(state="attached")
        page.evaluate("() => { window.__groupIframe=document.querySelector('#preview-stage iframe'); }")
        page.locator(".directory-filter-toggle").click()
        page.locator("#directory-group").select_option("project")
        page.locator(".directory-filter-toggle").click()
        expected_groups = len(json.loads((ROOT / "content/projects.json").read_text(encoding="utf-8")))
        assert page.locator(".asset-project-group").count() == expected_groups, "项目归组数量不正确"
        group = page.locator(".asset-project-group").filter(has_text="Style Atlas")
        assert group.count() == 1, "Style Atlas 分组未找到"
        assert group.locator(".project-row").count() == 57, "Style Atlas 的 57 条资产没有正确归组"
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__groupIframe"), "项目归组意外重建 iframe"
        assert group.get_attribute("open") is not None, "分组初始状态应展开"
        group.locator("summary").click()
        assert group.get_attribute("open") is None, "项目分组无法折叠"
        group.locator("summary").click()
        assert group.get_attribute("open") is not None, "项目分组无法展开"
        page.locator("#preview-info").click()
        page.locator("#tab-page-info").click()
        card = page.locator(".project-source-card")
        card.wait_for(state="visible")
        assert "Style Atlas" in card.inner_text(), "缺少项目来源说明"
        assert card.locator("a").get_attribute("href") == "https://github.com/weepwood/style-atlas"
        assert page.locator(".project-health-panel").count()==0
        page.keyboard.press("Escape")
        assert "asset=atlas-academia" in page.url, "旧资产深链接被分组流程改写"
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__groupIframe"), "查看仓库状态重建 iframe"
    finally:
        context.close()
    print(f"Project 分组与健康回归通过：{expected_groups} 个来源、57 条 Atlas 资产、离线降级和 iframe 稳定性。")

def verify_settings_popover_boundaries(browser, origin):
    """设置页菜单必须超越滚动容器裁剪，同时保留键盘与真实命中。"""
    for width,height,theme in ((1440,900,"light"),(390,844,"dark"),(390,400,"light"),(667,300,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,locale="zh-CN")
        try:
            page=context.new_page()
            page.goto(origin+"?view=settings",wait_until="domcontentloaded")
            page.locator('[data-settings-section="typography"]').click()
            field=page.locator("#settings-fontSize").locator("xpath=..")
            trigger=field.locator(".select-trigger")
            popup=field.locator(".select-popover")
            trigger.click()
            page.keyboard.press("End")
            expect(field.locator('[role="option"]').last).to_be_focused()
            page.wait_for_function("""() => {
              const p=document.querySelector('#settings-fontSize').parentElement.querySelector('.select-popover');
              const r=p.getBoundingClientRect(),last=p.lastElementChild,l=last.getBoundingClientRect();
              return r.left>=11&&r.right<=innerWidth-11&&r.top>=11&&r.bottom<=innerHeight-11
                &&l.top>=r.top-1&&l.bottom<=r.bottom+1
                &&last.contains(document.elementFromPoint(l.x+l.width/2,l.y+l.height/2));
            }""")
            page.screenshot(path=str(OUTPUT/f"settings-popover-{width}x{height}-{theme}.png"))
            page.keyboard.press("Home")
            expect(field.locator('[role="option"]').first).to_be_focused()
            page.wait_for_function("""() => {
              const first=document.querySelector('#settings-fontSize').parentElement.querySelector('[role="option"]');
              const r=first.getBoundingClientRect();
              return first.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }""")
            page.keyboard.press("Escape")
            expect(trigger).to_be_focused()
            expect(popup).to_be_hidden()
            if height==400:
                trigger.click()
                # A shorter settings header may leave the trigger visible at scrollTop=0.
                # Exercise a real anchor movement in either direction, rather than a no-op.
                moved=page.locator(".settings-scroll").evaluate("e=>{const before=e.scrollTop;e.scrollTop=before>0?0:e.scrollHeight;return Math.abs(e.scrollTop-before)}")
                assert moved>=1, "测试必须实际滚动设置容器"
                expect(popup).to_be_hidden()
                expect(trigger).to_be_focused()
        finally:
            context.close()


def verify_workbench_surface_states(browser, origin):
    """双主题中悬停、选中、滚动条及真实预览的状态一致性。"""
    for width,height,theme in ((1440,900,"light"),(1440,900,"dark"),(820,900,"dark"),(390,844,"light"),(320,640,"dark")):
        context=browser.new_context(viewport={"width":width,"height":height},color_scheme=theme,reduced_motion="reduce",locale="zh-CN")
        page=context.new_page()
        errors=track_page_errors(page)
        try:
            page.goto(origin+"?asset=design-recipe-lab",wait_until="domcontentloaded")
            iframe=page.locator("#preview-stage iframe")
            iframe.wait_for(state="attached")
            original=iframe.element_handle()
            page.evaluate("(t)=>document.documentElement.dataset.theme=t",theme)
            if width<=760:page.locator("#menu-toggle").click()
            page.locator(".project-row").first.wait_for()
            selected=page.locator("#shortcut-recipe-lab")
            expect(selected).to_have_attribute("aria-current","page")
            selected_bg=selected.evaluate("e=>getComputedStyle(e).backgroundColor")
            other=page.locator("#shortcut-components")
            other.hover()
            assert other.evaluate("e=>getComputedStyle(e).backgroundColor")!=selected_bg
            expect(selected).to_have_css("background-color",selected_bg)
            thumb=page.locator(".project-scroll").evaluate("e=>getComputedStyle(e).scrollbarColor")
            assert ("84, 98, 109" if theme=="dark" else "192, 201, 204") in thumb,thumb
            active_filter=page.locator(".quick-filters .filter-button.is-active").first
            expect(active_filter).to_have_attribute("aria-pressed","true")
            border=active_filter.evaluate("""(e,desktop)=>{
                const n=document.createElement('i');
                n.style.color=desktop?'color-mix(in srgb, var(--accent) 24%, var(--surface))':'var(--accent-line)';
                e.append(n);const c=getComputedStyle(n).color;n.remove();return c
            }""",width>760)
            expect(active_filter).to_have_css("border-color",border)
            page.screenshot(path=str(OUTPUT/f"workbench-surface-{width}-{theme}.png"))
            if width<=760:page.locator(".sidebar-dismiss").click()
            button=page.locator("#preview-search")
            button.hover()
            page.mouse.down()
            expect(button).to_have_css("transform","none")
            page.mouse.up()
            page.keyboard.press("Escape")
            assert original.evaluate("e=>e.isConnected")
            assert not errors,errors
        finally:
            context.close()


def verify_control_reduced_motion(browser, origin):
    for motion,preference in (("reduce","system"),("no-preference","reduced")):
        context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion=motion,locale="zh-CN")
        try:
            page=context.new_page()
            settings=json.dumps({"motion":preference})
            page.add_init_script("localStorage.setItem('ui-vault:preferences:v1',"+json.dumps(settings)+")")
            page.goto(origin+"?asset=warm-workbench",wait_until="domcontentloaded")
            page.locator(".project-row").first.wait_for(state="attached")
            expect(page.locator("#preview-ai-copy")).to_be_enabled()
            for button_id in ("preview-favorite","preview-info","preview-search","preview-ai-copy","preview-parameters","preview-open"):
                button=page.locator("#"+button_id)
                button.hover()
                page.mouse.down()
                # 首帧可能仍是过渡前的单位矩阵。保持真实按下状态，到下一帧再核对最终样式。
                sample=button.evaluate("""async e=>{
                  const read=()=>{
                    const t=getComputedStyle(e).transform;
                    return {pressed:e.matches(':active'),still:t==='none'||new DOMMatrix(t).isIdentity};
                  };
                  const start=read();
                  await Promise.all(e.getAnimations().filter(a=>a.transitionProperty==='transform').map(a=>a.finished));
                  await new Promise(requestAnimationFrame);
                  return [start,read()];
                }""")
                if button_id in ("preview-ai-copy","preview-parameters","preview-open"):
                    # 离开再释放，避免复制、打开参数栏或导航到独立站点。
                    page.mouse.move(6,6)
                page.mouse.up()
                assert sample==[{"pressed":True,"still":True}]*2,(motion,preference,button_id,sample)
                if button_id in ("preview-info","preview-search"):
                    target=page.locator("#project-dialog[open] #tab-source" if button_id=="preview-info" else "#compact-search-input")
                    expect(target).to_be_visible()
                    page.keyboard.press("Escape")
                    expect(target).to_be_hidden()
            assert page.locator("#preview-favorite .ui-icon").evaluate("""e=>{
              e.classList.add('is-pulsing');return getComputedStyle(e).animationName;
            }""")=="none"
        finally:
            context.close()


def verify_project_operations(browser, origin):
    """历史状态链接回到资产预览；不再请求运维状态或提供管理导航。"""
    for width in (1440, 390):
        context=browser.new_context(viewport={"width":width,"height":900},reduced_motion="reduce",locale="zh-CN")
        try:
            page=context.new_page()
            requests=[]
            page.on("request",lambda request:requests.append(request.url))
            page.goto(origin+"?view=operations&asset=atlas-academia",wait_until="domcontentloaded")
            page.locator("#preview-stage iframe").wait_for(state="attached")
            assert "asset=atlas-academia" in page.url
            assert "view=operations" not in page.url
            assert page.locator("#operations-open,#operations-view").count()==0
            assert not any("/content/project-health.json" in url for url in requests)
            if width==390:
                page.locator("#menu-toggle").click()
            page.locator("#settings-open").click()
            expect(page.locator("#settings-title")).to_be_visible()
            page.go_back(wait_until="domcontentloaded")
            expect(page.locator("#preview-stage iframe")).to_be_visible()
            assert "asset=atlas-academia" in page.url
        finally:
            context.close()


def verify_sidebar_collapse(browser, origin):
    """Logo 悬停替换图标、桌面收缩与恢复、持久化、移动端不退化。"""
    context = browser.new_context(viewport={"width": 1440, "height": 900},
                                  device_scale_factor=1, reduced_motion="reduce", locale="zh-CN")
    page = context.new_page()
    try:
        page.goto(origin + "?asset=atlas-academia", wait_until="domcontentloaded")
        toggle = page.locator('#nav-collapse-toggle')
        toggle.wait_for(state='visible', timeout=30000)
        page.locator('#preview-stage iframe').wait_for(state='attached')
        page.evaluate("() => window.__originalFrame=document.querySelector('#preview-stage iframe')")
        assert toggle.get_attribute('aria-expanded') == 'true'
        assert page.locator('.brand-logo-icon').is_visible(), 'Logo 默认显示应为四宫格'
        toggle.hover()
        assert page.locator('.brand-toggle-close').is_visible(), '悬停 Logo 应切换到收起图标'
        before = page.locator('#sidebar').bounding_box()
        toggle.click()
        assert toggle.get_attribute('aria-expanded') == 'false', '按钮展开属性未更新'
        assert 'is-nav-collapsed' in (page.locator('.app-shell').get_attribute('class') or '')
        after = page.locator('#sidebar').bounding_box()
        assert after['width'] < before['width'] / 2, '导航侧栏未真正缩窄'
        assert page.locator('.brand-toggle-open').is_visible(), '收缩后的 Logo 悬停应显示展开图标'
        assert page.locator('.nav-button').first.is_visible(), '收缩后仍须保留分类图标'
        assert page.locator('#settings-open').is_visible(), '收缩后不能丢失设置入口'
        assert page.evaluate("() => document.querySelector('#preview-stage iframe')===window.__originalFrame"), '收缩不应重新创建 iframe'
        page.locator('#preview-search').click()
        popover = page.locator('#compact-search-dialog')
        popover.wait_for(state='visible')
        assert toggle.get_attribute('aria-expanded') == 'false', '图标栏搜索不应自动展开导航'
        assert page.locator('#preview-search').get_attribute('aria-expanded') == 'true'
        assert page.locator('#compact-search-input').evaluate("(el) => el===document.activeElement"), '搜索面板未自动聚焦'
        page.keyboard.press('Escape')
        popover.wait_for(state='hidden')
        assert toggle.get_attribute('aria-expanded') == 'false', '关闭搜索不应改变侧栏状态'
        page.reload(wait_until='domcontentloaded')
        assert page.locator('#nav-collapse-toggle').get_attribute('aria-expanded') == 'false', '侧栏收缩状态未持久化'
        assert 'is-nav-collapsed' in (page.locator('.app-shell').get_attribute('class') or '')
        page.locator('#nav-collapse-toggle').click()
        assert page.locator('#nav-collapse-toggle').get_attribute('aria-expanded') == 'true', '展开操作失败'
        assert page.locator('.brand-type').is_visible(), '展开后品牌文字没有恢复'
        page.locator('#settings-open').click()
        page.locator('#settings-title').wait_for(state='visible')
        page.locator('#nav-collapse-toggle').click()
        assert 'is-nav-collapsed' in (page.locator('.app-shell').get_attribute('class') or ''), '设置页切换后不能收缩'
        page.locator('#nav-collapse-toggle').click()
    finally:
        context.close()
    mobile = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    page = mobile.new_page()
    try:
        page.goto(origin + '?asset=atlas-academia', wait_until='domcontentloaded')
        page.locator('#menu-toggle').wait_for(state='visible', timeout=30000)
        assert page.locator('#nav-collapse-toggle').is_hidden(), '移动端应保留原始抽屉导航，不使用窄图标栏'
        page.locator('#menu-toggle').click()
        assert page.locator('.brand-mobile-mark').is_visible(), '移动端 Logo 应保留主页入口'
        page.keyboard.press('Escape')
        assert 'is-open' not in (page.locator('#library-rail').get_attribute('class') or ''), '原移动菜单关闭失效'
    finally:
        mobile.close()
    print('Logo 收缩交互回归通过：悬停图标、缩窄、持久化、搜索焦点、iframe 稳定与移动端。')

def verify_sidebar_transition_no_reflow(browser, origin):
    """在真正的 220ms 展开动画中验证：文字不竖排、宽度连续、iframe 不重建。"""
    for width in (1440, 820):
        context = browser.new_context(viewport={"width": width, "height": 900},
                                      device_scale_factor=1, reduced_motion="no-preference", locale="zh-CN")
        page = context.new_page()
        try:
            page.goto(origin + "?asset=atlas-academia", wait_until="domcontentloaded")
            toggle = page.locator('#nav-collapse-toggle')
            toggle.wait_for(state='visible', timeout=30000)
            page.locator('#preview-stage iframe').wait_for(state='attached')
            page.evaluate("() => window.__frameBeforeCollapse=document.querySelector('#preview-stage iframe')")
            toggle.click()
            page.wait_for_function("() => document.querySelector('#sidebar').getBoundingClientRect().width < 65")
            toggle.click()
            # 实际可观察结果优先：完成展开后，文字必须保持 nowrap，不依赖瞬态 CSS 类的轮询。
            page.wait_for_function("() => !document.querySelector('.app-shell').classList.contains('is-nav-collapsed') && document.querySelector('#sidebar').getBoundingClientRect().width > 150")
            metrics = page.evaluate("""() => {
              const selectors=['.brand-type','.quick-filters .filter-button > span:nth-child(2)',
                '.category-nav .nav-button > span:not(.nav-index)',
                '.sidebar-footer .sidebar-settings > span'];
              return selectors.map(s=>{const el=document.querySelector(s);const css=getComputedStyle(el);
                return {selector:s,whiteSpace:css.whiteSpace,opacity:css.opacity,height:el.getBoundingClientRect().height};});
            }""")
            assert all(item['whiteSpace']=='nowrap' for item in metrics), f'展开过程文字发生折行：{metrics}'
            assert all(item['height'] < (44 if item['selector']=='.brand-type' else 27) for item in metrics), f'展开后文字高度异常：{metrics}'
            page.wait_for_function("() => !document.querySelector('.app-shell').classList.contains('is-nav-revealing')")
            page.wait_for_function("() => document.querySelector('#sidebar').getBoundingClientRect().width > 150")
            page.wait_for_function("() => parseFloat(getComputedStyle(document.querySelector('.brand-type')).opacity) >= .99")
            assert toggle.get_attribute('aria-expanded') == 'true'
            assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__frameBeforeCollapse"), '动画触发了 iframe 重建'
            toggle.click()
            page.wait_for_function("() => document.querySelector('#sidebar').getBoundingClientRect().width < 65")
            page.keyboard.press('Control+k')
            page.locator('#compact-search-dialog').wait_for(state='visible')
            assert page.locator('#compact-search-input').evaluate("(el) => el===document.activeElement"), 'Ctrl+K 未聚焦窄栏搜索面板'
            assert toggle.get_attribute('aria-expanded') == 'false', 'Ctrl+K 不应自动展开完整侧栏'
            page.keyboard.press('Escape')
            page.locator('#compact-search-dialog').wait_for(state='hidden')
        finally:
            context.close()
    print('侧栏动态展开回归通过：非减弱动画、两档桌面宽度、无竖排文字、渐显与快捷键焦点。')

def verify_compact_search_and_fixed_icons(browser, origin):
    """窄侧栏搜索面板与 SVG 尺寸在展开/收缩动画期间保持稳定。"""
    for width in (1440,820):
        context = browser.new_context(viewport={'width':width,'height':900},
                                      device_scale_factor=1,reduced_motion='no-preference',locale='zh-CN')
        page=context.new_page()
        try:
            page.goto(origin+'?asset=atlas-academia',wait_until='domcontentloaded')
            toggle=page.locator('#nav-collapse-toggle')
            toggle.wait_for(state='visible',timeout=30000)
            page.locator('#preview-stage iframe').wait_for(state='attached')
            page.evaluate("() => window.__initialIframe=document.querySelector('#preview-stage iframe')")
            js="""() => {
               const selectors=['#preview-search .ui-icon',
                 '.quick-filters .filter-button .ui-icon',
                 '#shortcut-components .ui-icon','#shortcut-recipe-lab .ui-icon',
                 '.category-nav .nav-index .ui-icon','.sidebar-footer .sidebar-settings .ui-icon'];
               return selectors.map(selector=>{const el=document.querySelector(selector);
                 const r=el.getBoundingClientRect();return {selector,width:r.width,height:r.height,x:r.x,y:r.y};});
            }"""
            before=page.evaluate(js)
            toggle.click()
            page.wait_for_function("() => document.querySelector('#sidebar').getBoundingClientRect().width < 65")
            compact=page.evaluate(js)
            toggle.click()
            during=page.evaluate(js)
            page.wait_for_function("() => !document.querySelector('.app-shell').classList.contains('is-nav-revealing')")
            expanded=page.evaluate(js)
            for phase,sizes in [('compact',compact),('during',during),('expanded',expanded)]:
                for a,b in zip(before,sizes):
                    assert abs(a['width']-b['width']) < .25 and abs(a['height']-b['height']) < .25, f'{width}px {phase} 图标尺寸不一致：{a} / {b}'
                    if a['selector'] != '.sidebar-footer .sidebar-settings .ui-icon':
                        assert abs(a['y']-b['y']) < 1, f'{width}px {phase} 图标上下位移：{a} / {b}'
                    if a['selector'] not in ('#preview-search .ui-icon', '.sidebar-footer .sidebar-settings .ui-icon'):
                        assert abs(a['x']-b['x']) < 1, f'{width}px {phase} 侧栏图标左右位移：{a} / {b}'
            assert page.evaluate("() => window.__initialIframe===document.querySelector('#preview-stage iframe')"), '切换侧栏不应重载当前 iframe'
            toggle.click()
            page.wait_for_function("() => document.querySelector('#sidebar').getBoundingClientRect().width < 65")
            page.locator('#preview-search').click()
            popup=page.locator('#compact-search-dialog')
            popup.wait_for(state='visible')
            assert toggle.get_attribute('aria-expanded')=='false'
            field=page.locator('#compact-search-input')
            assert field.evaluate("(el) => el===document.activeElement")
            field.fill('atlas-academia')
            page.locator('.compact-search-result').first.wait_for(state='visible')
            assert page.locator('.compact-search-result').count() >= 1
            assert toggle.get_attribute('aria-expanded')=='false', '输入搜索不得使侧栏展开'
            page.locator('.compact-search-result').first.click()
            popup.wait_for(state='hidden')
            assert 'asset=atlas-academia' in page.url
            assert toggle.get_attribute('aria-expanded')=='false'
            page.locator('#preview-search').click()
            popup.wait_for(state='visible')
            page.locator('.command-palette-overlay').click(position={'x':10,'y':10})
            popup.wait_for(state='hidden')
            assert toggle.get_attribute('aria-expanded')=='false'
            page.keyboard.press('/')
            popup.wait_for(state='visible')
            assert field.evaluate("(el) => el===document.activeElement")
            page.keyboard.press('Escape')
            popup.wait_for(state='hidden')
        finally:context.close()
    print('图标与窄栏搜索回归通过：两档桌面宽度 SVG 尺寸稳定、浮层筛选、关闭和 iframe 保持。')


def verify_preview_external_to_local(browser, origin):
    """真实 Chromium：直接打开外站再选择本地 Demo，不继承外站地址或权限。"""
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", locale="zh-CN")
    page = context.new_page()
    try:
        serve_stub(page, "https://weepwood.github.io/Emboss-Lab/**", EMBOSS_LAB_FIXTURE)
        page.goto(origin + "?asset=emboss-poster-lab", wait_until="domcontentloaded")
        external = page.locator('#preview-stage iframe[data-preview-frame="external"]')
        external.wait_for(state="attached", timeout=20000)
        page.frame_locator('#preview-stage iframe[data-preview-frame="external"]').locator("#emboss-fixture-ready").wait_for(state="visible", timeout=20000)
        page.evaluate("() => window.__externalFrame = document.querySelector('#preview-stage iframe')")
        row = page.locator(".project-row").filter(has_text="暖色工作台").first
        row.click(timeout=15000)
        local = page.locator('#preview-stage iframe[data-preview-frame="local"]')
        local.wait_for(state="attached", timeout=15000)
        assert "demos/layouts/warm-workbench/index.html" in local.get_attribute("src")
        assert local.get_attribute("sandbox") == "allow-scripts"
        assert page.evaluate("() => window.__externalFrame !== document.querySelector('#preview-stage iframe')")
        page.wait_for_function("() => document.querySelector('#preview-stage iframe')?.dataset.previewStatus === 'loaded'", timeout=15000)
        assert "demos/layouts/warm-workbench/index.html" in local.element_handle().content_frame().url
    finally:
        context.close()
    print("外站到本地 Demo 导航回归通过：实际 URL、权限、节点隔离。")


def verify_landfolio_version_switch(browser, origin):
    """同风格 V1/V2 仅切换实现，不污染资产 ID、收藏或弹窗资料。"""
    context = browser.new_context(viewport={"width": 1440, "height": 900},
                                  device_scale_factor=1, reduced_motion="reduce", locale="zh-CN")
    page = context.new_page()
    try:
        page.goto(origin + "?asset=website-style-bauhaus&variant=landfolio-bauhaus",
                  wait_until="domcontentloaded")
        page.locator('.select-field--version .select-trigger').wait_for(state="visible", timeout=30000)
        frame = page.locator('#preview-stage iframe[data-preview-frame="local"]')
        assert 'landfolio/themes/bauhaus.html' in frame.get_attribute('src'), "版本深链接未加载 V2"
        page.evaluate("() => { window.__variantIframe=document.querySelector('#preview-stage iframe'); }")
        assert 'landfolio/themes/bauhaus.html' in page.locator('#preview-open').get_attribute('href'), "单独打开没有使用当前版本"
        page.locator('#preview-info').click()
        page.locator('#tab-design-guide').click()
        guide = page.locator('.design-guide-markdown')
        guide.wait_for(state="visible", timeout=15000)
        assert 'Landfolio' in guide.inner_text(), "V2 文档未从 UI-Vault 本地资源加载"
        page.locator('#tab-source').click()
        page.wait_for_function("document.querySelector('#source-code')?.textContent?.includes('<!DOCTYPE html>')", timeout=15000)
        page.locator('#dialog-close').click()
        selector = page.locator('.select-field--version')
        selector.locator('.select-trigger').click()
        with page.expect_event("framenavigated", predicate=lambda f: "website-designs/examples/" in f.url,
                               timeout=15000):
            selector.locator('[data-value="original"]').click()
        assert 'website-designs/examples/' in frame.get_attribute('data-preview-url'), "切回 V1 未恢复预览目标"
        assert 'website-designs/examples/' in frame.element_handle().content_frame().url, "切回 V1 未真正导航子页面"
        assert 'variant=' not in page.url, "V1 应当清除版本参数"
        selector.locator('.select-trigger').click()
        with page.expect_event("framenavigated", predicate=lambda f: "landfolio/themes/bauhaus.html" in f.url,
                               timeout=15000):
            selector.locator('[data-value="landfolio-bauhaus"]').click()
        assert 'landfolio/themes/bauhaus.html' in frame.get_attribute('data-preview-url'), "再次切 V2 失败"
        assert 'landfolio/themes/bauhaus.html' in frame.element_handle().content_frame().url, "再次切 V2 未真正导航子页面"
        assert 'variant=landfolio-bauhaus' in page.url, "切换 V2 未更新可分享链接"
        # 主页面历史应直接恢复 V1，不应先退到 iframe 的内部导航记录。
        with page.expect_event("framenavigated", predicate=lambda f: "website-designs/examples/" in f.url,
                               timeout=15000):
            page.evaluate("() => history.back()")
        page.wait_for_function(
            "() => new URLSearchParams(window.location.search).get('asset') === 'website-style-bauhaus' "
            "&& !new URLSearchParams(window.location.search).has('variant')",
            timeout=15000
        )
        assert 'website-designs/examples/' in frame.element_handle().content_frame().url, "浏览器后退未恢复 V1 页面"
        assert page.evaluate("() => document.querySelector('#preview-stage iframe') === window.__variantIframe"), "版本切换错误替换 iframe 节点"
    finally:
        context.close()
    print("Landfolio 版本回归通过：V1/V2 预览、源码、Design.md、链接、历史返回和 iframe 稳定。")

def write_baseline(cases):
    """把采集结果写成可直接提交的基线文件，同时作为 CI 产物供人工下载。"""
    document = {
        "version": 1,
        "browser": "playwright-chromium-linux",
        "grid": list(GRID),
        "cases": cases,
    }
    target = OUTPUT / "visual-baselines.json"
    # 与仓库中的 tests/visual-baselines.json 保持同样的排版，方便 review diff。
    target.write_text(json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return document


def report_github_failures(failures):
    """在 Actions 中逐项标注失败，完整错误仍保留在报告和最终异常中。"""
    if os.environ.get("GITHUB_ACTIONS") != "true":
        return
    for failure in failures:
        # 场景名、像素指标和 Playwright 等待的定位器通常位于错误开头。
        summary = failure if len(failure) <= 500 else failure[:499] + "…"
        message = summary.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
        print("::error title=视觉回归失败::" + message, flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bootstrap", action="store_true", help="显式从已发布的主站生成初始基线")
    parser.add_argument("--capture-current", action="store_true",
                        help="已审核的 UI 变更：只采集当前构建并输出新基线 JSON，人工复核后提交")
    parser.add_argument("--reference-url", default="https://weepwood.github.io/UI-Vault/")
    args = parser.parse_args()
    if not DIST.is_dir():
        raise SystemExit("必须先 npm run build 生成 dist")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server, local = create_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
            try:
                failures = []
                results = []
                if args.capture_current:
                    # 已审核的 UI 变更：只采集当前构建并输出新基线，不做与线上站点的对比；
                    # 仍需人工查看 visual-output/current/ 后提交 tests/visual-baselines.json。
                    current = capture_all(browser, local, OUTPUT / "current")
                    print("VISUAL_BASELINE_JSON=" + json.dumps(write_baseline(current), ensure_ascii=False, separators=(",", ":")), flush=True)
                    print(f"已采集当前构建基线：{len(CASES)} 个场景，请人工审核 visual-output/current/ 与 visual-output/visual-baselines.json 后提交。", flush=True)
                else:
                    expected = None
                    if args.bootstrap:
                        expected = capture_all(browser, args.reference_url, OUTPUT / "reference")
                    else:
                        if not BASELINE.is_file():
                            raise RuntimeError("缺少视觉基线，请运行显式 bootstrap 并审核/提交样本")
                        data = json.loads(BASELINE.read_text(encoding="utf-8"))
                        if data["grid"] != list(GRID) or data["version"] != 1:
                            raise AssertionError("视觉基线格式不兼容")
                        expected = data["cases"]
                    current = capture_all(browser, local, OUTPUT / "current")
                    for name, *_ in CASES:
                        try:
                            print(compare(name, current[name], expected[name]))
                        except AssertionError as exc:
                            failures.append(str(exc))
                    if args.bootstrap:
                        # 初始化仅用于人工审核并输出固定的测试基线，不自动改写仓库。
                        print("VISUAL_BASELINE_JSON=" + json.dumps(write_baseline(current), ensure_ascii=False, separators=(",", ":")), flush=True)
                    if failures:
                        print("Chromium 截图回归失败：\n"+"\n".join(failures),flush=True)
                    else:
                        print(f"视觉回归通过：{len(CASES)} 个真实 Chromium 截图场景。",flush=True)
                # 每项场景使用独立上下文；收集全部故障，避免一个失败遮蔽其他发布风险。
                checks = (
                    verify_react_interactions,
                    verify_viewport_menu_motion,
                    verify_dialog_tab_motion,
                    verify_dialog_close_motion,
                    verify_project_health_and_grouping,
                    verify_landfolio_version_switch,
                    verify_preview_external_to_local,
                    verify_project_operations,
                    verify_settings_popover_boundaries,
                    verify_control_reduced_motion,
                    verify_workbench_surface_states,
                    verify_sidebar_collapse,
                    verify_sidebar_transition_no_reflow,
                    verify_compact_search_and_fixed_icons,
                    verify_search_experience,
                    verify_search_syntax_and_actions,
                    verify_directory_url_state,
                    verify_directory_full_text,
                    verify_favorites_backup,
                    verify_font_budget_and_delivery,
                    verify_catalog_layering,
                    verify_lazy_panel_chunks,
                    verify_lazy_panel_recovery,
                    verify_asset_delivery_labels,
                    verify_search_palette_motion,
                    verify_search_row_continuity,
                    verify_directory_visual_density,
                    verify_topbar_alignment,
                    verify_directory_facets,
                    verify_directory_filter_motion,
                    verify_directory_workspace,
                    verify_large_directory_groups,
                    verify_synthetic_grouped_directory,
                    verify_directory_session_and_search_limit,
                    verify_startup_and_short_shell,
                    verify_preview_timeout_ready,
                    verify_parameter_readiness,
                    verify_foundation_parameters,
                    verify_effect_parameters,
                    verify_warm_layout_parameters,
                    verify_live_parameter_dock,
                    verify_expanded_workbench_screenshots,
                    verify_related_navigation,
                    verify_preview_source_tabs,
                    verify_compact_source_reader,
                    verify_showcase_discovery,
                    verify_native_form_controls,
                    verify_showcase_form_states,
                    verify_notion_storage_fallback,
                    verify_notion_header_quality,
                    verify_material_snapshot_and_reuse,
                    verify_material_library,
                    verify_material_tokens_and_registry_link,
                    verify_material_import_order,
                    verify_design_recipe_lab,
                    verify_recipe_parameter_contract,
                    verify_recipe_replay,
                    verify_recipe_file_replay,
                    verify_catalog_and_source_recovery,
                    verify_ai_reference,
                    verify_shared_element_continuity,
                    verify_interaction_examples,
                    verify_standalone_delivery,
                    verify_release_keyboard_and_performance,
                    verify_liquid_orb_unified,
                    verify_liquid_orb_fallback,
                    verify_endfield_typography,
                    verify_glass_materials,
                    verify_curated_asset_polish,
                    verify_anchored_overlays,
                    verify_overlay_lifecycle,
                    verify_rare_interactions,
                    verify_material_edit_boundaries,
                    verify_background_lab,
                )
                for check in checks:
                    name=check.__name__
                    print("BEGIN "+name,flush=True)
                    try:
                        if check is verify_standalone_delivery:
                            check(browser)
                        else:
                            check(browser,local)
                    except Exception as exc:
                        failures.append(name+": "+str(exc))
                        results.append({"name":name,"passed":False,"error":str(exc)})
                        traceback.print_exc()
                    else:
                        results.append({"name":name,"passed":True})
                        print("PASS "+name,flush=True)
                (OUTPUT/"chromium-interaction-results.json").write_text(
                    json.dumps({"checks":results,"failures":failures},ensure_ascii=False,indent=2),encoding="utf-8")
                report_github_failures(failures)
                if failures:
                    raise AssertionError("Chromium 完整验收失败：\n"+"\n".join(failures))
                print(f"Chromium 交互验收通过：{len(results)} 个场景。",flush=True)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
