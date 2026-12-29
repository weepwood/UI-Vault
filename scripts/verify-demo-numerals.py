#!/usr/bin/env python3
"""Exercise changing numbers with the demo font and optionally a local proportional digit face."""
import argparse
import base64
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
QUOTE = '#quoteList .total span:last-child'
UNIT_PRICE = 'tr.total td:first-child'

# Readout, control, user action. Keep this mapping independent of the broad initial-state screen.
CASES = {
    'circular-text': ('#speedOut', '#speed', 'Home'),
    'flight-seat-map': ('#total', '.seat:not(.legroom):enabled', 'click'),
    'magnetic-view-switcher': ('#strength-value', '#strength', 'End'),
    'scroll-velocity-marquee': ('#baseOut', '#base', 'Home'),
    'activity-rings-lab': ('#goal-out-move', '#goal-move', 'End'),
    'anchor-nav-lab': ('#act-value', '#act-slider', 'Home'),
    'appliance-repair-lab': ('#quoteList .total b', '#warrantyBtn', 'click'),
    'audio-waveform-lab': ('#zoomValue', '#zoomRange', 'End'),
    'car-maintenance-lab': (QUOTE, '#itemList [data-item]:not(:checked):not(:disabled)', 'click'),
    'carousel-lab': ('#resume-readout', '#resume-slider', 'End'),
    'counseling-lab': (QUOTE, '#durationGrid button[aria-pressed=false]:not(:disabled)', 'click'),
    'eyewear-lab': (QUOTE, '#lensOptions button[aria-pressed=false]:not(:disabled)', 'click'),
    'florist-lab': (QUOTE, '#expressBtn', 'click'),
    'housekeeping-lab': (QUOTE, '#addonGrid button[data-addon]', 'click'),
    'legal-consult-lab': (QUOTE, '#durationGrid button[aria-pressed=false]:not(:disabled)', 'click'),
    'message-motion-lab': ('#duration-value', '#duration', 'Home'),
    'moving-service-lab': (QUOTE, '#distRange', 'End'),
    'pet-boarding-lab': ('#quote .total td:last-child', '#nights-plus', 'click'),
    'pet-medical-lab': (QUOTE, '#addonChips button:not(:disabled)', 'click'),
    'prescription-refill-lab': ('#settlementTable .total td:last-child', '#medicineList button[data-inc]:not(:disabled)', 'click'),
    'renovation-lab': (QUOTE, '#areaRange', 'End'),
    'secondhand-inspection-lab': ('#concessionOut', '#concessionRange', 'Home'),
    'sticky-sidebar-lab': ('#offset-readout', '#offset-slider', 'End'),
    'translation-lab': ('#quoteList .total b', '#rushOptions button[aria-pressed=false]:not(:disabled)', 'click'),
    'wedding-planning-lab': ('#totalBudgetOut', '#totalBudget', 'Home'),

    # Second group: selection counts, parameters, motion and progress.
    'arc-picker': ('#readout', '#arc', 'ArrowDown'),
    'data-table-sortable': ('#count', '#q', 'fill:xyz'),
    'editor-selection-motion': ('#count', '#clear', 'click'),
    'linked-activity-timeline': ('#total-note', '#last7', 'click'),
    'multi-select-tags': ('#readout b', '.chip button', 'click'),
    'tilt-card': ('#status', '#card', 'ArrowRight'),
    'wheel-picker': ('#out', '#wheel', 'ArrowDown'),
    'cascade-tree-lab': ('#statusLine strong', '#selectAllBtn', 'click'),
    'chart-brush-lab': ('#stat-peak-time', '#end-range', 'Home'),
    'coding-lab': ('#code-stats', '#code', 'fill:abcdefgh'),
    'diff-viewer-lab': ('#hunkReadout', '#nextBtn', 'click'),
    'electric-border-lab': ('#zapCount', '#zapBtn', 'click'),
    'faceted-filter-lab': ('#result-count b', '#cat-list input', 'click'),
    'flow-graph-lab': ('#nodeCount', '#addNode', 'click'),
    'gr8r-task-workbench': ('#radius-output', '#radius', 'Home'),
    'map-cluster-lab': ('#zoomStat', '#zoomIn', 'click'),
    'marquee-lab': ('#stage-readout', '#speed-slider', 'End'),
    'merge-conflict-lab': ('#resolved-count', '.conflict .actions button', 'click'),
    'online-course-lab': ('#progress-pct', '#mark-lesson', 'click'),
    'permission-matrix-lab': ('.group-count', '[data-col-select=editor]', 'click'),
    'pet-adoption-lab': ('#resultCount', '#speciesChips button[aria-pressed=false]', 'click'),
    'pose-reference-lab': ('#library-count', '#category-chips button[aria-pressed=false]', 'click'),
    'rare-interactions': ('#taskStatus', '#taskList input', 'click'),
    'rental-viewing-lab': ('#resultCount', '#districtChips button[aria-pressed=false]', 'click'),
    'scroll-snap-lab': ('#stage-readout', '#step-fwd', 'click'),
    'smart-home-lab': ('.stat:nth-child(2) span', '#tariff', 'End'),
    'typewriter-lab': ('#stage-readout', '#next-phrase', 'click'),
    'typing-lab': ('#progress-info', '#passage', 'a'),
    'undo-history-lab': ('#nodeCount', '#addBtn', 'click'),
    'week-schedule-lab': ('#eventCount strong', '#weekendCheck', 'click'),

    # Third group: board progress, lesson prices, duration and remaining sessions.
    'calligraphy-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
    'dance-course-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
    'gomoku-lab': ('#status-line strong', '#board button.point', 'click'),
    'guitar-practice-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
    'hex-minesweeper-lab': ('#progress-info', '#board .hex', 'click'),
    'link-match-lab': ('#progress-info', '#advance-timer', 'click'),
    'minesweeper-lab': ('#progress-info', '#board .cell', 'click'),
    'number-merge-lab': ('#progress-info', '#advance-timer', 'click'),
    'painting-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
    'personal-training-lab': ('.packnum', '#renewals button', 'click'),
    'pet-grooming-lab': (UNIT_PRICE, '#addons button[aria-pressed=false]', 'click'),
    'piano-practice-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
    'yoga-course-lab': (UNIT_PRICE, '#packages button[aria-pressed=false]', 'click'),
}

# Keep the readout or its neighboring control stable when the readout gains or loses a digit.
ANCHORS = {
    'circular-text': '#speedOut',
    'flight-seat-map': '#clear',
    'scroll-velocity-marquee': '#gain',
    'anchor-nav-lab': '#act-slider',
    'carousel-lab': '#resume-readout',
    'sticky-sidebar-lab': '#offset-readout',
    'wedding-planning-lab': '#totalBudget',
    'data-table-sortable': '#q',
    'cascade-tree-lab': '#statusLine strong',
    'faceted-filter-lab': '#result-count b',
    'pet-adoption-lab': '#sortSelect',
    'rental-viewing-lab': '#sortSelect',
    'gr8r-task-workbench': '#radius-output',
    'diff-viewer-lab': '#hunkReadout',
    'online-course-lab': '#progress-pct',
}

LOAD_FACE = """async encoded => {
  const data = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const face = new FontFace('AuditDigits', data, {unicodeRange:'U+0030-0039'});
  document.fonts.add(await face.load());
  const check = document.createElement('span');
  check.style.cssText = 'position:fixed;visibility:hidden;font:32px AuditDigits;width:max-content';
  document.body.append(check);
  const widths = numeric => {
    check.style.fontVariantNumeric = numeric;
    return new Set([...'0123456789'].map(d => {
      check.textContent = d;
      return check.getBoundingClientRect().width;
    })).size;
  };
  if (widths('normal') < 2 || widths('tabular-nums') !== 1)
    throw Error('Expected proportional digits with tabular alternates');
  check.remove();
}"""

MEASURE = r"""async ([selector, anchor, alternate]) => {
  await document.fonts.ready;
  const node = document.querySelector(selector);
  if (!node) throw Error('Missing readout ' + selector);
  const rect = el => el.getBoundingClientRect();
  const root = document.documentElement;
  const position = () => {
    if (!anchor) return [];
    const r = rect(document.querySelector(anchor));
    return [r.left, r.width];
  };
  let last, stable = 0;
  const deadline = performance.now() + 5000;
  while (stable < 2) {
    await new Promise(requestAnimationFrame);
    const key = [root.scrollWidth, root.scrollHeight, rect(node).width, ...position()].join('/');
    stable = last === key ? stable + 1 : 0;
    if (performance.now() > deadline) throw Error('Unstable layout ' + selector);
    last = key;
  }
  if (!rect(node).width || !node.checkVisibility({visibilityProperty:true, opacityProperty:true}))
    throw Error('Hidden readout ' + selector);
  const css = getComputedStyle(node);
  const sample = document.createElement('span');
  sample.style.cssText = 'position:fixed;left:0;top:0;width:max-content;visibility:hidden;white-space:pre';
  for (const prop of ['fontSize','fontWeight','fontStyle','fontKerning','fontFeatureSettings',
                      'fontVariantNumeric','letterSpacing']) sample.style[prop] = css[prop];
  document.body.append(sample);
  function spread(family) {
    sample.style.fontFamily = family;
    const widths = [...'0123456789'].map(d => {
      sample.textContent = d.repeat(3);
      return rect(sample).width / 3;
    });
    return Number((Math.max(...widths) - Math.min(...widths)).toFixed(3));
  }
  const native = spread(css.fontFamily);
  const fallback = alternate ? spread('AuditDigits,' + css.fontFamily) : null;
  sample.remove();
  const split = [...document.querySelectorAll('.quote li.total > :last-child,table.quote td:last-child,table.settle td:last-child,#quote table td:last-child')]
    .some(el => {
      const range = new Range();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].filter(r => r.width).map(r => r.top)).size > 1;
    });
  return {text:node.textContent.trim(), numeric:css.fontVariantNumeric, native, fallback,
          position:position(), split, overflow:root.scrollWidth > root.clientWidth};
}"""


def exercise(page, name, html, case, font, theme):
    target, control, action = case
    page.goto('about:blank')
    page.set_content(html, wait_until='domcontentloaded')
    if name in ('gr8r-task-workbench', 'rare-interactions'):
        page.evaluate("""([name,theme]) => {
          (name === 'rare-interactions' ? document.documentElement : document.body).dataset.theme = theme;
        }""", [name, theme])
    if font:
        page.evaluate(LOAD_FACE, font)
    if name == 'flight-seat-map':
        # The clear button is hidden until at least one paid seat has been chosen.
        page.locator(control).first.click()
        control += '[aria-pressed=false]'
    params = [target, ANCHORS.get(name), bool(font)]
    before = page.evaluate(MEASURE, params)
    handle = page.locator(control).first
    if action == 'click':
        handle.click()
    elif action.startswith('fill:'):
        handle.fill(action[5:])
    else:
        handle.press(action)
    page.wait_for_function('([s,t]) => document.querySelector(s)?.textContent.trim() !== t',
                           arg=[target, before['text']])
    after = page.evaluate(MEASURE, params)
    return [before, after]


def problems(states, review):
    a, b = states
    digits = [re.findall(r'\d+', s['text']) for s in states]
    if not all(digits) or digits[0] == digits[1]:
        return 'Missing numeric change'
    if review:
        return
    if any(s['overflow'] or s['split'] for s in states):
        return 'Page overflow or broken amount'
    if any(abs(x - y) > 0.1 for x, y in zip(a['position'], b['position'])):
        return 'Moving control or readout'
    if any('tabular-nums' not in s['numeric'] or max(s['native'], s['fallback'] or 0) > 0.1 for s in states):
        return 'Unstable digits'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos')
    parser.add_argument('--executable')
    parser.add_argument('--digit-font', type=Path, help='Local proportional TTF with tabular figures')
    parser.add_argument('--review', action='store_true', help='Measure all candidates with confirmed interactions at 390px')
    parser.add_argument('--json', type=Path)
    args = parser.parse_args()
    cases = CASES
    font = base64.b64encode(args.digit_font.read_bytes()).decode('ascii') if args.digit_font else None
    sources = {}
    for name in cases:
        section = 'curated' if name.endswith('-lab') or name in ('gr8r-task-workbench', 'rare-interactions') else 'components'
        sources[name] = (args.demos / section / name / 'index.html').read_text(encoding='utf8')
    failures, report = [], {}
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in ([390] if args.review else [320, 390, 768, 1280]):
            for theme in (['light'] if args.review else ['light', 'dark']):
                mode = f'{width}-{theme}'
                context = browser.new_context(viewport={'width': width, 'height': 850}, color_scheme=theme,
                                              reduced_motion='reduce', has_touch=True, service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                page.set_default_timeout(5000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                report[mode] = {}
                for name, case in cases.items():
                    errors.clear()
                    try:
                        states = exercise(page, name, sources[name], case, font, theme)
                        report[mode][name] = states
                        issue = problems(states, args.review)
                        if issue:
                            errors.append(issue)
                    except Exception as error:
                        errors.append(str(error))
                    if errors:
                        failures.append(f'{mode} {name}: {" | ".join(errors)}')
                context.close()
                counts = {}
                for profile in (['native', 'fallback'] if font else ['native']):
                    counts[profile] = sum(any(s[profile] > 0.1 for s in pair) for pair in report[mode].values())
                print(mode, len(report[mode]), 'measurements, unequal digits', counts,
                      'cumulative failures', len(failures), flush=True)
        browser.close()
    if args.json:
        args.json.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf8')
    if failures:
        raise SystemExit('\n'.join(failures))


if __name__ == '__main__':
    main()
