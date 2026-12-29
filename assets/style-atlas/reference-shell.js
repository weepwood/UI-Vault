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
      for (const card of panel?.querySelectorAll(':scope > .grid > .card, :scope > .reference-details > .reference-token') || []) {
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
      const button = event.target.closest('[data-copy], #copy-tokens, #copy, #copy-frame');
      if (!button) return;
      const id = ++operation;
      document.getElementById('atlas-manual-copy')?.remove();
      const atlas = readData('atlas-data');
      const value = button.dataset.copy ?? button.dataset.preview ?? (atlas ? JSON.stringify(tokenData(atlas), null, 2) :
        text(document.getElementById('tokens')));
      if (!value) {
        announce('未找到可复制的内容', 'error');
        return;
      }
      try {
        await navigator.clipboard.writeText(value);
        if (operation === id) announce(button.dataset.copy ? value + ' 已复制到剪贴板' : 'JSON 已复制到剪贴板', 'success');
      } catch {
        if (operation === id && !button.disabled && button.getClientRects().length && (!button.dataset.preview || button.dataset.preview === value)) {
          manualCopy(button, value);
        }
      }
    });
  }

  function enableFrameLab(mock) {
    const nav = [...mock.querySelectorAll('[data-tab]')];
    const heading = mock.querySelector('#page-title');
    const rows = mock.querySelector('#rows');
    const total = mock.querySelector('#total');
    const add = mock.querySelector('#add-row');
    const metrics = mock.querySelector('.metrics');
    const original = JSON.parse(text(document.getElementById('tokens')));
    const initialTitle = heading.textContent;
    const settings = document.createElement('section');
    settings.className = 'frame-settings';
    settings.setAttribute('aria-label', '外观设置');
    settings.hidden = true;
    settings.innerHTML = [
      '<div class="frame-setting">',
      '  <label for="accent-picker">强调色</label>',
      '  <div><input id="accent-picker" type="color"><input id="at-accent-value" aria-label="十六进制色值" maxlength="7" autocomplete="off" spellcheck="false" aria-describedby="accent-help"></div>',
      '  <small id="accent-help">输入 # 与 6 位十六进制数字</small>',
      '</div>',
      '<div class="frame-setting">',
      '  <label for="radius">圆角 <output for="radius"></output></label>',
      '  <input id="radius" type="range" min="0" max="32" step="1">',
      '</div>',
      '<button type="button" id="reset-frame">还原原始参数</button>',
      '<button type="button" id="copy-frame">复制当前参数</button>',
    ].join('');
    heading.after(settings);
    const picker = settings.querySelector('#accent-picker');
    const value = settings.querySelector('#at-accent-value');
    const radius = settings.querySelector('#radius');
    const output = settings.querySelector('output');
    const copy = settings.querySelector('#copy-frame');
    const next = { ...original, colors: [...original.colors] };

    function refresh() {
      const color = picker.value.toUpperCase();
      const [r, g, b] = color.slice(1).match(/../g).map(hex => {
        const channel = parseInt(hex, 16) / 255;
        return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      });
      const luminance = .2126 * r + .7152 * g + .0722 * b;
      // Choose the higher-contrast foreground without changing the sample color.
      const black = (luminance + .05) / .05;
      const white = 1.05 / (luminance + .05);
      mock.style.setProperty('--frame-ink', black >= white ? '#000' : '#fff');
      mock.style.setProperty('--fa', color);
      mock.style.setProperty('--fr', radius.value + 'px');
      // Preserve the reference's square corners / monochrome treatment on
      // reset, without masking the user's explicit edits or the color picker.
      mock.classList.toggle('frame-radius-edited', Number(radius.value) !== original.radius);
      mock.classList.toggle('frame-color-edited', color !== original.colors[3].toUpperCase());
      next.colors[3] = color;
      next.radius = Number(radius.value);
      output.textContent = radius.value + ' px';
      radius.setAttribute('aria-valuetext', output.textContent);
      copy.dataset.preview = JSON.stringify(next, null, 2);
      settings.querySelector('#atlas-manual-copy')?.remove();
    }

    function setColor(color) {
      picker.value = color;
      value.value = color.toUpperCase();
      value.removeAttribute('aria-invalid');
      settings.querySelector('#accent-help').textContent = '输入 # 与 6 位十六进制数字';
      copy.disabled = false;
      refresh();
    }
    function reset() {
      radius.value = original.radius;
      setColor(original.colors[3]);
    }
    value.addEventListener('input', () => {
      const valid = /^#[a-f0-9]{6}$/i.test(value.value);
      value.setAttribute('aria-invalid', String(!valid));
      copy.disabled = !valid;
      settings.querySelector('#accent-help').textContent = valid ? '输入 # 与 6 位十六进制数字' : '格式不正确，例如 #0055AA';
      settings.querySelector('#atlas-manual-copy')?.remove();
      if (valid) {
        picker.value = value.value;
        refresh();
      }
    });
    picker.addEventListener('input', () => setColor(picker.value));
    radius.addEventListener('input', refresh);
    settings.querySelector('#reset-frame').addEventListener('click', reset);
    reset();

    const live = document.createElement('span');
    live.className = 'frame-note';
    live.setAttribute('role', 'status');
    add.before(live);
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'frame-undo';
    undo.textContent = '撤销新增';
    undo.hidden = true;
    add.after(undo);
    const draftRows = [];
    const initialCount = Number(total.textContent);
    function syncDrafts() {
      total.textContent = String(initialCount + draftRows.length).padStart(2, '0');
      undo.hidden = !draftRows.length || !settings.hidden;
    }
    function select(tab) {
      nav.forEach(button => {
        button.classList.toggle('active', button === tab);
        button.setAttribute('aria-pressed', String(button === tab));
      });
      const projects = tab.dataset.tab === '项目';
      const editing = tab.dataset.tab === '设置';
      heading.textContent = editing ? '外观设置' : projects ? '待办项目' : initialTitle;
      live.textContent = '';
      settings.hidden = !editing;
      add.hidden = editing;
      syncDrafts();
      metrics.hidden = projects;
      rows.hidden = editing;
      for (const row of rows.children) {
        row.hidden = projects && text(row.querySelector('small')).startsWith('已完成');
      }
    }
    nav.forEach(button => button.addEventListener('click', () => select(button)));
    select(nav[0]);

    add.addEventListener('click', () => {
      const n = initialCount + draftRows.length + 1;
      const row = document.createElement('div');
      const label = document.createElement('span');
      const status = document.createElement('small');
      label.textContent = '新建规范项 ' + n;
      status.textContent = '待评审';
      row.append(label, status);
      rows.prepend(row);
      draftRows.push(row);
      syncDrafts();
      live.textContent = '已添加规范项 ' + n;
    });
    undo.addEventListener('click', () => {
      const row = draftRows.pop();
      if (!row) return;
      row.remove();
      syncDrafts();
      live.textContent = '已撤销新增，待评审 ' + total.textContent + ' 项';
      if (undo.hidden) add.focus();
    });
  }

  function fitStudy(viewport) {
    // Scale the small original compositions against both available dimensions.
    // Width alone clips controls in short, landscape workbench panes.
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const scale = Math.max(.8, Math.min(width / 323, height / 342, 1.9));
      viewport.style.setProperty('--specimen-scale', scale.toFixed(3));
    });
    observer.observe(viewport);
  }

  // These two time-based examples tick once per second, only while visible.
  // The OLED study illustrates transport state and never requests audio.
  function enableClock(panel, media) {
    const primary = panel.querySelector('[data-clock]');
    const readout = panel.querySelector('output');
    const slider = panel.querySelector('input[type="range"]');
    const note = panel.querySelector('[role="status"]');
    const steps = [...panel.querySelectorAll('[data-minute]')];
    const label = media ? '静音演示' : '计时';
    let minutes = 72;
    let seconds = media ? Number(slider.value) : minutes * 60;
    let startedAt = 0;
    let remainder = 0;
    let running = false;
    let timer;

    const pad = n => String(n).padStart(2, '0');
    const formatTime = n => pad(Math.floor(n / 60)) + ':' + pad(n % 60);
    const done = () => media ? seconds >= 100 : seconds <= 0;
    function draw() {
      const rest = !running && seconds % 60 === 0 && !media && !done();
      readout.textContent = rest ? pad(seconds / 60) : formatTime(seconds);
      readout.classList.toggle('show-seconds', !rest);
      if (media) {
        slider.value = seconds;
        slider.style.setProperty('--elapsed', seconds + '%');
        slider.setAttribute('aria-valuetext', formatTime(seconds) + ' / 01:40');
      } else {
        panel.querySelector('.neumo-dial small').textContent = rest ? 'MIN' : 'MIN / SEC';
        for (const step of steps) {
          step.disabled = running || (step.dataset.minute === '1' ? minutes === 99 : minutes === 1);
        }
      }
      primary.setAttribute('aria-label', (running ? '暂停' : done() ? '重新开始' : '开始') + label);
      primary.textContent = running ? 'Ⅱ' : '▶';
    }
    function stop(message) {
      clearTimeout(timer);
      running = false;
      note.textContent = message;
      draw();
    }
    function tick() {
      clearTimeout(timer);
      const elapsed = performance.now() - startedAt;
      const passed = Math.max(0, Math.floor(elapsed / 1000));
      startedAt += passed * 1000;
      remainder = elapsed - passed * 1000;
      seconds = media ? Math.min(100, seconds + passed) : Math.max(0, seconds - passed);
      if (done()) return stop(media ? '演示结束' : '计时结束');
      draw();
      if (!document.hidden) timer = setTimeout(tick, 1000 - remainder);
    }
    primary.addEventListener('click', () => {
      if (running) {
        tick();
        if (running) stop('已暂停');
        return;
      }
      if (done()) {
        seconds = media ? 0 : minutes * 60;
        remainder = 0;
      }
      startedAt = performance.now() - remainder;
      running = true;
      note.textContent = media ? '静音演示中' : '计时中';
      tick();
    });
    for (const step of steps) step.addEventListener('click', () => {
      minutes = Math.min(99, Math.max(1, minutes + Number(step.dataset.minute)));
      seconds = minutes * 60;
      remainder = 0;
      stop(minutes + ' 分钟');
    });
    slider?.addEventListener('input', () => {
      seconds = Number(slider.value);
      startedAt = performance.now();
      remainder = 0;
      if (done()) stop('演示结束');
      else if (running) tick();
      else if (note.textContent === '演示结束') stop('已暂停');
      else draw();
    });
    panel.querySelector('[data-reset]')?.addEventListener('click', () => {
      seconds = minutes * 60;
      remainder = 0;
      stop('已重置');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer);
      else if (running) tick();
    });
    draw();
  }

  function enableTaskCard(panel) {
    const total = panel.querySelector('#sample-total');
    const add = panel.querySelector('.material-fab');
    const undo = panel.querySelector('#undo-task');
    let count = Number(total.textContent);
    const initial = count;
    function change(delta) {
      count += delta;
      total.textContent = String(count).padStart(2, '0');
      undo.hidden = count === initial;
      if (undo.hidden) add.focus();
    }
    add.addEventListener('click', () => change(1));
    undo.addEventListener('click', () => change(-1));
  }


  function enableWorkspace(panel) {
    const nav = [...panel.querySelectorAll('aside button')];
    const tasks = [...panel.querySelectorAll('[role="checkbox"]')];
    const pages = [
      ['收集、整理和发现优秀的界面语言。', ['整理设计系统', '完成动画规范'], [true, false]],
      ['记录近期观察到的排版与色彩。', ['归档配色样本', '标记标题层级'], [false, false]],
    ];
    const views = [
      ['今天 · 欢迎回来', '你的工作空间', '继续你的创作', '最近编辑 · UI Motion Kit', '3 个文档', '2 个收藏'],
      ['本地 · 最近修改', '我的文件', 'UI Motion Kit', '设计文稿 · 今天 09:24', '图标集', '色板'],
      ['常用 · 已固定', '我的收藏', '设计资源', '两份常用参考', '图标集', '动效库'],
      ['工作区 · 外观', '显示设置', '云母背景', '颜色跟随窗口背景', '浅色', '标准字号'],
    ];
    let current = 0;
    function draw() {
      nav.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
      if (tasks.length) {
        const [intro, labels, done] = pages[current];
        const heading = nav[current].textContent;
        panel.querySelector('.nsp-notion-breadcrumb').textContent = 'Personal / ' + heading;
        panel.querySelector('h4').textContent = heading;
        panel.querySelector('p').textContent = intro;
        tasks.forEach((task, i) => {
          task.textContent = labels[i];
          task.setAttribute('aria-checked', String(done[i]));
        });
        panel.querySelector('[role="status"]').textContent = '已完成 ' + done.filter(Boolean).length + ' / ' + done.length;
      } else {
        panel.querySelectorAll('section small, h4, strong, p, .nsp-fluent-tiles span').forEach((node, i) => {
          node.textContent = views[current][i];
        });
      }
    }
    nav.forEach((button, i) => button.addEventListener('click', () => {
      current = i;
      if (tasks.length) panel.querySelector('details').open = true;
      draw();
    }));
    tasks.forEach((task, i) => task.addEventListener('click', () => {
      const done = pages[current][2];
      done[i] = !done[i];
      draw();
    }));
    draw();
  }

  function init() {
    const study = document.querySelector('.atlas-stage .style-preview');
    if (study) {
      fitStudy(study);
      const workspace = study.querySelector('.nsp-notion, .nsp-fluent-content');
      if (workspace) enableWorkspace(workspace);
      // Keep a visual comparison within this specimen. No in-page sample
      // should pretend to open a product, contact form or external site.
      const treatment = study.querySelector('[data-treatment]');
      if (treatment) {
        const name = treatment.textContent;
        const description = treatment.getAttribute('aria-label');
        treatment.title = '对比开启与关闭' + description + '的效果';
        treatment.setAttribute('aria-label', name + ' · ' + description);
        const paint = enabled => {
          treatment.setAttribute('aria-pressed', String(enabled));
          treatment.textContent = name + (enabled ? ' ON' : ' OFF');
          study.classList.toggle('without-treatment', !enabled);
        };
        paint(true);
        treatment.addEventListener('click', () => paint(treatment.getAttribute('aria-pressed') !== 'true'));
      }
      const clock = study.querySelector('.neumorphism-ui, .nsp-oled');
      if (clock) enableClock(clock, clock.classList.contains('nsp-oled'));
      const taskCard = study.querySelector('.material-ui');
      if (taskCard) enableTaskCard(taskCard);
    }
    const frame = document.querySelector('body[data-reference-shell="frame"] .mock');
    if (frame) enableFrameLab(frame);
    const menu = document.querySelector('details.reference-menu');
    if (embedded) connectWorkbench();
    else if (menu) enableReferenceMenu(menu);
    enableCopy();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
