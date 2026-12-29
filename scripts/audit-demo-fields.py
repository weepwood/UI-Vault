"""Measure standalone Demo form controls without running their scripts or taking screenshots.

Use --first-group through --eighth-group to check a batch. A full scan reports
remaining gaps without treating the rest of the library as a release gate.
"""
import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = re.compile(r"""<meta\b[^>]*http-equiv=["']refresh["']|<script\b[^>]*\bsrc\s*=|<link\b[^>]*rel=["']stylesheet["']""", re.I)
# Only exercise error/success on reviewed fields with an explicit validation path.
VALIDATED = {
    'date-input-lab': 'input[type=text]', 'time-input-lab': 'input[type=text]',
    'eyewear-lab': '.stepper input', 'florist-lab': '#cardMessage',
    'gr8r-task-workbench': '#task-title', 'inline-edit-lab': '.editor input,.editor select',
    'modal-dialog-lab': '#nameInput', 'multi-step-form-lab': '#f-name,#f-phone,#f-email,#f-notes',
    'otp-input-lab': '.cell', 'password-input-lab': '#pw-input',
    'pet-adoption-lab': '#applyBody input,#applyBody select[aria-label],#applyBody select:has(option[value=apartment])', 'price-range-lab': '.inputs input',
    'secondhand-inspection-lab': '#offerInput', 'stepper-lab': '#qty',
    'timer-lab': '.duration input', 'virtual-scroll-lab': '#jumpInput',
    'vocabulary-lab': '#spell-input', 'advanced-setting-disclosure': '#scale',
    'canvas-alignment-workbench': '#x,#y', 'contrast-proof': '#ink,#paper',
    'form-controls': '#date,#time,#minutes', 'form-error-summary': '#name,#contact',
    'mega-footer-section': '#email', 'otp-input': '.otp input',
    'pricing-page-section': '.quote input',
    'timeline-range-selector': '#from,#to', 'field-lab': '.field-input',
    'color-picker-pro': 'input#hex[type=text]',
}
FIRST_GROUP = tuple(name for name in VALIDATED if name not in {'field-lab', 'color-picker-pro'})
# Multiple controls may share a selector. Losing one must not turn into a pass.
VALIDATED_COUNTS = {
    'pricing-page-section': 2,
    'date-input-lab': 3, 'time-input-lab': 3, 'eyewear-lab': 7, 'inline-edit-lab': 4,
    'multi-step-form-lab': 4, 'otp-input-lab': 2, 'pet-adoption-lab': 6, 'price-range-lab': 2,
    'timer-lab': 3, 'canvas-alignment-workbench': 2, 'contrast-proof': 2, 'form-controls': 3,
    'form-error-summary': 2, 'otp-input': 6, 'timeline-range-selector': 2, 'field-lab': 3,
}

# Batch 42 covers every remaining focus or placeholder gap at f0d8052.
# Counts include the reviewed dynamic samples, even on pages with no validation.
SECOND_GROUP = {
    'combobox-search': 1, 'expandable-search': 1, 'liquid-orb': 29, 'morphing-modal': 1,
    'multi-select-tags': 1, 'cascade-tree-lab': 3, 'coding-lab': 6, 'combobox-lab': 7,
    'connect-four-lab': 1, 'desktop-shell-lab': 6, 'faceted-filter-lab': 7, 'fitness-live-lab': 1,
    'hover-preview-list-lab': 3, 'map-cluster-lab': 5, 'masonry-lab': 1, 'message-motion-lab': 5,
    'multi-cursor-lab': 3, 'pinned-horizontal-scroll-lab': 3, 'pivot-table-lab': 5,
    'popover-lab': 5, 'rare-interactions': 5, 'rhythm-tap-lab': 1, 'screenshot-beautify-lab': 6,
    'search-suggest-lab': 6, 'seat-map-lab': 4, 'select-lab': 3, 'studio-project-workbench': 10,
    'tag-input-lab': 3, 'undo-history-lab': 3, 'whack-mole-lab': 1,
}

# Native selects and their companion controls, including dynamic samples.
THIRD_GROUP = {
    'editorial-composition-study': 4, 'audio-waveform-lab': 6, 'calligraphy-lab': 3,
    'chart-brush-lab': 6, 'collab-cursor-lab': 6, 'counseling-lab': 3,
    'dance-course-lab': 3, 'flip-grid-lab': 4, 'guitar-practice-lab': 3,
    'import-mapping-lab': 4, 'kanban-drag-lab': 6, 'legal-consult-lab': 2,
    'mention-completion-lab': 4, 'music-practice-lab': 3, 'noise-overlay-lab': 3,
    'notification-center-lab': 5, 'packet-journey-lab': 3, 'painting-lab': 3,
    'personal-training-lab': 1, 'pet-boarding-lab': 2, 'pet-grooming-lab': 3,
    'photography-lab': 2, 'piano-practice-lab': 4, 'podcast-queue-lab': 3,
    'pose-reference-lab': 3, 'prescription-refill-lab': 4, 'rental-viewing-lab': 4,
    'tutoring-lab': 3, 'week-schedule-lab': 5, 'yoga-course-lab': 3,
}

# Numeric inputs, text effects, editors and form controls with four gaps at bd0592a.
FOURTH_GROUP = {
    'circular-text-lab': 5, 'clipboard-lab': 3, 'color-picker-lab': 5,
    'count-up-lab': 3, 'curved-loop-lab': 4, 'equal-height-lab': 1,
    'falling-blocks-lab': 1, 'flow-graph-lab': 4, 'fuzzy-text-lab': 5,
    'glitch-text-lab': 4, 'hex-minesweeper-lab': 1, 'isometric-icon-lab': 3,
    'link-match-lab': 1, 'memory-match-lab': 1, 'mental-math-lab': 3,
    'merge-conflict-lab': 5, 'minesweeper-lab': 1, 'month-calendar-lab': 5,
    'number-merge-lab': 1, 'online-meeting-lab': 4, 'paddle-ball-lab': 1,
    'palette-context-lab': 1, 'sliding-puzzle-lab': 1, 'snake-lab': 1,
    'split-text-lab': 5, 'spreadsheet-formula-lab': 2, 'telehealth-lab': 6,
    'text-pressure-lab': 4, 'whiteboard-freehand-lab': 5, 'word-rotate-lab': 2,
}

# Remaining field gaps at 048589b plus eight motion demos with native sliders.
FIFTH_GROUP = {
    'adjustable-property-inspector': 6, 'animated-color-selector': 1, 'applied-filter-chips': 2,
    'data-table-sortable': 1, 'draft-save-conflict': 1, 'editor-selection-motion': 1,
    'hierarchy-resource-tree': 2, 'linked-activity-timeline': 3, 'luminous-flow-field': 6,
    'shared-element-motion': 1, 'spring-detent-slider': 1, 'theme-studio-page': 6,
    'transfer-picker': 6, 'zone-planner': 4, 'character-mix-lab': 1,
    'command-palette': 1, 'number-input-lab': 1, 'pagination-lab': 1,
    'translation-lab': 1, 'tweet-card-lab': 3, 'typing-lab': 1,
    'wizard-lab': 4, 'animated-beam-lab': 4, 'cursor-glow-lab': 3,
    'evervault-card-lab': 3, 'flickering-grid-lab': 5, 'magnet-button-lab': 4,
    'spotlight-lab': 2, 'true-focus-lab': 3, 'wobble-card-lab': 4,
}

# Remaining checkboxes, radios and file pickers at 3c8c42c, plus related sliders.
# field-lab still validates its three text inputs alongside the nine settings.
SIXTH_GROUP = {
    'anchored-overlays': 3, 'file-selection-queue': 1, 'job-recovery-panel': 2, 'magnetic-view-switcher': 3,
    'visual-comparison-slider': 1, 'activity-rings-lab': 3, 'car-maintenance-lab': 2,
    'count-badge-lab': 5, 'coupon-promo-lab': 4, 'diff-viewer-lab': 4,
    'drop-upload-lab': 4, 'email-thread-lab': 1, 'field-lab': 12,
    'flight-checkin-lab': 4, 'gantt-lab': 4, 'housekeeping-lab': 1,
    'image-crop-lab': 2, 'inertia-throw-lab': 5, 'moving-service-lab': 1,
    'online-course-lab': 3, 'order-timeline-lab': 2, 'permission-matrix-lab': 7,
    'renovation-lab': 1, 'rich-text-toolbar-lab': 3, 'scroll-snap-lab': 3,
    'shimmer-button-lab': 3, 'smart-home-lab': 6, 'spring-cursor-lab': 6,
    'sticky-scrollytelling-lab': 3, 'video-timeline-lab': 3, 'wedding-planning-lab': 3,
}

# All remaining component sliders at 7a8a057 and the first 17 curated slider demos.
SEVENTH_GROUP = {
    'animated-breadcrumb': 1, 'circular-text': 1, 'color-picker-pro': 3,
    'directional-material-swatch': 6, 'dither-background': 2, 'glass-panel': 3,
    'heatwave-background': 2, 'meteors-background': 1, 'refractive-glass-panel': 5,
    'scroll-velocity-marquee': 2, 'text-generate-effect': 1,
    'anchor-nav-lab': 2, 'avatar-group-lab': 1, 'carousel-lab': 2, 'confetti-lab': 5,
    'day-night-lab': 1, 'electric-border-lab': 5, 'flip-counter-lab': 1, 'frozen-panes-lab': 2,
    'icon-cloud-lab': 4, 'interactive-grid-lab': 4, 'lamp-glow-lab': 6, 'lens-lab': 2,
    'link-preview-lab': 3, 'logo-loop-lab': 3, 'magnetic-hover-lab': 2, 'marquee-lab': 1,
    'neon-gradient-card-lab': 5,
}

# Final 27 slider demos at 9656e76. All 70 ranges are present in the static markup.
EIGHTH_GROUP = {
    'parallax-gallery-lab': 1, 'parallax-lab': 2, 'particle-burst-lab': 4, 'presence-lab': 1,
    'press-charge-lab': 3, 'prize-wheel-lab': 2, 'progress-bar-lab': 1, 'pulse-rings-lab': 4,
    'rainbow-button-lab': 2, 'retro-grid-lab': 5, 'ripple-lab': 3, 'scroll-area-lab': 2,
    'scroll-velocity-lab': 3, 'skeleton-load-lab': 2, 'sparkles-lab': 4, 'spring-bounce-lab': 2,
    'spring-drawer-lab': 1, 'star-border-lab': 4, 'sticky-card-stack-lab': 3, 'sticky-footer-lab': 1,
    'sticky-sidebar-lab': 2, 'tilt-lab': 2, 'tooltip-lab': 2, 'tracing-beam-lab': 3,
    'typewriter-lab': 5, 'video-dialog-lab': 1, 'vortex-lab': 5,
}
CONTROL_COUNTS = {**SECOND_GROUP, **THIRD_GROUP, **FOURTH_GROUP, **FIFTH_GROUP, **SIXTH_GROUP, **SEVENTH_GROUP, **EIGHTH_GROUP}
CONTROL_TYPES = {
    'pricing-page-section': {'#proSeats': 'number', '#teamSeats': 'number'},
    'color-picker-pro': {'#hue': 'range', '#alpha': 'range', '#hex': 'text'},
    'job-recovery-panel': {'#receipt-scope': 'select-one', '#simulate-denied': 'checkbox'},
}

PROBE = r"""({source, fixtures, validation, name, dark}) => {
  const parsed = new DOMParser().parseFromString(source, 'text/html');
  parsed.querySelectorAll('script,link,iframe,object,embed,base,meta[http-equiv]').forEach(e => e.remove());
  for (const el of parsed.querySelectorAll('*')) {
    for (const attr of el.getAttributeNames()) if (attr.startsWith('on')) el.removeAttribute(attr);
  }
  const root = document.documentElement;
  for (const key of root.getAttributeNames()) root.removeAttribute(key);
  for (const {name, value} of parsed.documentElement.attributes) root.setAttribute(name, value);
  root.innerHTML = parsed.documentElement.innerHTML;
  for (const [selector, html] of Object.entries(fixtures)) {
    const parent = document.querySelector(selector);
    if (!parent) throw new Error(name+' 缺夹具容器 '+selector);
    parent.insertAdjacentHTML('beforeend',html);
  }
  for (const themed of document.querySelectorAll('[data-theme=light],[data-theme=dark]')) {
    themed.dataset.theme = dark ? 'dark' : 'light';
  }
  // Match the Demo's own setOpen / applyTheme before measuring the visible field.
  if (name === 'expandable-search') document.querySelector('#searchForm').classList.add('open');
  if (name === 'morphing-modal') document.querySelector('#morph').classList.add('open');
  if (name === 'studio-project-workbench') document.body.dataset.theme = dark ? 'dark' : 'light';
  if (name === 'rare-interactions') root.dataset.theme = dark ? 'dark' : 'light';
  if (name === 'liquid-orb') document.body.dataset.theme = dark ? 'graphite' : 'paper';
  if (name === 'command-palette') root.classList.toggle('dark', dark);
  // 替换伪类，不改变选择器权重。禁用时只计作者提供的反馈，排除系统默认变灰。
  function prepare(rules) {
    for (const rule of rules) {
      if (rule.cssRules) prepare(rule.cssRules);
      if (!rule.selectorText) continue;
      rule.selectorText = rule.selectorText.replace(/:focus-within\b/g, '[data-probe-within]')
        .replace(/:focus(?:-visible)?\b/g, '[data-probe-focus]').replace(/:hover\b/g, '[data-probe-hover]')
        .replace(/:enabled\b/g, ':not([data-probe-disabled])')
        .replace(/:disabled\b|\[disabled\]/g, '[data-probe-disabled]');
    }
  }
  for (const sheet of document.styleSheets) prepare(sheet.cssRules);
  const stop = document.createElement('style');
  stop.textContent='* {animation:none!important;transition:none!important}';
  document.head.append(stop);
  const style = el => getComputedStyle(el);
  function rgb(value) {
    if (value.startsWith('oklch(')) {
      // Convert through the browser's color engine. Never assume an opaque white card.
      const probe = document.createElement('span');
      probe.style.color = 'color(from '+value+' srgb r g b)';
      if (!probe.style.color) return null;
      document.head.append(probe);
      value = style(probe).color;
      probe.remove();
    }
    if (!/^(?:rgba?\(|color\(srgb )/.test(value)) return null;
    const parts = value.match(/[-\d.]+(?:e[-+]?\d+)?/gi).map(Number);
    return value.startsWith('color(') ? parts.map((v,i)=>i<3 ? v*255 : v) : parts;
  }
  function over(fg,bg,opacity=1) {
    const a = (fg[3] ?? 1)*opacity;
    return bg.map((n,i) => n*(1-a)+fg[i]*a);
  }
  function luminance(channels) {
    return channels.reduce((acc,n,i) => {
      const c=n/255;
      return acc+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    },.05);
  }
  function contrast(el) {
    const ph = getComputedStyle(el,'::placeholder');
    const layers=[];
    for(let node=el;node;node=node.parentElement) {
      const s=style(node);
      if(s.backgroundImage!=='none'||s.opacity!=='1'||!rgb(s.backgroundColor)) return null;
      const c=rgb(s.backgroundColor);
      layers.unshift(c);
      if ((c[3]??1)===1) break;
    }
    if((layers[0][3]??1)!==1 || !rgb(ph.color)) return null;
    const bg=layers.reduce((c,layer)=>over(layer,c),[255,255,255]);
    const ratio=luminance(over(rgb(ph.color),bg,Number(ph.opacity)))/luminance(bg);
    return Math.max(ratio,1/ratio);
  }
  const result=[];
  for (const el of document.querySelectorAll('input,select,textarea')) {
    if (['hidden','button','submit','reset','image'].includes(el.type)) continue;
    const widget=['range','radio','checkbox','file','color'].includes(el.type);
    const target=el.id?'#'+el.id:el.localName+[...el.classList].map(c=>'.'+c).join('')+'['+el.type+']';
    const nodes=[el];
    for(let p=el.parentElement;p && p!==document.body;p=p.parentElement) nodes.push(p);
    // Measure dormant steps, dialogs, readonly fallbacks and settings at their own container.
    for(const p of nodes.slice().reverse()) {
      if (p.localName==='details'||p.localName==='dialog') p.open=true;
      if (p.hidden) p.hidden=false;
      if (style(p).display==='none') p.style.setProperty('display','block','important');
    }
    el.disabled=false;
    if (el.placeholder) el.value='';
    const base=style(el);
    // For a small native toggle, a wrapping label may provide the actual click target.
    const box=el.offsetHeight;
    const label=['radio','checkbox'].includes(el.type) && el.closest('label');
    const height=label && label.control===el ? Math.max(box,label.offsetHeight) : box;
    const size=parseFloat(base.fontSize);
    const placeholder=!!el.placeholder?.trim();
    const ratio=placeholder?contrast(el):null;
    const validated=!!validation && el.matches(validation) && !widget;
    const miss=[];
    const family=widget?'widget':'field';
    if (height<44) miss.push('height');
    if (!widget && size<16) miss.push('font');
    if (placeholder && ratio===null) miss.push('unknown');
    else if (placeholder && ratio<4.5) miss.push('placeholder');
    const surfaces=nodes.slice(0,3);
    const snapshot=()=>surfaces.map(node=>{
      const s=style(node);
      return [s.backgroundColor,s.backgroundImage,s.color,s.opacity,s.outline,s.boxShadow,
        s.borderTop,s.borderBottom,s.borderLeft,s.textDecoration,s.accentColor].join('/');
    }).join('|');
    const initial=snapshot();
    function check(key, group, attr, extra) {
      const previous=group.map(e=>e.getAttribute(attr));
      for(const e of group) e.setAttribute(attr,'true');
      if(extra) extra(true);
      if(snapshot()===initial) miss.push(key);
      if(extra) extra(false);
      group.forEach((e,i)=>previous[i]===null ? e.removeAttribute(attr) : e.setAttribute(attr,previous[i]));
    }
    check('hover',nodes,'data-probe-hover');
    check('focus',[el],'data-probe-focus',on=>nodes.forEach(p=>p.toggleAttribute('data-probe-within',on)));
    check('disabled',[el],'data-probe-disabled');
    if(validated) {
      const parent=el.parentElement;
      const classes={
        'field-lab':['is-error','is-success'], 'modal-dialog-lab':['has-error'],
        'otp-input-lab':['invalid','verified'], 'otp-input':['err','done'],
        'password-input-lab':['invalid']
      }[name];
      check('error',[el],'aria-invalid',on=>{if(classes)parent.classList.toggle(classes[0],on)});
      check('success',[el],'data-valid',on=>{if(classes?.[1])parent.classList.toggle(classes[1],on)});
    }
    result.push({target, family, kind:el.type, validated, box, height, size, placeholder, ratio, miss});
  }
  return result;
}"""


def audit(browser, entries, fixtures):
    results = {}
    for width, dark in [(390, False), (390, True), (1280, False), (1280, True)]:
        context = browser.new_context(viewport={'width': width, 'height': 850},
                                      color_scheme='dark' if dark else 'light',
                                      reduced_motion='reduce', service_workers='block')
        context.route('**/*', lambda route: route.abort())
        page = context.new_page()
        for name, source in entries.items():
            if name not in fixtures and not re.search(r'<(?:input|textarea|select)\b', source, re.I):
                results[name] = {}
                continue
            rows = page.evaluate(PROBE, dict(source=source, name=name, fixtures=fixtures.get(name, {}),
                                             validation=VALIDATED.get(name), dark=dark))
            results.setdefault(name, {})[f'{width}-{"dark" if dark else "light"}'] = rows
        context.close()
        print('measured', width, 'dark' if dark else 'light', flush=True)
    return results


def summarize(results):
    print('with controls', sum(any(states.values()) for states in results.values()))
    for family in ['field', 'widget', 'all']:
        rows = {name: [r for group in states.values() for r in group if family == 'all' or r['family'] == family]
                for name, states in results.items()}
        rows = {name: group for name, group in rows.items() if group}
        print(family, len(rows), 'validated', sum(any(r['validated'] for r in g) for g in rows.values()),
              'placeholder', sum(any(r['placeholder'] for r in g) for g in rows.values()))
        print('box below 44', sum(any(r['box'] < 44 for r in g) for g in rows.values()))
        for key in ('hover', 'focus', 'disabled', 'error', 'success', 'height', 'font', 'placeholder', 'unknown', 'any'):
            print(key, sum(any(r['miss'] if key == 'any' else key in r['miss'] for r in g) for g in rows.values()))


def check_group(results):
    problems = []
    for name, states in results.items():
        if not states:
            problems.append(f'{name}: no measurements')
        for viewport, group in states.items():
            expected_controls = CONTROL_COUNTS.get(name)
            if expected_controls is not None and len(group) != expected_controls:
                problems.append(f'{name} {viewport}: expected {expected_controls} controls, found {len(group)}')
            expected = VALIDATED_COUNTS.get(name, 1) if name in VALIDATED else 0
            found = sum(row['validated'] for row in group)
            if found != expected:
                problems.append(f'{name} {viewport}: expected {expected} validated fields, found {found}')
            types = CONTROL_TYPES.get(name)
            if types is not None:
                actual = sorted((row['target'], row['kind']) for row in group)
                if actual != sorted(types.items()):
                    problems.append(f'{name} {viewport}: expected {sorted(types.items())}, found {actual}')
            for row in group:
                if types is None and (name in SEVENTH_GROUP or name in EIGHTH_GROUP) and row['kind'] != 'range':
                    problems.append(f'{name} {viewport} {row["target"]}: expected range, found {row["kind"]}')
                if row['miss']:
                    problems.append(f'{name} {viewport} {row["target"]}: {", ".join(row["miss"])}')
    if problems:
        raise SystemExit('\n'.join(problems))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', default='firefox', choices=['chromium', 'firefox', 'webkit'])
    parser.add_argument('--executable', help='Use an existing Playwright browser executable')
    parser.add_argument('--json', type=Path)
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos', help='Demo directory, e.g. an archived baseline')
    groups = parser.add_mutually_exclusive_group()
    batches = {'first': FIRST_GROUP, 'second': SECOND_GROUP, 'third': THIRD_GROUP,
               'fourth': FOURTH_GROUP, 'fifth': FIFTH_GROUP, 'sixth': SIXTH_GROUP,
               'seventh': SEVENTH_GROUP, 'eighth': EIGHTH_GROUP}
    for batch in batches:
        groups.add_argument(f'--{batch}-group', dest='batch', action='store_const', const=batch)
    args = parser.parse_args()
    fixtures = json.loads((ROOT / 'tests/helpers/field-fixtures.json').read_text(encoding='utf8'))
    entries = {}
    for section in ('components', 'curated'):
        for path in sorted((args.demos / section).glob('*/index.html')):
            source = path.read_text(encoding='utf8')
            if not EXCLUDED.search(source):
                if path.parent.name in entries:
                    raise ValueError(f'Duplicate Demo directory: {path.parent.name}')
                entries[path.parent.name] = source
    if not entries:
        parser.error(f'No eligible demos in {args.demos}')
    if args.batch:
        entries = {name: entries[name] for name in batches[args.batch]}
    print('entries', len(entries), flush=True)
    with sync_playwright() as pw:
        browser = getattr(pw, args.browser).launch(executable_path=args.executable)
        results = audit(browser, entries, fixtures)
        browser.close()
    if args.json:
        args.json.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf8')
    summarize(results)
    if args.batch:
        check_group(results)
    else:
        for batch, names in batches.items():
            print(batch, 'group')
            summarize({k: results[k] for k in names})


if __name__ == '__main__':
    main()
