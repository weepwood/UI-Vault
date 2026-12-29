#!/usr/bin/env python3
"""Measure author interaction styles in local single-file Demos. No screenshots."""
import argparse
import json
import re
from collections import Counter
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# Same entry boundary as tests/curated-selected-contrast.test.mjs.
EXCLUDED = re.compile(r"""<meta\b[^>]*http-equiv=["']refresh["']|<script\b[^>]*\bsrc\s*=|<link\b[^>]*rel=["']stylesheet["']""", re.I)
FAMILIES = ('links', 'cards', 'checks', 'tabs', 'rows')

# Expected links + navigation buttons after the interactions below. The fold
# trigger adds one control to the six parent links when the path is too wide.
FIRST_GROUP = {
    'animated-breadcrumb': 6, 'animated-hero-section': 4, 'changelog-page': 5,
    'dashboard-overview-page': 5, 'form-error-summary': 2, 'glass-panel': 8,
    'mega-footer-section': 18, 'pricing-page-section': 4,
    'accordion-lab': 1, 'activity-rings-lab': 1, 'alert-dialog-lab': 1, 'anchor-nav-lab': 8,
    'angle-slider-lab': 2, 'animated-beam-lab': 1, 'appliance-repair-lab': 1, 'audio-waveform-lab': 1,
    'avatar-group-lab': 1, 'ballpit-lab': 1, 'breadcrumb-lab': 7, 'breakout-lab': 1,
    'calligraphy-lab': 2, 'car-maintenance-lab': 1, 'card-swap-lab': 1, 'carousel-lab': 1,
    'cascade-tree-lab': 1, 'gooey-nav-lab': 6, 'hover-card-lab': 3, 'link-preview-lab': 5,
    'navigation-menu-lab': 24, 'rare-interactions': 17,
}
# Pagination starts on page 1. The disabled previous button and the gap are
# excluded, leaving pages 1, 2, 24, the next button and the source link.
SECOND_GROUP = {
    'character-mix-lab': 1, 'chart-brush-lab': 3, 'checkbox-group-lab': 1, 'chess-lab': 1,
    'circular-text-lab': 1, 'click-spark-lab': 1, 'clipboard-lab': 2, 'coding-lab': 1,
    'collab-cursor-lab': 1, 'color-picker-lab': 2, 'combobox-lab': 1, 'confetti-lab': 1,
    'connect-four-lab': 1, 'counseling-lab': 1, 'count-badge-lab': 3, 'count-up-lab': 2,
    'coupon-promo-lab': 1, 'curved-loop-lab': 1, 'dance-course-lab': 1, 'date-input-lab': 2,
    'day-night-lab': 1, 'decay-card-lab': 1, 'diff-viewer-lab': 1, 'dock-magnify-lab': 1,
    'drop-upload-lab': 3, 'electric-border-lab': 1, 'email-thread-lab': 1, 'equal-height-lab': 1,
    'modal-dialog-lab': 2, 'pagination-lab': 5,
}
THIRD_GROUP = {
    'evervault-card-lab': 1, 'eyewear-lab': 1, 'faceted-filter-lab': 2, 'falling-blocks-lab': 1,
    'feed-lab': 1, 'field-lab': 1, 'fitness-live-lab': 1, 'flickering-grid-lab': 1,
    'flight-checkin-lab': 1, 'flip-grid-lab': 3, 'floating-panel-lab': 1, 'florist-lab': 1,
    'flow-graph-lab': 1, 'flowing-menu-lab': 1, 'frozen-panes-lab': 1, 'fuzzy-text-lab': 1,
    'gantt-lab': 1, 'glitch-text-lab': 1, 'go-game-lab': 1, 'gomoku-lab': 1,
    'guitar-practice-lab': 1, 'hex-minesweeper-lab': 1, 'housekeeping-lab': 1, 'hover-preview-list-lab': 1,
    'hyperspeed-lab': 1, 'icon-cloud-lab': 1, 'image-crop-lab': 1, 'image-trail-lab': 1,
    'import-mapping-lab': 1, 'inertia-throw-lab': 3,
}
FOURTH_GROUP = {
    'infinite-menu-lab': 1, 'inline-edit-lab': 3, 'interactive-grid-lab': 1, 'isometric-icon-lab': 1,
    'kanban-drag-lab': 2, 'lamp-glow-lab': 1, 'lanyard-lab': 1, 'legal-consult-lab': 1,
    'lens-lab': 1, 'link-match-lab': 1, 'listbox-lab': 1, 'logo-loop-lab': 1,
    'logo-wall-lab': 1, 'magic-bento-lab': 1, 'magnet-button-lab': 1, 'magnet-lines-lab': 1,
    'magnetic-hover-lab': 2, 'map-cluster-lab': 1, 'marquee-lab': 2, 'masonry-lab': 2,
    'memory-match-lab': 1, 'mental-math-lab': 1, 'mention-completion-lab': 1, 'menu-button-lab': 2,
    'merge-conflict-lab': 2, 'meta-balls-lab': 1, 'meter-lab': 1, 'minesweeper-lab': 1,
    'month-calendar-lab': 3, 'moving-service-lab': 1,
}
FIFTH_GROUP = {
    'multi-cursor-lab': 1, 'multi-step-form-lab': 2, 'music-practice-lab': 1, 'neon-gradient-card-lab': 1,
    'nonogram-lab': 1, 'nonogram-race-lab': 1, 'notification-center-lab': 2, 'number-input-lab': 1,
    'number-merge-lab': 1, 'one-stroke-lab': 1, 'online-course-lab': 1, 'online-meeting-lab': 1,
    'order-timeline-lab': 1, 'otp-input-lab': 1, 'packet-journey-lab': 1, 'paddle-ball-lab': 1,
    'painting-lab': 1, 'palette-context-lab': 1, 'parallax-lab': 2, 'particle-burst-lab': 2,
    'password-input-lab': 2, 'permission-matrix-lab': 1, 'personal-training-lab': 1, 'pet-adoption-lab': 1,
    'pet-boarding-lab': 1, 'pet-grooming-lab': 1, 'pet-medical-lab': 1, 'photography-lab': 1,
    'piano-practice-lab': 1, 'pinned-horizontal-scroll-lab': 1,
}
SIXTH_GROUP = {
    'pivot-table-lab': 1, 'pixel-trail-lab': 1, 'podcast-queue-lab': 1, 'popover-lab': 1,
    'pose-reference-lab': 1, 'prescription-refill-lab': 1, 'presence-lab': 2, 'press-charge-lab': 2,
    'price-range-lab': 1, 'prize-wheel-lab': 1, 'progress-bar-lab': 2, 'radio-group-lab': 2,
    'rainbow-button-lab': 1, 'rating-lab': 1, 'renovation-lab': 1, 'rental-viewing-lab': 1,
    'retro-grid-lab': 1, 'rhythm-tap-lab': 1, 'ribbons-lab': 1, 'rich-text-toolbar-lab': 1,
    'ripple-lab': 2, 'scramble-text-lab': 1, 'screenshot-beautify-lab': 1, 'scroll-area-lab': 2,
    'scroll-reveal-lab': 1, 'scroll-snap-lab': 1, 'scroll-velocity-lab': 1, 'search-suggest-lab': 1,
    'seat-map-lab': 1, 'secondhand-inspection-lab': 1,
}
SEVENTH_GROUP = {
    'segmented-control-lab': 2, 'select-lab': 1, 'shimmer-button-lab': 2, 'signature-pad-lab': 2,
    'skeleton-load-lab': 2, 'slider-lab': 1, 'sliding-puzzle-lab': 1, 'smart-home-lab': 1,
    'snake-lab': 1, 'sokoban-lab': 1, 'sortable-table-lab': 3, 'sparkles-lab': 1,
    'splash-cursor-lab': 1, 'split-pane-lab': 1, 'split-text-lab': 1, 'spotlight-lab': 2,
    'spreadsheet-formula-lab': 1, 'spring-bounce-lab': 1, 'spring-cursor-lab': 4, 'star-border-lab': 1,
    'stepper-lab': 1, 'sticky-card-stack-lab': 1, 'sticky-footer-lab': 1, 'sticky-scrollytelling-lab': 2,
    'sticky-sidebar-lab': 1, 'sudoku-lab': 1, 'sudoku-race-lab': 1, 'switch-group-lab': 1,
    'tabs-lab': 1, 'tag-input-lab': 2, 'telehealth-lab': 1,
}
EIGHTH_GROUP = {
    'text-pressure-lab': 1, 'threads-lab': 1, 'tilt-lab': 2, 'time-input-lab': 2,
    'timer-lab': 1, 'toast-lab': 1, 'tooltip-lab': 1, 'tracing-beam-lab': 1,
    'translation-lab': 1, 'treegrid-lab': 1, 'true-focus-lab': 1, 'tutoring-lab': 1,
    'tweet-card-lab': 1, 'two-way-stroke-lab': 1, 'typewriter-lab': 2, 'typing-lab': 1,
    'undo-history-lab': 1, 'video-dialog-lab': 1, 'video-timeline-lab': 1, 'virtual-scroll-lab': 2,
    'vocabulary-lab': 1, 'vortex-lab': 1, 'wedding-planning-lab': 1, 'week-schedule-lab': 2,
    'whack-mole-lab': 1, 'whiteboard-freehand-lab': 1, 'wobble-card-lab': 1, 'word-reveal-lab': 1,
    'word-rotate-lab': 1, 'xiangqi-lab': 1, 'yoga-course-lab': 1,
}
GROUPS = {'first': FIRST_GROUP, 'second': SECOND_GROUP, 'third': THIRD_GROUP, 'fourth': FOURTH_GROUP,
          'fifth': FIFTH_GROUP, 'sixth': SIXTH_GROUP, 'seventh': SEVENTH_GROUP, 'eighth': EIGHTH_GROUP}
CURRENT = {'changelog-page', 'dashboard-overview-page', 'pricing-page-section',
           'anchor-nav-lab', 'gooey-nav-lab', 'pagination-lab'}

PROBE = r"""({name, dark}) => {
  const all = selector => [...document.querySelectorAll(selector)];
  const theme = dark ? 'dark' : 'light';
  if (['glass-panel','studio-project-workbench'].includes(name)) document.body.dataset.theme = theme;
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'liquid-orb') document.body.dataset.theme = dark ? 'graphite' : 'paper';
  // Exercise the error summary and folded paths before reading the live DOM.
  if (name === 'hover-card-lab') document.querySelector('.mention').focus();
  if (name === 'navigation-menu-lab') document.querySelector('.nav-trigger').click();
  if (name === 'form-error-summary') document.querySelector('#action').click();
  if (name === 'animated-breadcrumb') document.querySelector('.cfold')?.click();
  if (name === 'breadcrumb-lab') document.querySelector('.ellipsis-btn')?.click();
  if (name === 'changelog-page' && !document.querySelector('[data-rail][aria-current]')) {
    document.querySelector('[data-rail]').setAttribute('aria-current','true');
  }

  // Replace author pseudo-classes with equal-specificity attributes. UA hover,
  // active and focus defaults must not turn an unstyled link into a pass.
  function prepare(rules) {
    for (const rule of rules) {
      if (rule.cssRules) prepare(rule.cssRules);
      if (!rule.selectorText) continue;
      rule.selectorText = rule.selectorText.replace(/:focus-within\b/g, '[data-probe-within]')
        .replace(/:focus(?:-visible)?\b/g, '[data-probe-focus]')
        .replace(/:(hover|active)\b/g, '[data-probe-$1]')
        .replace(/:enabled\b/g, ':not([data-probe-disabled])')
        .replace(/:disabled\b|\[disabled\]/g, '[data-probe-disabled]');
    }
  }
  for (const sheet of document.styleSheets) prepare(sheet.cssRules);
  const stop = document.createElement('style');
  stop.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';
  document.head.append(stop);

  const targets = {
    links: 'a[href],[role=link],:is(nav,[role=navigation],.rail-nav) :is(button,[role=button]),button[aria-current=page],button.nav-item,.project-list button.project-item',
    cards: ':is(button,a[href],[role=button],[role=link],label,.mcard):is(.card,.tile,.mcard,.card-toggle,[class*="-card"],[class*="-tile"])',
    checks: 'input[type=checkbox],input[type=radio],[role=checkbox],[role=radio],[role=switch],[role=menuitemcheckbox],[role=menuitemradio],button[aria-pressed]:has(.switch)',
    tabs: '[role=tab],button.tab,button.seg,:is(.tabs,.seg,.segments,.segmented,.seg-track) button',
    rows: '[role=option],[role=treeitem],li > button:only-child,button,label,li[tabindex],tr:has(.row-pick,.row-select)'
  };
  function signature(node) {
    const c=getComputedStyle(node);
    return [c.color,c.backgroundColor,c.backgroundImage,c.borderTop,c.borderBottom,c.borderLeft,c.borderRight,
      c.outline,c.boxShadow,c.textDecoration,c.textDecorationThickness,c.textUnderlineOffset,c.fontWeight,
      c.opacity,c.filter,c.transform,c.scale,c.translate,c.accentColor].join('/');
  }
  function describe(el) {
    return el.localName + (el.id ? '#'+el.id : '') + [...el.classList].map(c=>'.'+c).join('') +
      (el.hasAttribute('aria-current') ? '[aria-current='+el.getAttribute('aria-current')+']' : '');
  }
  const rows=[];
  for (const [family,selector] of Object.entries(targets)) {
    for (const el of all(selector)) {
      if (el.matches(':disabled,[aria-disabled=true]') || el.closest('[inert]')) continue;
      if (family==='cards' && (!/(?:^|[ -])(?:card|tile|mcard|card-toggle)(?: |$)/.test(el.className) ||
          el.matches('[role=gridcell]') || el.localName==='label' && !el.control)) continue;
      if (family==='rows' && (el.closest('nav,[role=navigation]') ||
          !(el.matches('[role=option],[role=treeitem],li > button:only-child,li[tabindex],tr') ||
            /(?:^|[ -])(?:row|item)(?: |$)/.test(el.className)))) continue;
      const miss=[];
      if (family==='cards') {
        if (el.offsetWidth<44 || el.offsetHeight<44) miss.push('size');
        if (getComputedStyle(el).pointerEvents==='none') miss.push('pointer');
        if (!el.matches('a[href],button,label') && el.tabIndex<0) miss.push('keyboard');
      } else {
        const chain=[];
        for (let p=el; p; p=p.parentElement) chain.push(p);
        const label=el.closest('label');
        const surfaces=new Set([el,...el.children]);
        if (label) for (const node of [label,...label.children]) surfaces.add(node);
        const sample=()=>Array.from(surfaces,signature).join('|');
        function mark(nodes,key,on) {
          for(const node of nodes) node.toggleAttribute('data-probe-'+key,on);
        }
        const base=sample();
        mark(chain,'hover',true);
        const hover=sample();
        if (base===hover) miss.push('hover');
        if (family==='links' || family==='tabs') {
          mark(chain,'active',true);
          const down=sample();
          if (down===hover || down===base) miss.push('active');
          mark(chain,'active',false);
        }
        mark(chain,'hover',false);
        if (family!=='rows') {
          mark([el],'focus',true);
          mark(chain,'within',true);
          if (sample()===base) miss.push('focus');
          mark(chain,'within',false);
          mark([el],'focus',false);
        }
        if (family==='links' && el.matches('[aria-current]:not([aria-current=false])')) {
          const value=el.getAttribute('aria-current');
          const current=el.classList.contains('current');
          if (current) el.classList.remove('current');
          el.removeAttribute('aria-current');
          if (sample()===base) miss.push('current');
          el.setAttribute('aria-current',value);
          if (current) el.classList.add('current');
        }
        if (family==='tabs' || family==='checks') {
          // Native indicators follow checked automatically. Probe custom ones
          // including controls whose visible surface is the enclosing label.
          if (el.matches('input')) {
            if (getComputedStyle(el).appearance==='none' || getComputedStyle(el).opacity==='0') {
              const original=all('input:checked');
              el.checked=!el.checked;
              if (sample()===base) miss.push('checked');
              el.checked=!el.checked;
              for (const item of original) item.checked=true;
            }
          } else {
            const keys=['aria-selected','aria-pressed','aria-checked','data-checked'].filter(k=>el.hasAttribute(k));
            const previous=keys.map(k=>el.getAttribute(k));
            // Menus toggle visibility, switches move the knob with left/top.
            const checked=()=>sample()+Array.from(surfaces,node=>{
              const css=getComputedStyle(node);
              return [css.visibility,css.left,css.top].join('/');
            }).join('|');
            const original=checked();
            // The illustrated tabs set a parent class alongside aria-selected.
            const wrapper=name==='endfield-nav-tab' && el.closest('.tab-wrap');
            if (wrapper) wrapper.classList.toggle('is-active');
            keys.forEach((k,i)=>el.setAttribute(k,String(previous[i]==='false')));
            if (checked()===original) miss.push(family==='tabs' ? 'selected' : 'checked');
            keys.forEach((k,i)=>el.setAttribute(k,previous[i]));
            if (wrapper) wrapper.classList.toggle('is-active');
          }
        }
        if (family==='checks') {
          const aria=el.getAttribute('aria-disabled');
          mark([el],'disabled',true);
          el.setAttribute('aria-disabled','true');
          if (sample()===base) miss.push('disabled');
          mark([el],'disabled',false);
          if (aria===null) el.removeAttribute('aria-disabled');
          else el.setAttribute('aria-disabled',aria);
        }
      }
      rows.push({family,target:describe(el),miss});
    }
  }
  return rows;
}"""


def check_breadcrumb(page):
    # Re-rendering on click must not turn the original trigger into an outside click.
    page.set_viewport_size({'width': 320, 'height': 850})
    page.locator('.ellipsis-btn').click()
    if not page.evaluate("""() => {
        const box = document.querySelector('.crumb-menu').getBoundingClientRect();
        return box.width > 0 && box.left >= 0 && box.right <= innerWidth &&
          document.documentElement.scrollWidth <= innerWidth &&
          document.activeElement === document.querySelector('.menu-item');
    }"""):
        raise AssertionError('breadcrumb-lab: menu hidden, overflowing or missing initial focus at 320px')
    page.keyboard.press('ArrowDown')
    if not page.evaluate("document.activeElement === document.querySelectorAll('.menu-item')[1]"):
        raise AssertionError('breadcrumb-lab: ArrowDown did not move focus')
    page.keyboard.press('Escape')
    if not page.evaluate("document.activeElement.matches('.ellipsis-btn[aria-expanded=false]')"):
        raise AssertionError('breadcrumb-lab: Escape did not restore focus')
    page.keyboard.press('Enter')
    if not page.locator('.crumb-menu').is_visible():
        raise AssertionError('breadcrumb-lab: Enter did not reopen the menu')
    page.locator('h1').click()
    if page.locator('.crumb-menu').is_visible():
        raise AssertionError('breadcrumb-lab: outside click did not dismiss the menu')


def scan(browser, entries, first_group=False):
    results = {name: {} for name in entries}
    for width in (390, 1280):
        for theme in ('light', 'dark'):
            mode = f'{width}-{theme}'
            context = browser.new_context(viewport={'width': width, 'height': 850}, color_scheme=theme,
                                          reduced_motion='reduce', service_workers='block')
            context.route('**/*', lambda route: route.abort())
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            for i, (name, html) in enumerate(entries.items()):
                if i and i % 100 == 0:
                    print(mode, i, flush=True)
                page.goto('about:blank')
                page.set_content(html, wait_until='domcontentloaded')
                if first_group and name == 'breadcrumb-lab' and width == 390:
                    check_breadcrumb(page)
                    page.set_viewport_size({'width': width, 'height': 850})
                rows = page.evaluate(PROBE, dict(name=name, dark=theme == 'dark'))
                if errors:
                    raise RuntimeError(f'{mode} {name}: {errors}')
                results[name][mode] = rows
            context.close()
            print('measured', mode, flush=True)
    return results


def summarize(results):
    for family in FAMILIES:
        gaps = Counter()
        total = affected = 0
        for states in results.values():
            rows = [r for group in states.values() for r in group if r['family'] == family]
            total += bool(rows)
            missing = {key for r in rows for key in r['miss']}
            affected += bool(missing)
            gaps.update(missing)
        print(f'{family}: {affected}/{total}', dict(sorted(gaps.items())), flush=True)


def check_group(results, group='first'):
    errors = []
    counts = GROUPS[group]
    for name, count in counts.items():
        for mode, rows in results[name].items():
            links = [r for r in rows if r['family'] == 'links']
            expected = count
            if name == 'animated-breadcrumb':
                folded = any(r['target'] == 'button.cfold' for r in links)
                expected += folded
                if mode.startswith('390-') and not folded:
                    errors.append(f'{name} {mode}: missing folded menu')
            if len(links) != expected:
                errors.append(f'{name} {mode}: {len(links)} targets, expected {expected}')
            if name in CURRENT and not any('[aria-current=' in r['target'] and
                                           '[aria-current=false]' not in r['target'] for r in links):
                errors.append(f'{name} {mode}: missing current item')
            for row in links:
                if row['miss']:
                    errors.append(f"{name} {mode} {row['target']}: {', '.join(row['miss'])}")
    if errors:
        raise SystemExit('\n'.join(errors))
    print(group, 'group passed', len(counts))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Use an existing Playwright Firefox executable')
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos')
    parser.add_argument('--json', type=Path)
    selection = parser.add_mutually_exclusive_group()
    for group in GROUPS:
        selection.add_argument(f'--{group}-group', dest='group', action='store_const', const=group,
                               help=f'Only check the {group} group of links')
    args = parser.parse_args()
    entries = {}
    for section in ('components', 'curated'):
        for path in sorted((args.demos / section).glob('*/index.html')):
            source = path.read_text(encoding='utf8')
            if EXCLUDED.search(source):
                continue
            name = path.parent.name
            if name in entries:
                raise ValueError(f'Duplicate Demo directory: {name}')
            entries[name] = source
    if not entries:
        parser.error(f'No eligible demos in {args.demos}')
    if args.group:
        entries = {name: entries[name] for name in GROUPS[args.group]}
    print('entries', len(entries), flush=True)
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        results = scan(browser, entries, first_group=args.group == 'first')
        browser.close()
    if args.json:
        args.json.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf8')
    summarize(results)
    if args.group:
        check_group(results, args.group)


if __name__ == '__main__':
    main()
