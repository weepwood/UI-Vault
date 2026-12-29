#!/usr/bin/env python3
"""Offline keyboard, empty-result, narrow-screen and reading checks for batches 70–71."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from demo_interactions import PROBE

DEMOS = Path(__file__).resolve().parents[1] / 'demos'
INTERACTIONS = """
data-table-sortable equal-height-lab stepper-lab coupon-promo-lab magic-bento-lab
popover-lab expandable-search cascade-tree-lab multi-cursor-lab
""".split()
READING = """
animated-color-selector calendar-picker changelog-page color-picker-pro combobox-search
dashboard-overview-page date-range-picker flight-seat-map glass-panel image-viewer-lightbox
liquid-orb multi-select-tags theme-studio-page anchor-nav-lab car-maintenance-lab
chart-brush-lab count-up-lab day-night-lab desktop-shell-lab equal-height-lab
eyewear-lab floating-panel-lab gooey-nav-lab magic-bento-lab multi-cursor-lab
gr8r-task-workbench inertia-throw-lab isometric-icon-lab logo-wall-lab magnetic-hover-lab
marquee-lab masonry-lab message-motion-lab parallax-lab pose-reference-lab press-charge-lab
prize-wheel-lab radio-group-lab rental-viewing-lab scroll-reveal-lab scroll-snap-lab
seat-map-lab skeleton-load-lab split-pane-lab spotlight-lab spring-bounce-lab spring-cursor-lab
sticky-footer-lab sticky-sidebar-lab studio-project-workbench tilt-lab typewriter-lab
video-timeline-lab word-reveal-lab
""".split()

# Wait for actual keyboard focus and hit testing after the browser has scrolled.
EXPOSED = """selector => {
  const el = document.querySelector(selector);
  if (!el || el !== document.activeElement) return false;
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const dx = Math.min(8, r.width / 3), dy = Math.min(8, r.height / 3);
  return [-dx, 0, dx].every(i => [-dy, 0, dy].every(j =>
    el.contains(document.elementFromPoint(x + i, y + j))));
}"""


def check_keyboard(page, name):
    def exposed(selector):
        page.wait_for_function(EXPOSED, arg=selector)

    def tab_to(selector):
        page.locator(selector).focus()
        page.keyboard.press('Shift+Tab')
        page.keyboard.press('Tab')
        exposed(selector)

    if name == 'data-table-sortable':
        page.locator('#q').focus()
        page.keyboard.press('Tab')
        # Firefox gives overflowing scroll containers a native tab stop.
        if page.locator('.scroll:focus').count():
            page.keyboard.press('Tab')
        for index in range(1, 6):
            if index > 1:
                page.keyboard.press('Tab')
            exposed(f'#head th:nth-child({index}) button')
        page.keyboard.press('Enter')
        expect(page.locator('#head th:last-child')).to_have_attribute('aria-sort', 'ascending')
        page.keyboard.press('Tab')
        exposed('#body tr:first-child .row-pick')
        page.keyboard.press('Shift+Tab')
        exposed('#head th:last-child button')
    elif name == 'equal-height-lab':
        tab_to('#board .card[data-index="0"]')
        page.keyboard.press('Tab')
        exposed('#board .card[data-index="1"]')
        page.keyboard.press('Shift+Tab')
        exposed('#board .card[data-index="0"]')
    elif name == 'stepper-lab':
        tab_to('#qty')
        qty = page.locator('#qty')
        initial = qty.input_value()
        page.keyboard.press('ArrowUp')
        expect(qty).not_to_have_value(initial)
        page.keyboard.press('ArrowDown')
        expect(qty).to_have_value(initial)
    elif name == 'coupon-promo-lab':
        page.locator('#promos input').last.focus()
        for selector in ('#best-btn', '#opt-shipping', '#opt-hint'):
            page.keyboard.press('Tab')
            exposed(selector)
        page.keyboard.press('Shift+Tab')
        exposed('#opt-shipping')
    elif name == 'multi-cursor-lab':
        editor = page.locator('#editor')
        editor.focus()
        original = editor.inner_text()
        for key, target in [('Tab', '#fontSize'), ('Shift+Tab', '#resetBtn')]:
            editor.press(key)
            if page.locator('#editorWrap:focus').count():
                page.keyboard.press(key)
            expect(page.locator(target)).to_be_focused()
            expect(editor).to_have_text(original, use_inner_text=True)
        indent = page.locator('#indentToggle')
        indent.check()
        editor.press('Tab')
        expect(editor).to_be_focused()
        expect(page.locator('#mainPos')).to_contain_text('第 3 列')
        editor.press('Control+z')
        editor.press('Escape')
        expect(indent).not_to_be_checked()
        editor.press('Tab')
        expect(page.locator('#fontSize')).to_be_focused()
        editor.press('Shift+Tab')
        if page.locator('#editorWrap:focus').count():
            page.keyboard.press('Shift+Tab')
        expect(page.locator('#resetBtn')).to_be_focused()
    elif name in ('expandable-search', 'cascade-tree-lab'):
        tree = name == 'cascade-tree-lab'
        if not tree:
            page.locator('#searchToggle').press('Enter')
        field = page.locator('#searchInput')
        empty = page.locator('#treeEmpty' if tree else '#resultList li:last-child')
        items = page.locator('#treeRoot [role=treeitem]:visible' if tree else '#resultList li:not(:last-child):visible')
        expect(items.first).to_be_visible()
        count = items.count()
        field.fill('zzzzzz')
        expect(empty).to_be_visible()
        expect(empty).to_contain_text('没有匹配')
        expect(items).to_have_count(0)
        expect(field).to_be_focused()
        field.fill('草稿箱' if tree else '按钮')
        expect(empty).to_be_hidden()
        expect(items).to_have_count(3 if tree else 1)
        if tree:
            field.fill('')
            expect(page.locator('#treeRoot [tabindex="0"]:visible')).to_have_count(1)
        else:
            field.press('Escape')
            expect(page.locator('#searchToggle')).to_be_focused()
        expect(items).to_have_count(count)
    elif name == 'popover-lab':
        trigger = page.locator('#popoverTrigger')
        trigger.focus()
        exposed('#popoverTrigger')
        for preset in ('tr', 'bl', 'center'):
            page.locator(f'[data-preset="{preset}"]').press('Enter')
            trigger.press('ArrowRight')
            exposed('#popoverTrigger')
            page.wait_for_function("""() => {
              const stage = document.querySelector('#popoverStage').getBoundingClientRect();
              const button = document.querySelector('#popoverTrigger').getBoundingClientRect();
              return button.left >= stage.left + 5 && button.right <= stage.right - 5 &&
                button.top >= stage.top + 5 && button.bottom <= stage.bottom - 5;
            }""")
        trigger.press('Enter')
        expect(page.locator('#popoverPanel')).to_be_visible()
        expect(trigger).to_have_attribute('aria-expanded', 'true')
        page.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        expect(page.locator('#popoverPanel')).to_be_hidden()
    elif name == 'magic-bento-lab':
        cards = page.locator('.bento-card')
        expect(cards).to_have_count(8)
        clipped = cards.evaluate_all("""cards => cards.filter(c =>
          c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1
        ).map(c => [c.dataset.card, c.scrollWidth, c.clientWidth, c.scrollHeight, c.clientHeight])""")
        if clipped:
            raise AssertionError(f'clipped cards {clipped}')
        page.locator('#stageArea').press('ArrowRight')
        expect(page.locator('#stageArea')).to_be_focused()


def check_reading_states(page, name):
    def readable(selector):
        items = page.locator(selector)
        expect(items.first).to_be_visible()
        sizes = items.evaluate_all('els => els.map(el => parseFloat(getComputedStyle(el).fontSize))')
        if min(sizes) < 12:
            raise AssertionError(f'{selector}: {sizes}')

    if name == 'gr8r-task-workbench':
        page.locator('[data-view="board"]').press('Enter')
        readable('.board-item small')
    elif name == 'studio-project-workbench':
        page.locator('.view-tab[data-view="files"]').press('Enter')
        readable('.task-toolbar small')
        readable('.file-name small')
        page.locator('#command-trigger').press('Enter')
        readable('.command-option small')
        page.keyboard.press('Escape')
        expect(page.locator('#command-trigger')).to_be_focused()
    elif name == 'radio-group-lab':
        page.locator('[data-mode="manual"]').press('Enter')
        page.locator('.option').first.press('ArrowDown')
        readable('.option[data-pending="true"] .pending-tag')
        page.keyboard.press('Space')
        expect(page.locator('.option:focus')).to_have_attribute('aria-checked', 'true')
    elif name == 'logo-wall-lab':
        page.locator('#densityCompact').press('Enter')
        readable('.logo-wall.compact .wm-latin')
    elif name == 'rental-viewing-lab':
        readable('.plan figcaption')
        expect(page.locator('.plan figcaption')).to_have_count(page.locator('#listingGrid .card').count())
    elif name == 'masonry-lab':
        page.locator('[data-cols="4"]').press('Enter')
        expect(page.locator('#board .col')).to_have_count(4)
        readable('.mcard .meta')
        page.wait_for_function("""() => [...document.querySelectorAll('.mcard')].every(card =>
          card.scrollHeight <= card.clientHeight + 1 && card.scrollWidth <= card.clientWidth + 1)
          && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1""")
    elif name == 'spring-bounce-lab':
        page.wait_for_function("""() => document.querySelector('#marker-lab').getBoundingClientRect().bottom
          <= document.querySelector('.tick-lab').getBoundingClientRect().top""")
    elif name == 'video-timeline-lab':
        # Short clips can ellipsize. Their full duration and source still appear on focus.
        page.locator('.clip[data-id="c11"]').focus()
        readable('.clip.selected small')
        expect(page.locator('#readout')).to_contain_text('2.0s，源入点 00:00.0')
        page.wait_for_function("""() => [...document.querySelectorAll('.clip')].every(clip =>
          clip.querySelector('small').getBoundingClientRect().bottom <= clip.getBoundingClientRect().bottom)""")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Path to Playwright Firefox')
    parser.add_argument('--demos', type=Path, default=DEMOS)
    args = parser.parse_args()
    entries = {}
    for name in dict.fromkeys(INTERACTIONS + READING):
        section = 'curated' if name.endswith('-lab') or name in ('gr8r-task-workbench', 'studio-project-workbench') else 'components'
        entries[name] = (args.demos / section / name / 'index.html').read_text(encoding='utf8')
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
                for name, html in entries.items():
                    errors.clear()
                    try:
                        page.goto('about:blank')
                        page.set_content(html, wait_until='domcontentloaded')
                        if name == 'gr8r-task-workbench':
                            page.select_option('#theme', theme)
                        rows = page.evaluate(PROBE, dict(name=name, theme=theme, axeCheck=False))['rows']
                        for row in rows:
                            if name in READING and 'small' in row['miss']:
                                errors.append(row['target'])
                            if row['family'] == 'overflow' and row['miss'] in (['page'], ['outside']):
                                errors.append(row)
                        check_keyboard(page, name)
                        check_reading_states(page, name)
                    except Exception as error:
                        errors.append(str(error))
                    if errors:
                        failures.append((width, theme, name))
                        print(width, theme, name, errors, flush=True)
                context.close()
                print('checked', width, theme, len(entries), flush=True)
        browser.close()
    if failures:
        raise SystemExit(f'{len(failures)} failed checks')


if __name__ == '__main__':
    main()
