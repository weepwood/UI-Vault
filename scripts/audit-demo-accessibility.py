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
# Only the source links in the footer were below 44 px on these pages.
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
GROUPS = {'first': FIRST_GROUP, 'second': SECOND_GROUP, 'third': THIRD_GROUP}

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
CHECK_FOOTER = r"""expected => {
  const links = [...document.querySelectorAll(':is(footer,.footer,.foot) a[href]')];
  const errors = [];
  if (links.length!==expected) errors.push('expected '+expected+' footer links, found '+links.length);
  for (const [index, link] of links.entries()) {
    link.scrollIntoView({block:'center',behavior:'instant'});
    const rect = link.getBoundingClientRect();
    if (rect.width<44 || rect.height<44 || link.getClientRects().length!==1 ||
        rect.left<0 || rect.right>innerWidth || link.scrollWidth>link.clientWidth+1) {
      errors.push('link '+index+' clipped, fragmented or undersized');
    }
    const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
    for (const dx of [-20,0,20]) {
      for (const dy of [-20,0,20]) {
        if (!link.contains(document.elementFromPoint(x+dx,y+dy))) errors.push('link '+index+' missed '+dx+','+dy);
      }
    }
  }
  return errors;
}"""


def scan(browser, entries, modes, footer_counts=None):
    result = {name: {} for name in entries}
    for width, theme in modes:
        mode = f'{width}-{theme}'
        context = browser.new_context(viewport={'width': width, 'height': 850}, color_scheme=theme,
                                      has_touch=True, reduced_motion='reduce', service_workers='block')
        context.route('**/*', lambda route: route.abort())
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if not page.evaluate("matchMedia('(pointer: coarse)').matches"):
            raise RuntimeError('Touch emulation unavailable')
        for i, (name, html) in enumerate(entries.items()):
            if i and i % 100 == 0:
                print(mode, i, flush=True)
            page.goto('about:blank')
            page.set_content(html, wait_until='domcontentloaded')
            result[name][mode] = page.evaluate(PROBE, dict(name=name, dark=theme == 'dark'))
            if footer_counts is not None:
                errors.extend(page.evaluate(CHECK_FOOTER, footer_counts[name]))
                for row in result[name][mode]:
                    if row['family'] == 'touch' and row['miss']:
                        errors.append(f"{row['target']} {row['width']} x {row['height']}")
            if errors:
                raise RuntimeError(f'{mode} {name}: {errors}')
        context.close()
        print('measured', mode, flush=True)
    return result


def summarize(results):
    for family in FAMILIES:
        total = gaps = 0
        reasons = Counter()
        for states in results.values():
            rows = [r for group in states.values() for r in group if r['family'] == family]
            total += bool(rows)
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
    for group in GROUPS:
        selection.add_argument(f'--{group}-group', dest='group', action='store_const', const=group,
                               help=f'Check footer counts and hit areas for the {group} group')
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
    footer_counts = GROUPS.get(args.group)
    if footer_counts is not None:
        entries = {name: entries[name] for name in footer_counts}
    print('entries', len(entries), flush=True)
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        widths = (320, 390, 768, 1280) if footer_counts is not None else (390, 1280)
        modes = [(width, theme) for width in widths for theme in ('light', 'dark')]
        results = scan(browser, entries, modes, footer_counts)
        browser.close()
    if args.json:
        args.json.write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding='utf8')
    summarize(results)


if __name__ == '__main__':
    main()
