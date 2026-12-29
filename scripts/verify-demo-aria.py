#!/usr/bin/env python3
"""Verify named groups, regions and dynamic roles from the first ARIA pass."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

DEMOS = Path(__file__).resolve().parents[1] / 'demos'
# Check role + accessible name independently of the element's tag and CSS class.
GROUPS = {
    'animated-alert-banner': ['通知横幅区'],
    'animated-color-selector': ['色值格式，点按复制'],
    'animated-hero-section': ['示例客户名单（虚构）'],
    'color-picker-pro': ['色值输出，点按复制'],
    'file-tree': ['当前选中路径'],
    'glass-panel': ['所选材质独立参数'],
    'linked-activity-timeline': ['分类图例'],
    'pull-to-refresh': ['下拉刷新演示区'],
    'spring-detent-slider': ['实时运动数据'],
    'toast-stack': ['通知列表'],
    'wave-reveal': ['晨光配色色板'],
    'angle-slider-lab': ['角度步进'],
    'animated-beam-lab': ['读数', '连线光束舞台，聚焦时暂停行进'],
    'breakout-lab': ['挡板按钮'],
    'cascade-tree-lab': ['已选汇总'],
    'character-mix-lab': ['读数'],
    'chart-brush-lab': ['选区统计'],
    'circular-text-lab': ['读数'],
    'collab-cursor-lab': ['协作事件记录'],
    'compare-slider-lab': ['读数', '对比舞台，按下任意处拖动分割线'],
}
REGIONS = {'scroll-progress-indicator': '演示文章，可滚动', 'theme-studio-page': '当前 CSS 令牌'}
ENTRIES = [*GROUPS, *REGIONS, 'mega-footer-section', 'morphing-modal', 'carousel-lab']


def check(page, name):
    def named(role, label):
        return page.get_by_role(role, name=label, exact=True)

    for label in GROUPS.get(name, []):
        expect(named('group', label)).to_have_count(1)
    if name in REGIONS:
        region = named('region', REGIONS[name])
        region.focus()
        expect(region).to_be_focused()
    elif name == 'mega-footer-section':
        footer = named('contentinfo', '松果工作台页脚')
        expect(footer.get_by_role('link')).to_have_count(18)
    elif name == 'animated-alert-banner':
        page.locator('[data-fire=error]').press('Enter')
        expect(named('group', '通知横幅区').get_by_role('alert')).to_contain_text('同步失败')
    elif name == 'wave-reveal':
        page.locator('#switchBtn').press('Enter')
        expect(named('group', '星夜配色色板')).to_be_visible()
        expect(named('group', '晨光配色色板')).to_have_count(0)
    elif name == 'morphing-modal':
        trigger = page.locator('#trigger')
        dialog = named('dialog', '新建项目')
        for key in ('Escape', 'Enter'):
            trigger.press('Enter')
            expect(dialog.locator('form')).to_be_visible()
            field = dialog.get_by_role('textbox')
            expect(field).to_be_focused()
            field.fill('测试项目')
            field.press(key)
            expect(trigger).to_be_focused()
            expect(dialog).to_have_count(0)
            expect(page.locator('#status')).to_contain_text('Esc' if key == 'Escape' else '测试项目')
    elif name == 'carousel-lab':
        track = page.locator('#track')
        expect(track.get_by_role('group')).to_have_count(6)
        for index, slide in enumerate(track.locator('.slide').all(), 1):
            title = slide.locator('h3').inner_text()
            expect(slide).to_have_accessible_name(f'{title}（第 {index} 张，共 6 张）')
            expect(slide).to_have_attribute('aria-roledescription', 'slide')
        page.locator('#next-btn').press('Enter')
        expect(page.locator('[data-dot="1"]')).to_have_attribute('aria-disabled', 'true')
        expect(page.locator('[data-dot="0"]')).not_to_have_attribute('aria-disabled', 'true')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Path to Playwright Firefox')
    parser.add_argument('--demos', type=Path, default=DEMOS)
    args = parser.parse_args()
    failures = []
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in (320, 390, 768, 1280):
            for theme in ('light', 'dark'):
                context = browser.new_context(viewport={'width': width, 'height': 850}, has_touch=True,
                                              color_scheme=theme, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                page.set_default_timeout(5000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                for name in ENTRIES:
                    errors.clear()
                    section = 'curated' if name.endswith('-lab') else 'components'
                    html = (args.demos / section / name / 'index.html').read_text(encoding='utf8')
                    page.goto('about:blank')
                    page.set_content(html, wait_until='domcontentloaded')
                    if name == 'glass-panel':
                        page.evaluate('theme => document.body.dataset.theme = theme', theme)
                    try:
                        check(page, name)
                    except Exception as error:
                        errors.append(str(error))
                    if errors:
                        failure = f'{width} {theme} {name}: {errors}'
                        print(failure, flush=True)
                        failures.append(failure)
                context.close()
                print('checked', width, theme, len(ENTRIES), flush=True)
        browser.close()
    if failures:
        raise SystemExit(f'{len(failures)} failed checks')


if __name__ == '__main__':
    main()
