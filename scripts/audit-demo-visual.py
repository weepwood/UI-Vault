#!/usr/bin/env python3
"""Screen standalone demos for visual review in Firefox. Reports are candidates, not verdicts."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = run_path(str(ROOT / 'scripts/audit-demo-accessibility.py'))['EXCLUDED']
FAMILIES = ('shadow', 'radius', 'spacing', 'alignment', 'divider', 'edge', 'typography', 'dark')

PROBE = r"""async ({name, theme}) => {
  if (['glass-panel','studio-project-workbench','desktop-shell-lab','gr8r-task-workbench'].includes(name))
    document.body.dataset.theme = theme;
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'liquid-orb') document.body.dataset.theme = theme === 'dark' ? 'graphite' : 'paper';
  await document.fonts.ready;
  const root = document.documentElement;
  let last, stable = 0;
  const deadline = performance.now() + 5000;
  while (stable < 2) {
    await new Promise(resolve => requestAnimationFrame(resolve));
    const key = [root.clientWidth, root.scrollWidth, root.scrollHeight].join('/');
    stable = key === last ? stable + 1 : 0;
    if (performance.now() > deadline) throw Error('Layout did not settle: ' + key);
    last = key;
  }
  const css = el => getComputedStyle(el);
  const box = el => el.getBoundingClientRect();
  const label = el => el.id ? '#' + el.id : el.localName + [...el.classList].map(c=>'.'+c).join('');
  const rgb = s => /^rgba?\(/.test(s) ? s.match(/[\d.]+/g).map(Number) : null;
  const paint = el => {
    for (let p=el; p; p=p.parentElement) {
      const c = css(p);
      if (c.backgroundImage !== 'none') return null;
      const color = rgb(c.backgroundColor);
      if (!color || color[3] === 0) continue;
      return color.length === 3 ? color : null;
    }
    return null;
  };
  const lum = col => col.slice(0,3).reduce((v,n,i) => {
    const x = n/255;
    return v + [0.2126,0.7152,0.0722][i] * (x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
  },0);
  const contrast = (a,b) => {
    if (!a || !b) return null;
    const alpha = a[3] ?? 1;
    const x = lum(b.map((v,i)=>alpha*a[i]+(1-alpha)*v)), y=lum(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  };
  const rows = [], seen = new Set();
  const hits = (family,el,reason,detail) => {
    const target = label(el.parentElement)+' > '+label(el);
    const key = [family,target,reason].join('/');
    if (seen.has(key)) return;
    seen.add(key);
    rows.push({family,target,reason,detail});
  };
  const elements = [...document.body.querySelectorAll('*')].filter(el =>
    el instanceof HTMLElement && !el.matches('script,style,option,template,noscript') &&
    !el.closest('[inert],[aria-hidden=true],.sr-only,.sr') &&
    el.checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
    el.getClientRects().length && box(el).width>3 && box(el).height>3);
  const controls = new Set(elements.filter(el => el.matches('button,a[href],input:not([type=hidden]),select,[role=button]')));
  const corners = c=>[c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomRightRadius,c.borderBottomLeftRadius];
  function radius(el) {
    const values=corners(css(el)), value=parseFloat(values[0]);
    if (!values.every(v=>v===values[0] && v.endsWith('px'))) return null;
    return value>=Math.min(box(el).width,box(el).height)/2 ? null : value;
  }
  const round = v=>Math.round(v*10)/10;
  const body = paint(document.body);
  for (const el of elements) {
    const c=css(el), r=box(el), parent=el.parentElement;
    const card = el.matches('article,.card,.panel,.tile,.metric,.stat,.item,.section,[class*="-card"],[class*="-panel"]') &&
      r.width>=96 && r.height>=48 && el.childElementCount>0 && el.textContent.trim().length>1;
    const borders = ['Top','Right','Bottom','Left'].map(side => ({
      w:parseFloat(c['border'+side+'Width']),color:rgb(c['border'+side+'Color']),side
    })).filter(b=>b.w>0 && b.color && b.color[3]!==0);
    if (card || el.matches('dialog,[role=dialog],[role=menu],[role=tooltip],.popup,.popover,.dropdown,.toast')) {
      const floating = ['absolute','fixed'].includes(c.position) && /dialog|popup|popover|tooltip|menu|dropdown|toast/i.test(label(el)+' '+el.role);
      const shadow=c.boxShadow;
      if (floating && !borders.length && shadow==='none' && c.filter==='none')
        hits('shadow',el,'unbounded-overlay',c.position);
      const hard = /^rgba?\(([^)]*)\) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/.exec(shadow);
      if (hard && Math.abs(Number(hard[3]))>=4 && Number(hard[4])<Math.abs(Number(hard[3])) &&
          Number(hard[1].split(',')[3]??1)>=.35) hits('shadow',el,'hard-shadow',shadow);
      if (card && borders.length===4 && !el.matches('[aria-selected=true],[aria-current],.active,.selected,:focus-within')) {
        const bg=paint(el);
        const strengths=borders.map(b=>contrast(b.color,bg));
        if (strengths.every(v=>v>=2.5) || borders.every(b=>b.w>=2 && contrast(b.color,bg)>=1.6))
          hits('edge',el,'heavy-frame',[borders[0].w,round(strengths[0])]);
      }
      if (theme==='dark' && body && lum(body)<.15 && !el.closest('pre,code,canvas,svg')) {
        const surface=paint(el);
        if (surface && lum(surface)>.7 && r.width*r.height>=12000)
          hits('dark',el,'bright-island',[c.backgroundColor,css(document.body).backgroundColor]);
      }
    }
    if (r.width>=100 && !controls.has(el) && (borders.length===1 || el.matches('hr'))) {
      const b=borders[0];
      if (b && ['Top','Bottom'].includes(b.side) && r.width>box(parent).width*.45) {
        const ratio=contrast(b.color,paint(el));
        if (ratio>=2.5 || (b.w>=2 && ratio>=1.6))
          hits('divider',el,'heavy-rule',[b.w,round(ratio)]);
      }
    }
    if (controls.has(el)) {
      const next=el.nextElementSibling;
      if (controls.has(next) && el.localName===next.localName) {
        const q=box(next);
        if (Math.abs(q.height-r.height)<=2 && Math.abs(q.top-r.top)<=2 && r.height>=24) {
          const gap=q.left-r.right, a=radius(el), b=radius(next);
          if (a!==null && b!==null && Math.abs(a-b)>=4 && gap>0)
            hits('radius',el,'peer-radius',[label(next),a,b]);
          if (gap>0 && gap<4 && r.width>=32 && q.width>=32 && !parent.closest('[role=tablist],.segmented,.grouped'))
            hits('spacing',el,'crowded-controls',[label(next),round(gap)]);
        }
      }
      const icon=el.querySelector(':scope > svg,:scope > .icon,:scope > img');
      if (icon && box(icon).width>=8 && box(icon).height>=8 && box(icon).height<=32) {
        const text=[...el.childNodes].find(n=>n!==icon && /[\p{L}\p{N}]/u.test(n.textContent));
        if (text) {
          const range=new Range();
          range.selectNodeContents(text);
          const rects=[...range.getClientRects()].filter(x=>x.width>2 && x.height>2);
          if (rects.length===1) {
            const t=rects[0], i=box(icon);
            const delta=Math.abs((t.top+t.bottom-i.top-i.bottom)/2);
            if (delta>2.5 && delta<Math.min(i.height,t.height) && (t.left>=i.right-1 || t.right<=i.left+1))
              hits('alignment',el,'icon-baseline',[round(delta),text.textContent.trim().slice(0,20)]);
          }
        }
      }
    }
    // Compare three consecutive, equally sized rows. Do not compare section headings to their contents.
    const next=el.nextElementSibling, third=next?.nextElementSibling;
    if (third && r.height>=20 && el.classList.length && [next,third].every(n=>
      n.localName===el.localName && n.classList.contains(el.classList[0]) && Math.abs(box(n).height-r.height)<=2 &&
      Math.abs(box(n).left-r.left)<=1 && Math.abs(box(n).width-r.width)<=2)) {
      const a=box(next).top-r.bottom,b=box(third).top-box(next).bottom;
      if (Math.min(a,b)>=0 && Math.max(a,b)<=40 && Math.abs(a-b)>=6)
        hits('spacing',el,'uneven-rows',[round(a),round(b)]);
    }
    const direct=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    if (!direct || direct.length>64 || el.matches('pre,code,kbd') || el.closest('pre,code')) continue;
    const numeric = /\d/.test(direct) && (el.matches('output,time,[role=timer],[role=spinbutton]') ||
      /(?:stat|metric|value|count|amount|price|duration|timer|elapsed|score|readout|percent|total|clock|output|progress|time|number|num\b)/i.test(label(el)+' '+label(parent)) ||
      el.matches('td,th') && /^\s*[¥￥$]?\d+(?:[.,:]\d+)*(?:%|元|px|ms|s)?$/.test(direct));
    if (numeric && !/mono|menlo|courier|consolas/i.test(c.fontFamily) && !c.fontVariantNumeric.includes('tabular-nums') &&
        !/tnum/.test(c.fontFeatureSettings)) {
      hits('typography',el,el.matches('output') ? 'numeric-output' : 'numeric-text',
        [direct.slice(0,30),c.fontFamily.split(',')[0],el.matches('output') ? el.htmlFor.value : '']);
    }
    if (/[a-z]{5}/i.test(direct) && parseFloat(c.letterSpacing)<-.06*parseFloat(c.fontSize))
      hits('typography',el,'tight-latin',[direct.slice(0,30),c.letterSpacing,c.fontSize]);
  }
  return rows;
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--demos', type=Path, default=ROOT / 'demos')
    parser.add_argument('--executable')
    parser.add_argument('--json', type=Path, required=True)
    args = parser.parse_args()
    entries = {}
    for section in ('components', 'curated'):
        for path in sorted((args.demos / section).glob('*/index.html')):
            source = path.read_text(encoding='utf8')
            if EXCLUDED.search(source):
                continue
            name = path.parent.name
            if name in entries:
                raise ValueError(name)
            entries[name] = source
    if not entries:
        parser.error(f'No eligible demos in {args.demos}')
    report = {name: {} for name in entries}
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in (390, 1280):
            for theme in ('light', 'dark'):
                mode = f'{width}-{theme}'
                context = browser.new_context(viewport={'width':width, 'height':850}, color_scheme=theme,
                                              reduced_motion='reduce', has_touch=True, service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                for name, html in entries.items():
                    page.goto('about:blank')
                    page.set_content(html, wait_until='domcontentloaded')
                    report[name][mode] = page.evaluate(PROBE, dict(name=name, theme=theme))
                    if errors:
                        raise RuntimeError(f'{mode} {name}: {errors}')
                context.close()
                print(mode, len(entries), flush=True)
        browser.close()
    args.json.write_text(json.dumps(report,ensure_ascii=False,indent=1), encoding='utf8')
    for family in FAMILIES:
        names = [name for name,modes in report.items()
                 if any(row['family']==family for rows in modes.values() for row in rows)]
        print(f'{family}: {len(names)}/{len(entries)}')


if __name__ == '__main__':
    main()
