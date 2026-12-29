// Demo 的渲染函数只作为人工核对依据。给动态列表的原容器补最小文字结构，
// 不运行脚本，不从脚本中求值，不在夹具中指定测量结果或主题颜色。
const option = '<b>选项</b><span>说明</span>';
const priced = option + '<span class="price">价格</span>';
const choice = '<label class="choice"><input type="radio">选择</label>';
const step = '<li><button type="button" class="step-btn"><span class="step-dot">1</span><span class="step-label">步骤</span></button></li>';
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
const filterChip = '<button class="chip" aria-pressed="true">筛选</button>';
const serviceOption = '<button class="option" aria-pressed="true">' + option + '</button>';
const availableSlot = '<button class="slot" aria-pressed="true">' + option + '</button>';
const slotRow = '<tr><td><button class="slot free">10:00<small>可约</small></button></td>' +
  '<td><button class="slot taken" disabled>11:00<small>已约</small></button></td></tr>';
const addon = '<div class="addon on"><div>' + option + '</div><button class="act" data-addon aria-pressed="true">移除</button></div>';
const lesson = {'#packages': serviceOption, '#addons': filterChip, '#slots': availableSlot};
const practice = '<button class="task" aria-pressed="true">' + option + '</button>';
function calendarEntries(type, lastOwner) {
  return ['产品', '设计', '工程', lastOwner].flatMap(owner => ['', ' conflict'].map(variant =>
    '<button class="' + type + variant + '" data-owner="' + owner + '"><span class="' + type + '-title">名称</span>' +
    (type === 'event' ? '<span class="event-meta">时间</span>' : '') + '</button>')).join('');
}
const fixtures = {
  'accordion': {'#stage': '<button class="acc-btn" aria-expanded="true">参观指南</button>'},
  'activity-rings': {'#days': '<button class="day">周一<b>1</b></button>', '#metric-tabs': '<button>活动</button>', '#trend': '<button class="col"><span class="num">1</span><span class="fill"></span><span class="lab">一</span></button>'},
  'anchor-nav': {'#navlist': '<li><button class="navitem current"><span class="no">1</span><span>章节</span><span class="done">已读</span></button></li>'},
  'alert-dialog': {'#action-list': '<button class="act" aria-pressed="true">确认动作</button>'},
  'audio-waveform': {'#chapters': '<button class="chapter" aria-pressed="false">章节</button>'},
  'avatar-group': {'#stage': '<div class="avatar"><i class="dot"></i></div><div class="chip"><i class="dot"></i></div>'},
  'appliance-repair': {'#applianceChips': filterChip, '#faultOptions': serviceOption, '#slotGrid': availableSlot},
  'calligraphy': {...lesson, '#chars-area': practice},
  'car-maintenance': {'#vehicleChips': filterChip, '#slotTable': slotRow,
    '#itemList': '<label class="item">' + priced + '</label>', '#shopGrid': '<button class="shop">' + priced + '</button>'},
  'coding': {'#level-chips': filterChip, '#problems': serviceOption},
  'cascade-tree': {'#treeRoot': '<div class="row"><span class="box"></span>节点</div>'},
  'character-mix': {'#slotHair': '<button class="act" aria-pressed="true">发型</button>', '#slotSkin': '<button class="swatch" aria-label="肤色" aria-pressed="true"></button>'},
  'chart-brush': {'#chart': '<svg><circle class="point"></circle></svg>', '#detail-list': '<div class="detail-row">数据</div>'},
  'checkbox-group': {'#stage': '<span class="chk box">✓</span>'},
  'color-picker': {'#presets': '<button class="act">冷色预设</button>'},
  'chess': {'#levels': levelChip, '#filters': filterChip, '#board': '<button class="cell light"><span class="piece">♟</span></button><button class="cell dark last"></button>'},
  'collab-cursor': {'#presence': '<div class="peer"><div class="acts"><button data-follow aria-pressed="true">跟随</button><button data-toggle aria-pressed="false">离线</button></div></div>'},
  'combobox': {'#comboListbox': ['', ' is-highlighted'].map(c => '<li class="combo-option' + c + '"><span class="opt-name">名称</span><span class="opt-code">ID</span><span class="opt-group">组</span></li>').join('')},
  'command-palette': {'#list': '<div class="hl show"></div><div class="group"><button class="item on" role="option" aria-selected="true"><span class="ibox"></span><span class="label">命令</span><span class="enter">回车</span></button></div>'},
  'number-input': {
    '#decimalChips': '<button class="chip" aria-pressed="true">0 位</button>',
    '#stepChips': '<button class="chip" aria-pressed="true">×1</button>',
    '#unitChips': '<button class="chip" aria-pressed="true">件</button>'
  },
  'signature-pad': {'#widthChips': '<button class="chip" aria-pressed="true">3.5px</button>'},
  'marquee': {'#item-btns': '<button class="act" aria-pressed="true">公告</button>'},
  'typewriter': {'#phrase-btns': '<button class="act" aria-pressed="true">第 1 句</button>'},
  'carousel': {'#dots': '<button class="dot" aria-disabled="true">1</button><button class="dot">2</button>'},
  'connect-four': {'#difficulty-row': difficulty, '#droprow': '<button class="dropbtn">↓</button>', '#board': gridCell},
  'equal-height': {'#col-btns': '<button class="act" data-cols="auto" aria-pressed="true">自动断点</button>'},
  'magnetic-hover': {'#stage': ['primary', 'card', 'badge', 'chip', 'wide'].map(kind =>
    '<button class="mag ' + kind + '"><span class="lbl">磁吸元素</span></button>').join('')},
  'masonry': {
    '#col-switch': '<button class="act" data-cols="2" aria-pressed="true">2 列</button>',
    '#board': '<article class="mcard"><div class="head"><button class="del" aria-label="删除卡片">×</button></div></article>'
  },
  'memory-match': {'#board': '<div role="row"><button class="tile" role="gridcell"><span class="glyph">?</span></button></div>'},
  'mental-math': {
    '#types': '<button class="chip" data-type="addsub" aria-pressed="true">加减</button>',
    '#levels': '<button class="chip" data-level="1" aria-pressed="true">入门</button>',
    '#pad': '<button data-key="1">1</button>',
    '#checkin-row': '<button class="act" data-checkin="15" disabled>打卡 15 分钟</button>',
    '#wrong-list': '<div class="wrong-item"><button class="act" data-remove>移出</button></div>'
  },
  'nonogram': {'#puzzle-switch': puzzle, '#board': gridCell},
  'nonogram-race': {'#puzzle-switch': puzzle, '#board': gridCell},
  'rhythm-tap': {'#difficulty-row': difficulty, '#hitrow': '<button class="hitbtn"><b>D</b>第 1 轨</button>'},
  'sliding-puzzle': {'#board': '<div role="row"><button class="tile" role="gridcell">1</button></div>'},
  'sokoban': {'#level-row': level},
  'sticky-footer': {'#presets': '<button class="act" data-preset="short" aria-pressed="true">短</button>'},
  'sudoku-race': {
    '#puzzle-switch': puzzle, '#board': gridCell,
    '#pad': '<button data-digit="1">1<small>剩 5</small></button>'
  },
  'whack-mole': {'#difficulty-row': difficulty, '#board': '<div role="row"><button class="hole" role="gridcell">1</button></div>'},
  'counseling': {'#areaChips': filterChip, '#modeGrid': serviceOption, '#slotTable': slotRow,
    '#counselorGrid': '<button class="counselor">' + priced + '</button>', '#questionList': '<label class="answer"><input type="radio"><span>回答</span></label>'},
  'coupon-promo': {'#promos': '<div class="promo"><span class="pname">优惠</span></div>'},
  'dance-course': {...lesson, '#sections-area': practice, '#beat-track': '<button aria-pressed="true">1</button>'},
  'date-input': {'#cal-wrap': '<table class="cal"><tr><td>1</td></tr></table>'},
  'day-night': {'#frames': '<button class="act" aria-pressed="true">清晨</button>', '#speeds': '<button class="act" aria-pressed="false">正常</button>'},
  'desktop-shell': {'#commands': '<button class="command-item">命令<small>说明</small></button>'},
  'diff-viewer': {'#panes': '<table><tr><td class="code">代码</td></tr></table>'},
  'drop-upload': {'#queue': '<li class="item"><div class="ops"><button class="btn small">暂停</button></div></li>'},
  'electric-border': {'.card': '<button class="act">选项</button>'},
  'faceted-filter': {'#tag-list': '<button class="tagbtn">标签<span class="cnt">2</span></button>', '#cat-list': '<span class="badge">1</span>'},
  'feed': {'#feed': '<button class="act" aria-pressed="true">当前条目</button>'},
  'flight-checkin': {'#steps': '<button><span class="no">1</span>步骤</button>', '#panel': '<label class="check"><input type="checkbox"><span>接受</span><small>说明</small></label><button class="seat">1A</button>'},
  'flip-grid': {'#filters': filterChip},
  'go-game': {
    '#controls': '<button class="act">停一手</button><button class="act primary">重开一局</button>',
    '#options': levelChip, '#board': '<button class="point" role="gridcell"><span class="ghost"></span></button>'
  },
  'eyewear': {'#shapeChips': filterChip, '#frameOptions': serviceOption, '#slotGrid': availableSlot},
  'fitness-live': {'#follow': '<ol class="moves"><li>动作</li></ol>',
    '#schedule': '<button class="act" data-reserve aria-pressed="true">取消预约</button>'},
  'florist': {'#addonChips': filterChip, '#styleOptions': serviceOption, '#slotGrid': availableSlot,
    '#stemBox': '<div class="stem"><div class="stepper"><button disabled>−</button><output>0</output><button>+</button></div></div>'},
  'floating-panel': {'#panelStage': '<div class="fpanel"><div class="fpanel-bar">面板</div></div>'},
  'flow-graph': {'#edgeLayer': '<svg><path class="edge"></path></svg>', '#nodeLayer': '<div class="node"><div class="kind">类型</div><div class="label">节点</div><div class="desc">说明</div><button class="port out" aria-pressed="true"></button></div>'},
  'gantt': {'#gantt':
    '<div class="gantt-head"><div class="day-head today" aria-current="date"><span class="dow">今天</span><span class="date">12/10</span></div></div>' +
    '<button class="row-label" aria-pressed="true"><strong>任务</strong><b>关键</b><span>负责人 · 日期</span></button>' +
    '<button class="row-label" aria-pressed="true"><strong>任务</strong><b class="conflict">冲突</b><span>负责人 · 日期</span></button>' +
    ['产品', '设计', '工程', '运营'].flatMap(owner => ['', ' conflict'].map(state =>
      '<button class="bar selected' + state + '" aria-pressed="true" data-owner="' + owner + '">' +
      '<span class="bar-face"><span class="bar-title">任务</span><span class="bar-percent">35%</span><span class="bar-progress"></span></span></button>'
    )).join('')},
  'gomoku': {'.moves': '<button>1</button>'},
  'gooey-nav': {'#gooeyNav': '<button class="nav-item">导航</button>'},
  'guitar-practice': {...lesson, '#sections-area': practice,
    '#fretboard': '<button class="marker">○</button><button class="fret target"><span class="dot"></span></button>',
    '#progression': '<span class="step now">C</span>'},
  'hex-minesweeper': {'#levels': levelChip, '#board': '<button class="hex"><span class="face"></span></button><button class="hex open"><span class="face">1</span></button>'},
  'housekeeping': {'#layoutChips': filterChip, '#svcGrid': '<button class="svc">' + priced + '</button>', '#addonGrid': addon, '#slotTable': slotRow},
  'hover-preview-list': {'#projectList': '<li class="project"><button class="project-row"><span class="index">1</span><span class="project-name">项目</span><span class="project-desc">说明</span></button></li>'},
  'image-crop': {'#ratios': '<button class="ratio" aria-pressed="true">1:1</button>'},
  'inline-edit': {
    '#fields': '<div class="field"><div class="view"><button class="edit-btn">编辑</button></div></div>' +
      '<div class="field"><div class="editor"><button class="btn primary">保存</button><button class="btn">取消</button></div></div>'
  },
  'isometric-icon': {'#isometricIconStage': '<button class="icon-tile"><span class="tile-name">名称</span></button>'},
  'legal-consult': {'#fieldChips': filterChip, '#modeGrid': serviceOption, '#slotTable': slotRow, '#lawyerGrid': '<button class="lawyer">' + priced + '</button>'},
  'link-match': {'#board': '<button class="tile"><span class="face">图案</span></button>'},
  'listbox': {'#listbox': '<li class="opt"><span>名称</span><span class="shift">班次</span></li>'},
  'logo-loop': {'#loopTrack': '<button class="logo">标志</button>'},
  'logo-wall': {'.logo-wall': '<button class="logo-tile"><span class="tile-cat">类别</span></button>'},
  'map-cluster': {'#markerLayer': '<button class="marker"></button><button class="cluster">2</button>', '#storeList': '<button class="store-item">店铺</button>'},
  'mention-completion': {'#popup': '<div class="opt">名称</div>'},
  'merge-conflict': {'#segments': '<div class="conflict"><div class="side current">当前</div><div class="actions"><button class="btn" aria-pressed="true">保留</button><button class="btn">撤销本块</button></div></div>'},
  'message-motion': {'#messages': '<div class="message-actions"><button><svg class="lucide-demo-icon"></svg></button></div>'},
  'minesweeper': {'#levels': levelChip, '#board': '<button class="cell"></button><button class="cell open">1</button>'},
  'meter': {'#stage': '<div class="meter-block"><button class="act" aria-pressed="true">读数配置</button></div>'},
  'month-calendar': {'#grid': '<div class="cell"><span class="dnum">1</span></div><button class="more-btn">更多</button>' +
    ['work', 'meet', 'deadline', 'leave'].map(c => '<button class="event-bar cat-' + c + '">事件</button>').join('')},
  'moving-service': {'#addonGrid': addon, '#slotTable': slotRow,
    '#itemGrid': '<label class="item">' + option + '</label>', '#vehicleGrid': '<button class="vehicle">' + priced + '</button>'},
  'multi-cursor': {'#editor': '<div class="line"><span class="no">1</span>文本</div>'},
  'multi-step-form': {'#progress': step, '.panel': choice},
  'music-practice': {...lesson, '#piece-area': '<button class="section">' + option + '</button>'},
  'navigation-menu': {'#viewport': '<div class="nav-panel"></div>'},
  'notification-center': {
    '#groups': '<div class="item"><span class="item-title">通知</span></div>',
    '#cntAll': '12', '#cntUnread': '5', '#cntRead': '7'
  },
  'one-stroke': {'#level-row': level, '#board': '<button class="node">A</button>'},
  'online-course': {'#lesson-body': '<button class="act" aria-pressed="true">已完成</button>', '#catalog': '<button class="lesson"><span class="st">1</span>课程<span class="kind">类型</span></button>'},
  'order-timeline': {'#timeline': '<li class="node"><i class="dot"></i><button class="node-btn"><span class="name">运输中</span><span class="chip">当前</span></button></li>'},
  'otp-input': {'#otpInputStage': '<input class="cell filled" value="1">'},
  'packet-journey': {'#nodes': '<g class="node"><text class="node-name">站点</text><text class="node-role">职责</text></g>', '#stations': '<button class="station-btn">站点</button>'},
  'pagination': {'#pager-stage': '<button class="pg">1</button>'},
  'palette-context': {'#paletteRow': '<button class="act" aria-pressed="true">配色</button>', '#roleList': '<button class="role-row">正文</button>'},
  'painting': {...lesson, '#steps-area': practice},
  'personal-training': {'#coaches': filterChip, '#schedule': '<tr><td><button class="slot free">可约</button></td></tr>'},
  'pet-adoption': {'#speciesChips': filterChip, '#reviewList': '<li>审核<i class="dot"></i></li>',
    '#petGrid': '<article class="card"><div class="row"><button class="act favorite" aria-pressed="true">已收藏</button>' +
      '<button class="act compare" aria-pressed="false">加入对比</button><button class="act jump">查看</button></div></article>'},
  'pet-boarding': {'#transport': filterChip, '#rooms': '<button class="card">' + option + '<span class="price-line">价格</span></button>',
    '#extras': '<label class="extra">' + option + '</label>', '#availability': '<button class="night">1<b>余量</b></button>'},
  'pet-grooming': {...lesson, '#care-area': practice},
  'pet-medical': {'#deptChips': filterChip, '#petOptions': serviceOption, '#slotGrid': availableSlot},
  'photography': {...lesson, '#proofs-area': '<button class="proof"><span class="tag">入选</span></button>'},
  'piano-practice': {...lesson, '#sections-area': practice, '#beats': '<span class="beat">1</span>',
    '#keyboard': '<div class="octave"><button class="key target"><span class="note">C</span></button><button class="key black"></button></div>'},
  'pinned-horizontal-scroll': {'#track': '<article class="exhibit"><div class="exhibit-body"><p class="exhibit-index">1</p><h2 class="exhibit-name">标题</h2><p class="exhibit-desc">说明</p><p class="exhibit-meta">类别</p></div></article>', '#dots': '<button class="dot">01</button>'},
  'pivot-table': {'#zones': '<span class="chip selected"><button data-field aria-pressed="true">字段<span class="kind">维度</span></button></span><span class="chip measure selected"><button data-field aria-pressed="true">字段<span class="kind">数值</span></button></span>'},
  'podcast-queue': {'#chapters': '<li><button><span class="at">1</span><span>章节</span></button></li>', '#queue': '<div class="row">节目<span class="show">标题</span><span class="meta">时长</span></div>'},
  'pose-reference': {'#cards': '<button class="card">名称</button>'},
  'prescription-refill': {'#insuranceChips': filterChip, '#prescriptionGrid': '<button class="card">' + option + '</button>',
    '#medicineList': '<label class="med">' + option + '</label><div class="qty"><button data-dec disabled>−</button><output>1</output><button data-inc>+</button></div>'},
  'radio-group': {'#radioGroupStage': '<div class="option">选项<span class="option-desc">说明</span></div>'},
  'renovation': {'#layoutChips': filterChip, '#modeOptions': serviceOption, '#slotTable': slotRow,
    '#spaceGrid': '<button class="space">' + option + '<span class="amt">金额</span></button>', '#floor-plan': '<button>客厅</button>'},
  'rental-viewing': {'#districtChips': filterChip, '#listingGrid': '<article class="card"><div class="row"><button class="act" aria-pressed="true">已收藏</button></div></article>',
    '#slotGrid': '<button class="slot" aria-pressed="true">10:00<small>可约</small></button>'},
  'rich-text-toolbar': {
    '#toolbar': '<div class="tool-group" role="group" aria-label="行内格式">' +
      '<button class="tbtn" data-cmd="bold" aria-pressed="true"><span class="glyph">B</span><span class="kbd">Ctrl+B</span></button></div>' +
      '<div class="tool-group" role="group" aria-label="段落与清除格式">' +
      '<button class="tbtn" data-cmd="heading" aria-pressed="true"><span class="glyph">H2</span></button></div>'
  },
  'magic-bento': {
    '#magicBentoStage': '<article class="bento-card" data-card="fixture" data-selected="true">' +
      '<p class="kicker">Fixture · 选中</p><p class="value">层级样本</p>' +
      '<p class="note">用于浅深主题选中态对比度扫描。</p></article>'
  },
  'scroll-snap': {'#dots': '<i></i>'},
  'search-suggest': {'#popup': '<div class="group-head"><button>清空</button></div><div class="option">建议<button class="del">删除</button></div><div class="empty"><button>清空输入看热门词</button></div>'},
  'select': {'#selectListbox': '<li class="select-option" aria-selected="true"><span class="opt-name">名称</span><span class="opt-key">ID</span><span class="opt-group">组</span></li>'},
  'seat-map': {'#seatMap': '<button class="seat">1A</button>'},
  'secondhand-inspection': {'#escrowSteps': '<li>步骤<span class="dot"></span></li>'},
  'segmented-control': {'#seg-track': '<i class="seg-indicator"></i><button class="seg">选项</button>'},
  'smart-home': {'#scenes': '<button class="scene">场景<small>说明</small><span class="key">1</span></button>', '#rooms': '<button class="chip">房间</button><button class="switch"></button>'},
  'sortable-table': {
    '#thead': '<tr><th scope="col" aria-sort="ascending"><button type="button" class="sort-btn sorted" data-sort="name">' +
      '<span>设备名称</span><span class="signal" aria-hidden="true"><span class="ind on">↑</span></span></button></th></tr>',
    '#tbody': '<tr data-id="dev-01" class="selected"><td><button type="button" class="row-select" aria-pressed="true">' +
      '<svg class="check" aria-hidden="true"></svg>巡天相机 A<span class="orig">原 #1</span></button></td>' +
      '<td>主站</td><td class="num">18.5°C</td><td class="num">42%</td><td class="num">2026-11-28</td></tr>'
  },
  'spreadsheet-formula': {'#grid': '<tr><td>1</td><td class="refhl">2</td></tr>'},
  'sticky-scrollytelling': {'#step-dots': '<button>1</button>'},
  'sudoku': {
    '#levels': '<button class="chip" aria-pressed="true">入门</button>',
    '#puzzles': '<button class="puzzle" aria-pressed="true"><b>晨光一局</b><span>入门 · 给定 30 格 · 空格 51</span></button>',
    '#board': '<div role="row">' + ['', ' given', ' hinted', ' conflict', ' wrong', ' given conflict', ' hinted conflict']
      .map(state => '<button role="gridcell" class="cell selected' + state + '" aria-selected="true">5</button>').join('') +
      '<button role="gridcell" class="cell selected" aria-selected="true"><span class="notes"><i>3</i></span></button></div>'
  },
  'studio-project-workbench': {'#content': '<div class="task-row" aria-selected="true"><button class="task-select" aria-pressed="true">任务</button><span class="task-owner">成员</span><span class="task-date">日期</span></div>', '#bottom-body': '<button class="file-row">文件<span class="file-meta">说明</span></button>', '#command-list': '<button class="command-option">命令<small>说明</small></button>'},
  'switch-group': {'#stage': '<button class="sw"><span class="st">开</span></button>'},
  'slider': {'#stage': '<button class="tick-label">50</button>'},
  'split-text': {'#presetRow': '<button class="act">示例文字</button>'},
  'tabs': {'#stage': '<button class="tab" role="tab" aria-selected="true">标签</button>'},
  'tag-input': {'#chips': '<span class="chip">标签<button class="rm">×</button></span>'},
  'telehealth': {'#deptChips': filterChip, '#quickReplies': '<button class="chip">回复</button>', '#doctorList': '<button class="doctor">' + option + '</button>'},
  'toast': {'#stack': ['info', 'success', 'warning', 'error'].map(kind =>
    '<div class="toast ' + kind + ' paused"><div class="t-meta"><span data-state>已暂停</span></div></div>').join('')},
  'time-input': {'#chips': '<button>09:30</button>'},
  'tooltip': {'#dash-stage': '<button class="trigger">提示</button>', '#per-stage': '<li class="per"><span class="st">开</span></li>'},
  'two-way-stroke': {
    '#level-row': level, '#board': '<button class="node headA activeHead">A</button>',
    '#heads': '<div class="head-chip a active">笔头甲</div><div class="head-chip b">笔头乙</div>'
  },
  'typing': {'#texts': '<button class="text-card" aria-pressed="true">' + option + '</button>', '#passage': '<span class="current">字</span>'},
  'undo-history': {'#timeline': '<button class="node">操作<span class="tag">分支</span><span class="meta">说明</span></button>'},
  'video-timeline': {'#tracks': ['video:v1', 'video:v2', 'text:t1', 'audio:a1'].map(value => {
    const [kind, track] = value.split(':');
    return '<div class="clip" data-kind="' + kind + '" data-track="' + track + '"><span>片段</span><small>时长</small></div>';
  }).join('')},
  'virtual-scroll': {
    '#window': ['info', 'ok', 'warn', 'error'].map(level =>
      '<div class="row is-active" role="option" aria-selected="true">' +
      '<span class="seq">#10050 <span class="time">02:46:40</span></span>' +
      '<span class="level ' + level + '">' + level.toUpperCase() + '</span>' +
      '<span class="svc">api-gateway</span><span class="msg">请求处理完成</span><span class="log-id">ID 10000</span></div>'
    ).join('')
  },
  'week-schedule': {'#calendar': calendarEntries('event', '个人')},
  'wizard': {'#stepsBar': '<button class="step-dot"><span class="n">1</span></button>', '#stepPanels': choice},
  'translation': {'#domainChips': filterChip, '#directionOptions': serviceOption,
    '#orderBox': '<ol class="stages"><li><span class="dot">1</span><span><b>进度</b><span>说明</span></span></li></ol>'},
  'tutoring': {'#subject-chips': filterChip, '#packages': serviceOption, '#lesson-slots': availableSlot, '#homework-area': practice},
  'wedding-planning': {'#catChips': filterChip, '#supplierGrid': '<div class="supplier"><button class="act primary">预订婚期档期</button></div>'},
  'yoga-course': {...lesson, '#poses-area': practice},
  'xiangqi': {'#difficulty-chips': filterChip, '#level-chips': levelChip, '#board': '<button class="cell red"><span class="piece">帅</span></button><button class="cell black"><span class="piece">将</span></button>'},
  'adaptive-stepper': {'#stepper': '<button class="step"><span class="dot">1</span><span class="sname">步骤</span></button>'},
  'animated-alert-banner': {'#stack': ['info', 'success', 'warning', 'error'].map(kind =>
    '<div class="banner b-' + kind + '"><button class="x">×</button></div>').join('')},
  'animated-color-selector': {
    '#palette': '<button class="swatch" role="radio" aria-checked="true"></button>',
    '#formats': '<button class="fmt"><span class="k">HEX</span><span class="v">色值</span><span class="cp">复制</span></button>'
  },
  'animated-breadcrumb': {'#crumbs': '<span class="ccur" aria-current="page">当前页</span><div class="cmenu"><a>目录</a></div>'},
  'animated-pagination': {'#pager': '<button class="page-btn">1</button>'},
  'arc-picker': {'#arc': '<button class="opt">' + option + '</button>'},
  'bounce-sidebar': {'#bar': '<button class="item" aria-pressed="true"><span class="ic" aria-hidden="true">▤</span><span class="lb">概览</span></button>'},
  'bouncy-accordion': {'#acc': '<div class="item"><button class="head" aria-expanded="false"><span>问题</span><span class="badge">新</span></button></div>'},
  'calendar-heatmap': {'#cols': '<div class="weekday" role="row"><button class="cell" role="gridcell" data-l="2"></button></div>'},
  'calendar-picker': {'#grid': '<div class="calendar-row" role="row">' + day +
    '<button class="day past" role="gridcell" aria-disabled="true">12</button><button class="day weekend" role="gridcell">16</button></div>'},
  'combobox-search': {'#list': '<button class="opt" role="option" aria-selected="true">城市<span class="code">ID</span>' + tick +
    '</button><div class="empty"><button>清空输入</button></div>'},
  'contextual-floating-toolbar': {'#tiles': '<button class="tile" aria-pressed="true"><span class="art" aria-hidden="true"></span>' +
    '<span class="meta"><strong>素材</strong><span class="mark">★ 重点</span></span><span class="meta-sub">原创构图样例</span></button>'},
  'cylinder-carousel': {'#dots': '<button class="dot" aria-current="true"></button>'},
  'data-table-sortable': {
    '#head': '<th><button class="sortbtn">产品<span class="arr" aria-hidden="true">↕</span></button></th>',
    '#body': '<tr class="selected"><td><button class="row-pick" aria-pressed="true">记录</button></td><td>数量</td></tr>'
  },
  'date-range-picker': {'#months': '<div class="month"><div class="mhead"><button class="navbtn">‹</button></div>' +
    '<div class="grid"><div class="calendar-row" role="row">' + day + '</div></div></div>'},
  'draggable-event-timeline': {
    '#years': '<span class="year">2026</span>',
    '#track': '<button class="card" aria-current="true"><time>日期</time><h3>事件</h3><div class="media"></div><p class="meta">说明</p></button>'
  },
  'endfield-nav-tab': {'#rail': '<div class="tab-wrap"><button class="tab-btn"><span class="tab-title">标题</span></button></div>'},
  'file-selection-queue': {'#queue': '<li><strong>文件</strong><small>已通过本地预检</small><button data-id="1">移除</button></li>'},
  'file-tree': {'#tree': '<div class="node"><button class="row" role="treeitem" aria-expanded="false"><span class="caret">▸</span><span class="name">目录</span></button></div>'},
  'flight-seat-map': {'#cabin': '<button class="seat">1A</button>'},
  'flow-allocation': {'#chart': '<button class="node" aria-pressed="true">节点<strong>1</strong></button>'},
  'gradient-mesh-background': {'#paletteSeg': '<button>配色</button>'},
  'hierarchy-resource-tree': {'#tree': '<li class="treeitem"><div class="tree-row">目录</div></li>'},
  'image-viewer-lightbox': {'#gallery': '<button class="thumb"><span class="pic"><svg></svg></span><span class="cap">标题</span></button>'},
  'loaders-collection': {'#grid': '<article class="card"><button class="copy">复制此款</button></article>'},
  'multi-select-tags': {
    '#field': '<span class="chip">标签<button>×</button></span>',
    '#list': '<button class="opt" role="option" aria-selected="true">标签' + tick + '</button>'
  },
  'preview-rail': {'#stage': '<div class="art"></div>'},
  'shader-background': {'#palGroup': '<button aria-pressed="true">配色</button>'},
  'shared-layout-background': {'#seg': '<button aria-pressed="true">选项</button>', '#menu': '<button aria-pressed="true"><span class="dot"></span><span>菜单</span></button>'},
  'split-flap-display': {'#dots': '<button><i></i></button>'},
  'theme-studio-page': {'#swatches': '<label class="sw"><input type="radio"><i></i></label>', '#grays': '<label class="chip"><input type="radio"><i>中性灰</i></label>', '#presets': '<label class="preset"><input type="radio"><i><span><b>经典</b><small>说明</small></span></i></label>'},
  'timeline-range-selector': {'#wave': '<i></i>'},
  'transfer-picker': {'#left': '<label class="item"><input type="checkbox"><strong>名称</strong><small>说明</small></label>'},
  'typing-text': {'#dots': '<button><i></i></button>'},
  'wheel-picker': {'#wheel': '<div class="opt">1</div>'},
  'zone-planner': {'#cities': '<button aria-pressed="true"><svg aria-hidden="true"><path></path></svg>城市</button>'}
};

// 这些透明控件的选中底色来自独立的定位层。按演示中已有样式取色。
const indicators = {
  'command-palette': {'.item': '.hl'},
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
    if (html.startsWith('<tr>') || html.startsWith('<tr ')) {
      const table = document.createElement('table');
      table.innerHTML = '<tbody>' + html + '</tbody>';
      container.append(...table.querySelectorAll('tr'));
    } else {
      container.insertAdjacentHTML('beforeend', html);
    }
  }
  for (const [parent, html] of Object.entries(fixtures[name.replace(/-lab$/, '')] ?? {})) add(parent, html);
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
    for (const [bg] of palette.matchAll(/#[a-f0-9]{6}/gi)) add('#canvas', '<div class="shape" style="background:' + bg + '">图形</div>');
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
  if (name === 'file-selection-queue') document.querySelector('#queue').hidden = false;
  if (name === 'combobox-search' || name === 'multi-select-tags') document.querySelector('#list').hidden = false;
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
    document.querySelector('.nav-item').dataset.auditLayer = '#gooeyCanvas';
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
  // li.now.dot 要求同一节点有两个类，实际编号是 li.now 内的 span.dot，后者必须实测。
  if (name === 'translation-lab' && !document.querySelector('.stages li.dot') && document.querySelector('.stages li > span.dot')) {
    targets.delete('.stages li.now.dot');
  }
  // 同名状态用于特效、货币符号或布局显示，不表示选择。
  const unrelated = {
    'glitch-text-lab': '.glitch.on', 'pricing-page-section': '.price .cur',
    'multi-step-form-lab': '.panel.is-active', 'navigation-menu-lab': '.nav-panel.is-active',
    'listbox-lab': '.picked', 'merge-conflict-lab': '.side.current'
  };
  targets.delete(unrelated[name]);
}
