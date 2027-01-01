// Demo 的渲染函数只作为人工核对依据。给动态列表的原容器补最小文字结构，
// 不运行脚本，不从脚本中求值，不在夹具中指定测量结果或主题颜色。
import fieldFixtures from './field-fixtures.json' with {type: 'json'};

const option = '<b>选项</b><span>说明</span>';
// 第 72 批。金额列沿用各页的 span、b 或表格单元格结构。
const quoteTotal = (label, amount) => '<li class="total"><span>' + label + '</span><span>' + amount + '</span></li>';
const choice = '<label class="choice"><input type="radio">选择</label>';
// 第 29 批。静态与脚本生成的分段键使用同一套按钮和选中态检查。
export const segmentedButtonLabs = `
  ballpit card-swap click-spark decay-card dock-magnify floating-panel flowing-menu gooey-nav hyperspeed
  image-trail infinite-menu lanyard magnet-lines meta-balls navigation-menu pixel-trail ribbons
  scramble-text splash-cursor threads timer
`.trim().split(/\s+/).map(id => id + '-lab');
const tick = '<span class="tick">✓</span>';
const day = '<button class="day" role="gridcell">15</button>';
const difficulty = '<button class="act" data-difficulty="easy" aria-pressed="true">入门</button>';
const level = '<button class="act" data-level="1" aria-pressed="true">第一关</button>';
const puzzle = '<button class="act" data-puzzle="0" aria-pressed="true">题目一</button>';
const levelChip = '<button class="chip" data-level="easy" aria-pressed="true">入门</button>';
const gridCell = '<div role="row"><button class="cell" role="gridcell"></button></div>';
const clueGrid = '<div role="row"><div class="clue col" role="columnheader"><span>15</span></div></div>' +
  '<div role="row"><div class="clue row" role="rowheader"><span>3</span><span>5</span></div>' +
  '<button class="cell" role="gridcell"></button></div>';
const digitKey = '<button data-digit="1">1<small>剩 5</small></button>';
// 每条进度各有一个当前步骤。法律咨询进入文书阶段后仍显示已结束的咨询进度。
function orderSteps(labels, current) {
  return '<ol class="steps">' + labels.map((label, i) => {
    const state = i === current ? ' class="now" aria-current="step"' : i < current ? ' class="done"' : '';
    return '<li' + state + '>' + label + '</li>';
  }).join('') + '</ol>';
}
// 订单的标题和说明包在同一层内，圆标是它们的兄弟节点。
function detailedStages(wrapper) {
  return '<ol class="stages">' + ['done', 'now'].map((state, i) =>
    '<li class="' + state + '"><span class="dot">' + (i ? '2' : '✓') + '</span><' + wrapper +
    '><b>进度</b><span>说明</span></' + wrapper + '></li>').join('') + '</ol>';
}
const filterChip = '<button class="chip" aria-pressed="true">筛选</button>';
const serviceOption = '<button class="option" aria-pressed="true">' + option + '</button>';
const availableSlot = '<button class="slot" aria-pressed="true">' + option + '</button>';
const slotRow = '<tr><th scope="row">10:00</th><td><button class="slot free" aria-pressed="false">10:00<small>可约</small></button></td>' +
  '<td><button class="slot taken" disabled>10:00<small>已约</small></button></td></tr>';
const pickedSlot = '<tr><th scope="row">14:00</th><td><button class="slot picked" aria-pressed="true">14:00<small>已选</small></button></td></tr>';
const senior = rate => '<span><b>姓名<span class="tag">资深</span></b><span>说明</span><span class="price">' + rate + '</span></span>';
const addon = '<div class="addon on"><div>' + option + '</div><button class="act" data-addon aria-pressed="true">移除</button></div>';
const lesson = {'#packages': serviceOption, '#addons': filterChip, '#slots': availableSlot};
// 默认取刚下单的进度。试听完成后，试听与正式课各保留一个当前阶段。
// 第 74 批。课包折算与洗护时长在合计行首列，末列为整单金额。
function lessonQuote(summary, total, addon, grooming = false) {
  const pack = grooming
    ? '<b>基础洗护</b><span>洗澡吹干与基础梳理 · 基础价 ×1</span>'
    : '<b>10 节课时包</b><span>95 折 · 共 10 节</span>';
  return {
    '#packages': '<button type="button" class="option" aria-pressed="true">' + pack + '</button>',
    '#addons': '<button type="button" class="chip" aria-pressed="false">' + addon + '</button>',
    '#slots': '<button type="button" class="slot" aria-pressed="true"><b>12月30日 周三 10:30</b><span>可约</span></button>',
    '#quote': '<table><tbody><tr class="total"><td>合计（' + summary + '）</td><td>' + total + '</td></tr></tbody></table>'
  };
}

const filterChoices = labels => labels.map((label, i) =>
  '<button type="button" class="chip" aria-pressed="' + (i === 0) + '">' + label + '</button>').join('');

function bookedStages(labels, current = 0) {
  return '<div class="stages">' + labels.map((label, i) => {
    const state = i === current ? ' now' : i < current ? ' done' : '';
    return '<span class="stage' + state + '"' + (i === current ? ' aria-current="step"' : '') + '>' + label + '</span>';
  }).join('') + '</div>';
}
const practiceStages = bookedStages(['待上课', '陪练中', '反馈中', '已完成']);
const practice = '<button class="task" aria-pressed="true">' + option + '</button>';
function calendarEntries() {
  return ['产品', '设计', '工程', '个人'].flatMap(owner => ['', ' conflict'].map(variant =>
    '<button class="event split' + variant + '" data-owner="' + owner + '" aria-pressed="false"><span class="event-title">名称</span>' +
    '<span class="event-meta">09:00–10:30</span>' + (variant ? '<span class="conflict-badge">冲突</span>' : '') + '</button>')).join('');
}
const fixtures = {
  'accordion': {'#stage': '<div class="acc"><div class="acc-item"><h3 class="acc-head">' +
    '<button class="acc-btn" aria-expanded="true">参观指南<span class="acc-tag"></span></button></h3></div>' +
    '<div class="acc-item"><h3 class="acc-head"><button class="acc-btn" aria-disabled="true" aria-expanded="false">' +
    '团体接待如何申请？<span class="acc-tag">暂不可用</span></button></h3></div></div>'},
  'activity-rings': {...fieldFixtures['activity-rings-lab'],
    '#metrics': '<div class="metric"><div class="top"><b>活动</b><span class="val">560 / 600 千卡 · 93%</span></div>' +
      '<div class="note">还差 40 千卡</div></div>',
    '#stats': '<div class="stat"><b>3 / 7 天</b><span>三环全部达标</span></div>',
    '#days': '<button class="day" data-day="0" aria-pressed="true" aria-label="周一 12月1日">' +
      '<b>一</b>1日<span class="dot" aria-hidden="true"></span></button>',
    '#metric-tabs': '<button data-metric="move" aria-pressed="true">活动</button>',
    '#trend': '<div class="goalline"><span>目标 600千卡</span></div><button class="col" data-trend-day="0" aria-pressed="true">' +
      '<span class="num">520</span><span class="fill"></span><span class="lab">一</span></button>'},
  'angle-slider': {'#snapChips': '<button class="chip" data-snap-step="1" aria-pressed="true">1° 精确</button>',
    '#directionChips': '<button class="chip" data-direction-index="1" aria-pressed="false">东北</button>'},
  'anchor-nav': {'#navlist': '<li><button class="navitem current" data-sec="0" aria-current="true"><span class="no">1</span><span>章节</span><span class="done">已读</span></button></li>' +
    '<li><button class="navitem" data-sec="1"><span class="no">2</span><span>下一章</span><span class="done"></span></button></li>'},
  'alert-dialog': {'#action-list': '<div class="action-row done"><div class="meta"><b>确认动作 <span class="tag warn">已执行</span></b></div>' +
    '<button class="act" aria-pressed="true">确认动作</button></div>'},
  'audio-waveform': {'#chapters': '<button class="chapter" aria-pressed="false">章节</button>', '#ruler': '<span>0:00.0</span>'},
  'avatar-group': {'#stage': '<div class="avatar"><i class="dot"></i></div><div class="chip"><i class="dot"></i></div>'},
  'appliance-repair': {'#applianceChips': filterChip, '#faultOptions': serviceOption, '#orderBox': detailedStages('span'),
    '#slotGrid': '<button class="slot" aria-pressed="true"><b>今天 10:00</b><span>可约</span></button>',
    '#quoteList': '<li class="total"><span>预估维修区间</span><b>¥80.00 – ¥1,150.00</b></li>'},
  'breadcrumb': {'#stage': '<nav class="crumb-bar"><ol class="crumbs">' +
    '<li class="crumb"><a class="crumb-link" href="#crumb-home" data-kind="crumb">首页</a></li>' +
    '<li class="crumb"><span class="ellipsis-wrap"><button class="ellipsis-btn" aria-expanded="true">…</button>' +
    '<span class="crumb-menu" role="menu"><button class="menu-item" role="menuitem"><span>目录</span><span class="lv">第 2 级</span></button></span></span></li>' +
    '<li class="crumb"><span class="current" data-kind="current" aria-current="page">当前页</span></li></ol></nav>'},
  'calligraphy': {...lessonQuote('折合每节 ¥85.50', '¥855.00', '笔画精讲包 +¥129.00'), '#chars-area': practice,
    '#order': bookedStages(['待点评', '点评中', '已反馈'], 1)},
  'car-maintenance': {'#vehicleChips': '<button type="button" class="chip" data-vehicle="sedan" aria-pressed="true">虚构家轿 A <small>1.5L 自然吸气 · 2021 款</small></button>', '#slotTable': slotRow + pickedSlot,
    ...fieldFixtures['car-maintenance-lab'], '#orderBody': orderSteps(['已预约', '接车', '检测', '施工', '质检', '交车'], 2),
    '#quoteList': quoteTotal('应付（模拟）', '¥3110.00'),
    '#shopGrid': '<button class="shop" aria-pressed="true">' + option + '<span class="price">工时 ¥120.00/小时</span></button>'},
  'coding': {'#level-chips': filterChip,
    '#problems': '<button type="button" class="option" aria-pressed="true" data-problem="c1"><b>两数之和</b><span>入门 · 数组 / 哈希表 · 通过率 72%</span></button>',
    '#code-stats': '共 5 行 · 65 字符（仅页面内存）',
    '#progress': '<p class="hint">题单已通过 0/8 题，进度 0%。</p>',
    '#judge': bookedStages(['排队', '编译', '运行用例', '完成'], 2)},
  'cascade-tree': {
    '#statusLine': '当前已选 <strong>2</strong> 个叶子类目。',
    '#treeRoot': '<div class="row is-focused" role="treeitem" tabindex="0" aria-expanded="true" aria-checked="true">' +
      '<button class="chev" tabindex="-1" aria-hidden="true"></button><span class="box" aria-hidden="true">✓</span>' +
      '<span class="label">内容运营</span><span class="meta">2 / 2</span></div>',
    '#chipBox': '<span class="chip">节点<button aria-label="移除节点">×</button></span>'
  },
  'character-mix': {'#slotHair': '<button class="act" aria-pressed="true">发型</button>', '#slotSkin': '<button class="swatch" aria-label="肤色" aria-pressed="true"></button>'},
  'chart-brush': {'#chart': '<svg><circle class="point"></circle><text class="selection-label">第1天 18:00 – 第2天 18:00</text></svg>',
    '#stat-peak-time': '第2天 17:00',
    '#detail-list': '<div class="detail-row is-selected"><span>第2天 17:00</span><span class="detail-bar"><i></i></span><span>163 次</span></div>'},
  'checkbox-group': {'#stage': '<div class="group" role="group">' +
    '<div class="chk parent" role="checkbox" tabindex="0" aria-checked="mixed"><span class="box">–</span>' +
    '<span>订阅</span><span class="cnt">已选 1 / 2 · 半选</span></div>' +
    '<div class="chk leaf" role="checkbox" tabindex="0" aria-checked="true"><span class="box">✓</span><span>气温</span></div>' +
    '<div class="chk leaf" role="checkbox" tabindex="0" aria-checked="false"><span class="box"></span><span>风速</span></div>' +
    '<div class="chk leaf" role="checkbox" tabindex="-1" aria-checked="false" aria-disabled="true"><span class="box"></span><span>土壤湿度</span></div></div>'},
  'color-picker': {
    ...fieldFixtures['color-picker-lab'],
    '#presets': '<button class="swatch" data-preset="0"><span class="chip"></span><span class="nm">告警红</span><span class="hx">#D12A1A</span></button>',
    '#banners': '<div class="banner"><div class="meta"><span class="tag pass">纸面白 · 通过</span></div></div>',
    '#contrast-table': '<tr><td><span class="tag fail">未达</span></td></tr>',
    '#suggestions': '<div class="cell"><span class="chip"></span><span class="nm">互补色</span><span class="hx">#C67B10</span></div>'
  },
  'chess': {'#levels': levelChip, '#filters': filterChip, '#board': '<button class="cell light"><span class="piece">♟</span></button><button class="cell dark last"></button>',
    '#puzzles': '<button class="puzzle" aria-pressed="true"><b>残局</b><span class="tag">入门</span><span>一步将杀</span></button>'},
  'clipboard': {
    ...fieldFixtures['clipboard-lab'],
    '#durationChips': '<button class="chip" data-ms="1000" aria-pressed="true">1 秒</button>'
  },
  'count-up': fieldFixtures['count-up-lab'],
  'collab-cursor': {'#presence': '<div class="peer"><div class="acts"><button data-follow aria-pressed="true">跟随</button><button data-toggle aria-pressed="false">离线</button></div></div>',
    '#doc': '<p class="para"><span class="pnum">¶1</span><span class="caret local"><span class="flag">我</span></span>' +
      '<span class="seg">正文</span><span class="caret"><span class="flag">阿岚</span></span></p>'},
  'count-badge': fieldFixtures['count-badge-lab'],
  'combobox': {'#comboListbox': ['', ' is-highlighted'].map(c => '<li class="combo-option' + c + '" role="option" aria-selected="' + Boolean(c) + '"><span class="opt-name">名称</span><span class="opt-code">ID</span><span class="opt-group">组</span></li>').join('')},
  'command-palette': {
    '#list': '<div class="hl show"></div><div class="group" role="group"><span class="glabel">Actions</span>' +
      '<button class="item on" role="option" aria-selected="true"><span class="ibox"></span>' +
      '<span class="label">Invite teammate<span class="alias">· 邀请</span></span>' +
      '<span class="keys" aria-hidden="true"><kbd>Ctrl</kbd><kbd>⇧</kbd><kbd>I</kbd></span><span class="enter"></span></button></div>' +
      '<div class="empty" role="status"><div>No results for <b>“xyz”</b></div><span>Try another keyword, or press esc to clear</span></div>',
    '#toast': '<i></i>Ran <b>Invite teammate</b>'
  },
  'number-input': {
    '#decimalChips': '<button class="chip" aria-pressed="true">0 位</button>',
    '#stepChips': '<button class="chip" aria-pressed="true">×1</button>',
    '#unitChips': '<button class="chip" aria-pressed="true">件</button>'
  },
  'signature-pad': {'#widthChips': '<button class="chip" aria-pressed="true">3.5px</button>'},
  'marquee': {'#item-btns': '<button class="act" aria-pressed="true">公告</button>',
    '#stage-readout': '位移 0px / 单份总宽 2202px · 已行 0px · 速度 90px/s'},
  // 第 48 批的滑杆均在静态 HTML 中，只补脚本生成的当前与可切换标语。
  'typewriter': {'#stage-readout': '第 1 / 4 句 · 可见 15 / 15 字 · 本句已用 0ms / 周期 4015ms',
    '#phrase-btns': [1, 2, 3, 4].map(i =>
    '<button type="button" class="act" aria-pressed="' + (i === 1) + '">第 ' + i + ' 句</button>').join('')},
  'carousel': {
    '#track': '<div class="slide" role="group" aria-roledescription="slide" aria-label="春雾 · 山间观测台（第 1 张，共 6 张）">' +
      '<span class="slide-count">1 / 6</span><div class="slide-text"><h3>春雾 · 山间观测台</h3></div></div>',
    '#dots': '<button class="dot" data-dot="0" aria-disabled="true" aria-label="春雾 · 山间观测台">1</button>' +
      '<button class="dot" data-dot="1" aria-label="夏夜 · 银河季">2</button>'
  },
  'connect-four': {'#difficulty-row': difficulty, '#droprow': '<button class="dropbtn" data-col="0" aria-label="在第 1 列落子">↓</button>', '#board': gridCell},
  'equal-height': {'#col-btns': '<button class="act" data-cols="auto" aria-pressed="true">自动断点</button>',
    '#board': '<article class="card" tabindex="0" data-index="0"><h3>示例商品</h3><div class="foot"><span class="price">¥99</span><span class="meta">自然 158 · 行高 198</span></div></article>'},
  'magnetic-hover': {'#stage': [
    ['primary', '主按钮 · 开始体验'], ['card', '卡片 · 山野灵感'], ['badge', '圆形徽章 · 新'],
    ['chip', '标签条 · 限时活动'], ['card', '方卡 · 图库'], ['wide', '横幅 · 订阅']
  ].map(([kind, label]) => '<button class="mag ' + kind + '" aria-label="' + label +
    '（虚构元素）"><span class="lbl">' + label + '</span></button>').join('')},
  'masonry': {
    '#col-switch': '<button class="act" data-cols="2" aria-pressed="true">2 列</button>',
    '#board': '<div class="col"><article class="mcard" tabindex="0"><div class="head"><span class="badge">#1</span>' +
      '<span class="topic">山间晨雾</span><button class="del" aria-label="删除卡片" tabindex="-1">×</button></div>' +
      '<div class="preview"></div><div class="meta">第 1 列 · 高 72px · 虚构占位</div></article></div>'
  },
  'memory-match': {'#board': '<div role="row"><button class="tile" role="gridcell"><span class="glyph">?</span></button></div>'},
  'mental-math': {
    '#types': '<button class="chip" data-type="addsub" aria-pressed="true">加减</button>',
    '#levels': '<button class="chip" data-level="1" aria-pressed="true">入门</button>',
    '#pad': '<button type="button" data-key="1" aria-label="1">1</button>',
    '#checkin-row': '<button class="act" data-checkin="15" disabled>打卡 15 分钟</button>',
    '#wrong-list': '<div class="wrong-item"><span>1 + 2</span><span class="muted">答案 3</span><button class="act" data-remove>移出</button></div>'
  },
  'nonogram': {'#puzzle-switch': puzzle, '#board': clueGrid},
  'nonogram-race': {'#puzzle-switch': puzzle, '#board': clueGrid},
  'rhythm-tap': {'#difficulty-row': difficulty, '#hitrow': ['D', 'F', 'J', 'K'].map((key, i) =>
    `<button class="hitbtn" type="button" data-lane="${i}" aria-label="敲击第 ${i + 1} 轨，键 ${key}"><b>${key}</b>第 ${i + 1} 轨</button>`).join('')},
  'sliding-puzzle': {'#board': '<div role="row"><button class="tile" role="gridcell">1</button></div>'},
  'sokoban': {'#level-row': level},
  'sticky-footer': {'#presets': '<button class="act" data-preset="short" aria-pressed="true">短 · 2 段</button>'},
  'sudoku-race': {
    '#puzzle-switch': puzzle,
    // 填对、给定和提示数字都能被选中。填错会被拦下，不会留下错误数字。
    '#board': '<div role="row">' + ['', ' given', ' hinted'].map((state, i) =>
      '<button role="gridcell" class="cell' + state + ' selected" aria-selected="true">' + (i + 1) + '</button>').join('') + '</div>',
    '#pad': digitKey
  },
  'whack-mole': {'#difficulty-row': difficulty, '#board': '<div role="row"><button class="hole" role="gridcell">1</button></div>'},
  'counseling': {'#approachChips': filterChoices(['全部', '认知行为', '人本主义', '精神动力', '家庭系统']),
    '#priceChips': filterChoices(['不限', '¥350 以内', '¥450 以内', '¥600 以内']),
    '#areaChips': filterChip, '#modeGrid': serviceOption, '#slotTable': slotRow + pickedSlot,
    '#durationGrid': '<button class="option" aria-pressed="true"><b>50 分钟</b><span>咨询费 ¥420.00</span></button>',
    '#quoteList': quoteTotal('应付（模拟）', '¥420.00'),
    '#counselorGrid': '<button class="counselor" aria-pressed="true">' + senior('¥680.00 / 50 分钟起') + '</button>', ...fieldFixtures['counseling-lab'],
    '#orderBody': orderSteps(['待咨询', '咨询中', '咨询结束'], 1)},
  'coupon-promo': {
    '#cart': fieldFixtures['coupon-promo-lab']['#cart'],
    '#promos': [
      ['digital60', '数码品类券', 'ok', '可叠加', '数码类满 ¥400 减 ¥60', '还差 ¥1.00 达门槛', '—'],
      ['fr500', '满减活动 · 满 500 减 90', 'exclusive', '活动限一档', '全场满 ¥500 减 ¥90', '已达门槛', '-¥90.00']
    ].map(([id, name, kind, rule, description, gap, amount]) => {
      const met = amount !== '—';
      return '<div class="promo' + (met ? '' : ' ineligible') + '"><label class="check-target">' +
        '<input type="checkbox" checked id="promo-' + id + '"></label><div class="pbody">' +
        '<label class="pname" for="promo-' + id + '">' + name + '<span class="chip ' + kind + '">' + rule + '</span></label>' +
        '<div class="pdesc">' + description + '</div><div class="gap' + (met ? ' met' : '') + '">' + gap + '</div></div>' +
        '<span class="pamount">' + amount + '</span></div>';
    }).join(''),
    '#notice': '<button id="replace-promo">替换</button><button>保留原券</button>'
  },
  'dance-course': {...lessonQuote('折合每节 ¥114.00', '¥1140.00', '动作精讲包 +¥199.00'), '#sections-area': practice,
    '#order': bookedStages(['待上课', '跟练中', '反馈中', '已完成'], 1), '#beat-track': '<button aria-pressed="true">1</button>'},
  'date-input': {'#cal-wrap': '<table class="cal"><tr><td class="sel">1</td><td>2</td></tr></table>',
    '#history': '<li><span class="hiso">2026-12-10</span><span class="tag live">ISO 格式</span><span class="tag armed">在口径内</span></li>'},
  'email-thread': fieldFixtures['email-thread-lab'],
  'day-night': {
    '#frames': '<button class="frame" data-frame="2"><span class="chip"></span><span class="nm">黎明</span><span class="tm">07:30</span></button>',
    '#speeds': '<button class="act" data-speed="normal" aria-pressed="true">常速 · 20/s</button>'
  },
  'desktop-shell': {...fieldFixtures['desktop-shell-lab'], '#commands': '<button class="command-item">命令<small>说明</small></button>'},
  // 第 58 批。当前变更的增删行与行内高亮分别使用不同的底色。
  'diff-viewer': {'#stats': '<span class="stat-add">+13</span> <span class="stat-del">−9</span>',
    '#hunkReadout': '变更 1 / 8', '#ctxVal': '3 行',
    '#panes': ['del', 'add'].map(kind =>
    '<div class="pane"><table class="diff"><tbody><tr class="' + kind + ' current"><td class="no">1</td>' +
    '<td class="code">版本 <span class="word-' + kind + '">' + (kind === 'del' ? '旧' : '新') +
    '</span></td></tr></tbody></table></div>').join('')},
  'drop-upload': {'#queue': '<li class="item"><div class="ops"><button class="btn small">暂停</button></div></li>'},
  'electric-border': {'.card': '<button class="act">选项</button>'},
  'faceted-filter': {
    ...fieldFixtures['faceted-filter-lab'],
    '#tag-list': '<button class="tagbtn" aria-pressed="true">标签<span class="cnt">2</span></button>',
    '#chip-row': '<span class="chip">标签<button type="button" aria-label="移除筛选：标签">×</button></span>',
    '#result-grid': '<article class="card"><div class="meta"><span class="badge">组件</span>' +
      '<span class="badge cur">手工精选</span><span class="minichip">动效</span></div>' +
      '<div class="foot"><span>热度 90</span><span>更新 2026-12-01</span></div></article>'
  },
  'feed': {'#feed': '<button class="act" aria-pressed="true">当前条目</button>',
    '#item-table': '<tr><td>1</td><td>条目</td><td><span class="tag live">正在读</span></td><td class="num">1 / 3</td></tr>'},
  // 第 51 批。值机步骤和复盘棋谱各保留一个真实当前项，避免把选中标记套在整组按钮上。
  'flight-checkin': {'#steps': '<li><button type="button" data-step="0" class="done"><span class="no">✓</span>确认行程</button></li>' +
    '<li><button type="button" data-step="1" aria-current="step"><span class="no">2</span>选座</button></li>' +
    '<li><button type="button" data-step="2" disabled><span class="no">3</span>行李额度</button></li>' +
    '<li><button type="button" data-step="3" disabled><span class="no">4</span>确认与登机牌</button></li>',
    '#panel': fieldFixtures['flight-checkin-lab']['#panel'] + '<button class="seat">1A</button>'},
  'flip-grid': {'#filters': filterChoices(['全部', '动效', '布局', '组件', '风格'])},
  'go-game': {
    '#controls': '<button class="act">停一手</button><button class="act primary">重开一局</button>',
    '#options': levelChip, '#board': '<button class="point" role="gridcell"><span class="ghost"></span></button>',
    '#moves': '<ol><li tabindex="0" class="now">黑 D4</li><li tabindex="0">白 F6</li></ol>'
  },
  'eyewear': {'#shapeChips': filterChip, '#orderBox': detailedStages('div'),
    '#frameOptions': '<button class="option" aria-pressed="true"><b>云杉圆框 · ¥699.00</b><span>圆框 / 钛 · 评分 4.8</span></button>',
    '#lensOptions': '<button class="option" aria-pressed="true"><b>1.56 基础 · ¥299.00</b><span>低度数日常选择（演示）</span><span>最大厚度粗估 3.20 mm</span></button>',
    '#slotGrid': '<button class="slot" aria-pressed="true"><b>10:00</b><span>可约 · 门店</span></button>',
    '#quoteList': quoteTotal('合计（整数分试算）', '¥1128.00')},
  'fitness-live': {
    '#stage': '<div class="stage"><div class="danmaku-static"><ul aria-label="弹幕列表（减少动效静止呈现）">' +
      '<li>示例弹幕</li></ul></div></div>',
    '#follow': '<ol class="moves"><li class="now"><span aria-hidden="true">▶</span>' +
    '<span class="grow"><b>动态热身</b><span>5 分钟 · 进行中</span></span></li></ol>',
    '#schedule': '<button class="act" data-reserve aria-pressed="true">取消预约</button>'},
  'florist': {'#addonChips': filterChip, '#styleOptions': serviceOption,
    '#slotGrid': '<button class="slot" aria-pressed="true"><b>10:00–12:00</b><span>可约</span></button>',
    '#dateChips': '<button class="chip" aria-pressed="true">配送日期 <span class="tag">节日 ×1.2</span></button>', '#orderBox': detailedStages('span'),
    '#packOptions': '<button class="option" aria-pressed="true"><b>精致礼盒</b><span>硬质礼盒 + 丝带 · ¥39.00</span></button>',
    '#quoteList': quoteTotal('合计', '¥171.00'),
    '#stemBox': '<div class="stem"><div class="name"><b>红玫瑰</b><span>主花 · 经典款 · ¥8.00/支</span></div>' +
      '<div class="stepper"><button disabled>−</button><output aria-label="红玫瑰支数">0 支</output><button>+</button></div></div>'},
  'floating-panel': {'#panelStage': '<div class="fpanel"><div class="fpanel-bar">面板<span class="fpanel-z">z 1 · 第 4 位</span></div></div>'},
  'flow-graph': {'#edgeLayer': '<svg><path class="edge"></path></svg>',
    '#nodeLayer': '<article class="node selected" data-kind="task" tabindex="0"><div class="kind"><span class="dot"></span>审批</div><div class="label">直属主管审批</div><div class="desc">一级审批</div>' +
      '<button class="port in"></button><button class="port out pending" aria-pressed="true"></button></article>'},
  'gr8r-task-workbench': {'#visible-count': '(1)',
    '#task-board': '<section class="board-col"><h3>待处理 · 1</h3><div class="board-item">' +
    '<strong>核对设计稿</strong><small>重要</small><button type="button" data-toggle="1">标记已完成</button></div></section>'},
  'hover-card': {
    '#openDelayChips': '<button class="chip" data-ms="300" aria-pressed="true">300 ms</button>',
    '#closeDelayChips': '<button class="chip" data-ms="150" aria-pressed="false">150 ms</button>'
  },
  'import-mapping': {'#result': '<div><button class="btn" id="toggle-failed" aria-expanded="false">查看失败行清单</button></div>',
    '#preview-head': '<tr>' + ['姓名', '邮箱', '入职日期', '工号'].map(label =>
      '<th scope="col">' + label + ' <span class="req" aria-hidden="true">*</span><span class="sr-only">必填</span></th>').join('') + '</tr>',
    ...fieldFixtures['import-mapping-lab']},
  'kanban-drag': {'#board': '<section class="column"><div class="col-head"><h3>进行中</h3><span class="count">2 / 4</span><span class="wip">WIP 上限</span></div>' +
    '<div class="card-list"><article class="card"><div class="meta"><span class="tag">设计</span><span class="pts">3 点</span>' +
    '<button class="move-trigger">移动</button></div></article></div></section>'},
  'gantt': {'#gantt':
    '<div class="gantt-head"><div class="day-head today" aria-current="date"><span class="dow">今天</span><span class="date">12/10</span></div></div>' +
    '<button class="row-label" aria-pressed="true"><strong>任务</strong><b>关键</b><span>负责人 · 日期</span></button>' +
    '<button class="row-label" aria-pressed="true"><strong>任务</strong><b class="conflict">冲突</b><span>负责人 · 日期</span></button>' +
    ['产品', '设计', '工程', '运营'].flatMap(owner => ['', ' conflict'].map(state =>
      '<button class="bar selected' + state + '" aria-pressed="true" data-owner="' + owner + '">' +
      '<span class="bar-face"><span class="bar-title">任务</span><span class="bar-percent">35%</span><span class="bar-progress"></span></span></button>'
    )).join('')},
  'gomoku': {
    '#status-line': '<strong><span class="turn-dot black" aria-hidden="true"></span>轮到你（黑棋） · 已下 2 手</strong>',
    '#difficulty-chips': levelChip,
    '#coords': '<span>A</span>', '#row-nums': '<span>15</span>',
    '#board': '<button role="gridcell" class="point"><span class="ghost"></span></button>' +
      '<button role="gridcell" class="point occupied black win"><span class="ghost"></span><span class="stone">5</span></button>',
    '#moves': '<ol><li><button type="button" data-index="1" aria-current="true">黑 H8</button></li>' +
      '<li><button type="button" data-index="2" aria-current="false">白 H9</button></li></ol>'
  },
  'gooey-nav': {'#gooeyNav': '<button class="nav-item" aria-current="true">首页</button>' +
    '<button class="nav-item" aria-current="false">航线</button>'},
  'guitar-practice': {...lessonQuote('折合每节 ¥76.00', '¥760.00', '和弦图谱包 +¥99.00'), '#sections-area': practice,
    '#order': practiceStages,
    '#fretboard': '<button class="marker">○<span class="tfinger">目标○</span></button>' +
      '<button class="fret target"><span class="dot"></span><span class="tfinger">1指</span></button>',
    '#progression': '<span class="step now">C</span>'},
  'hex-minesweeper': {'#progress-info': '安全格已揭开 22 / 31（71%）。',
    '#levels': levelChip, '#board': '<button class="hex"><span class="face"></span></button><button class="hex open"><span class="face">1</span></button>'},
  'housekeeping': {'#layoutChips': filterChip, '#addonGrid': addon, '#slotTable': slotRow + pickedSlot,
    '#svcGrid': '<button class="svc" aria-pressed="true">' + option + '<span class="price">¥45.00/小时</span></button>',
    '#quoteList': quoteTotal('应付（模拟）', '¥157.50'),
    '#orderBody': orderSteps(['已下单', '派单中', '已接单', '已完成'], 1)},
  'hover-preview-list': {'#projectList': '<li class="project is-active"><button class="project-row" type="button" aria-expanded="false">' +
    '<span class="index">01</span><span class="project-main"><span class="project-name">项目</span>' +
    '<span class="project-desc">说明</span></span><span class="meta">设计<br>2026</span>' +
    '<span class="arrow" aria-hidden="true">→</span></button></li>'},
  'image-crop': {'#ratios': '<button class="ratio" data-value="0" aria-pressed="false">自由</button>' +
    '<button class="ratio" data-value="1" aria-pressed="true">1:1</button>'},
  'inline-edit': {
    '#fields': '<div class="field"><div class="view"><button class="edit-btn">编辑</button></div></div>' +
      '<div class="field"><div class="editor"><button class="btn primary">保存</button><button class="btn">取消</button></div></div>'
  },
  'isometric-icon': {
    '#isometricIconStage': '<button class="icon-tile" aria-pressed="true"><span class="tile-name">名称</span></button>',
    '#categoryChips': '<button class="chip" aria-pressed="true">全部<span class="chip-count">14</span></button>',
    '#sizeChips': '<button class="chip" aria-pressed="false">尺寸</button>',
    '#themeSwatches': '<button class="swatch" aria-pressed="true" aria-label="主题"></button>'
  },
  'legal-consult': {'#yearsChips': filterChoices(['不限', '5 年以上', '10 年以上', '15 年以上']),
    '#fieldChips': filterChip, '#modeGrid': serviceOption, '#slotTable': slotRow + pickedSlot,
    '#durationGrid': '<button class="option" aria-pressed="true"><b>30 分钟</b><span>咨询费 ¥300.00</span></button>',
    '#quoteList': quoteTotal('应付（模拟）', '¥300.00'),
    '#lawyerGrid': '<button class="lawyer" aria-pressed="true">' + senior('¥500.00 / 30 分钟起') + '</button>',
    '#orderBody': orderSteps(['待咨询', '咨询中', '咨询结束'], 2) +
      orderSteps(['材料收集中', '初稿', '修订', '定稿'], 0) + fieldFixtures['legal-consult-lab']['#orderBody']},
  // 第 59 批。连连看用符号显示图案，名称由网格单元的可访问标签提供。
  'link-match': {'#progress-info': '用时 00:10 · 已消除 0 对 · 尝试 0 次 · 最高连击 0 · 洗牌 0 次',
    '#board': '<div role="row"><button class="tile sel" role="gridcell" tabindex="0" aria-selected="true" aria-label="星星">' +
    '<span class="face s1">★</span></button><button class="tile" role="gridcell" tabindex="-1" aria-selected="false" aria-label="月亮">' +
    '<span class="face s2">☾</span></button></div>'},
  'listbox': {'#listbox': '<div class="opt focused" role="option" aria-selected="true" tabindex="0">' +
    '<span class="check" aria-hidden="true">✓</span><span>林远</span><span class="shift">白班</span></div>' +
    '<div class="opt" role="option" aria-selected="false" tabindex="-1">' +
    '<span class="check" aria-hidden="true">✓</span><span>周宁</span><span class="shift">夜班</span></div>' +
    '<div class="opt" role="option" aria-selected="false" aria-disabled="true" tabindex="-1">' +
    '<span class="check" aria-hidden="true">✓</span><span>徐静</span><span class="shift">白班 · 外出培训</span></div>'},
  'logo-loop': {'#loopTrack': '<div class="set set-a"></div>'},
  'logo-wall': {'#catChips': '<button class="chip" data-cat="all" aria-pressed="true">全部<span class="chip-count">18</span></button>',
    '#logoWall': '<button class="logo-tile" aria-pressed="true"><span class="lockup"><span class="wm-name wm-round">线团</span>' +
      '<span class="wm-latin">XIANTUAN</span></span><span class="tile-cat">时尚</span></button>'},
  'map-cluster': {
    '#listCount': '120 家',
    '#markerLayer': '<button class="cluster">2</button><button class="cluster large">12</button><button class="cluster huge">24</button>',
    '#storeList': '<button class="store-item selected" role="option" aria-selected="true"><span class="store-dot"></span>' +
      '<span><span class="store-name">店铺</span><br><span class="store-meta">北岭 · 服务 · 09:00–21:00</span></span><span class="store-rating">★ 4.2</span></button>'
  },
  'mention-completion': {'#summary': '<span class="none">已提及（去重 1 人）：</span><span class="tag">@苏晴</span>',
    '#popup': '<div class="hint">↑↓ 选择 · Enter/Tab 确认 · Esc 关闭（保留文本）</div>' +
    '<button class="opt" id="mention-opt-lin-xiaoman" role="option" aria-selected="true"><span class="avatar" aria-hidden="true"></span>' +
    '<span><span class="name">林小满</span><span class="role"> · 产品设计</span></span><span class="ini">lxm</span></button>'},
  'merge-conflict': {'#readout': '当前冲突：<strong>第 1 / 4 处</strong><br>未解决：<strong>4 处</strong>',
    '#segments': '<div class="common" role="group" aria-label="双方一致段">[service]</div>' +
    '<section class="conflict" tabindex="0" aria-label="冲突 1：标题，未解决"><div class="conflict-head"><h3>冲突 1 · 标题</h3>' +
    '<span class="badge">未解决</span><span class="hint">请选择接受哪一侧</span></div></section>' +
    fieldFixtures['merge-conflict-lab']['#segments']},
  'message-motion': {'#messages': '<article class="message"><div class="bubble" tabindex="0" role="group" aria-label="对方：收到">' +
    '<p>收到</p><small>14:20</small><span class="reaction">💙</span></div><div class="message-actions">' +
    '<button aria-label="回复这条消息"><svg class="lucide-demo-icon" aria-hidden="true"></svg></button>' +
    '<button aria-label="切换表情反馈" aria-pressed="true"><svg class="lucide-demo-icon" aria-hidden="true"></svg></button></div></article>'},
  'minesweeper': {'#progress-info': '安全格已揭开 6 / 71（8%）。',
    '#levels': levelChip, '#board': '<div role="row"><button class="cell" role="gridcell" tabindex="-1" aria-selected="false"></button>' +
    [1, 2, 3, 4, 5, 6, 7, 8].map(n =>
      '<button class="cell open' + (n === 1 ? ' selected' : '') + '" role="gridcell" tabindex="' + (n === 1 ? 0 : -1) +
      '" aria-selected="' + (n === 1) + '"><span class="n' + n + '">' + n + '</span></button>').join('') + '</div>'},
  'number-merge': {'#progress-info': '用时 00:10 · 空格 14 · 目标 2048，当前最大块 2。'},
  'meter': {'#stage': '<div class="meter-block"><button class="act" aria-pressed="true">读数配置</button></div>',
    '#item-table': '<tr><td>读数</td><td>90</td><td>高段</td><td><span class="tag ok">最优</span></td></tr>'},
  // 日期范围和单个日程可分别选中。四类日程都放在所属日期的事件层中。
  'month-calendar': {'#grid': '<div class="week" role="row">' +
    '<div class="cell today selected" role="gridcell" aria-selected="true"><span class="dnum">7</span></div>' +
    '<div class="cell selected" role="gridcell" aria-selected="true"><span class="dnum">8</span></div>' +
    '<div class="cell" role="gridcell" aria-selected="false"><span class="dnum">9</span><div class="event-layer">' +
    ['work', 'meet', 'deadline', 'leave'].map(c =>
      '<button class="event-bar cat-' + c + '" aria-pressed="false">事件</button>').join('') +
    '<button class="more-btn" aria-expanded="false">+1</button></div></div></div>'},
  'moving-service': {'#addonGrid': addon, '#slotTable': slotRow + pickedSlot,
    '#quoteList': quoteTotal('应付（模拟）', '¥608.00'),
    '#itemGrid': '<div class="item on"><div><b>三人沙发</b><span>2.2m³ · 65kg/件</span></div>' +
      '<span class="stepper" role="group" aria-label="三人沙发数量"><button data-item="sofa" data-delta="-1" aria-label="减少三人沙发">−</button>' +
      '<b>1</b><button data-item="sofa" data-delta="1" aria-label="增加三人沙发">＋</button></span></div>',
    '#orderBody': orderSteps(['打包', '装车', '运输', '卸货', '验收'], 2),
    '#vehicleGrid': '<button class="vehicle" aria-pressed="true"><b>车型<span class="tag">推荐</span></b><span>说明</span><span class="price">¥198.00 起</span></button>' +
      '<button class="vehicle" aria-pressed="false"><b>小型车<span class="tag over">装不下</span></b></button>'},
  'multi-cursor': {'#editor': '<div class="line current"><span class="no">1</span><span class="text">文本</span></div>'},
  'online-meeting': {
    '#stageMain': '<div class="grid"><div class="tile"><span class="role">主持人</span><span class="flags"><span class="flagtxt">举手</span></span>' +
      '<span class="nm">林晓彤</span><span class="meta">正在发言</span></div></div>',
    '#msgs': '<div class="msg other"><div class="who">林晓彤</div>稍后我把压测报告链接发到群里。</div>',
    '#pager': '<button class="ghost" id="pagePrev" disabled>上一页</button><button class="ghost" id="pageNext">下一页</button>',
    '#controls': '<button class="ctl off" id="ctlMic" aria-pressed="false">已静音<span class="st">M</span></button>' +
      '<button class="ctl" id="ctlCam" aria-pressed="true">视频<span class="st">V</span></button>' +
      '<button class="ctl" id="ctlShare" aria-pressed="false" disabled>共享<span class="st">他人共享中</span></button>' +
      '<button class="ctl" id="ctlHand" aria-pressed="true">举手<span class="st">已举手 · H</span></button>' +
      '<button class="ctl" id="ctlChat" aria-pressed="false">聊天<span class="unread">1</span><span class="st">C</span></button>' +
      '<button class="ctl leave" id="ctlLeave">离开<span class="st">结束参会</span></button>'
  },
  'permission-matrix': {
    ...fieldFixtures['permission-matrix-lab'],
    '#change-list': '<li><span class="tag add">新增</span><span>编辑者 · 发布内容</span></li>'
  },
  // 已到达偏好页再返回资料页。当前步禁用，偏好仍可跳转，确认尚未解锁。
  'multi-step-form': {'#progress':
    '<li class="is-current"><button type="button" class="step-btn" disabled aria-current="step"><span class="step-dot">1</span><span class="step-label">资料</span></button></li>' +
    '<li><button type="button" class="step-btn"><span class="step-dot">2</span><span class="step-label">偏好</span></button></li>' +
    '<li><button type="button" class="step-btn" disabled><span class="step-dot">3</span><span class="step-label">确认</span></button></li>',
    '.panel': choice},
  'music-practice': {...lesson, '#order': practiceStages,
    '#piece-area': '<div class="sections"><button class="section" aria-pressed="true"><b>第 1 小节</b><span>已练熟</span></button></div>'},
  'navigation-menu': {
    '#topbar': '<button type="button" class="nav-trigger" id="nav-trigger-visit" aria-controls="nav-panel-visit" aria-expanded="true" data-open="true">参观<span class="caret" aria-hidden="true">▾</span></button>' +
      '<button type="button" class="nav-trigger" id="nav-trigger-exhibit" aria-controls="nav-panel-exhibit" aria-expanded="false" data-open="false">展览<span class="caret" aria-hidden="true">▾</span></button><a class="nav-plain" href="#tickets">票务</a>',
    '#viewport': '<div class="nav-panel w-wide is-active" id="nav-panel-visit" role="region" aria-label="参观菜单"><div class="panel-inner"><div class="panel-grid">' +
      '<a class="panel-link" href="#visit/园区地图"><strong>园区地图</strong><span>温室、花径与观景台分布</span></a></div></div></div>' +
      '<div class="nav-panel w-mid" id="nav-panel-exhibit" role="region" aria-label="展览菜单"><div class="panel-inner"><div class="panel-grid">' +
      '<a class="panel-link" href="#exhibit/当前展览"><strong>当前展览</strong><span>正在展出的三个主题展</span></a></div></div></div>'
  },
  'notification-center': {
    '#groups': '<ul class="items">' + ['is-unread', 'is-read'].map((state, i) =>
      '<li tabindex="' + (i ? '-1' : '0') + '" class="item ' + state + (i ? '' : ' is-selected') + '">' +
      '<label class="item-check"><input type="checkbox" aria-label="选择通知"' + (i ? '' : ' checked') + '></label>' +
      '<div class="item-main"><div class="item-title">通知</div><div class="item-body">内容更新</div>' +
      '<div class="item-meta"><span class="chip">评论</span><span>今天</span></div></div>' +
      '<div class="item-actions"><button>删除</button></div></li>').join('') + '</ul>',
    '#cntAll': '12', '#cntUnread': '5', '#cntRead': '7'
  },
  'one-stroke': {'#level-row': level, '#board': '<button class="node current" data-node="a" aria-label="节点 A，当前节点">A</button>'},
  'online-course': {...fieldFixtures['online-course-lab'], '#progress-count': '已完成 0 / 12 节',
    '#catalog': '<div class="chapter-head"><h3>第 1 章 · 动效基础</h3><span class="pct">0 / 3 节</span></div><ul class="lessons">' +
    '<li><button type="button" class="lesson" aria-current="true"><span class="st" aria-hidden="true">○</span>' +
    '<span class="tt">为什么界面需要动效</span><span class="kind">▶ 演示 · 8 分钟</span></button></li>' +
    '<li><button type="button" class="lesson" aria-current="false"><span class="st" aria-hidden="true">○</span>' +
    '<span class="tt">时长与缓动曲线</span><span class="kind">▤ 图文 · 6 分钟</span></button></li></ul>'},
  'order-timeline': {'#timeline': '<li class="node current"><span class="dot" aria-hidden="true">●</span>' +
    '<button type="button" class="node-btn" aria-current="step"><span class="name">干线运输</span>' +
    '<span class="chip current">进行中</span><span class="when">预计 12月8日 02:00</span></button></li>'},
  'packet-journey': {'#nodes': '<g class="node"><text class="node-name">客户端</text><text class="node-role">发起请求</text></g>',
    '#stations': '<button class="station-btn" data-index="0" aria-current="true" aria-label="跳到第 1 站：客户端">1. 客户端</button>'},
  // 第 50 批。与 renderPager 的首屏一致，保留原生上/下一页按钮，只有当前页带指示线。
  'pagination': {'#page-window': '<button type="button" class="pg" data-kind="page" data-page="1" aria-current="page" aria-label="第 1 页">1' +
    '<span class="page-marker" aria-hidden="true"></span></button>' +
    '<button type="button" class="pg" data-kind="page" data-page="2" aria-label="第 2 页">2</button>' +
    '<span class="gap" aria-hidden="true">…</span>' +
    '<button type="button" class="pg" data-kind="page" data-page="24" aria-label="第 24 页">24</button>'},
  'palette-context': {'#paletteRow': '<button class="act" aria-pressed="true">配色</button>', '#roleList': '<button class="role-row">正文</button>'},
  'painting': {...lessonQuote('折合每节 ¥95.00', '¥950.00', '构图精讲包 +¥129.00'), '#order': bookedStages(['待点评', '点评中', '已反馈']),
    '#steps-area': practice + '<button class="task now" aria-pressed="false"><b>构图</b><span>当前步骤</span></button>'},
  'personal-training': {'#coaches': '<button class="chip" aria-pressed="true">教练 · 力量训练 <small>评分 4.9</small></button>',
    '#pack': '<div class="packnum">8 <small>/ 20 节剩余</small></div>',
    '#schedule': '<tr><th scope="row">10:00</th><td><button class="slot free">10:00<small>可约</small></button></td>' +
      '<td><button class="slot mine" aria-pressed="true">10:00<small>✓ 已约</small></button></td>' +
      '<td><button class="slot wait" aria-pressed="true">10:00<small>候补中</small></button></td></tr>',
    '#bookings': '<div class="booking"><div class="info"><span class="tag">已约 · 距开课 24 小时 · 取消返还</span></div></div>'},
  'pet-adoption': {'#speciesChips': filterChip,
    '#resultCount': '共 12 只符合条件（名录 12 只）', '#favSummary': '收藏短名单 1/6 只：小满',
    '#stepBar': '<li class="done">1. 选择宠物</li><li aria-current="step">2. 基本信息</li><li>3. 居住条件</li><li>4. 确认承诺</li>',
    '#reviewList': '<li class="done"><span class="dot">✓</span>已提交</li><li class="current" aria-current="step"><span class="dot">2</span>资料审核</li>',
    '#petGrid': '<article class="card"><h3>小满<span class="badge">猫 · 公</span></h3>' +
      '<p class="meta">8 岁 · 中型 · 精力 ●○○○○</p><div class="row"><span class="fee">¥150</span><span class="wait">已等待 380 天</span></div>' +
      '<div class="row"><button class="act favorite" aria-pressed="true">已收藏</button>' +
      '<button class="act compare" aria-pressed="false">加入对比</button><button class="act jump">查看</button></div></article>'},
  'pet-boarding': {'#transport': filterChip,
    '#pets': [['ok', '疫苗有效'], ['warn', '疫苗即将到期'], ['bad', '疫苗已过期']].map(([state, label]) =>
      '<button class="card" aria-pressed="' + (state === 'ok') + '"><b>宠物<span class="tag ' + state + '">' + label + '</span></b></button>').join(''),
    '#rooms': '<button class="card" aria-pressed="true">' + option + '<span>接待：猫咪 · 体重上限 8kg · 共 4 间</span><span class="price-line">¥88.00 / 晚</span></button>',
    '#quote': '<tr><td>房费</td><td>¥352.00</td></tr><tr class="total"><td>总价<span class="sub">预付定金 30%：¥120.00</span></td><td>¥400.00</td></tr>',
    '#order': '<ol class="steps"><li class="now">已预订</li><li>入住中</li><li>待接回</li><li>已离店</li></ol>',
    ...fieldFixtures['pet-boarding-lab'],
    '#availability': '<button class="night within" aria-pressed="true"><span>12月1</span><b>2</b></button>'},
  'pet-grooming': {...lessonQuote('预计 105 分钟', '¥156.80', '指甲修剪 +¥20.00', true), '#order': bookedStages(['待接宠', '洗护中', '造型中', '待接回', '已完成']), '#care-area': practice},
  'pet-medical': {'#deptChips': filterChip, '#petOptions': serviceOption, '#orderBox': detailedStages('div'),
    '#visitOptions': '<button class="option" aria-pressed="true"><b>普通门诊 · ¥80.00</b><span>面诊评估（演示）</span></button>',
    '#slotGrid': '<button class="slot" aria-pressed="true"><b>10:00</b><span>可约 · 医生</span></button>',
    '#quoteList': quoteTotal('合计（整数分试算）', '¥210.00')},
  'progress-bar': {'#stage': '<div class="task"><div class="thead"><span class="tname">上传</span><span class="tag live">进行中 · 确定型</span></div></div>'},
  'photography': {...lesson, '#order': bookedStages(['待拍摄', '拍摄中', '选片中', '精修中', '已交付'], 2),
    '#proofs-area': '<div class="proofs"><button class="proof" aria-pressed="true"><b>01 · 窗边</b>' +
      '<span class="light">清晨</span><span class="tag">✓ 已选</span></button></div>'},
  'piano-practice': {...lessonQuote('折合每节 ¥85.50', '¥855.00', '指法精讲包 +¥119.00'), '#order': practiceStages, '#beats': '<span class="beat accent on">1</span>',
    '#sections-area': practice + '<button class="task now" aria-pressed="false"><b>音阶</b><span>当前小节</span></button>',
    '#keyboard': '<div class="octave"><button class="key target"><span class="note">C4</span></button><button class="key black"><span class="note">C#4</span></button></div>'},
  'pinned-horizontal-scroll': {'#track': '<article class="exhibit is-current" data-index="0" aria-label="展品 1：盐田光谱"><div class="exhibit-body">' +
    '<p class="exhibit-index">EXHIBIT 01</p><h2 class="exhibit-name">盐田光谱</h2><p class="exhibit-desc">说明</p>' +
    '<p class="exhibit-meta">类别</p></div></article>',
    '#dots': '<button class="dot" data-index="0" aria-current="true" aria-label="跳到展品 1：盐田光谱">01</button>'},
  'particle-burst': {'#stage': '<button class="pb row" id="pb-row"><span class="lbl"><b>通知设置</b></span></button>'},
  'pivot-table': {'#zones': ['维度', '数值'].map((kind, i) =>
    '<span class="chip selected' + (i ? ' measure' : '') + '"><button data-field aria-pressed="true">字段<span class="kind">' +
    kind + '</span></button><button class="x" data-remove>×</button></span>').join('') +
    fieldFixtures['pivot-table-lab']['#zones']},
  'podcast-queue': {
    '#chapters': '<li><button data-at="0" aria-current="false"><span class="at">00:00</span><span>开场</span></button></li>' +
      '<li><button data-at="420" aria-current="true"><span class="at">07:00</span><span>补给怎么带</span></button></li>',
    // 当前集可处于三种不同的下载状态，每种状态各取一行。
    '#queue': [['', '未下载'], [' dl', '下载中 50%'], [' done', '已下载']].map(([state, label]) =>
      '<li class="row current" tabindex="0"><span><span class="show">深夜电台</span><br>' +
      '<span class="title">城市夜跑者的补给站</span><br><span class="chip playing">当前集（已暂停）</span>' +
      '<span class="chip' + state + '">' + label + '</span><span class="meta">10:12 / 31:00</span></span><span class="ops">' +
      ['play', 'pin', 'later', 'remove'].map(op => '<button data-op="' + op + '">操作</button>').join('') + '</span></li>').join('') +
      '<li class="row" tabindex="0"><span class="ops"><button data-op="download">下载</button></span></li>'
  },
  'pose-reference': {'#cards': '<button class="card" aria-current="true"><span class="card-name">自然站立</span><span class="card-meta">站姿 · 入门</span></button>' +
    '<button class="card" aria-current="false"><span class="card-name">叉腰站立</span><span class="card-meta">站姿 · 入门</span></button>',
    '#library-count': '当前筛选 12 / 12 个', '#category-chips': filterChip, '#difficulty-chips': filterChip},
  'prescription-refill': {'#insuranceChips': filterChip,
    '#prescriptionGrid': [['ok', '有效'], ['warn', '临近截止'], ['bad', '已过期']].map(([state, label]) =>
      '<button class="card" aria-pressed="' + (state === 'ok') + '"><b>处方<span class="tag ' + state + '">' +
      label + '</span></b><span>开具日期</span></button>').join(''),
    '#reviewBody': '<ol class="steps"><li class="done">已提交</li><li class="now">药师审核中</li><li>审核结果</li></ol>',
    '#orderBody': '<ol class="steps"><li class="now">待配药</li><li>已打包</li><li>加急配送中</li><li>已送达</li></ol>',
    '#settlementTable': '<tr><td>药品合计<span class="sub">医保基数 ¥48.60</span></td><td>¥48.60</td></tr>' +
      '<tr class="total"><td>个人自付</td><td>¥48.60</td></tr>',
    ...fieldFixtures['prescription-refill-lab']},
  'price-range': {'#presets': '<button data-low="0" data-high="200" aria-pressed="true">200 元以内</button>'},
  'radio-group': {
    '#modeChips': '<button class="chip" data-mode="follow" aria-pressed="true">方向键即选中</button>',
    '#radioGroupStage': '<button class="option" role="radio" aria-checked="true" data-checked="true" data-focused="true">' +
      '<span class="radio-dot"></span><span class="option-main"><span class="option-name">标准快递<span class="pending-tag">待确认</span></span>' +
      '<span class="option-desc">虚构承运商陆运，工作日派送</span></span><span class="option-meta"><strong>免运费</strong>3–5 天</span></button>' +
      '<button class="option" role="radio" aria-checked="false" data-checked="false" aria-disabled="true">' +
      '<span class="option-main"><span class="option-name">同城闪送<span class="badge">暂未开通</span></span></span></button>'
  },
  'renovation': {'#layoutChips': filterChip, '#modeOptions': serviceOption,
    '#quoteList': quoteTotal('预估总价', '¥85,709.78'),
    '#slotTable': slotRow + '<tr><th scope="row">14:00</th><td><button class="slot free picked" aria-pressed="true">14:00<small>已选</small></button></td></tr>',
    '#orderBox': '<ol class="stages"><li class="now"><span class="dot" aria-hidden="true">1</span><span><b>拆改</b><span>施工中，待验收</span></span></li></ol>',
    '#spaceGrid': '<button class="space" aria-pressed="true">' + option + '<span class="amt">¥12,800.00</span></button>',
    '#floor-plan': '<button data-room="l" data-kind="living" aria-pressed="true"><span>客厅</span><i aria-hidden="true"></i></button>'},
  'rental-viewing': {'#districtChips': filterChip, '#rentChips': filterChip,
    '#resultCount': '共 12 套（名录 12 套）', '#favSummary': '收藏短名单 1/6 套 · 对比 0/2 套',
    '#dayChips': '<button class="chip" aria-pressed="true">明天</button>',
    '#listingGrid': '<article class="card"><figure class="plan"><svg role="img" aria-label="房源户型占位图"></svg>' +
    '<figcaption>1室1厅1卫 · 42㎡ · 朝东</figcaption></figure><h3>房源<span class="badge">街区</span></h3>' +
    '<p class="meta">1室1厅1卫 · 42㎡ · 朝东 · 3/6 层 · 无电梯 · 地铁步行 12 分钟</p>' +
    '<div class="row"><span class="rent">¥2,100<small>/月 · 押1付一</small></span><span class="unit">¥50/㎡</span></div>' +
    '<div class="row"><button class="act" aria-pressed="true">★ 已收藏</button>' +
    '<button class="act" aria-pressed="false">加入对比</button></div></article>',
    '#slotGrid': '<button class="slot" aria-pressed="true">10:00<small>可选</small></button>'},
  'press-charge': {'#stage': '<button class="pc row" id="pc-record"><span class="fill" role="progressbar"></span>' +
    '<span class="lbl"><b>按住录制</b><span class="sub2">待机 · 0%</span></span></button>'},
  'rating': {'#stars': '<span class="star" data-star="0"><span class="base">★</span>' +
    '<span class="fillwrap" style="width:50%"><span class="fill">★</span></span>' +
    '<span class="half left" role="radio" data-value="0.5" aria-checked="true" tabindex="0" aria-label="0.5 星"></span>' +
    '<span class="half right" role="radio" data-value="1" aria-checked="false" tabindex="-1" aria-label="1 星"></span></span>'},
  'rare-interactions': {
    '#notificationList': '<li class="unread">组件规范已更新 · 5 分钟前</li>',
    '#toastHost': '<div class="toast-item" role="status"><div><b>操作完成</b><p>演示状态已更新。</p></div></div>'
  },
  'rich-text-toolbar': {
    '#editor': '<p><a href="#" data-placeholder="true">占位链接</a></p>',
    '#toolbar': '<div class="tool-group" role="group" aria-label="行内格式">' +
      '<button class="tbtn" data-cmd="bold" aria-pressed="true"><span class="glyph">B</span><span class="kbd">Ctrl+B</span></button></div>' +
      '<div class="tool-group" role="group" aria-label="段落与清除格式">' +
      '<button class="tbtn" data-cmd="heading" aria-pressed="true"><span class="glyph">H2</span></button></div>'
  },
  'magic-bento': {
    '#stageArea': '<article class="bento-card" data-card="fixture" data-selected="true">' +
      '<p class="kicker">Tide · 潮汐</p><p class="value">涨潮 2.4 米</p>' +
      '<p class="note">虚构读数：午后高潮提前二十分钟，内港水位平稳。</p></article>'
  },
  'ripple': {'#stage': '<button class="rip row" id="rip-row"><span class="lbl"><b>通知设置</b></span></button>'},
  'screenshot-beautify': {
    '#presetChips': '<span class="chip-wrap"><button class="chip" aria-pressed="true">预设</button><button class="del">×</button></span>',
    '#gradientSwatches': '<button class="swatch" aria-pressed="true" aria-label="渐变"></button>',
    '#ratioChips': '<button class="chip" aria-pressed="false">比例</button>'
  },
  'scroll-area': {'#modeChips': '<button class="chip" aria-pressed="true">常显</button>',
    '#lengthChips': '<button class="chip" aria-pressed="true">中篇 · 10 章</button>'},
  'scroll-snap': {'#dots': '<i class="on"></i><i></i>',
    '#stage-readout': '偏移 320px / 行程 1918px · 速度 0px/s · 最近吸附点距离 0px · 结算目标 320px（强制吸附）'},
  'search-suggest': {'#popup': '<div class="group-head"><button>清空</button></div>' +
    '<div class="option" role="option" aria-selected="false"><span class="kind">最近</span><span class="main">拖拽</span><button class="del">删除</button></div>' +
    '<div class="option active" role="option" aria-selected="true"><span class="kind">组件</span><span class="main"><mark>甘特</mark>图</span>' +
    '<span class="meta">任务 依赖 <mark>拖拽</mark> 排期</span></div><div class="empty"><button>清空输入看热门词</button></div>'},
  'select': {'#selectListbox': '<li class="select-option" role="option" aria-selected="true"><span class="opt-check" aria-hidden="true">✓</span>' +
    '<span class="opt-name">安澜港</span><span class="opt-key">AN</span><span class="opt-group">东汀</span></li>' +
    '<li class="select-option is-highlighted" role="option" aria-selected="false"><span class="opt-check" aria-hidden="true"></span>' +
    '<span class="opt-name">北汀港</span><span class="opt-key">BT</span><span class="opt-group">北岭</span></li>'},
  'seat-map': {
    '#seatMap': ['front', 'center', 'back'].map(zone =>
      '<div class="srow" role="row"><div role="gridcell"><button class="seat zone-' + zone + ' selected" aria-pressed="true">10</button></div>' +
      '<div role="gridcell"><button class="seat zone-' + zone + ' recommended">2</button></div>' +
      '<div role="gridcell"><button class="seat zone-' + zone + ' sold" aria-disabled="true">3</button></div></div>').join('') +
      '<div class="srow" role="row"><div role="gridcell"><button class="seat zone-center locked" aria-pressed="true" aria-disabled="true">8</button></div></div>',
    '#chips': '<span class="chip">A1<button aria-label="移除座位">×</button></span>'
  },
  'secondhand-inspection': {'#escrowSteps': '<li class="done"><span class="dot">✓</span><div><div class="t">买家付款托管</div></div></li>' +
    '<li class="current" aria-current="step"><span class="dot">2</span><div><div class="t">卖家发货</div><div class="d">卖家寄出并上传运单号</div></div></li>' +
    '<li><span class="dot">3</span><div><div class="t">买家验货确认</div></div></li>',
    '#phoneSvg': '<g class="marker"><circle r="11"></circle><text>1</text></g>',
    '#reportBody': '<tr><td>屏幕</td><td><span class="badge flaw">瑕疵</span></td><td class="note">轻微划痕</td><td>-2</td></tr>'},
  'segmented-control': {'#seg-track': '<div class="seg-indicator"></div>' +
    '<button type="button" class="seg" role="radio" aria-checked="true" tabindex="0">日视图</button>' +
    '<button type="button" class="seg" role="radio" aria-checked="false" tabindex="-1">周视图</button>' +
    '<button type="button" class="seg" role="radio" aria-checked="false" aria-disabled="true" tabindex="-1">季度</button>'},
  'smart-home': {
    '#stats': '<div class="stat"><b>965 W</b><span>当前总功率</span></div>' +
      '<div class="stat"><b>1.86 kWh</b><span>今日已用电（模拟）· 约 ¥1.12</span></div>',
    '#scenes': '<button class="scene" data-scene="movie" aria-pressed="true"><span class="key">2</span>' +
      '<b>观影模式</b><small>客厅调暗、窗帘关闭，电视插座通电</small></button>',
    ...fieldFixtures['smart-home-lab'],
    '#rules': '<div class="rule"><button class="switch" role="switch" aria-checked="false"></button></div>'
  },
  'sortable-table': {
    '#thead': '<tr><th scope="col" aria-sort="ascending"><button type="button" class="sort-btn sorted" data-sort="name">' +
      '<span>设备名称</span><span class="signal" aria-hidden="true"><span class="ind on">↑</span></span></button></th></tr>',
    '#tbody': '<tr data-id="dev-01" class="selected"><td><button type="button" class="row-select" aria-pressed="true">' +
      '<svg class="check" aria-hidden="true"></svg>巡天相机 A<span class="orig">原 #1</span></button></td>' +
      '<td>主站</td><td class="num">18.5°C</td><td class="num">42%</td><td class="num">2026-11-28</td></tr>'
  },
  'spreadsheet-formula': {
    // 选中单元格在编辑时切换底色，公式、普通值和自引用错误分别取样。
    '#grid': '<tr>' + [['selected', '1'], ['selected editing', '12'], ['formula selected', '3'],
      ['formula selected editing', '=A1+B1'], ['formula selected error refhl', '#CIRC!']].map(([state, value]) =>
      '<td role="gridcell" class="' + state + '" aria-selected="true"><button class="cell">' + value + '</button></td>').join('') + '</tr>',
    '#legend': '<span class="chip"><i></i>B2:D2<button type="button" data-goto="B2">定位</button></span>',
    '#errList': '<button data-goto="H2">H2 · #CIRC!</button>'
  },
  'sticky-scrollytelling': {'#step-dots': [1, 2, 3, 4, 5].map(step =>
    '<button type="button" aria-label="跳到第 ' + step + ' 步"' + (step === 1 ? ' aria-current="step"' : '') + '>' + step + '</button>').join('')},
  'sudoku': {
    '#pad': digitKey,
    '#levels': '<button class="chip" aria-pressed="true">入门</button>',
    '#puzzles': '<button class="puzzle" aria-pressed="true"><b>晨光一局</b><span>入门 · 给定 30 格 · 空格 51</span></button>',
    '#board': '<div role="row">' + ['', ' given', ' hinted', ' conflict', ' wrong', ' given conflict', ' hinted conflict']
      .map(state => '<button role="gridcell" class="cell selected' + state + '" aria-selected="true">5</button>').join('') +
      '<button role="gridcell" class="cell selected" aria-selected="true"><span class="notes"><i>3</i></span></button></div>'
  },
  'studio-project-workbench': {...fieldFixtures['studio-project-workbench'],
    '.file-list': '<button class="file-row" aria-current="true"><span class="file-icon"></span><span class="file-name">' +
      '<strong>品牌规范.fig</strong><small>设计稿 · 8 MB</small></span><span class="file-meta">今天</span><span class="file-meta file-date">文件</span></button>',
    '#command-list': '<button class="command-option" role="option" aria-selected="true"><svg aria-hidden="true"></svg>' +
      '<span>打开项目概览</span><small>导航</small></button>'},
  'switch-group': {'#stage': '<div class="group" role="group" aria-labelledby="glabel-device"><h2 id="glabel-device">设备控制</h2>' + [
    ['on', '降雨提醒', '降水开始前推送提醒', '已开启'],
    ['disabled', '夜灯', '从属总电源', '已停用（保留：开）'],
    ['pending', '自动生成日报', '延迟生效演示', '待生效 · 还剩 2 秒']
  ].map(([state, label, desc, status]) =>
    '<div class="sw' + (state === 'pending' ? ' pending' : '') + '" role="switch" aria-checked="true"' +
    (state === 'disabled' ? ' aria-disabled="true"' : '') + '>' +
    '<span class="track" aria-hidden="true"><span class="knob"></span></span><span class="meta"><span class="lab">' + label +
    '</span><span class="desc">' + desc + '</span></span><span class="st">' + status + '</span></div>').join('') + '</div>'},
  'slider': {'#stage': '<div class="slider-block"><div class="s-head"><span class="s-label" id="label-humidity">相对湿度</span></div>' +
    '<div class="track-wrap"><div class="track-rail"></div><div class="track-fill"></div>' +
    '<div class="thumb" id="thumb-humidity" role="slider" tabindex="0" aria-labelledby="label-humidity" ' +
    'aria-valuemin="0" aria-valuemax="100" aria-valuenow="55" aria-valuetext="55%"></div></div>' +
    '<div class="s-ticks"><button class="tick-label">50</button></div></div>',
    '#item-table': '<tr><td>目标温度</td><td>20°C</td><td><span class="tag live">在刻度上</span></td><td>60%</td></tr>' +
      '<tr><td>相对湿度</td><td>55.2%</td><td><span class="tag warn">未落刻度</span></td><td>55.2%</td></tr>'},
  'split-text': {'#presetRow': '<button class="act" type="button" aria-label="使用预置文案：让想法逐字亮起来">文案 1</button>'},
  'tabs': {'#stage': '<div class="tab-scroll"><div class="tablist" role="tablist">' +
    '<button class="tab" role="tab" aria-selected="true" aria-controls="panel-overview" id="tab-overview">总览</button></div></div>' +
    '<section class="panel" role="tabpanel" id="panel-overview" aria-labelledby="tab-overview"><h3>今日总览</h3></section>'},
  'tag-input': {'#chips': '<span class="chip">标签<button class="rm">×</button></span>'},
  'telehealth': {...fieldFixtures['telehealth-lab'], '#deptChips': '<button class="chip" aria-pressed="true">全部</button>', '#quickReplies': '<button class="chip">回复</button>',
    '#stepBar': '<li class="done">1 选医生</li><li aria-current="step">2 排队候诊</li><li>3 图文问诊</li><li>4 处方取药</li>',
    '#doctorList': ['<span class="badge">可接诊</span>', '<span class="badge busy">忙碌中</span>'].map((badge, i) =>
      '<button class="doctor" aria-pressed="' + (i === 0) + '"><span class="name">医生 · 主治医师</span><div class="meta">科室 · 评分</div>' +
      '<div class="row">' + badge + '<span class="meta">前方 2 人 · 约等 10 分钟</span><span class="fee">¥20.00</span></div></button>').join('')},
  'toast': {'#stack': ['info', 'success', 'warning', 'error'].map(kind =>
    '<div class="toast ' + kind + ' paused"><div class="t-meta"><span data-state>已暂停</span></div></div>').join('')},
  'time-input': {'#chips': '<button>09:30</button>', '#axis': '<div class="ticks"><span>00:00</span><span>12:00</span><span>24:00</span></div>',
    '#history': '<li><span class="hhm">09:30</span><span>上午</span><span class="tag live">24 小时制格式</span><span class="tag armed">在口径内</span></li>'},
  'treegrid': {'#item-table': '<tr><td>1</td><td>目录 <span class="tag live">焦点行</span></td></tr>'},
  'tooltip': {'#dash-stage': '<button class="trigger">提示</button>', '#per-stage': '<li class="per"><span class="st on">已打开</span></li>'},
  'two-way-stroke': {
    '#level-row': level, '#board': '<button class="node headA activeHead">A</button>',
    '#heads': '<div class="head-chip a active">笔头甲</div><div class="head-chip b">笔头乙</div>'
  },
  'typing': {'#lang-filters': filterChip, '#level-filters': filterChip, '#length-filters': filterChip,
    '#progress-info': '进度 3%，正确 0 字，击键 1 次，0 字/分钟。', '#checkin-info': '累计打卡 0 次、约 0 分钟。',
    '#texts': '<button class="text-card" aria-pressed="true"><b>晨间市集</b><span>中文 · 入门 · 32 字</span></button>',
    '#passage': '<span class="current">字</span>'},
  'vocabulary': {'#topics': '<button class="chip" aria-pressed="true">全部主题</button>',
    '#levels': '<button class="chip" aria-pressed="true">全部难度</button>'},
  'undo-history': {'#nodeCount': '3 个节点',
    '#timeline': '<button class="node current" role="option" aria-selected="true"><span class="dot"></span><span>移动</span>' +
    '<span class="merged">×2 已合并</span><span class="tag">分支 A</span><span class="meta">#3 · 1 图形</span></button>'},
  'video-timeline': {'#ruler': '<span>00:00.0</span><i></i>', '#tracks': [
    ['video', 'v1', '访谈段落', '12.0s · 源 00:04.0'], ['video', 'v2', '片头标题', '5.0s · 源 00:00.0'],
    ['text', 't1', '字幕：开场', '6.0s · 源 00:00.0'], ['audio', 'a1', '背景音乐', '38.0s · 源 00:00.0']
  ].map(([kind, track, name, duration]) =>
    '<div class="clip" role="button" tabindex="0" data-kind="' + kind + '" data-track="' + track + '">' +
    '<span>' + name + '</span><small>' + duration + '</small>' +
    '<span class="trim trim-l" data-trim="l"></span><span class="trim trim-r" data-trim="r"></span></div>').join('')},
  'virtual-scroll': {
    '#window': ['info', 'ok', 'warn', 'error'].map(level =>
      '<div class="row is-active" role="option" aria-selected="true">' +
      '<span class="seq">#10050 <span class="time">02:46:40</span></span>' +
      '<span class="level ' + level + '">' + level.toUpperCase() + '</span>' +
      '<span class="svc">api-gateway</span><span class="msg">请求处理完成</span><span class="log-id">ID 10000</span></div>'
    ).join('')
  },
  'week-schedule': {'#eventCount': '显示 <strong>22</strong> 个事件 · 隐藏 4 个',
    '#selectedCard': '<strong>设计走查 · 周一 10:30–12:00</strong><span>负责人 设计 · 评审区 · 时长 90 分钟 · 无冲突。</span>',
    '#hourHeightVal': '54px',
    '#calendar': '<div class="cal-head"><div class="corner">时间</div><div class="day-head">' +
    '<span class="dow">周一<span class="now-label">当前 10:00</span></span><span class="date">12月7日<span class="today-badge">今天</span></span></div></div>' +
    '<div class="cal-body"><div class="time-gutter"><span class="time-label">09:00</span></div>' +
    '<div class="day-column" data-day="0" role="group" aria-label="周一 12月7日日程"><div class="lunch-band"><span>午休</span></div>' + calendarEntries() + '</div></div>'},
  'wizard': {'#stepsBar': '<button class="step-dot"><span class="n">1</span></button>', ...fieldFixtures['wizard-lab']},
  'translation': {'#domainChips': filterChip,
    '#countGrid': '<div class="count"><b>104</b><span>计费单位</span></div>',
    '#quoteList': '<li class="total"><span>合计</span><b>¥100.80</b></li>',
    '#directionOptions': '<button class="option" aria-pressed="true"><b>中译英</b><span>简体中文到英文</span><span>¥180.00 / 千计费单位</span></button>',
    '#rushOptions': '<button class="option" aria-pressed="true"><b>标准 ×1</b><span>常规交付</span><span>约 800 单位/小时</span></button>',
    '#orderBox': detailedStages('span')},
  'tutoring': {'#subject-chips': filterChip, '#packages': serviceOption, '#durations': filterChip, '#addons': filterChip,
    '#teachers': '<button class="option" aria-pressed="true"><b>老师 · 数学</b><span>年级 · 评分</span><span>课程说明 · 价格/60分钟</span></button>',
    '#trial-slots': availableSlot, '#lesson-slots': availableSlot,
    '#homework-area': '<div class="tasks"><button class="task" aria-pressed="true"><b>课后作业</b><span>已完成</span></button></div>',
    '#order': bookedStages(['待试听', '试听中', '反馈中', '试听完成'], 3) + bookedStages(['待上课', '上课中', '已完成'])},
  'wedding-planning': {...fieldFixtures['wedding-planning-lab'], '#catChips': filterChip,
    '#summaryList': quoteTotal('已订合计（0/6 个品类）', '¥0.00'),
    '#supplierGrid': '<div class="supplier"><b>工作室<span class="tag">摄影</span></b><span>说明 · 评分 4.8</span>' +
      '<span class="price">¥15,000.00 · 订金 50%（¥7,500.00）</span><span class="state">婚期当天可订</span>' +
      '<button class="act primary">预订婚期档期</button></div>'},
  'yoga-course': {...lessonQuote('折合每节 ¥76.00', '¥760.00', '体式图谱包 +¥129.00'), '#style-chips': filterChip,
    '#courses': '<button class="option" aria-pressed="true"><b>基础瑜伽</b><span>强度 1 · 30 分钟</span><span>评分 · 单节价格</span></button>',
    '#poses-area': '<div class="tasks"><button class="task" aria-pressed="true"><b>山式</b><span>已完成</span></button>' +
      '<button class="task now" aria-pressed="false"><b>树式</b><span>当前体式</span></button></div>',
    '#order': bookedStages(['待上课', '跟练中', '反馈中', '已完成'], 1)},
  'xiangqi': {'#puzzles': '<button class="puzzle" aria-pressed="true"><b>残局</b><span class="tag">入门</span><span>一步取胜</span></button>',
    '#moves': '<li tabindex="0" data-move="0" aria-current="false">开局 · 双车临门</li>' +
      '<li tabindex="0" data-move="1" class="now" aria-current="true">红方 车 (1,2)→(5,2) 将军</li>',
    '#difficulty-chips': filterChip, '#level-chips': levelChip, '#board': '<button class="cell red"><span class="piece">帅</span></button><button class="cell black"><span class="piece">将</span></button>'},
  'adaptive-stepper': {'#stepper': '<button class="step current" aria-current="step">' +
    '<span class="dot">1</span><span class="sname">填写信息</span></button>'},
  'animated-alert-banner': {'#stack': Object.entries({info: '信息', success: '成功', warning: '警告', error: '错误'}).map(([kind, label]) =>
    '<div class="banner b-' + kind + '" role="' + (kind === 'error' ? 'alert' : 'status') +
    '"><button class="x" aria-label="关闭这条' + label + '通知">×</button></div>').join('')},
  'animated-color-selector': {
    '#palette': '<button class="swatch" role="radio" aria-checked="true" aria-label="朱红 #E5484D"></button>',
    '#formats': '<button class="fmt" aria-label="复制 HEX 色值 #E5484D">' +
      '<span class="k">HEX</span><span class="v">#E5484D</span><span class="cp">复制</span></button>'
  },
  'animated-breadcrumb': {'#crumbs': '<li class="hl" aria-hidden="true"></li><li class="crumb"><a class="clink" href="#">首页</a></li>' +
    '<li class="crumb fold"><button class="cfold" aria-expanded="true">…</button><div class="cmenu" role="menu">' +
    '<a class="active" href="#" role="menuitem" tabindex="-1"><span class="ord">2</span>项目</a>' +
    '<a href="#" role="menuitem" tabindex="-1"><span class="ord">3</span>设计资产</a></div></li>' +
    '<li class="crumb"><span class="ccur" aria-current="page" tabindex="-1">当前页</span></li>'},
  'form-error-summary': {'#errors': '<li><a href="#name">请填写资产名称</a></li><li><a href="#contact">请填写联系邮箱</a></li>'},
  'color-picker-pro': {'#formats': ['HEX', 'RGB', 'HSL', 'RGBA'].map(format =>
    '<button class="fmt"><span class="k">' + format + '</span><span class="v">色值</span><span class="cp">复制</span></button>').join('')},
  'animated-pagination': {'#pager': '<button class="page-btn">1</button>'},
  'arc-picker': {'#readout': '第 1 级 · <b>软风</b> · 0.3–1.5 m/s<br>烟柱略向一侧倾斜。',
    '#arc': '<div class="opt" id="opt-0" role="option" aria-selected="true"><b>软风</b><span>0.3–1.5 m/s</span></div>' +
    '<div class="opt" id="opt-7" role="option" aria-selected="false"><b>大风</b><span>17.2–20.7 m/s</span></div>'},
  'bounce-sidebar': {'#bar': '<button class="item" aria-pressed="true"><span class="ic" aria-hidden="true">▤</span><span class="lb">概览</span></button>'},
  'bouncy-accordion': {'#acc': '<div class="item open"><h2><button class="head" aria-expanded="true">' +
    '<span>如何把组件复制到其他项目？</span><span class="badge">可复制</span><svg class="chev" width="16" height="16" aria-hidden="true"></svg></button></h2></div>'},
  'calendar-heatmap': {'#months': '<span>12月</span>', '#cols': '<div class="weekday" role="row"><button class="cell" role="gridcell" data-l="2"></button></div>'},
  'calendar-picker': {'#grid': '<div class="calendar-row" role="row">' + day +
    '<button class="day past" role="gridcell" aria-disabled="true">12</button><button class="day weekend" role="gridcell">16</button></div>'},
  'combobox-search': {'#list': '<button class="opt" role="option" aria-selected="true"><span class="name">城市</span><span class="code">ID</span>' + tick + '</button>'},
  'contextual-floating-toolbar': {'#tiles': '<button class="tile" aria-pressed="true">' +
    '<span class="art" aria-hidden="true" data-kind="1" style="--art-bg:#cddfdc;--art-ink:#345e55"><span>FORM / 01</span></span>' +
    '<span class="check" aria-hidden="true">✓</span><span class="meta"><strong>海盐 · 几何</strong>' +
    '<span class="mark">★ 重点</span></span><span class="meta-sub">原创构图样例</span></button>'},
  'cylinder-carousel': {
    '#dots': '<button type="button" class="dot" aria-current="true" aria-label="跳到Random Access Memories"></button>',
    '#cyl': '<div class="card record"><div class="disc"></div><div class="info"><b>Random Access Memories</b>' +
      '<div class="meta"><span>Daft Punk · 2013 年 · 13 首 · 74 分 04 秒</span></div></div></div>',
    '#readout': '<small>唱片　06 / 06</small><b>Random Access Memories</b> · Daft Punk · 2013 年 · 13 首 · 74 分 04 秒'
  },
  'data-table-sortable': {
    '#count': '共 8 行 · 库存合计 641 件', '#pages': '第 1 / 2 页',
    '#head': ['产品', '分类', '价格（元）', '库存', '评分'].map(label =>
      `<th scope="col"><button type="button" class="sortbtn" aria-label="按${label}排序"><span>${label}</span><span class="arr" aria-hidden="true">↕</span></button></th>`).join(''),
    '#body': '<tr class="selected"><td><button class="row-pick" aria-pressed="true">北欧橡木椅</button></td><td>家具</td>' +
      '<td class="num">¥ 1,299</td><td class="num">34</td><td class="num">★★★★★ 4.9</td></tr>'
  },
  'date-range-picker': {'#months': '<div class="month"><div class="mhead"><button class="navbtn">‹</button></div>' +
    '<div class="grid"><div class="calendar-row" role="row">' + day + '</div></div></div>'},
  'dock-magnifier': {'#dock': '<button aria-label="应用"><span class="tip">应用</span></button>'},
  'draggable-event-timeline': {
    '#years': '<span class="year">2026</span>',
    '#track': '<h2><button class="card" aria-current="true"><time>日期</time><span class="event-title">事件</span>' +
      '<span class="media"></span><span class="meta">说明</span></button></h2>'
  },
  'endfield-nav-tab': {'#rail': '<div class="tab-wrap"><button class="tab-btn"><span class="tab-title">标题</span></button></div>'},
  'file-selection-queue': {'#queue': '<li><strong>浅色卡片.png</strong><small>已通过本地预检</small><button type="button" data-id="1">移除</button></li>' +
    '<li><strong>封面候选.jpg</strong><small class="error">未通过：大于 2 MiB</small><button type="button" data-id="2">移除</button></li>'},
  'file-tree': {'#tree': '<div class="node"><button class="row" role="treeitem" aria-expanded="false"><span class="caret">▸</span><span class="name">目录</span></button></div>' +
    '<div class="node"><button class="row" role="treeitem"><span class="name">入口</span><span class="badge">HTML</span></button></div>'},
  'elastic-range-slider': {'#ticks': '<i></i><span>100</span>'},
  'range-slider-wave': {'#ticks': '<i></i><span>100</span>'},
  'flight-seat-map': {'#cabin': '<p class="exit-tag">— 紧急出口排 · 腿部空间加长 —</p>' +
    '<div class="rowline exit"><button class="seat" aria-pressed="true">A</button>' +
    '<button class="seat legroom" aria-pressed="true">B</button><button class="seat" aria-pressed="false" disabled>C</button>' +
    '<span class="aisle" aria-hidden="true">6</span></div>',
    '#chips': '<button class="chip" aria-label="取消 1A 优选座位，选座费 180 元"><b>1A</b> 优选座位 ¥180<span aria-hidden="true"> ×</span></button>'},
  'flow-allocation': {'#chart': '<button class="node" aria-pressed="true">节点<strong>1</strong></button>'},
  'gradient-mesh-background': {'#paletteSeg': '<button aria-pressed="true">配色</button>'},
  'hierarchy-resource-tree': {'#tree': '<li class="treeitem" role="treeitem" tabindex="0" aria-selected="true">' +
    '<div class="tree-row"><span class="name">目录</span><span class="badge">2 项已选</span></div></li>'},
  'image-viewer-lightbox': {'#gallery': '<button class="thumb"><span class="pic"><svg></svg></span><span class="cap">标题</span></button>'},
  'linked-activity-timeline': {'#total-note': '1260 分钟 / 14 天', '#peak-note': '210 分钟'},
  'liquid-orb': {'#status': 'WebGPU 不可用 · CSS 简化预览'},
  'loaders-collection': {'#grid': '<article class="card"><button class="copy">复制此款</button></article>'},
  'multi-select-tags': {
    '#readout': '<b>已选 1 / 5：</b>交互设计',
    '#field': '<span class="chip"><span>交互设计</span><button type="button" aria-label="移除标签 交互设计">×</button></span>',
    '#list': '<button class="opt" role="option" aria-selected="true">交互设计' + tick + '</button>'
  },
  'preview-rail': {'#stage': '<div class="art"></div>'},
  'shader-background': {'#palGroup': ['森野', '深海', '暮霞'].map((label, index) =>
    '<button type="button" aria-pressed="' + (index === 0) + '">' + label + '</button>').join('')},
  'shared-layout-background': {'#seg': '<button aria-pressed="true">选项</button>', '#menu': '<button aria-pressed="true"><span class="dot"></span><span>菜单</span></button>'},
  'split-flap-display': {'#dots': '<button type="button" aria-current="true"><i></i></button>'},
  'theme-studio-page': fieldFixtures['theme-studio-page'],
  'timeline-range-selector': {'#wave': '<i></i>'},
  'transfer-picker': fieldFixtures['transfer-picker'],
  'typing-text': {'#dots': '<button type="button" aria-current="true"><i></i></button>'},
  'wheel-picker': {'#wheel': '<div class="opt" id="opt-2" role="option" aria-selected="true">15 分钟</div>' +
    '<div class="opt" id="opt-3" role="option" aria-selected="false">20 分钟</div>'},
  'zone-planner': {'#cities': '<button aria-pressed="true"><svg aria-hidden="true"><path></path></svg>城市</button>'}
};

// 这些透明控件的选中底色来自独立的定位层。按演示中已有样式取色。
const indicators = {
  'command-palette': {'.item': '.hl'},
  'animated-breadcrumb': {'.ccur': '#crumbs .hl'},
  'animated-pagination': {'.page-btn': '#pill'},
  'pricing-toggle': {'.seg button': '#thumb'},
  'segmented-control-lab': {'.seg': '.seg-indicator'},
  'shared-layout-background': {'.seg button': '#segPill', '.menu button': '#rowPill'}
};

const gradients = {
  'activity-rings-lab': '.card',
  'podcast-queue-lab': '.card',
  'sticky-scrollytelling-lab': '.stage',
  'word-reveal-lab': '.article p',
  'xiangqi-lab': '.piece',
  bookshelf: '.book'
};

export function prepare(name, document, targets, source) {
  function add(parent, html) {
    const container = document.querySelector(parent);
    if (!container) return;
    if (html.startsWith('<thead>')) {
      // 用 table 解析分区，普通 HTML 片段会丢失表头、行和锁定单元格。
      const table = document.createElement('table');
      table.innerHTML = html;
      container.append(...table.children);
    } else if (html.startsWith('<tr>') || html.startsWith('<tr ')) {
      const table = document.createElement('table');
      table.innerHTML = '<tbody>' + html + '</tbody>';
      container.append(...table.querySelectorAll('tr'));
    } else {
      container.insertAdjacentHTML('beforeend', html);
    }
  }
  for (const [parent, html] of Object.entries(fixtures[name.replace(/-lab$/, '')] ?? {})) add(parent, html);
  // 仅补真实的动态字段。其他模拟列表用原有的按钮和选中态样本，避免重复插入。
  if (['field-lab', 'gr8r-task-workbench', 'inline-edit-lab', 'otp-input-lab', 'pet-adoption-lab'].includes(name)) {
    for (const [parent, html] of Object.entries(fieldFixtures[name])) add(parent, html);
  }
  if (name === 'nonogram-lab' || name === 'nonogram-race-lab') document.getElementById('board').classList.add('small');
  if (name === 'logo-loop-lab') {
    // 滑杆调整同一组标志的大小和间距。只取有交互的中间组，按实际色块测量文字。
    const brands = source.match(/const BRANDS=\[([^;]+)\];/)?.[1] ?? '';
    for (const [, mark, color, hatch] of brands.matchAll(/\['([^']+)','(#[\da-f]{6})','([^']+)'\]/gi)) {
      add('#loopTrack .set-a', '<button class="logo" aria-pressed="false"><span class="mark" aria-hidden="true"></span><b></b></button>');
      const button = document.querySelector('#loopTrack .logo:last-child');
      button.dataset.brand = hatch;
      button.querySelector('.mark').style.background = color;
      button.querySelector('.mark').textContent = mark;
      button.querySelector('b').textContent = hatch;
    }
  }
  if (name === 'map-cluster-lab') {
    for (const [, icon, color] of source.matchAll(/icon:'(.)',color:'(#[\da-f]{6})'/gi)) {
      add('#markerLayer', '<button class="marker" aria-pressed="false"></button>');
      const marker = document.querySelector('#markerLayer').lastElementChild;
      marker.textContent = icon;
      marker.style.background = color;
    }
  }
  if (name === 'whiteboard-freehand-lab') {
    document.getElementById('svgOut').value = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600"></svg>';
    const colors = source.match(/colors:\[([^\]]+)\]/)?.[1] ?? '';
    for (const [color] of colors.matchAll(/#[a-f\d]{6}/gi)) {
      add('#swatches', '<button class="swatch" aria-label="笔色 ' + color + '"></button>');
      const swatch = document.getElementById('swatches').lastElementChild;
      swatch.style.background = color;
      swatch.setAttribute('aria-pressed', String(!swatch.previousElementSibling));
    }
  }
  if (name === 'mention-completion-lab') {
    document.getElementById('popup').classList.add('open');
    document.getElementById('editor').setAttribute('aria-activedescendant', 'mention-opt-lin-xiaoman');
  }
  if (name === 'navigation-menu-lab') document.getElementById('viewport').classList.add('is-open');
  if (name === 'hover-card-lab') {
    const trigger = document.querySelector('[data-trigger="lin"]');
    const card = document.getElementById(trigger.getAttribute('aria-controls'));
    trigger.setAttribute('aria-expanded', 'true');
    card.hidden = false;
    card.dataset.visible = 'true';
    document.getElementById('cardName').textContent = '林小满';
  }
  if (name === 'online-meeting-lab') document.getElementById('meetingWrap').classList.remove('hidden');
  // 这些分段键由脚本生成。按钮状态测试不执行脚本，也需要真实的互斥选项和减少动效开关。
  if (segmentedButtonLabs.includes(name) && document.querySelector('.segmented#reduceGroup:empty')) {
    const menu = name === 'navigation-menu-lab';
    const manual = ['timer-lab', 'floating-panel-lab'].includes(name) ? '减少动效' : '手动减少';
    add('#reduceGroup', '<button type="button" data-value="false" aria-pressed="true">' + (menu ? '关闭' : '跟随系统') +
      '</button><button type="button" data-value="true" aria-pressed="false">' + (menu ? '开启' : manual) + '</button>');
  }
  // 第 24 批的两个开关保留原按钮。反向旋转后按钮显示下一次操作，点状模式下徽章不再显示数字。
  if (name === 'circular-text') {
    const direction = document.getElementById('dir');
    direction.setAttribute('aria-pressed', 'true');
    direction.textContent = '顺时针';
  }
  if (name === 'notification-badge-pop') {
    document.getElementById('dotBtn').setAttribute('aria-pressed', 'true');
    for (const badge of document.querySelectorAll('.icon-btn .badge')) {
      badge.textContent = '';
      badge.classList.toggle('dot', badge.classList.contains('show'));
    }
  }
  if (name === 'otp-input') {
    // 组件版已包含六个真实输入框，给当前格提供可测的数字。
    const cell = document.querySelector('#otp input');
    cell.value = '1';
    cell.classList.add('filled');
  }
  function missing(base) {
    return [...targets.values()].some(t => t.base === base) && !document.querySelector(base);
  }
  if (name === 'undo-history-lab') {
    const palette = source.match(/const COLORS=\[([^;]+)\];/)?.[1] ?? '';
    for (const [i, [bg]] of [...palette.matchAll(/#[a-f0-9]{6}/gi)].entries()) {
      const label = ['方块', '圆', '三角'][i % 3] + (i + 1);
      add('#canvas', `<div class="shape" role="button" tabindex="0" aria-label="${label}" aria-pressed="false" style="background:${bg}">${label}</div>`);
    }
  }
  if (name === 'avatar-group-motion' || name === 'animated-tooltip-people') {
    const members = source.match(/const members=\[([^;]+)\];/i)?.[1] ?? '';
    const group = name === 'avatar-group-motion';
    const attributes = group ? 'class="avatar" aria-pressed="false"' : 'class="person"';
    for (const [bg] of members.matchAll(/#[a-f0-9]{6}/gi)) {
      add(group ? '#group' : '#people', '<button ' + attributes + ' style="background:' + bg + '">AB</button>');
    }
    if (group) add('#group', '<button class="avatar more" aria-expanded="false">+4</button>');
  }
  if (name === 'preview-rail') {
    // 每个缩略图的标题位于独立渐变上。用黑白两端检验标题自己的半透明衬底。
    for (const [, art] of source.matchAll(/art:'(linear-gradient\([^)]+\))'/g)) {
      add('#rail', '<button class="thumb" aria-pressed="false" data-audit-sample="bounds"><span>标题</span></button>');
      document.querySelector('#rail').lastElementChild.style.background = art;
    }
  }
  if (missing('.chip')) {
    const parent = document.querySelector('.chips') ? '.chips' : 'main';
    const count = ['isometric-icon-lab', 'logo-wall-lab'].includes(name) ? '<span class="chip-count">1</span>' : '';
    add(parent, '<button class="chip">筛选' + count + '</button>');
  }
  if (missing('.option')) add('.options', '<button class="option">' + option + '</button>');
  if (missing('.slot')) add('.slots', '<button class="slot">' + (document.querySelector('#slotTable') || name === 'rental-viewing-lab' ? '时段<small>说明</small>' : option) + '</button>');
  if (missing('.addon')) add('#addonGrid', '<label class="addon">' + option + '</label>');
  if (missing('.task')) add('#chars-area,#sections-area,#steps-area,#homework-area,#poses-area,#care-area', '<button class="task">' + option + '</button>');
  if (missing('.stage')) add('#order,#stage-view,main', '<div class="stages"><span class="stage">步骤</span></div>');
  if (missing('.stages li')) add('#orderBox,main', '<ol class="stages"><li><span class="dot">1</span>进度<span>说明</span></li></ol>');
  if (missing('.steps li')) {
    if (document.querySelector('.steps')) add('.steps', '<li>步骤</li>');
    else add('#orderBody,#order', '<ol class="steps"><li>步骤</li></ol>');
  }
  if (missing('.moves li')) add('.moves', '<li>1</li>');
  if (missing('.puzzle')) add('#puzzles', '<button class="puzzle">' + option + '<span class="tag">等级</span></button>');
  if (missing('.cell')) add('#board', '<button class="cell">1</button>');
  if (missing('.segmented button')) add('.segmented', '<button>选项</button>');
  if (missing('.swatch')) add('.swatches,#swatches,main', '<button class="swatch"></button>');

  for (const [selector, layer] of Object.entries(indicators[name] ?? {})) {
    for (const node of document.querySelectorAll(selector)) node.dataset.auditLayer = layer;
  }
  if (name === 'theme-studio-page' && document.defaultView.matchMedia('(prefers-color-scheme: dark)').matches &&
      !document.documentElement.style.getPropertyValue('--acc')) {
    // 静态页只声明浅色。theme-studio-colors.test.mjs 另传入实际生成的整组变量。
    for (const node of document.querySelectorAll('.chip i,.preset i,#modeSeg button,button.tab')) {
      node.dataset.auditReason = '深色主题由脚本动态生成';
    }
  }
  if (name === 'cylinder-carousel') {
    for (const button of document.querySelectorAll('.switch button')) {
      button.setAttribute('aria-pressed', String(button.dataset.theme === 'records'));
    }
  }
  if (name === 'file-selection-queue') document.querySelector('#queue').hidden = false;
  // 分别取申请与提交后审核两种状态的文字样本。
  if (name === 'pet-adoption-lab') document.querySelector('#reviewBody').hidden = false;
  if (name === 'search-suggest-lab') document.querySelector('#popup').hidden = false;
  if (name === 'select-lab') document.querySelector('#selectListbox').hidden = false;
  if (name === 'smart-home-lab') {
    const chip = document.querySelector('#rooms .device .chip');
    chip.classList.add('on');
    chip.textContent = '● 开启';
  }
  if (name === 'secondhand-inspection-lab') document.querySelector('#escrowPanel').hidden = false;
  if (name === 'otp-input-lab') document.querySelector('#otpInputStage .filled').setAttribute('aria-current', 'true');
  if (['housekeeping-lab', 'legal-consult-lab', 'moving-service-lab'].includes(name)) {
    document.querySelector('#orderPanel').hidden = false;
  }
  if (name === 'form-error-summary') document.querySelector('#summary').hidden = false;
  if (name === 'changelog-page') document.querySelector('[data-rail]').setAttribute('aria-current', 'true');
  if (name === 'combobox-search') {
    document.querySelector('#popup').hidden = false;
    document.querySelector('#popup').removeAttribute('inert');
    document.querySelector('#empty').hidden = false;
  }
  if (name === 'multi-select-tags') document.querySelector('#list').hidden = false;
  if (name === 'sticky-card-stack-lab') {
    // 右下角的圆形色块在页脚下方。保留左侧纯底，也测右侧最深叠色。
    const opacity = source.match(/\.stack-card::after\s*\{[^}]*opacity:([\d.]+)/)?.[1];
    for (const card of document.querySelectorAll('.stack-card')) {
      card.setAttribute('aria-current', 'true');
      const corner = document.createElement('div');
      corner.setAttribute('style', 'background:color-mix(in srgb,var(--card-soft) ' + Number(opacity) * 100 + '%,transparent)');
      corner.append(card.querySelector('.card-foot').cloneNode(true));
      card.append(corner);
    }
  }
  if (name === 'gooey-nav-lab') {
    // 落定时头部胶囊覆盖选中标签，轨道的半透明填充与胶囊不同。
    const fill = source.match(/ctx\.fillStyle = '(#[\da-f]+)'/)?.[1];
    document.querySelector('#gooeyCanvas').style.background = fill;
    for (const item of document.querySelectorAll('.nav-item')) item.dataset.auditLayer = '#gooeyCanvas';
  }
  if (name === 'packet-journey-lab') {
    // 名称与职责都在圆环外，实际底色来自 .stage。
    for (const text of document.querySelectorAll('#nodes text')) text.dataset.auditSvg = 'fill';
  }
  if (name === 'sticky-scrollytelling-lab') {
    for (const scene of document.querySelectorAll('.scene')) {
      scene.classList.add('is-active');
      scene.removeAttribute('aria-hidden');
    }
    document.querySelector('.rings b').dataset.auditLayer = '.rings i:first-child';
  }
  if (name === 'word-reveal-lab') {
    const dim = source.match(/const DIM=([\d.]+);/)?.[1];
    for (const reveal of [dim, 1]) {
      add('#article', '<p class="cur"><span class="w cur">当前</span><span class="w">同句</span></p>');
      for (const word of document.querySelectorAll('#article p:last-child .w')) word.style.setProperty('--reveal', reveal);
    }
  }
  if (name === 'glass-panel') {
    // pick 和父级 sample 同步选中，六种材质都要覆盖。局部衬底下的画面按极端值取样。
    for (const sample of document.querySelectorAll('.sample')) {
      sample.classList.add('is-selected');
      sample.querySelector('.pick').setAttribute('aria-pressed', 'true');
      sample.querySelector('.material').dataset.auditSample = 'bounds';
    }
  }
  if (name === 'liquid-orb') {
    // .bg 裁切于相邻的 .canvas-area，侧栏实际叠在同色 body 上。
    document.body.dataset.theme = document.defaultView.matchMedia('(prefers-color-scheme: dark)').matches ? 'graphite' : 'paper';
    for (const menu of document.querySelectorAll('.size-menu')) menu.hidden = false;
  }
  if (gradients[name]) {
    for (const node of document.querySelectorAll(gradients[name])) node.dataset.auditSample = 'gradient';
  }
  // 放大镜只显示同一标本的副本。若改为独立文字或取消了装饰标记，交回复核。
  if (name === 'lens-lab') {
    const specimen = document.querySelector('svg.specimen');
    const lens = document.querySelector('.lens-view[aria-hidden="true"]');
    if (lens && specimen && lens.textContent.replace(/\s/g, '') === specimen.textContent.replace(/\s/g, '')) {
      targets.delete('.lens-view.on');
    }
  }
  // 同名状态用于特效、货币符号或布局显示，不表示选择。
  const unrelated = {
    'glitch-text-lab': '.glitch.on', 'pricing-page-section': '.price .cur',
    'multi-step-form-lab': '.panel.is-active', 'navigation-menu-lab': '.nav-panel.is-active',
    'listbox-lab': '.picked', 'merge-conflict-lab': '.side.current'
  };
  targets.delete(unrelated[name]);
}
