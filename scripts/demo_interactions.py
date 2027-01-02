"""Offline second pass for audit-demo-accessibility.py --interactions.

Every hit is a review candidate. In particular axe incomplete is distinct from
a violation, and a local scroller need not imply a page overflow.
"""

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError

FAMILIES = ('focus', 'aria', 'reading', 'overflow', 'states', 'trap')

# Exercise real empty paths, including search boxes behind disclosures. Matched
# text must be visible in the result area, not just present in the script or a
# visually hidden live region.
SEARCH = {
    'combobox-search': ('#input', '#empty'),
    'data-table-sortable': ('#q', 'tbody'),
    'expandable-search': ('#searchInput', '#resultList', '#searchToggle'),
    'multi-select-tags': ('#input', '#list'),
    'transfer-picker': ('input[type=search]', '.empty'),
    'cascade-tree-lab': ('#searchInput', '#treeRoot, #treeEmpty'),
    'combobox-lab': ('#comboInput', '#comboListbox'),
    'command-palette': ('#q', '#empty'),
    'desktop-shell-lab': ('#command-search', '#commands', '#open-commands'),
    'faceted-filter-lab': ('#keyword', '#empty-box'),
    'gr8r-task-workbench': ('#task-search', '#task-list'),
    'map-cluster-lab': ('#searchInput', '#mapTip'),
    'mention-completion-lab': ('#editor', '.popup'),
    'search-suggest-lab': ('#q', '#popup'),
    'studio-project-workbench': ('#command-input', '#command-list', '#command-trigger'),
}

PROBE = r"""async ({name, theme, axeCheck}) => {
  if (['glass-panel','studio-project-workbench','desktop-shell-lab'].includes(name))
    document.body.dataset.theme = theme;
  if (name === 'rare-interactions') document.documentElement.dataset.theme = theme;
  if (name === 'liquid-orb') document.body.dataset.theme = theme === 'dark' ? 'graphite' : 'paper';
  await document.fonts.ready;
  const root = document.documentElement;
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  let previous, stable = 0;
  const deadline = performance.now() + 5000;
  while (stable < 2) {
    await frame();
    const sample = [root.clientWidth, root.scrollWidth, root.scrollHeight].join('/');
    stable = sample === previous ? stable + 1 : 0;
    previous = sample;
    if (performance.now() > deadline) throw Error('Layout did not settle: ' + sample);
  }
  const rows = [];
  const id = el => el.id ? '#' + el.id : el.localName + [...el.classList].map(c=>'.'+c).join('');
  const css = el => getComputedStyle(el);
  const visible = el => el.getClientRects().length && css(el).visibility === 'visible' &&
    el.checkVisibility({opacityProperty:true}) && !el.closest('[inert]');
  function hit(family, target, reason, evidence) {
    rows.push({family, target, miss:reason ? [reason] : [], evidence});
  }
  const scripts = [...document.scripts].map(el=>el.textContent).join('\n');
  if (/['"]Tab['"]/.test(scripts)) hit('trap', 'script', 'tab-handler');
  if (document.querySelector('input[type=search],input[role=searchbox],input[role=combobox]') ||
      /aria-busy|正在加载|加载中|\bfetch\(/.test(scripts) || document.querySelector('[aria-busy]')) {
    hit('states', 'document', /加载中|正在加载|\bfetch\(/.test(scripts) &&
      !document.querySelector('[aria-busy],[role=status],[aria-live],[role=progressbar]') && 'loading');
  }
  const elements = [...document.querySelectorAll('body *')];
  const stops = elements.filter(el=>el.tabIndex>=0 && !el.matches(':disabled') && visible(el));
  for (const el of stops) {
    if (el.tabIndex>0) hit('focus',id(el),'positive-tabindex',el.tabIndex);
    if (el.closest('[aria-hidden=true]')) hit('focus',id(el),'hidden');
  }
  if (innerWidth<=390) {
    const excess = root.scrollWidth-root.clientWidth;
    hit('overflow','html',excess>1 && 'page',excess);
    for (const el of stops) {
      const r = el.getBoundingClientRect();
      if (r.left>=-1 && r.right<=root.clientWidth+1) continue;
      let scroll;
      for (let p=el.parentElement;p && p!==document.body;p=p.parentElement) {
        if (/auto|scroll/.test(css(p).overflowX) && p.scrollWidth>p.clientWidth+1) {
          scroll=id(p);
          break;
        }
      }
      hit('overflow',id(el),scroll ? 'local-scroll' : 'outside',[r.left,r.right,scroll]);
    }
  }
  const seen = new Set();
  for (const el of elements) {
    if (el.matches('script,style,option,template,noscript')) continue;
    for (const node of el.childNodes) {
      if (node.nodeType!==3 || !/[\p{L}\p{N}]/u.test(node.data) || !visible(el)) continue;
      const c = css(el);
      const size = parseFloat(c.fontSize);
      const tight = parseFloat(c.lineHeight)<1.2*size;
      if (size>=12 && !tight) continue;
      const range = new Range();
      range.selectNodeContents(node);
      const lines = [...range.getClientRects()].filter(r=>r.width>1 && r.height>1);
      if (!lines.length || (size>=12 && new Set(lines.map(r=>Math.round(r.top))).size<2)) continue;
      const reason = size<12 ? 'small' : 'tight-lines';
      const key = [id(el.parentElement),id(el),size,reason].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      hit('reading',key,reason,[c.lineHeight,node.data.trim().slice(0,32)]);
    }
  }
  // Include hidden targets in the ID lookup. A collapsed menu can exist but
  // be absent from the accessibility tree.
  for (const el of document.querySelectorAll('[aria-label],[aria-labelledby],[aria-describedby],[aria-controls],[aria-activedescendant],[aria-owns]')) {
    if (!visible(el) || el.closest('[aria-hidden=true]')) continue;
    if (el.matches(':is(div,span,p):not([role]):is([aria-label],[aria-labelledby])'))
      hit('aria',id(el),'generic-name',el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
    for (const attr of ['aria-labelledby','aria-describedby','aria-controls','aria-activedescendant','aria-owns']) {
      for (const ref of el.getAttribute(attr)?.trim().split(/\s+/) || [])
        if (ref && !document.getElementById(ref)) hit('aria',id(el),'missing-id',[attr,ref]);
    }
  }
  // A boolean true promises a menu. Other popups must match the declared
  // role. A missing aria-controls by itself is not an error.
  for (const el of document.querySelectorAll('[aria-haspopup]:not([aria-haspopup=false])')) {
    if (!visible(el)) continue;
    const value = el.getAttribute('aria-haspopup');
    const target = document.getElementById(el.getAttribute('aria-controls'));
    const expected = value === 'true' ? 'menu' : value;
    const role = target?.getAttribute('role') || target?.localName;
    if (target && role !== expected) hit('aria',id(el),'popup-role',[expected,role]);
    if (!target && expected === 'menu' && !document.querySelector('[role=menu]'))
      hit('aria',id(el),'check-menu');
  }
  if (axeCheck) {
    const rules = axe.getRules().map(rule=>rule.ruleId).filter(id=>/aria|role/.test(id));
    const report = await axe.run({runOnly:{type:'rule',values:rules},resultTypes:['violations','incomplete']});
    for (const level of ['violations','incomplete']) for (const rule of report[level])
      for (const node of rule.nodes) hit('aria',node.target.join(' '),level+':'+rule.id,node.failureSummary);
  }
  // Compare the same control before and after keyboard focus. A border or
  // focus-within treatment can be valid even when the default ring is absent.
  const signature = el => {
    const c = css(el);
    return [c.outline,c.boxShadow,c.borderColor,c.backgroundColor,c.color].join('/');
  };
  const initial = new Map(stops.map(el=>[el,signature(el)]));
  let event;
  window.addEventListener('keydown',e=>{if(e.key==='Tab')event=e;},true);
  const visited = new Set();
  let last = document.activeElement;
  window.auditTab = async () => {
    const el = document.activeElement;
    const stuck = el===last && event?.defaultPrevented;
    if (stuck || el===document.body || visited.has(el))
      return {done:true,stuck,target:id(el),rows};
    if (visited.has(last) && (last.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING))
      hit('focus',id(el),'backwards',id(last));
    visited.add(el);
    last = el;
    const c = css(el);
    const ring = c.outlineStyle!=='none' && parseFloat(c.outlineWidth)>0 && c.outlineColor!=='rgba(0, 0, 0, 0)';
    if (!ring && (!initial.has(el) || initial.get(el)===signature(el))) hit('focus',id(el),'no-change');
    const exposed = () => {
      const r = el.getBoundingClientRect();
      const x = (Math.max(0,r.left)+Math.min(innerWidth,r.right))/2;
      const y = (Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2;
      return visible(el) && r.width>1 && r.height>1 && el.contains(document.elementFromPoint(x,y));
    };
    if (!exposed()) {
      await frame();
      if (!exposed()) hit('focus',id(el),'obscured',el.getBoundingClientRect().toJSON());
    }
    return {done:false};
  };
  return {limit:stops.length+30, rows};
}"""

EMPTY = r"""selector => [...document.querySelectorAll(selector)].some(el=>
  el.getClientRects().length && el.checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
  /没有|暂无|无匹配|未找到|找不到|没有结果|No results/i.test(el.innerText))"""


def measure(page, name, theme, width):
    # Structure-only axe rules run once. DOM, typography and geometry are
    # sampled in every mode. Traverse the actual Tab sequence at three widths.
    primary = width == 390 and theme == 'light'
    result = page.evaluate(PROBE, dict(name=name, theme=theme, axeCheck=primary))
    rows = result['rows']
    if theme == ('dark' if width == 320 else 'light'):
        for count in range(result['limit']):
            page.keyboard.press('Tab')
            step = page.evaluate('window.auditTab()')
            if step['done']:
                rows = step['rows']
                if step['stuck']:
                    page.keyboard.press('Shift+Tab')
                    reverse = page.evaluate('window.auditTab()')
                    page.keyboard.press('Escape')
                    page.keyboard.press('Tab')
                    escape = page.evaluate('window.auditTab()')
                    rows.append(dict(family='trap', target=step['target'], miss=['blocked-tab'],
                                     reverse=reverse.get('stuck', False), escape=escape.get('stuck', False)))
                else:
                    page.keyboard.press('Shift+Tab')
                    page.keyboard.press('Escape')
                rows.append(dict(family='focus', target='document', miss=[], steps=count))
                break
        else:
            raise RuntimeError(f'Tab traversal limit reached: {name}')
    if primary and name in SEARCH:
        field, results, *opener = SEARCH[name]
        if opener:
            page.locator(opener[0]).click(timeout=3000)
        box = page.locator(field).first
        query = 'zzzzzz'
        if name == 'mention-completion-lab':
            box.focus()
            page.keyboard.type('@' + query)
        else:
            box.fill(query, timeout=3000)
        if name == 'combobox-lab':
            loading = page.locator('#comboListbox').inner_text()
            rows.append(dict(family='states', target=field, miss=[] if '加载' in loading else ['loading']))
        try:
            page.wait_for_function(EMPTY, arg=results, timeout=2500)
            miss = []
        except PlaywrightTimeoutError:
            miss = ['empty']
        rows.append(dict(family='states', target=results, miss=miss))
    return rows
