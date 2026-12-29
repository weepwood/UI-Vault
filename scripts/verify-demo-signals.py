#!/usr/bin/env python3
"""Verify non-color selection cues with real Demo handlers, offline."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'demos'
# Each selector identifies a group whose active item must move, or a toggle to flip.
GROUPS = {
    'adjustable-property-inspector': ['.tabs button'],
    'animated-breadcrumb': ['.seg button'],
    'border-beam-card': ['button[data-dur]'],
    'changelog-page': ['nav.rail a', '.chip'],
    'directional-material-swatch': ['#edge'],
    'flow-allocation': ['.period button'],
    'hierarchy-resource-tree': ['.treeitem[data-id="palette"]'],
    'marquee-loop': ['button[data-speed]'],
    'split-flap-display': ['.dots button'],
    'theme-studio-page': ['#modeSeg button'],
    'typing-text': ['.dots button'],
    'wave-reveal': ['.seg button'],
    'breadcrumb-lab': ['button[id^="preset-"]', 'button[id^="tail-"]'],
    'flip-grid-lab': ['#filters button'],
    'mental-math-lab': ['#types button', '#levels button'],
    'menu-button-lab': ['button[data-ms]'],
    'moving-service-lab': ['#followRecommendation'],
    'rare-interactions': ['.effort-group button'],
    'rental-viewing-lab': ['#rentChips button', '#dayChips button'],
    'spotlight-lab': ['button[id^="curve-"]'],
    'spreadsheet-formula-lab': ['#toggleHighlight'],
    'sticky-footer-lab': ['#presets button'],
    'switch-group-lab': ['button[id^="delay-"]'],
    'telehealth-lab': ['#deptChips button'],
    'vocabulary-lab': ['#topics button', '#levels button'],
}

# Check both the new item and the previous one. Re-query after every action because
# several demos replace the buttons when they render.
CHECK = """async selectors => {
  const active = '[aria-pressed=true],[aria-selected=true],[aria-current=true],[aria-checked=true]';
  // The first section can start below the observer's active strip on narrow screens.
  async function followRail(items, index) {
    items[index].click();
    const deadline = performance.now() + 10000;
    while (!items[index].matches(active)) {
      if (performance.now() > deadline) throw Error('Version did not become current: ' + index);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }
  function marked(el) {
    if (el.matches('.dots button')) {
      const dot = el.querySelector('i');
      return dot.offsetWidth > dot.offsetHeight && dot.offsetHeight > 0;
    }
    if (el.matches('nav.rail a')) {
      const bar = getComputedStyle(el, '::before');
      return bar.content !== 'none' && parseFloat(bar.width) > 0 && parseFloat(bar.height) > 0;
    }
    const label = el.matches('.treeitem') ? el.querySelector(':scope > .tree-row > .name') : el;
    return getComputedStyle(label).textDecorationLine.includes('underline');
  }
  for (const selector of selectors) {
    const items = () => [...document.querySelectorAll(selector)];
    const group = items();
    if (!group.length) throw Error('Missing ' + selector);
    const details = group[0].closest('details');
    if (details) details.open = true;
    const current = () => items().findIndex(el => el.matches(active));
    const check = expected => {
      const nodes = items();
      if (nodes.length !== group.length) throw Error('Changed item count ' + selector);
      nodes.forEach((el, i) => {
        if (!el.offsetWidth || !el.offsetHeight || getComputedStyle(el).visibility !== 'visible')
          throw Error('Not visible ' + selector);
        if (el.matches(active) !== (expected === i) || marked(el) !== (expected === i))
          throw Error('Incorrect selection cue ' + selector + ' [' + i + ']');
      });
    };
    if (selector === 'nav.rail a') await followRail(group, 0);
    const initial = current();
    if (initial < 0) throw Error('No initial selection ' + selector);
    check(initial);
    if (group.length === 1) {
      const toggle = () => {
        const el = items()[0];
        (el.querySelector(':scope > .tree-row') || el).click();
      };
      // Automatic matching turns off when a specific vehicle is chosen.
      if (selector === '#followRecommendation') document.querySelector('[data-vehicle]').click();
      else toggle();
      check(-1);
      toggle();
      check(0);
    } else {
      const next = (initial + 1) % group.length;
      if (selector === 'nav.rail a') await followRail(items(), next);
      else items()[next].click();
      check(next);
    }
  }
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Path to Playwright Firefox')
    args = parser.parse_args()
    entries = {}
    for name in GROUPS:
        section = 'curated' if name.endswith('-lab') or name == 'rare-interactions' else 'components'
        entries[name] = (ROOT / section / name / 'index.html').read_text(encoding='utf8')
    failures = []
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in (320, 390, 768, 1280):
            for theme in ('light', 'dark'):
                context = browser.new_context(viewport={'width': width, 'height': 850}, has_touch=True,
                                              color_scheme=theme, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                for name, html in entries.items():
                    errors.clear()
                    page.goto('about:blank')
                    page.set_content(html, wait_until='domcontentloaded')
                    if name == 'rare-interactions':
                        page.evaluate('theme => document.documentElement.dataset.theme = theme', theme)
                    try:
                        page.evaluate(CHECK, GROUPS[name])
                    except Exception as error:
                        errors.append(str(error))
                    if errors:
                        failure = f'{width} {theme} {name}: {errors}'
                        print(failure, flush=True)
                        failures.append(failure)
                context.close()
                print('checked', width, theme, flush=True)
        browser.close()
    if failures:
        raise SystemExit('\n'.join(failures))
    print(f'{len(entries)} entries, {sum(map(len, GROUPS.values()))} groups per mode')


if __name__ == '__main__':
    main()
