import re

from playwright.async_api import expect


async def verify_mega_footer_section(frame, asset_id):
    field = frame.locator("#email")
    await field.fill("invalid")
    await frame.locator("#subForm button").click()
    await expect(field).to_be_focused()
    await expect(field).to_have_attribute("aria-invalid", "true")
    await field.fill("demo@example.com")
    await field.press("Enter")
    await expect(frame.locator("#subMsg")).to_contain_text("模拟订阅成功")
    await expect(field).to_have_value("")


async def verify_morphing_modal(frame, asset_id):
    trigger = frame.locator("#trigger")
    await trigger.press("Enter")
    await frame.locator("#name").fill("预览示例")
    await frame.locator('#form button[type="submit"]').click()
    await expect(frame.locator("#status")).to_contain_text("预览示例")
    await expect(trigger).to_be_focused()
    await trigger.press("Enter")
    await expect(frame.locator("#name")).to_have_value("")
    await frame.locator("#name").press("Escape")


async def verify_signature_pad(frame, asset_id):
    canvas = frame.locator("#signaturePadStage")
    await frame.locator("#submitBtn").click()
    await expect(canvas).to_be_focused()
    await canvas.scroll_into_view_if_needed()
    r = await canvas.bounding_box()
    mouse = frame.page.mouse
    for cancel in [False, True]:
        await mouse.move(r["x"] + 10, r["y"] + 10)
        await mouse.down()
        await mouse.move(r["x"] + 75, r["y"] + 35, steps=7)
        if cancel:
            await frame.page.keyboard.press("Escape")
        await mouse.up()
        if not cancel:
            await frame.locator("#undoBtn").click()
            await canvas.scroll_into_view_if_needed()
            r = await canvas.bounding_box()
    await expect(frame.locator("#undoBtn")).to_be_disabled()
    await frame.locator("#redoBtn").click()
    await frame.locator("#submitBtn").click()
    await expect(frame.locator("#submitBtn")).to_be_disabled()
    await expect(canvas).to_have_attribute("aria-label", re.compile("共 1 笔"))


async def verify_field(frame, asset_id):
    first = frame.locator("#fieldList .field-input").first
    await frame.locator("#submitButton").click()
    await expect(first).to_be_focused()
    await expect(first).to_have_attribute("aria-invalid", "true")
    await first.fill("测试用户")
    await first.press("Enter")
    await expect(frame.locator("#submitBanner")).to_be_visible()


async def verify_fitness_live(frame, asset_id):
    message = frame.locator("#danmaku-input")
    await frame.locator("#send-btn").click()
    await expect(frame.locator("#send-feedback")).to_contain_text("不能为空")
    await message.fill("加油")
    await frame.locator("#send-btn").click()
    await expect(message).to_have_value("")
    await expect(message).to_be_focused()


async def verify_message_motion(frame, asset_id):
    field = frame.locator("#message-input")
    await field.fill("周末展览")
    await field.press("Shift+Enter")
    await expect(field).to_have_value("周末展览\n")
    await frame.locator('#composer button[type="submit"]').click()
    await expect(frame.locator("#messages").get_by_text("周末展览", exact=True)).to_have_count(1)
    await expect(field).to_have_value("")


async def verify_online_meeting(frame, asset_id):
    await frame.locator("#joinBtn").click()
    for _ in range(3):
        await frame.locator("#waitTickBtn").click()
    await frame.locator("#ctlChat").click()
    await frame.locator("#chatInput").fill("讨论日程")
    await frame.locator("#chatForm button").click()
    await expect(frame.locator("#msgs")).to_contain_text("讨论日程")
    await expect(frame.locator("#chatInput")).to_be_focused()


async def verify_telehealth(frame, asset_id):
    await frame.locator("#doctorList button:enabled").first.click()
    await frame.locator("#startQueueBtn").click()
    for _ in range(20):
        if not await frame.locator("#advanceQueueBtn").is_visible():
            break
        await frame.locator("#advanceQueueBtn").click()
    await frame.locator("#chatInput").fill("演示消息")
    await frame.locator("#sendBtn").click()
    await expect(frame.locator("#chatLog")).to_contain_text("演示消息")
    await expect(frame.locator("#chatInput")).to_have_value("")


async def verify_rare_interactions(frame, asset_id):
    await frame.locator("#taskInput").fill("校验示例")
    await frame.locator("#taskForm button").click()
    await expect(frame.locator("#taskList").get_by_text("校验示例")).to_have_count(1)
    for word, action in [("演示消息", "Enter"), ("第二次演示", "click")]:
        await frame.locator("#promptText").fill(word)
        if action == "click":
            await frame.locator("#sendPrompt").click()
        else:
            await frame.locator("#promptText").press(action)
        await expect(frame.locator("#promptResult")).to_contain_text(word)


async def verify_gr8r_task_workbench(frame, asset_id):
    await frame.locator("#task-search").fill("未匹配的条件")
    await frame.locator("#new-task").click()
    await frame.locator("#task-title").fill(" ")
    await frame.locator('#task-form [type="submit"]').click()
    await expect(frame.locator("#task-title")).to_have_attribute("aria-invalid", "true")
    await frame.locator("#task-title").fill("校验示例")
    await frame.locator("#task-title").press("Enter")
    await expect(frame.locator("#create-dialog")).to_be_hidden()
    task = frame.locator("#task-list").get_by_role("checkbox", name="完成：校验示例")
    await task.press("Space")
    await expect(task).to_be_checked()
    await expect(task).to_be_focused()
    swatch = frame.locator('button[data-accent="teal"]')
    await swatch.click()
    await expect(swatch).to_have_attribute("aria-pressed", "true")
    await expect(frame.locator("body")).not_to_have_attribute("aria-pressed", "true")


async def verify_workbench_components(frame, asset_id):
    for section in ("foundation", "forms", "navigation", "feedback", "viewport", "tokens"):
        await frame.locator(f'[data-story="{section}"]').click()
        await expect(frame.locator(f"#story-{section}")).to_be_visible()
        await frame.wait_for_function("""()=>{
                const visible=[...document.querySelectorAll('svg.ui-icon use')].filter(
                    u=>u.ownerSVGElement.getBoundingClientRect().width>0);
                return visible.length>0 && visible.every(u=>u.getBBox().width>0 && u.getBBox().height>0);
            }""")
        if section == "viewport":
            await frame.locator("#viewport-current").press("Enter")
            await frame.locator("#viewport-custom-input").fill("743")
            await frame.locator(".viewport-custom-apply").click()
            await expect(frame.locator("#viewport-current")).to_have_attribute("title", "自定义 · 743 px")
            await frame.locator("#viewport-current").press("Enter")
            await frame.locator("#viewport-custom-input").fill("837")
            await frame.locator("#viewport-custom-input").press("Enter")
            await expect(frame.locator("#viewport-current")).to_have_attribute("title", "自定义 · 837 px")
