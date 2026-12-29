#!/usr/bin/env python3
"""Scan the same standalone Demos as audit-demo-links.py. Candidate counts are per entry."""
import argparse
import json
import re
from collections import Counter
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = re.compile(r"""<meta\b[^>]*http-equiv=["']refresh["']|<script\b[^>]*\bsrc\s*=|<link\b[^>]*rel=["']stylesheet["']""", re.I)
FAMILIES = ('media', 'headings', 'touch', 'motion', 'scroll', 'labels', 'signals')
# Expected footer link counts per entry. Additional source links are tracked separately.
FIRST_GROUP = {
    'accordion-lab': 1, 'alert-dialog-lab': 1, 'anchor-nav-lab': 2, 'angle-slider-lab': 2,
    'animated-beam-lab': 1, 'appliance-repair-lab': 1, 'audio-waveform-lab': 1, 'avatar-group-lab': 1,
    'ballpit-lab': 1, 'breakout-lab': 1, 'calligraphy-lab': 2, 'car-maintenance-lab': 1,
    'card-swap-lab': 1, 'carousel-lab': 1, 'character-mix-lab': 1, 'chess-lab': 1,
    'circular-text-lab': 1, 'click-spark-lab': 1, 'clipboard-lab': 2, 'coding-lab': 1,
    'collab-cursor-lab': 1, 'color-picker-lab': 2, 'combobox-lab': 1, 'confetti-lab': 1,
    'connect-four-lab': 1, 'counseling-lab': 1, 'count-badge-lab': 3, 'count-up-lab': 2,
    'curved-loop-lab': 1, 'dance-course-lab': 1,
}
SECOND_GROUP = {
    'date-input-lab': 2, 'day-night-lab': 1, 'decay-card-lab': 1, 'diff-viewer-lab': 1,
    'dock-magnify-lab': 1, 'electric-border-lab': 1, 'equal-height-lab': 1, 'evervault-card-lab': 1,
    'eyewear-lab': 1, 'faceted-filter-lab': 2, 'falling-blocks-lab': 1, 'feed-lab': 1,
    'fitness-live-lab': 1, 'flickering-grid-lab': 1, 'flight-checkin-lab': 1, 'floating-panel-lab': 1,
    'florist-lab': 1, 'flow-graph-lab': 1, 'flowing-menu-lab': 1, 'fuzzy-text-lab': 1,
    'gantt-lab': 1, 'glitch-text-lab': 1, 'go-game-lab': 1, 'gomoku-lab': 1,
    'gooey-nav-lab': 1, 'guitar-practice-lab': 1, 'hex-minesweeper-lab': 1, 'housekeeping-lab': 1,
    'hover-card-lab': 2, 'hover-preview-list-lab': 1,
}
THIRD_GROUP = {
    'hyperspeed-lab': 1, 'icon-cloud-lab': 1, 'image-crop-lab': 1, 'image-trail-lab': 1,
    'import-mapping-lab': 1, 'infinite-menu-lab': 1, 'interactive-grid-lab': 1, 'isometric-icon-lab': 1,
    'lamp-glow-lab': 1, 'lanyard-lab': 1, 'legal-consult-lab': 1, 'lens-lab': 1,
    'link-match-lab': 1, 'logo-loop-lab': 1, 'logo-wall-lab': 1, 'magic-bento-lab': 1,
    'magnet-button-lab': 1, 'magnet-lines-lab': 1, 'magnetic-hover-lab': 2, 'map-cluster-lab': 1,
    'marquee-lab': 2, 'masonry-lab': 2, 'memory-match-lab': 1, 'mental-math-lab': 1,
    'mention-completion-lab': 1, 'menu-button-lab': 2, 'merge-conflict-lab': 2, 'meta-balls-lab': 1,
    'meter-lab': 1, 'minesweeper-lab': 1,
}
FOURTH_GROUP = {
    'month-calendar-lab': 3, 'moving-service-lab': 1, 'multi-cursor-lab': 1, 'music-practice-lab': 1,
    'neon-gradient-card-lab': 1, 'nonogram-lab': 1, 'nonogram-race-lab': 1, 'notification-center-lab': 2,
    'number-input-lab': 1, 'number-merge-lab': 1, 'one-stroke-lab': 1, 'online-course-lab': 1,
    'online-meeting-lab': 1, 'order-timeline-lab': 1, 'otp-input-lab': 1, 'packet-journey-lab': 1,
    'paddle-ball-lab': 1, 'painting-lab': 1, 'palette-context-lab': 1, 'parallax-lab': 2,
    'particle-burst-lab': 2, 'password-input-lab': 2, 'permission-matrix-lab': 1, 'personal-training-lab': 1,
    'pet-adoption-lab': 1, 'pet-boarding-lab': 1, 'pet-grooming-lab': 1, 'pet-medical-lab': 1,
    'photography-lab': 1, 'piano-practice-lab': 1,
}
FIFTH_GROUP = {
    'pinned-horizontal-scroll-lab': 1, 'pivot-table-lab': 1, 'pixel-trail-lab': 1, 'podcast-queue-lab': 1,
    'popover-lab': 1, 'pose-reference-lab': 1, 'prescription-refill-lab': 1, 'presence-lab': 2,
    'press-charge-lab': 2, 'price-range-lab': 1, 'prize-wheel-lab': 1, 'progress-bar-lab': 2,
    'radio-group-lab': 2, 'rainbow-button-lab': 1, 'renovation-lab': 1, 'rental-viewing-lab': 1,
    'retro-grid-lab': 1, 'rhythm-tap-lab': 1, 'ribbons-lab': 1, 'ripple-lab': 2,
    'scramble-text-lab': 1, 'screenshot-beautify-lab': 1, 'scroll-area-lab': 2, 'scroll-reveal-lab': 1,
    'scroll-snap-lab': 1, 'scroll-velocity-lab': 1, 'search-suggest-lab': 1, 'seat-map-lab': 1,
    'secondhand-inspection-lab': 1, 'segmented-control-lab': 2,
}
SIXTH_GROUP = {
    'select-lab': 1, 'shimmer-button-lab': 2, 'signature-pad-lab': 2, 'skeleton-load-lab': 2,
    'sliding-puzzle-lab': 1, 'smart-home-lab': 1, 'snake-lab': 1, 'sokoban-lab': 1,
    'sparkles-lab': 1, 'splash-cursor-lab': 1, 'split-pane-lab': 1, 'split-text-lab': 1,
    'spotlight-lab': 2, 'spreadsheet-formula-lab': 1, 'spring-bounce-lab': 1, 'star-border-lab': 1,
    'stepper-lab': 1, 'sticky-card-stack-lab': 1, 'sticky-footer-lab': 1, 'sticky-sidebar-lab': 1,
    'sudoku-lab': 1, 'sudoku-race-lab': 1, 'switch-group-lab': 1, 'tabs-lab': 1,
    'tag-input-lab': 2, 'telehealth-lab': 1, 'text-pressure-lab': 1, 'threads-lab': 1,
    'tilt-lab': 2, 'time-input-lab': 2,
}
SEVENTH_GROUP = {
    'chart-brush-lab': 2, 'flip-grid-lab': 2, 'glass-panel': 8, 'inertia-throw-lab': 2,
    'mega-footer-section': 18, 'spring-cursor-lab': 2, 'sticky-scrollytelling-lab': 1, 'timer-lab': 1,
    'toast-lab': 1, 'tooltip-lab': 1, 'tracing-beam-lab': 1, 'translation-lab': 1,
    'true-focus-lab': 1, 'tutoring-lab': 1, 'tweet-card-lab': 1, 'two-way-stroke-lab': 1,
    'typewriter-lab': 2, 'typing-lab': 1, 'undo-history-lab': 1, 'video-dialog-lab': 1,
    'vocabulary-lab': 1, 'vortex-lab': 1, 'wedding-planning-lab': 1, 'week-schedule-lab': 2,
    'whack-mole-lab': 1, 'whiteboard-freehand-lab': 1, 'wobble-card-lab': 1, 'word-reveal-lab': 1,
    'word-rotate-lab': 1, 'yoga-course-lab': 1,
}
# Five entries also have source links outside the footer.
SOURCE_LINKS = {
    'chart-brush-lab': 1, 'flip-grid-lab': 1, 'inertia-throw-lab': 1, 'spring-cursor-lab': 2,
    'sticky-scrollytelling-lab': 1,
}
GROUP_WIDTHS = (320, 390, 768, 1280)
FOOTER = ':is(footer,.footer,.foot) a[href]'
# The breadcrumb collapses progressively. The pricing navigation is hidden below 821px.
EIGHTH_GROUP = {
    'animated-breadcrumb': {'a.clink[href]': {320: 1, 390: 2, 768: 6, 1280: 6}},
    'animated-hero-section': {'.hnav nav a[href]': 4},
    'changelog-page': {'nav.rail a[href]': 5},
    'dashboard-overview-page': {'nav a[href]': 5},
    'elastic-range-slider': {'.thumb[role=slider]': 1},
    'pricing-page-section': {'.topnav nav a[href]': {320: 0, 390: 0, 768: 0, 1280: 4}},
    'range-slider-wave': {'.thumb[role=slider]': 1},
    'wheel-picker': {'.opt[role=option]': 9},
    'activity-rings-lab': {FOOTER: 1, 'summary': 1},
    'breadcrumb-lab': {FOOTER: 1, 'a.crumb-link[href]': 2},
    'cascade-tree-lab': {FOOTER: 1, '.row[role=treeitem]': 10},
    'checkbox-group-lab': {FOOTER: 1, '.chk[role=checkbox]': 15},
    'compare-slider-lab': {'#compareHandle[role=slider]': 1},
    'coupon-promo-lab': {FOOTER: 1, '.item .check-target': 8, '.promo .check-target': 8},
    'drop-upload-lab': {FOOTER: 2, '.source a[href]': 1, 'summary': 1},
    'email-thread-lab': {FOOTER: 1, '.thread-check': 7},
    'frozen-panes-lab': {FOOTER: 1, 'summary': 1},
    'inline-edit-lab': {FOOTER: 2, '.source a[href]': 1, 'summary': 1},
    'kanban-drag-lab': {FOOTER: 2, 'summary': 1},
    'link-preview-lab': {FOOTER: 1, 'a.pv-link[href]': 4},
    'listbox-lab': {FOOTER: 1, '.opt[role=option]': 13},
    'multi-step-form-lab': {FOOTER: 2, 'summary': 1},
    'navigation-menu-lab': {FOOTER: 1, 'a.nav-plain[href]': 1},
    'rare-interactions': {FOOTER: 2, '.sample-foot a[href]': 8},
    'rating-lab': {FOOTER: 1, '.half[role=radio]': 10},
    'slider-lab': {FOOTER: 1, '.thumb[role=slider]': 3, 'summary': 1},
    'treegrid-lab': {FOOTER: 1, 'summary': 1},
    'video-timeline-lab': {FOOTER: 1, '#ruler[role=slider]': 1},
    'xiangqi-lab': {FOOTER: 1, '.moves li[tabindex][data-move]': 1},
}


def footer_targets(counts):
    return {name: {FOOTER: count} for name, count in counts.items()}


GROUPS = {
    'first': footer_targets(FIRST_GROUP), 'second': footer_targets(SECOND_GROUP),
    'third': footer_targets(THIRD_GROUP), 'fourth': footer_targets(FOURTH_GROUP),
    'fifth': footer_targets(FIFTH_GROUP), 'sixth': footer_targets(SIXTH_GROUP),
    'seventh': footer_targets(SEVENTH_GROUP), 'eighth': EIGHTH_GROUP,
}
for name, count in SOURCE_LINKS.items():
    GROUPS['seventh'][name][':is(.source,.stage-foot) a[href]'] = count

PROBE = r"""({name, dark}) => {
  const theme = dark ? 'dark' : 'light';
  if (['glass-panel','studio-project-workbench'].includes(name)) document.body.dataset.theme = theme;
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'liquid-orb') document.body.dataset.theme = dark ? 'graphite' : 'paper';
  const css = el => getComputedStyle(el);
  const visible = el => el.getClientRects().length && css(el).visibility === 'visible' &&
    !el.closest('[inert]') && el.getBoundingClientRect().width && el.getBoundingClientRect().height;
  const all = selector => [...document.querySelectorAll(selector)].filter(visible);
  const nameOf = el => el.getAttribute('aria-label')?.trim() ||
    el.getAttribute('aria-labelledby')?.split(/\s+/).some(id => document.getElementById(id)?.textContent.trim());
  const results = [];
  function record(family, el, miss, extra = {}) {
    const target = el.localName + (el.id ? '#'+el.id : '') + [...el.classList].map(c=>'.'+c).join('');
    results.push({family, target, miss: miss.filter(Boolean), ...extra});
  }

  for (const el of all('img,video,audio,canvas,svg[role=img],image')) {
    if (el.closest('[aria-hidden=true],[role=presentation],[role=none]')) continue;
    const alt = nameOf(el) || (el.localName === 'img' ? el.hasAttribute('alt') :
      el.querySelector('title')?.textContent.trim() || el.textContent.trim());
    const sized = el.localName === 'audio' || el.localName === 'canvas' ||
      (el.hasAttribute('width') && el.hasAttribute('height')) ||
      css(el).aspectRatio !== 'auto' || el.hasAttribute('viewBox') ||
      (el.style.width && el.style.height);
    record('media', el, [!alt && 'alternative', !sized && 'size']);
  }
  let last = 0;
  for (const el of all('h1,h2,h3,h4,h5,h6,[role=heading]')) {
    if (el.closest('[aria-hidden=true],[role=presentation],[role=none]')) continue;
    const level = Number(el.getAttribute('aria-level') || el.localName.slice(1));
    record('headings', el, [last && level>last+1 && 'jump']);
    last = level;
  }

  const disabled = el => el.matches(':disabled,[aria-disabled=true]') || el.closest('[inert]');
  const interactive = 'a[href],summary,input:not([type=hidden]),textarea,select,[contenteditable=true],' +
    '[role=link],[role=checkbox],[role=switch],[role=radio],[role=tab],[role=option],[role=treeitem],' +
    '[role=slider],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=spinbutton],[onclick],li[tabindex],[tabindex][data-action],[tabindex][data-move]';
  for (const el of all(interactive)) {
    if (el.matches('input,select,textarea') && !el.matches('input:is([type=button],[type=submit],[type=reset],[type=image])')) {
      const labelled = nameOf(el) || [...el.labels || []].some(l => l.textContent.trim() || nameOf(l));
      record('labels', el, [!labelled && 'name']);
    }
    if (disabled(el) || el.closest('button,[role=button]') || el.matches('[aria-hidden=true],option') ||
        el.matches('input:is([type=button],[type=submit],[type=reset],[type=image])') ||
        el.parentElement?.closest('select,datalist')) continue;
    const surfaces = [el,...el.labels || []].filter(n => visible(n) && css(n).pointerEvents !== 'none');
    if (!surfaces.length) continue;
    // A wrapped inline link has separate clickable fragments, not one large enclosing rectangle.
    const rects = surfaces.flatMap(n => [...n.getClientRects()]).filter(r=>r.width && r.height);
    if (!rects.length) continue;
    const best = rects.sort((a,b)=>Math.min(b.width,b.height)-Math.min(a.width,a.height))[0];
    const footer = el.matches('a[href]') && !!el.closest('footer,.footer,.foot');
    record('touch', el, [best.width<44 && 'width', best.height<44 && 'height'],
      {width:best.width, height:best.height, footer});
  }

  for (const el of document.querySelectorAll('body *')) {
    if (el.matches('input,textarea,select,option,iframe,svg,svg *')) continue;
    const c = css(el);
    const scroll = (v, extent) => /^(auto|scroll)$/.test(v) && extent>1;
    if (!/auto|scroll/.test(c.overflow) || !visible(el)) continue;
    if (!scroll(c.overflowY, el.scrollHeight-el.clientHeight) &&
        !scroll(c.overflowX, el.scrollWidth-el.clientWidth)) continue;
    const focus = n => n.tabIndex>=0 && !disabled(n) && visible(n);
    const key = focus(el) || [...el.querySelectorAll('button,a[href],input,textarea,select,summary,[tabindex],[contenteditable=true]')].some(focus);
    record('scroll', el, [!key && 'tabstop']);
  }

  const styles = [...document.querySelectorAll('style')].map(n=>n.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const scripts = [...document.scripts].map(n=>n.textContent).join('\n');
  const js = /\b(?:requestAnimationFrame|\.animate)\s*\(/.test(scripts);
  const animated = /@(?:-webkit-)?keyframes\b/.test(styles);
  if (js || animated) {
    const playback = document.getAnimations().some(a=>a.playState==='running' && a.effect?.getComputedTiming().activeDuration>100 &&
      (a instanceof CSSAnimation || !(a instanceof CSSTransition)));
    record('motion', document.body, [js && !/prefers-reduced-motion/i.test(scripts) && 'script',
      animated && !/prefers-reduced-motion/i.test(styles+scripts) && 'css', playback && 'playing']);
  }

  // Heuristic for a selected surface whose computed style changes only in paint.
  // Preserve parent classes, glyphs and indicators. A script-only change is not inferred.
  const stop = document.createElement('style');
  stop.textContent='*,*::before,*::after{transition:none!important;animation:none!important}';
  document.head.append(stop);
  const markers = ['aria-checked','aria-selected','aria-pressed','aria-current'];
  for (const el of all(markers.map(k=>'['+k+']').join(','))) {
    if (disabled(el) || el.matches('input,option')) continue;
    const key = markers.find(k=>el.hasAttribute(k) && !['false',''].includes(el.getAttribute(k)));
    if (!key) continue;
    const val = el.getAttribute(key);
    const nodes = [el,...el.children];
    const sample = () => nodes.flatMap(n=>[null,'::after','::before'].map(p=>{
      const c=getComputedStyle(n,p);
      return [c.color,c.backgroundColor,c.borderColor,c.fill,c.stroke,
        [c.content,c.display,c.visibility,c.opacity,c.fontWeight,c.fontStyle,c.textDecorationLine,
         c.borderWidth,c.borderStyle,c.outlineWidth,c.outlineStyle,c.transform,c.boxShadow,c.backgroundImage,
         c.left,c.top,c.width,c.height].join('/')];
    }));
    const on=sample();
    el.setAttribute(key,'false');
    const off=sample();
    el.setAttribute(key,val);
    const paint=on.some((v,i)=>v.slice(0,-1).join('/')!==off[i].slice(0,-1).join('/'));
    const shape=on.some((v,i)=>v.at(-1)!==off[i].at(-1));
    record('signals',el,[paint && !shape && 'paint-only']);
  }
  return results;
}"""


# The group check uses hit testing after scrolling. A large bounding box alone
# cannot establish that the full touch target receives input.
CHECK_TARGETS = r"""counts => {
  const errors = [];
  const checked = new Set();
  for (const [selector, expected] of Object.entries(counts)) {
    const targets = [...document.querySelectorAll(selector)].filter(el =>
      el.getClientRects().length && getComputedStyle(el).visibility === 'visible' &&
      !el.matches(':disabled,[aria-disabled=true]') && !el.closest('[inert]'));
    if (targets.length!==expected) errors.push(selector+' expected '+expected+', found '+targets.length);
    for (const [index, target] of targets.entries()) {
      const id = selector+'['+index+']';
      if (checked.has(target)) errors.push(id+' counted twice');
      checked.add(target);
      if (target.matches('label') && !target.control?.matches('input[type=checkbox]:enabled')) {
        errors.push(id+' missing enabled checkbox');
      }
      target.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
      const rect = target.getBoundingClientRect();
      // Only the time ruler pans horizontally. Its scrollport must fit in the page.
      const scroller = target.matches('#ruler[role=slider]') && target.closest('.tl-scroll');
      const bounds = scroller ? scroller.getBoundingClientRect() : rect;
      if (rect.width<44 || rect.height<44 || target.getClientRects().length!==1 ||
          bounds.left<0 || bounds.right>innerWidth ||
          (!scroller && target.scrollWidth>target.clientWidth+1)) {
        errors.push(id+' clipped, fragmented or undersized');
      }
      const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
      for (const dx of [-20,0,20]) {
        for (const dy of [-20,0,20]) {
          if (!target.contains(document.elementFromPoint(x+dx,y+dy))) errors.push(id+' missed '+dx+','+dy);
        }
      }
    }
  }
  return errors;
}"""


def scan(browser, entries, modes, target_counts=None, *, interactions=False):
    if interactions:
        from demo_interactions import measure
    result = {name: {} for name in entries}
    for width, theme in modes:
        mode = f'{width}-{theme}'
        context = browser.new_context(viewport={'width': width, 'height': 850}, color_scheme=theme,
                                      has_touch=True, reduced_motion='reduce', service_workers='block')
        context.route('**/*', lambda route: route.abort())
        page = context.new_page()
        if interactions and mode == '390-light':
            page.add_init_script(path=ROOT / 'node_modules/axe-core/axe.min.js')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if not page.evaluate("matchMedia('(pointer: coarse)').matches"):
            raise RuntimeError('Touch emulation unavailable')
        for i, (name, html) in enumerate(entries.items()):
            if i and i % 100 == 0:
                print(mode, i, flush=True)
            page.goto('about:blank')
            page.set_content(html, wait_until='domcontentloaded')
            if interactions:
                result[name][mode] = measure(page, name, theme, width)
            else:
                result[name][mode] = page.evaluate(PROBE, dict(name=name, dark=theme == 'dark'))
            if target_counts is not None:
                counts = {selector: count[width] if isinstance(count, dict) else count
                          for selector, count in target_counts[name].items()}
                errors.extend(page.evaluate(CHECK_TARGETS, counts))
                for row in result[name][mode]:
                    if row['family'] == 'touch' and row['miss']:
                        errors.append(f"{row['target']} {row['width']} x {row['height']}")
            if errors:
                raise RuntimeError(f'{mode} {name}: {errors}')
        context.close()
        print('measured', mode, flush=True)
    return result


def summarize(results, families=FAMILIES, *, all_entries=False):
    for family in families:
        total = gaps = 0
        reasons = Counter()
        for states in results.values():
            rows = [r for group in states.values() for r in group if r['family'] == family]
            total += all_entries or bool(rows)
            missing = {reason for row in rows for reason in row['miss']}
            gaps += bool(missing)
            reasons.update(missing)
        print(f'{family}: {gaps}/{total}', dict(sorted(reasons.items())), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Use an existing Playwright Firefox executable')
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos')
    parser.add_argument('--json', type=Path)
    selection = parser.add_mutually_exclusive_group()
    selection.add_argument('--interactions', action='store_true',
                           help='Check focus, ARIA, text, overflow, empty/loading states and Tab traps')
    for group in GROUPS:
        selection.add_argument(f'--{group}-group', dest='group', action='store_const', const=group,
                               help=f'Check target counts and hit areas for the {group} group')
    args = parser.parse_args()
    entries = {}
    for section in ('components', 'curated'):
        for path in sorted((args.demos / section).glob('*/index.html')):
            html = path.read_text(encoding='utf8')
            if EXCLUDED.search(html):
                continue
            name = path.parent.name
            if name in entries:
                raise ValueError(f'Duplicate Demo directory: {name}')
            entries[name] = html
    if not entries:
        parser.error(f'No eligible demos in {args.demos}')
    target_counts = GROUPS.get(args.group)
    if target_counts is not None:
        entries = {name: entries[name] for name in target_counts}
    print('entries', len(entries), flush=True)
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        widths = GROUP_WIDTHS if target_counts is not None else (390, 1280)
        if args.interactions:
            widths = (390, 320, 1280)
        modes = [(width, theme) for width in widths for theme in ('light', 'dark')]
        results = scan(browser, entries, modes, target_counts, interactions=args.interactions)
        browser.close()
    if args.json:
        args.json.write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding='utf8')
    if args.interactions:
        from demo_interactions import FAMILIES as interaction_families
        summarize(results, interaction_families, all_entries=True)
    else:
        summarize(results)


if __name__ == '__main__':
    main()
