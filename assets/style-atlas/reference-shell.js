// Shared by the Atlas gallery, Frame Lab and client reference pages.
(() => {
  const embedded = window.parent !== window;
  const text = node => node?.textContent?.trim() || '';
  function readData(id) {
    const source = document.getElementById(id);
    if (!source) return null;
    try { return JSON.parse(source.textContent); }
    catch { return null; }
  }

  function tokenData(atlas) {
    return { id: atlas.id, name: atlas.name, palette: atlas.palette, tokens: atlas.tokens };
  }

  function collectPageInfo() {
    const panel = document.querySelector('.reference-panel');
    const atlas = readData('atlas-data');
    const pattern = readData('pattern-data') || {};
    const summary = text(panel?.querySelector('.reference-summary')) || pattern.summary || '';
    const sections = [];
    if (atlas) {
      pattern.name = atlas.name;
      pattern.category = atlas.category.join(' · ');
      pattern.suitableFor = atlas.bestFor;
      pattern.cautions = atlas.risks;
      sections.push({ title: '原始设计 Token', code: JSON.stringify(atlas.tokens, null, 2) });
    } else if (!pattern.characteristics) {
      // Frame Lab stores notes in cards. Client examples already have structured
      // lists in pattern-data, so don't repeat those lists as generic cards.
      for (const card of panel?.querySelectorAll(':scope > .grid > .card') || []) {
        const code = text(card.querySelector('pre code, pre'));
        sections.push({
          title: text(card.querySelector('h2')),
          paragraphs: [...card.querySelectorAll(':scope > p')].map(text).filter(Boolean),
          items: [...card.querySelectorAll(':scope > ul > li, :scope > ol > li')].map(text).filter(Boolean),
          ...(code ? { code } : {}),
        });
      }
    }
    const palette = [...(panel?.querySelectorAll('[data-copy]') || [])]
      .map(button => button.dataset.copy).filter(value => /^#[\da-f]{3,8}$/i.test(value));
    const links = [...(pattern.sources || [])];
    for (const link of panel?.querySelectorAll('a[href]') || []) {
      if (/^https:\/\//i.test(link.href) && !links.some(item => (item.url || item) === link.href)) {
        links.push({ label: text(link), url: link.href });
      }
    }
    if (pattern.sources) pattern.sources = links;
    const notices = [...(panel?.querySelectorAll('.notice, .note, .footer') || [])].map(text).filter(Boolean);
    return { pattern, kind: text(panel?.querySelector('.reference-kind')), summary, sections, palette, links, notices };
  }

  function connectWorkbench() {
    // Keep the first complete snapshot. Reading the document after removing the
    // standalone menu used to overwrite the dialog with empty notes on reopen.
    const info = collectPageInfo();
    const publish = () => window.parent.postMessage({
      type: 'ui-vault:page-info', path: window.location.pathname, info,
    }, '*');
    window.addEventListener('message', event => {
      if (event.source === window.parent && event.data?.type === 'ui-vault:request-page-info') publish();
    });
    publish();
  }

  function enableReferenceMenu(menu) {
    const summary = menu.querySelector('summary');
    const panel = menu.querySelector('.reference-panel');
    document.documentElement.dataset.atlasStandalone = '';
    const header = menu.closest('header');
    const align = () => panel.style.setProperty('--info-top', Math.ceil(header.getBoundingClientRect().bottom + 8) + 'px');
    new ResizeObserver(align).observe(header);
    menu.addEventListener('toggle', align);
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', '页面信息内容');
    panel.tabIndex = 0;
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        menu.open = false;
        summary.focus();
      }
    });
    document.addEventListener('click', event => {
      if (menu.open && !event.composedPath().includes(menu)) menu.open = false;
    });
    document.addEventListener('focusin', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  }

  function enableCopy() {
    let status;
    let timer;
    let operation = 0;
    function announce(message, state) {
      if (!status) {
        status = document.createElement('div');
        status.id = 'style-atlas-copy-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-atomic', 'true');
        document.body.append(status);
      }
      status.textContent = message;
      status.dataset.state = state;
      status.dataset.visible = 'true';
      clearTimeout(timer);
      timer = setTimeout(() => { status.dataset.visible = 'false'; }, 2600);
    }

    function manualCopy(button, value) {
      const manual = document.createElement('div');
      manual.id = 'atlas-manual-copy';
      const label = document.createElement('label');
      label.textContent = '未能自动复制，请手动复制选中内容';
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.rows = value.includes('\n') ? 5 : 1;
      field.value = value;
      label.append(field);
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '收起';
      close.addEventListener('click', () => {
        manual.remove();
        button.focus();
      });
      manual.append(label, close);
      (button.closest('.palette, .swatches, .panel-header') || button).after(manual);
      field.focus();
      field.select();
    }

    document.addEventListener('click', async event => {
      const button = event.target.closest('[data-copy], #copy-tokens, #copy');
      if (!button) return;
      const id = ++operation;
      document.getElementById('atlas-manual-copy')?.remove();
      const atlas = readData('atlas-data');
      const value = button.dataset.copy ?? (atlas ? JSON.stringify(tokenData(atlas), null, 2) :
        text(document.getElementById('tokens')));
      if (!value) {
        announce('未找到可复制的内容', 'error');
        return;
      }
      try {
        await navigator.clipboard.writeText(value);
        if (operation === id) announce(button.dataset.copy ? value + ' 已复制到剪贴板' : 'JSON 已复制到剪贴板', 'success');
      } catch {
        if (operation === id && button.getClientRects().length) manualCopy(button, value);
      }
    });
  }

  function init() {
    const menu = document.querySelector('details.reference-menu');
    if (embedded) connectWorkbench();
    else if (menu) enableReferenceMenu(menu);
    enableCopy();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
