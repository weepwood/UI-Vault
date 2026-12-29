#!/usr/bin/env python3
"""Measure the five wrapping button groups before and after a selection, without screenshots."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    'counseling-lab': ('#approachChips button', '#priceChips button'),
    'legal-consult-lab': ('#yearsChips button',),
    'flip-grid-lab': ('#filters button',),
    'podcast-queue-lab': ('.rate-btn',),
}

MEASURE = """async selector => {
  await document.fonts.ready;
  const root = document.documentElement;
  const boxes = () => Array.from(document.querySelectorAll(selector), el => {
    const rect = el.getBoundingClientRect();
    return [rect.left, rect.top, rect.right, rect.bottom, rect.height];
  });
  let previous, stable = 0, rects;
  const deadline = performance.now() + 5000;
  while (stable < 2) {
    await new Promise(requestAnimationFrame);
    rects = boxes();
    const current = JSON.stringify([root.scrollWidth, rects]);
    stable = current === previous ? stable + 1 : 0;
    previous = current;
    if (performance.now() > deadline) throw Error('Layout did not settle');
  }
  return {rects, overflow: root.scrollWidth > root.clientWidth};
}"""


def measure(page, selector):
    result = page.evaluate(MEASURE, selector)
    boxes = result['rects']
    if len(boxes) < 2 or result['overflow']:
        raise ValueError('Missing controls or page overflow')
    gaps = []
    for i, (left, top, right, bottom, height) in enumerate(boxes):
        if height < 44 or right - left < 44:
            raise ValueError('Touch target under 44px')
        for x, y, end, base, _ in boxes[:i]:
            if min(bottom, base) > max(top, y):
                gaps.append(('horizontal', max(left - end, x - right)))
            elif min(right, end) > max(left, x):
                gaps.append(('vertical', max(top - base, y - bottom)))
    return gaps


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos')
    parser.add_argument('--executable')
    args = parser.parse_args()
    failures = []
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in (320, 390, 768, 1280):
            for theme in ('light', 'dark'):
                context = browser.new_context(viewport={'width': width, 'height': 850}, color_scheme=theme,
                                              has_touch=True, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                page.set_default_timeout(5000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                for name, selectors in GROUPS.items():
                    errors.clear()
                    page.goto('about:blank')
                    page.set_content((args.demos / 'curated' / name / 'index.html').read_text(encoding='utf8'),
                                     wait_until='domcontentloaded')
                    for selector in selectors:
                        label = f'{width}-{theme} {name} {selector}'
                        try:
                            before = measure(page, selector)
                            pressed = page.locator(selector + '[aria-pressed=true]')
                            if pressed.count() != 1:
                                raise ValueError('Expected one selected option')
                            previous = pressed.inner_text()
                            page.locator(selector + '[aria-pressed=false]').first.click()
                            if pressed.count() != 1 or pressed.inner_text() == previous:
                                raise ValueError('Selection did not change')
                            after = measure(page, selector)
                            minima = {axis: min(value for direction, value in before + after if direction == axis)
                                      for axis in {direction for direction, _ in before + after}}
                            print(label, minima, flush=True)
                            if not minima or min(minima.values()) < 4:
                                raise ValueError('Gap under 4px')
                        except Exception as error:
                            failures.append(f'{label}: {error}')
                    failures.extend(f'{name}: {error}' for error in errors)
                context.close()
        browser.close()
    if failures:
        raise SystemExit('\n'.join(failures))


if __name__ == '__main__':
    main()
