(() => {
  const patternNode = document.getElementById('pattern-data');
  if (!patternNode) return;

  const pattern = JSON.parse(patternNode.textContent);
  const screen = {
    atlassian: {
      windowbar: 'Northstar Design · Sprint 12',
      context: '产品设计组 · Sprint 12', search: '查找事项或状态', section: '冲刺事项', action: '创建事项',
      metrics: [['未完成事项', '16', '3 项已逾期'], ['本周完成', '12', '较上周 +4'], ['冲刺进度', '68%', '还剩 4 天']],
      rows: [['DS-248 · 统一弹窗焦点顺序', '进行中'], ['DS-241 · 表格空状态规范', '待评审'], ['DS-230 · 更新图标索引', '已完成'], ['DS-226 · 表单错误提示', '待开始'], ['DS-219 · 断点检查清单', '进行中']],
    },
    carbon: {
      windowbar: 'IBM Cloud · Platform overview',
      context: 'Platform services · us-east-1', search: '搜索服务名称或状态', section: '服务健康状态', action: '注册服务', createdLabel: 'New service · draft',
      metrics: [['在线服务', '18 / 20', '2 项需要关注'], ['待确认告警', '02', '最早 11 分钟前'], ['本周部署', '34', '最近 7 天']],
      rows: [['API Gateway · edge-prod', '正常'], ['Customer Data Pipeline', '延迟 4 分钟'], ['Identity Service · auth-02', '正常'], ['Billing Worker · queue-03', '正常'], ['Search Index · region-1', '待检查']],
    },
    discord: {
      windowbar: 'Design Club · Community',
      context: '设计交流站 · 248 人在线', search: '搜索频道或消息', section: '活跃频道', action: '创建频道',
      metrics: [['在线成员', '248', '当前服务器'], ['未读频道', '07', '最近 24 小时'], ['本周新帖', '132', '覆盖 18 个频道']],
      rows: [['# 设计系统 · 14 条新消息', '刚刚'], ['# 动效研究 · 5 条新消息', '2 分钟前'], ['# 每周分享 · 下周主题征集', '今天'], ['# 灵感收集 · 新增 3 条链接', '18 分钟前'], ['# 作品互评 · 等待回应', '昨天']],
    },
    linear: {
      windowbar: 'Northstar · Linear workspace',
      context: '产品设计组 · Cycle 08', search: '搜索 issue 或项目', section: '我的待办', action: '新建 Issue',
      metrics: [['待处理', '09', '分配给我'], ['进行中', '16', '4 项等待反馈'], ['本周已合并', '24', '覆盖 3 个项目']],
      rows: [['UI-248 · 弹窗键盘焦点管理', '进行中'], ['UI-241 · 筛选器空状态', '待开始'], ['UI-230 · 移动端导航收敛', '待评审'], ['UI-224 · 日期范围选择', '进行中'], ['UI-218 · 按钮加载反馈', '待开始']],
    },
    notion: {
      windowbar: 'Northstar Workspace',
      context: '产品设计 · 最近更新', search: '搜索页面和内容', section: '最近编辑', action: '新建页面',
      metrics: [['进行中的研究', '06', '2 页今天更新'], ['本周新增页面', '12', '来自 4 位成员'], ['待整理摘录', '03', '阅读清单']],
      rows: [['产品设计周记 · 03/18', '刚刚编辑'], ['设计系统变更记录', '今天 09:12'], ['用户访谈 · 第 4 场', '昨天'], ['移动端导航参考', '周五'], ['无障碍审查清单', '周四']],
    },
    polaris: {
      windowbar: '北岸商店 · Shopify Admin',
      context: '北岸商店 · 最近 30 天', search: '搜索订单或商品', section: '待处理订单', action: '查看订单',
      metrics: [['今日销售额', '¥18,420', '较昨日 +6.4%'], ['未发货订单', '12', '最早下单 08:16'], ['低库存商品', '04', '需补货']],
      rows: [['#10582 · 手冲滤杯套装', '待发货'], ['#10579 · 山形分享壶', '已付款'], ['#10571 · 岩灰滤纸 02', '待拣货'], ['#10563 · 榉木量匙', '待发货'], ['#10558 · 冷萃分享瓶', '已发货']],
    },
    primer: {
      windowbar: 'weepwood / ui-vault',
      context: 'weepwood / ui-vault · main', search: '搜索仓库和 Pull Request', section: '需要关注', action: '创建分支', createdLabel: 'ui-vault · new branch',
      metrics: [['待审核 PR', '08', '3 项等待你'], ['未关闭 Issue', '21', '最近更新 12 分钟前'], ['CI 失败', '02', '均来自 preview']],
      rows: [['ui-vault · refine style atlas', 'Review required'], ['rare-interactions · keyboard states', 'Checks passing'], ['design-notes · content audit', 'Draft'], ['ui-foundation · token cleanup', 'Checks passing'], ['demo-gallery · mobile focus', 'Review required']],
    },
    apple: {
      windowbar: '资料库',
      context: '资料库 · 最近使用', search: '搜索文稿',
      feature: ['最近打开', '产品设计手册', '上次打开：今天 09:24 · 第 6 章 / 导航结构'],
      tiles: ['产品设计手册', '研究记录', '界面原型'],
    },
    fluent: {
      windowbar: 'Workspaces · 今日安排',
      context: '工作区 · 周一，3 月 18 日', search: '搜索应用、文件和设置',
      feature: ['今日安排', '设计系统评审', '10:30 · 会议室 2 · 还有 3 项待办'],
      tiles: ['评审材料', '共享文档', '设计任务'],
    },
    spotify: {
      windowbar: 'Made for you',
      context: '为你推荐 · 根据最近收听', search: '搜索歌曲、艺人或专辑',
      media: ['专为此刻挑选', ['雨天爵士', '午夜电台', '无声工作室']],
    },
    figma: {
      windowbar: 'Northstar Design · Components',
      context: 'Northstar Design System · Draft', search: '搜索页面、图层或组件',
      editor: true,
    },
    vscode: {
      windowbar: 'ui-vault · styles',
      context: 'ui-vault · src / styles', search: '在文件中搜索',
      code: ['const activeOrders = [', '  { id: "SO-261122-0824", status: "待发货" },', '  { id: "SO-261122-0821", status: "待审核" },', '  { id: "SO-261122-0816", status: "退款中" },', '];', '', 'const filterOrders = (orders, query = "") =>', '  orders.filter(order => order.id.includes(query));', '', 'export function getVisibleOrders(orders, filters) {', '  const result = filterOrders(orders, filters.query);', '  return filters.status', '    ? result.filter(order => order.status === filters.status)', '    : result;', '}', '', 'export default getVisibleOrders;'],
    },
  }[pattern.id];

  if (!screen) return;
  const vscodeSources = {
    'client-demo.js': screen.code || [],
    'reference-shell.css': ['.client-content-first {', '  display: flex;', '  flex-direction: column;', '  min-height: 100vh;', '}', '', '.ca-appnav {', '  flex: 0 0 216px;', '  width: 216px;', '}', '', '@media (max-width: 570px) {', '  .ca-appnav { width: 100px; }', '}'],
    'tokens.json': ['{', '  "colorPrimary": "#1677ff",', '  "colorBgLayout": "#f5f6f8",', '  "borderRadius": 6,', '  "controlHeight": 34', '}'],
    'index.html': ['<main class="client-content">', '  <section class="demo">', '    <div class="ca-editor">', '      <div class="ca-code">', '        <h1>Style Atlas</h1>', '      </div>', '    </div>', '  </section>', '</main>'],
  };
  const renderEditorCode = (lines) => {
    const code = document.querySelector('.ca-code');
    if (!code) return;
    const nodes = lines.flatMap((line, index) => {
      const number = document.createElement('span');
      number.textContent = String(index + 1).padStart(2, '0');
      const text = document.createElement(index === 0 ? 'em' : 'p');
      text.textContent = line || ' ';
      if (index === 0) text.id = 'editor-title';
      return [number, text];
    });
    code.replaceChildren(...nodes);
    const last = code.lastElementChild;
    if (last) { last.id = 'editor-count'; last.classList.add('ca-code-hi'); }
  };
  const set = (selector, value) => {
    const node = document.querySelector(selector);
    if (node && value != null) node.textContent = value;
  };
  // The shared shell is used only by the twelve simulated clients.
  const input = document.getElementById('sample-search');
  const title = document.getElementById('active-title');
  const context = document.querySelector('.ca-appheading small');
  const navs = [...document.querySelectorAll('[data-nav]')];
  const toggles = [...document.querySelectorAll('#toggle-search, #search-main')];
  const items = '[data-item], [data-tile], [data-track]';
  const status = document.createElement('div');
  status.id = 'search-status';
  status.setAttribute('role', 'status');
  input.after(status);
  input.hidden = true;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = screen.search;
  input.setAttribute('aria-label', screen.search);
  input.setAttribute('aria-describedby', status.id);
  set('.ca-windowbar > span:nth-child(2)', screen.windowbar);

  let active = 0;
  let opener;
  let onView = () => {};
  let onSelect = () => {};
  let onCreate;
  let onStep;
  const visible = selector => [...document.querySelectorAll(selector)].filter(el => !el.closest('[hidden]'));
  function select(node) {
    const type = node.matches('[data-tile]') ? '[data-tile]' : node.matches('[data-track]') ? '[data-track]' : '[data-item]';
    document.querySelectorAll(type).forEach(item => {
      const selected = item === node;
      item.setAttribute('aria-pressed', String(selected));
      if (type === '[data-tile]') item.classList.toggle('on', selected);
      if (type === '[data-item]') item.classList.toggle('active', selected);
    });
    onSelect(node);
  }

  function filter() {
    const term = input.value.trim().toLowerCase();
    for (const node of document.querySelectorAll(items)) {
      const text = (node.dataset.search || node.textContent).toLowerCase();
      node.hidden = !text.includes(term);
    }
    const matches = visible(items);
    status.textContent = !term ? '' : matches.length
      ? '找到 ' + matches.length + ' 项，按回车打开首项'
      : '没有匹配项，请换个关键词';
    for (const button of document.querySelectorAll('[data-track-step]')) {
      button.disabled = visible('[data-track]').length < 2;
    }
    return matches;
  }

  function search(open, button) {
    input.hidden = !open;
    for (const toggle of toggles) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-controls', input.id);
      toggle.setAttribute('aria-label', open ? '收起搜索' : input.placeholder);
    }
    if (open) {
      opener = button;
      input.focus();
    } else {
      input.value = '';
      filter();
    }
  }

  function setNav(index) {
    active = index;
    navs.forEach((node, i) => {
      node.classList.toggle('selected', i === index);
      node.setAttribute('aria-pressed', String(i === index));
    });
    title.textContent = pattern.nav[index];
    context.textContent = screen.context;
    search(false);
    onView(index);
    filter();
  }

  toggles.forEach(toggle => toggle.addEventListener('click', () => search(input.hidden, toggle)));
  input.addEventListener('input', filter);
  document.addEventListener('keydown', event => {
    if (event.isComposing || input.hidden || event.target.closest('.reference-menu')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      search(false);
      opener?.focus();
    } else if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      const first = filter()[0];
      if (first) {
        first.focus();
        select(first);
      }
    }
  });
  navs.forEach((node, i) => node.addEventListener('click', () => setNav(i)));
  document.addEventListener('click', event => {
    const item = event.target.closest(items);
    if (item) select(item);
    const step = event.target.closest('[data-track-step]');
    if (step) onStep?.(Number(step.dataset.trackStep));
  });

  // Secondary views have their own local fixtures. Registration and other
  // actions must never change a currency total or an unrelated counter.
  const groups = {
    atlassian: [null, [['复用已有页面', '操作指南'], ['迭代计划模板', '模板'], ['交互验收清单', '规范']]],
    carbon: [[['Customer Data', '24 列'], ['Billing Events', '16 列'], ['Search Traffic', '9 列']],
      [['可用性月报', '99.9%'], ['事件响应', '23 分钟'], ['集群用量', '64%']]],
    discord: [[['# 设计系统 · 如何统一空状态？', '14 条消息'], ['# 动效研究 · 弹簧参数', '5 条消息']],
      [['设计系统 · 有人提及你', '刚刚'], ['每周分享 · 开放报名', '今天']]],
    linear: [null, [['设计系统', '进行中'], ['移动端适配', '评审中'], ['可用性测试', '计划中']]],
    notion: [[['产品设计手册', '设计组'], ['用户访谈记录', '研究组'], ['新成员指南', '团队']],
      [['今天的灵感', '今天'], ['待验证的交互假设', '昨天']]],
    polaris: [null, [['手冲滤杯套装', '余 9 套'], ['山形分享壶', '余 4 件'], ['岩灰滤纸 02', '余 17 包']]],
    primer: [[['#148 · 深色模式焦点', 'Open'], ['#142 · 完善断点示例', 'Open']],
      [['#146 · refine style atlas', 'Review required'], ['#144 · token cleanup', 'Checks passing']]],
  };

  function enableList() {
    const list = document.getElementById('item-list');
    const metrics = document.querySelector('.ca-metrics');
    const create = document.getElementById('new-item');
    create.textContent = screen.action;
    const notes = document.createElement('div');
    notes.className = 'ca-row-detail';
    notes.setAttribute('role', 'status');
    list.after(notes);
    function updateCards() {
      [...metrics.children].forEach((card, i) => {
        const [label, value, note] = screen.metrics[i];
        card.querySelector('small').textContent = label;
        card.querySelector('strong').textContent = value;
        card.querySelector('span').textContent = note;
      });
    }
    function render(rows) {
      list.replaceChildren(...rows.map(([label, state], i) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.dataset.item = String(i);
        row.dataset.search = label + ' ' + state;
        row.setAttribute('aria-pressed', String(i === 0));
        row.classList.toggle('active', i === 0);
        const symbol = pattern.id === 'discord' ? '#' : pattern.id === 'linear' ? '○' : '▤';
        for (const [tag, value] of [['span', symbol], ['span', label], ['small', state], ['span', '→']]) {
          const part = document.createElement(tag);
          part.textContent = value;
          if (value === symbol || value === '→') part.setAttribute('aria-hidden', 'true');
          row.append(part);
        }
        return row;
      }));
      notes.textContent = '';
    }
    onView = index => {
      const secondary = groups[pattern.id][index - 1];
      metrics.hidden = index !== 0;
      create.hidden = Boolean(secondary) || (index === 1 && pattern.id === 'polaris');
      set('.ca-sectionbar > strong', index === 0 ? screen.section : pattern.nav[index]);
      render(secondary || screen.rows);
    };
    onSelect = row => {
      notes.textContent = '已选中 ' + row.dataset.search;
    };
    input.addEventListener('input', () => { notes.textContent = ''; });
    let serial = screen.rows.length;
    const initial = screen.metrics[0][1];
    let created = 0;
    onCreate = () => {
      if (pattern.id === 'polaris') {
        setNav(1);
      } else {
        serial++;
        const labels = {linear: '新建 Issue', atlassian: '新建事项', discord: '新频道', notion: '未命名页面'};
        screen.rows.unshift([(screen.createdLabel || labels[pattern.id]) + ' ' + serial, '刚刚创建']);
        const increment = item => { item[1] = String(Number(item[1]) + 1).padStart(item[1].length, '0'); };
        if (pattern.id === 'linear' || pattern.id === 'atlassian') increment(screen.metrics[0]);
        if (pattern.id === 'notion') increment(screen.metrics[1]);
        if (pattern.id === 'carbon') {
          const [online, total] = initial.split(' / ').map(Number);
          created++;
          screen.metrics[0][1] = online + ' / ' + (total + created);
          screen.metrics[0][2] = '2 项需要关注，' + created + ' 项待配置';
        }
        updateCards();
        render(screen.rows);
      }
      select(list.firstChild);
      list.firstChild.focus();
    };
    updateCards();
  }

  function enableNative() {
    const tiles = [...document.querySelectorAll('[data-tile]')];
    const apple = pattern.id === 'apple';
    const views = apple ? [
      [screen.tiles, [screen.feature[2], '昨天 17:30 · 访谈与观察', '周一 14:00 · 导航草图']],
      [['研究记录', '设计周刊', '项目说明'], ['今天 10:12 · 第 4 次访谈', '昨天 15:32 · 第 18 期', '周一 14:00 · 版本 1.2']],
      [['界面原型', '色板指南', '图标清单'], ['导航草图 · 4 个页面', '浅色与深色 · 12 组色阶', '系统图标 · 32 个符号']],
    ] : [
      [screen.tiles, [screen.feature[2], '产品组 · 3 份文档已更新', '周五前 · 还有 3 项待办']],
      [['评审记录', '季度计划', '产品手册'], ['今天 11:15 · 会议记录', '昨天 15:30 · 团队共享', '周一 10:40 · 组件使用说明']],
      [['显示', '通知', '同步'], ['深浅模式跟随系统', '仅接收日程提醒', '已在 09:35 同步到此设备']],
    ];
    onSelect = node => {
      const index = Number(node.dataset.tile);
      set('#native-title', active === 0 && index === 0 ? screen.feature[1] : views[active][0][index]);
      set('.ca-feature p', views[active][1][index]);
    };
    onView = index => {
      tiles.forEach((tile, i) => {
        tile.dataset.search = views[index][0][i] + ' ' + views[index][1][i];
        tile.querySelector('strong').textContent = views[index][0][i];
      });
      set('.ca-feature small', index ? pattern.nav[index] : screen.feature[0]);
      select(tiles[0]);
    };
  }

  function enableMedia() {
    const tiles = [...document.querySelectorAll('[data-tile]')];
    const tracks = [...document.querySelectorAll('[data-track]')];
    const toggle = document.getElementById('play-toggle');
    let playing = false;
    let current = tracks[0];
    let playlist = 0;
    function syncPlayer() {
      const name = current.querySelector('.ca-track-name strong').textContent;
      set('#playing-title', (playing ? '播放中' : '已暂停') + ' · ' + name + ' / ' + screen.media[1][playlist]);
      toggle.setAttribute('aria-pressed', String(playing));
      toggle.textContent = playing ? 'Ⅱ 暂停' : '▶ 播放';
    }
    toggle.addEventListener('click', () => {
      playing = !playing;
      syncPlayer();
    });
    tiles.forEach((node, i) => {
      node.lastChild.textContent = screen.media[1][i];
      node.setAttribute('aria-pressed', String(i === playlist));
    });
    onView = index => {
      context.textContent = '静音交互示例 · 只演示播放状态';
      set('.ca-media h4', index === 0 ? screen.media[0] : pattern.nav[index]);
      set('.ca-track-list h4', index === 1 ? '最近播放' : '接下来播放');
      document.querySelector('.ca-media').hidden = index === 1;
      document.querySelector('.ca-track-list').hidden = index === 2;
      syncPlayer();
    };
    onSelect = node => {
      if (node.matches('[data-tile]')) playlist = Number(node.dataset.tile);
      else current = node;
      syncPlayer();
    };
    onStep = delta => {
      const choices = visible('[data-track]');
      const i = choices.indexOf(current);
      if (!choices.length) return;
      const start = i === -1 ? (delta > 0 ? -1 : 0) : i;
      select(choices[(start + delta + choices.length) % choices.length]);
    };
  }

  function enableCanvas() {
    const editor = document.querySelector('.ca-editor');
    editor.classList.add('ca-figma-editor');
    editor.innerHTML = [
      '<div class="ca-tabs"><span class="on">Northstar.fig</span><button id="new-item" type="button">＋ 新建画板</button></div>',
      '<div class="ca-figma-canvas">',
      '  <aside class="ca-figma-layers" id="item-list"><strong>图层</strong></aside>',
      '  <div class="ca-figma-stage"><div class="ca-figma-artboard">',
      '    <small>DESIGN SYSTEM / 01</small><h4>按钮与表单</h4><p>基础组件 · 默认状态</p>',
      '    <button type="button" aria-pressed="false">主要操作</button>',
      '    <input class="ca-figma-input" aria-label="修改示例按钮文本" placeholder="修改按钮文本" maxlength="28" autocomplete="off">',
      '  </div></div>',
      '  <aside class="ca-figma-inspector"><strong>属性</strong><span id="layer-name"></span>',
      '    <span>圆角　8 px</span><span>填充　#625BFF</span></aside>',
      '</div>',
    ].join('');
    const layers = editor.querySelector('#item-list');
    const sample = editor.querySelector('.ca-figma-artboard button');
    const field = editor.querySelector('.ca-figma-input');
    const defaults = ['页面 / Components', 'Frame / Buttons', 'Text / Label', 'Input / Default'];
    const views = [defaults, ['按钮组件', '标签组件', '输入框组件'], ['组件说明', '命名规范', '颜色与圆角']];
    const captions = ['组件总览', '按钮与表单', '文字与标签', '输入框'];
    function append(label, index) {
      const layer = document.createElement('button');
      layer.type = 'button';
      layer.dataset.item = String(index);
      layer.setAttribute('aria-pressed', 'false');
      layer.textContent = label;
      layers.append(layer);
      return layer;
    }
    onSelect = layer => {
      const i = Number(layer.dataset.item);
      set('#layer-name', layer.textContent);
      set('.ca-figma-artboard h4', !active && captions[i] ? captions[i] : layer.textContent);
      set('.ca-figma-artboard small', 'DESIGN SYSTEM / ' + String(i + 1).padStart(2, '0'));
      set('.ca-figma-artboard p', pattern.nav[active] + ' · ' + layer.textContent);
      sample.setAttribute('aria-pressed', 'false');
    };
    onView = index => {
      layers.replaceChildren(layers.firstElementChild);
      layers.firstElementChild.textContent = pattern.nav[index];
      const options = views[index].map(append);
      select(options[index === 0 ? 1 : 0]);
    };
    onCreate = () => {
      if (active) setNav(0);
      const label = 'Frame / Untitled ' + (defaults.length + 1);
      const layer = append(label, defaults.length);
      defaults.push(label);
      select(layer);
      layer.focus();
    };
    field.addEventListener('input', () => {
      sample.textContent = field.value.trim() || '主要操作';
    });
    sample.addEventListener('click', () => {
      const pressed = sample.getAttribute('aria-pressed') !== 'true';
      sample.setAttribute('aria-pressed', String(pressed));
      set('.ca-figma-artboard p', pressed ? '已按下 · 再按一次恢复' : '默认状态');
    });
  }

  function enableEditor() {
    const list = document.getElementById('item-list');
    const terminal = document.querySelector('.ca-terminal');
    const toggle = document.getElementById('toggle-terminal');
    const currentFile = document.getElementById('active-file-name');
    const tab = currentFile.closest('button');
    tab.replaceChildren(currentFile);
    tab.title = '定位到当前文件';
    tab.addEventListener('click', () => {
      search(false);
      list.querySelector('[aria-pressed="true"]')?.focus();
    });
    terminal.id = 'sample-terminal';
    toggle.setAttribute('aria-controls', terminal.id);
    toggle.addEventListener('click', () => {
      terminal.hidden = !terminal.hidden;
      toggle.setAttribute('aria-expanded', String(!terminal.hidden));
      toggle.textContent = terminal.hidden ? '显示终端' : '隐藏终端';
    });
    let next = list.children.length;
    const files = [...list.children];
    for (const file of files) {
      file.dataset.search = [file.dataset.file, ...vscodeSources[file.dataset.file]].join(' ');
    }
    const extensions = ['格式化工具', '颜色预览', '代码检查'].map((label, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = label;
      item.dataset.item = String(i);
      item.dataset.extension = ['统一缩进与空格', '在 CSS 色值前显示预览', '保存时检查类型'][i];
      return item;
    });
    onSelect = row => {
      const file = row.dataset.file;
      currentFile.textContent = file || row.textContent;
      tab.setAttribute('aria-label', '定位到 ' + currentFile.textContent);
      renderEditorCode(file ? vscodeSources[file] : [row.textContent, '', '示例扩展 · 已启用', row.dataset.extension]);
    };
    onView = index => {
      const extensionsOpen = index === 2;
      list.replaceChildren(...(extensionsOpen ? extensions : files));
      document.querySelectorAll('.ca-tree-folder').forEach(el => { el.hidden = extensionsOpen; });
      const label = extensionsOpen ? '搜索示例扩展' : screen.search;
      input.placeholder = label;
      input.setAttribute('aria-label', label);
      toggles.forEach(toggle => toggle.setAttribute('aria-label', label));
      document.getElementById('new-item').hidden = extensionsOpen;
      const entry = list.querySelector('[aria-pressed="true"]') || list.firstElementChild;
      select(entry);
      if (index === 1) search(true, navs[1]);
    };
    onCreate = () => {
      const file = 'untitled-' + (++next) + '.ts';
      const row = document.createElement('button');
      row.type = 'button';
      row.dataset.item = String(next);
      row.dataset.file = file;
      row.textContent = file;
      vscodeSources[file] = ['// ' + file, '', 'export {};'];
      row.dataset.search = vscodeSources[file].join(' ');
      files.push(row);
      list.append(row);
      select(row);
      row.focus();
    };
  }

  if (screen.metrics) enableList();
  if (screen.feature) enableNative();
  if (screen.editor) enableCanvas();
  if (screen.code) enableEditor();
  if (screen.media) enableMedia();
  if (onCreate) {
    document.getElementById('new-item').addEventListener('click', () => {
      search(false);
      onCreate();
    });
  }
  setNav(0);
})();
