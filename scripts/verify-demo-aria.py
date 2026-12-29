#!/usr/bin/env python3
"""Verify named groups, regions and dynamic roles in the audited standalone Demos."""
import argparse
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

DEMOS = Path(__file__).resolve().parents[1] / 'demos'
# Check role + accessible name independently of the element's tag and CSS class.
GROUPS = {
    'animated-alert-banner': ['通知横幅区'],
    'animated-color-selector': ['色值格式，点按复制'],
    'animated-hero-section': ['示例客户名单（虚构）'],
    'color-picker-pro': ['色值输出，点按复制'],
    'file-tree': ['当前选中路径'],
    'glass-panel': ['所选材质独立参数'],
    'linked-activity-timeline': ['分类图例'],
    'pull-to-refresh': ['下拉刷新演示区'],
    'spring-detent-slider': ['实时运动数据'],
    'toast-stack': ['通知列表'],
    'wave-reveal': ['晨光配色色板'],
    'angle-slider-lab': ['角度步进'],
    'animated-beam-lab': ['读数', '连线光束舞台，聚焦时暂停行进'],
    'breakout-lab': ['挡板按钮'],
    'cascade-tree-lab': ['已选汇总'],
    'character-mix-lab': ['读数'],
    'chart-brush-lab': ['选区统计'],
    'circular-text-lab': ['读数'],
    'collab-cursor-lab': ['协作事件记录'],
    'compare-slider-lab': ['读数', '对比舞台，按下任意处拖动分割线'],
    # Batch 67. Keep a separate name for the stage and its readouts.
    'confetti-lab': ['读数'],
    'connect-four-lab': ['按列落子'],
    'count-up-lab': ['数字看板：四个计数器，可逐个设定目标值观察滚动'],
    'cursor-glow-lab': ['读数', '光标光晕舞台，键盘进入时光晕隐藏'],
    'curved-loop-lab': ['读数'],
    'electric-border-lab': ['读数'],
    'email-thread-lab': ['计数'],
    'evervault-card-lab': ['读数', '加密卡舞台'],
    'faceted-filter-lab': ['状态读数', '已选筛选条件'],
    'flickering-grid-lab': ['读数'],
    'flip-counter-lab': ['读数', '计数翻牌舞台，聚焦时暂停自动走字'],
    'flow-graph-lab': ['画布缩放'],
    'fuzzy-text-lab': ['读数'],
    'gantt-lab': ['图例'],
    'glitch-text-lab': ['读数', '故障文字舞台，可聚焦，空格键触发一轮故障'],
    'guided-tour-lab': ['读数'],
    'guitar-practice-lab': ['和弦转换序列'],
    'hover-preview-list-lab': ['状态读数'],
    'icon-cloud-lab': ['读数', '图标云舞台，可拖拽旋转，方向键拨动'],
    'import-mapping-lab': ['映射汇总'],
    'interactive-grid-lab': ['读数', '互动网格舞台，移动指针点亮格子，点击注入脉冲'],
    'kanban-drag-lab': ['虚构任务看板'],
    'lamp-glow-lab': ['读数'],
    'lens-lab': ['读数'],
    'link-preview-lab': ['读数'],
    'logo-loop-lab': ['读数', 'Logo 轮播带，聚焦时减速'],
    'magnet-button-lab': ['读数', '磁吸按钮舞台，聚焦时冻结位移'],
    'magnetic-hover-lab': ['磁吸舞台：在此区域移动指针，附近元素会被吸附偏移'],
    'map-cluster-lab': ['地图聚类工具栏'],
    # Batch 68. Repeated groups and names derived from live data are checked below.
    'masonry-lab': ['瀑布流卡片画布'],
    'mention-completion-lab': ['已提及成员汇总'],
    'merge-conflict-lab': ['合并结果预览，未解决块以冲突标记占位', '状态读数'],
    'neon-gradient-card-lab': ['读数', '霓虹渐变卡舞台，聚焦时暂停角度'],
    'noise-overlay-lab': ['读数'],
    'number-merge-lab': ['滑动方向按钮'],
    'packet-journey-lab': ['站点索引', '状态读数'],
    'paddle-ball-lab': ['挡板按钮'],
    'palette-context-lab': ['对比度读数'],
    'parallax-gallery-lab': ['读数', '视差全景舞台，左右方向键平移，聚焦时冻结'],
    'particle-burst-lab': ['粒子舞台：在元素上点按，点按点处迸溅一批粒子'],
    'permission-matrix-lab': ['变更摘要（与已保存快照对比）', '矩阵读数'],
    'pinned-horizontal-scroll-lab': ['展品索引', '状态读数'],
    'presence-lab': ['读数'],
    'press-charge-lab': ['长按舞台：在按钮上按住充能，达到阈值触发，充满后过充超时自动释放'],
    'progress-bar-lab': ['四条任务的进度条'],
    'pulse-rings-lab': ['读数', '脉冲光环舞台，聚焦时冻结'],
    'rainbow-button-lab': ['读数'],
    'retro-grid-lab': ['读数', '复古网格舞台，聚焦时暂停滚动'],
    'ripple-lab': ['涟漪舞台：在元素上点按，点按点处生成扩散涟漪'],
    'scroll-velocity-lab': ['读数'],
    'seat-map-lab': ['图例'],
    'shimmer-button-lab': ['读数'],
    'skeleton-load-lab': ['骨架屏看板：五个内容块按各自时序落位'],
    'snake-lab': ['方向按钮'],
    # Batch 69. Keep the individual controls and the visual stages distinct.
    'sokoban-lab': ['方向按钮'],
    'sparkles-lab': ['读数', '星光粒子舞台，聚焦或悬停时暂停'],
    'split-text-lab': ['预置文案', '拆分粒度', '交错顺序', '入场读数'],
    'spotlight-lab': ['光斑舞台：在卡片上移动指针，卡面会出现跟随指针的高光光斑'],
    'spreadsheet-formula-lab': ['当前公式引用图例'],
    'spring-drawer-lab': ['读数'],
    'star-border-lab': ['读数', '星光边框舞台，聚焦时暂停'],
    'sticky-card-stack-lab': ['滚动读数'],
    'sticky-scrollytelling-lab': ['步骤导航'],
    'text-pressure-lab': ['读数'],
    'tilt-lab': ['倾斜舞台：在卡片上移动指针，卡片随指针位置透视倾斜'],
    'translation-lab': ['字数统计'],
    'true-focus-lab': ['读数', '焦点框舞台，左右方向键移动焦点'],
    'tweet-card-lab': ['读数'],
    'undo-history-lab': ['画布，可拖拽图形移动，拖拽合并为一条命令'],
    'video-dialog-lab': ['读数'],
    'vortex-lab': ['读数', '涡流背景舞台，聚焦时暂停'],
    'week-schedule-lab': ['一周日程网格', '当前选中事件', '负责人颜色图例'],
    'whiteboard-freehand-lab': ['读数'],
    'wizard-lab': ['读数'],
    'wobble-card-lab': ['读数', '波动卡舞台，聚焦时冻结姿态'],
    'word-rotate-lab': ['读数', '词语轮换舞台，聚焦时暂停轮换'],
    'rhythm-tap-lab': ['轨道敲击按钮'],
}
REGIONS = {
    'scroll-progress-indicator': '演示文章，可滚动',
    'theme-studio-page': '当前 CSS 令牌',
    'tracing-beam-lab': '可滚动长文舞台，左侧光束追踪阅读进度',
}
ENTRIES = [
    *GROUPS, *REGIONS, 'mega-footer-section', 'morphing-modal', 'carousel-lab', 'fitness-live-lab',
    'mental-math-lab', 'message-motion-lab', 'moving-service-lab', 'prescription-refill-lab', 'search-suggest-lab',
    'vocabulary-lab', 'floating-action-menu', 'hover-card-lab', 'navigation-menu-lab',
]


def check_quantities(page, labels, count):
    expect(labels).to_have_count(count)
    for item in labels.all_text_contents():
        group = page.get_by_role('group', name=item + '数量', exact=True)
        for action in ('增加', '减少'):
            expect(group.get_by_role('button', name=action + item, exact=True)).to_have_count(1)


def check_disclosure(page, name):
    # These triggers reveal regular actions, a shared card or link regions.
    expect(page.locator('[aria-haspopup], [role=menu], [role=menuitem]')).to_have_count(0)
    expanded = page.locator('button[aria-expanded=true]')
    expect(expanded).to_have_count(0)
    if name == 'floating-action-menu':
        trigger = page.locator('#fabMain')
        actions = page.locator('.fab-item')
        expect(actions).to_have_count(3)
        expect(trigger).to_have_attribute('aria-controls', ' '.join(item.get_attribute('id') for item in actions.all()))
        for key in ('Escape', 'Enter'):
            trigger.press('Enter')
            expect(expanded).to_have_accessible_name('收起快捷动作')
            for item, label in zip(actions.all(), ('新建文档', '上传图片', '录制语音')):
                expect(item.get_by_role('button', name=label)).to_be_visible()
            page.keyboard.press('Shift+Tab')
            expect(actions.last.get_by_role('button')).to_be_focused()
            page.keyboard.press(key)
            expect(trigger).to_be_focused()
            expect(trigger).to_have_accessible_name('展开快捷动作')
            expect(actions.get_by_role('button')).to_have_count(0)
    elif name == 'hover-card-lab':
        triggers = page.locator('[data-trigger]')
        expect(triggers).to_have_count(4)
        card = page.get_by_role('group', name='悬停卡片')
        triggers.first.focus()
        for trigger in triggers.all():
            expect(trigger).to_be_focused()
            expect(trigger).to_have_attribute('aria-controls', 'hoverCard')
            expect(expanded).to_have_text(trigger.inner_text())
            expect(card).to_have_id('hoverCard')
            expect(card.locator('#cardName')).to_have_text(trigger.inner_text().lstrip('@'))
            page.keyboard.press('Tab')
        expect(card.get_by_role('link')).to_be_focused()
        page.keyboard.press('Escape')
        expect(triggers.last).to_be_focused()
        expect(card).to_have_count(0)
    else:
        triggers = page.locator('.nav-trigger')
        expect(triggers).to_have_count(4)
        triggers.first.press('ArrowDown')
        for index, (label, count) in enumerate((('参观', 6), ('展览', 4), ('学术', 5), ('关于', 3))):
            if index:
                page.keyboard.press('ArrowRight')
            expect(expanded).to_have_accessible_name(label)
            panel = page.get_by_role('region', name=label + '菜单')
            expect(panel).to_have_id(triggers.nth(index).get_attribute('aria-controls'))
            links = panel.get_by_role('link')
            expect(links).to_have_count(count)
            expect(links.first).to_be_focused()
            page.keyboard.press('End')
            expect(links.last).to_be_focused()
        page.keyboard.press('Escape')
        expect(triggers.last).to_be_focused()
        expect(page.locator('.nav-panel.is-active')).to_have_count(0)
    expect(expanded).to_have_count(0)
    expect(page.locator('button[aria-expanded=false]')).to_have_count(1 if name == 'floating-action-menu' else 4)


def check_rhythm(page):
    track = page.get_by_role('img')
    expect(track).to_have_id('track')
    expect(track).to_have_accessible_name(re.compile(r'^四条音符轨道：已判定 0 / [1-9]\d*，连击 0$'))
    expect(page.get_by_role('grid')).to_have_count(0)
    buttons = page.get_by_role('group', name='轨道敲击按钮').get_by_role('button')
    expect(buttons).to_have_count(4)
    page.locator('#start').press('Enter')
    for i, key in enumerate('DFJK', 1):
        expect(buttons.nth(i - 1)).to_have_accessible_name(f'敲击第 {i} 轨，键 {key}')
        page.keyboard.press(key.lower())
        expect(page.locator('#feedback')).to_contain_text(f'空敲：第 {i} 轨')
    # In reduced motion only the step button advances the game clock.
    first_key = page.locator('#notes .note').first.inner_text()
    page.locator('#advance').focus()
    for _ in range(26):
        page.keyboard.press('Enter')
    buttons.nth('DFJK'.index(first_key)).press('Space')
    expect(page.locator('#feedback')).to_contain_text('完美')
    expect(track).to_have_accessible_name(re.compile(r'^四条音符轨道：已判定 1 / \d+，连击 1$'))
    page.keyboard.press('p')
    expect(page.locator('#pause-toggle')).to_have_attribute('aria-pressed', 'true')


def check(page, name):
    def named(role, label):
        return page.get_by_role(role, name=label, exact=True)

    for label in GROUPS.get(name, []):
        expect(named('group', label)).to_have_count(1)
    if name in REGIONS:
        region = named('region', REGIONS[name])
        region.focus()
        expect(region).to_be_focused()
        if name == 'tracing-beam-lab':
            region.press('End')
            expect(named('group', '读数').locator('#statProg')).to_have_text('100%')
    elif name in ('floating-action-menu', 'hover-card-lab', 'navigation-menu-lab'):
        check_disclosure(page, name)
    elif name == 'rhythm-tap-lab':
        check_rhythm(page)
    elif name == 'sokoban-lab':
        pad = named('group', '方向按钮')
        expect(pad.get_by_role('button')).to_have_count(4)
        pad.get_by_role('button', name='向上移动').press('Enter')
        board = page.get_by_role('grid')
        expect(board).to_be_focused()
        expect(board).to_have_accessible_name(re.compile('小人在第 2 行'))
        board.press('u')
        expect(board).to_have_accessible_name(re.compile('小人在第 3 行'))
    elif name == 'split-text-lab':
        presets = named('group', '预置文案').get_by_role('button')
        expect(presets).to_have_count(4)
        presets.nth(1).press('Enter')
        expect(page.locator('#stageTextSr')).to_have_text('Design arrives one word at a time')
        for label, option in [('拆分粒度', '逐词'), ('交错顺序', '逆序')]:
            group = named('group', label)
            group.get_by_role('button', name=option).press('Enter')
            expect(group.get_by_role('button', pressed=True)).to_have_text(option)
        expect(named('group', '入场读数').locator('#statUnits')).to_have_text('7')
    elif name == 'spreadsheet-formula-lab':
        legend = named('group', '当前公式引用图例')
        expect(legend).to_contain_text('B2:D2')
        legend.get_by_role('button', name='定位').press('Enter')
        expect(page.locator('#addrBox')).to_have_text('B2')
        expect(legend.get_by_role('button')).to_have_count(0)
    elif name == 'sticky-scrollytelling-lab':
        dots = named('group', '步骤导航').get_by_role('button')
        expect(dots).to_have_count(5)
        dots.nth(2).press('Enter')
        expect(dots.nth(2)).to_have_attribute('aria-current', 'step')
        expect(page.locator('#steps [aria-current=step]')).to_have_attribute('data-step', '2')
    elif name == 'true-focus-lab':
        stage = named('group', GROUPS[name][1])
        stage.press('ArrowRight')
        expect(stage).to_be_focused()
        expect(named('group', '读数').locator('#statWord')).to_have_text('是')
    elif name == 'translation-lab':
        page.locator('#sourceText').fill('你好 demo 69')
        expect(named('group', '字数统计').locator('b')).to_have_text(['4', '2', '1', '1', '10'])
    elif name == 'undo-history-lab':
        canvas = named('group', GROUPS[name][0])
        canvas.get_by_role('button', name='方块1').press('Space')
        expect(canvas.get_by_role('button', pressed=True)).to_have_accessible_name('方块1')
        page.locator('#addBtn').press('Enter')
        expect(canvas.get_by_role('button')).to_have_count(3)
    elif name == 'vocabulary-lab':
        review = named('region', '单词复习区')
        queue = named('region', '到期队列')
        expect(queue.locator('.word-item').first).to_be_visible()
        page.locator('#start').press('Enter')
        review.get_by_role('button', name='拼写模式').press('Enter')
        expect(review.get_by_role('textbox')).to_be_enabled()
        review.get_by_role('button', name='闪卡模式').press('Enter')
        review.locator('#flip').press('Enter')
        expect(review.locator('.meaning')).to_be_visible()
    elif name == 'week-schedule-lab':
        calendar = named('group', '一周日程网格')
        expect(calendar.get_by_role('group')).to_have_count(7)
        monday = calendar.get_by_role('group', name='周一 12月7日日程')
        monday.get_by_role('button', name='设计走查').press('ArrowRight')
        tuesday = calendar.get_by_role('group', name='周二 12月8日日程')
        expect(tuesday.get_by_role('button', name='设计走查', pressed=True)).to_be_focused()
        expect(named('group', '当前选中事件')).to_contain_text('设计走查 · 周二 10:30')
        page.locator('#weekendCheck').press('Space')
        expect(calendar.get_by_role('group')).to_have_count(5)
    elif name == 'mega-footer-section':
        footer = named('contentinfo', '松果工作台页脚')
        expect(footer.get_by_role('link')).to_have_count(18)
    elif name == 'animated-alert-banner':
        page.locator('[data-fire=error]').press('Enter')
        expect(named('group', '通知横幅区').get_by_role('alert')).to_contain_text('同步失败')
    elif name == 'wave-reveal':
        page.locator('#switchBtn').press('Enter')
        expect(named('group', '星夜配色色板')).to_be_visible()
        expect(named('group', '晨光配色色板')).to_have_count(0)
    elif name == 'morphing-modal':
        trigger = page.locator('#trigger')
        dialog = named('dialog', '新建项目')
        for key in ('Escape', 'Enter'):
            trigger.press('Enter')
            expect(dialog.locator('form')).to_be_visible()
            field = dialog.get_by_role('textbox')
            expect(field).to_be_focused()
            field.fill('测试项目')
            field.press(key)
            expect(trigger).to_be_focused()
            expect(dialog).to_have_count(0)
            expect(page.locator('#status')).to_contain_text('Esc' if key == 'Escape' else '测试项目')
    elif name == 'fitness-live-lab':
        comments = named('list', '弹幕列表（减少动效静止呈现）')
        expect(comments.get_by_role('listitem').first).to_be_visible()
        toggle = page.locator('#danmaku-toggle')
        toggle.press('Enter')
        expect(comments).to_have_count(0)
        toggle.press('Enter')
        expect(comments.get_by_role('listitem').first).to_be_visible()
    elif name == 'import-mapping-lab':
        head = page.locator('#preview-head')
        for _ in range(2):
            expect(head.locator('.req[aria-hidden=true]')).to_have_count(4)
            for field in ('姓名', '邮箱', '入职日期', '工号'):
                expect(head.get_by_role('columnheader', name=field + ' 必填')).to_have_count(1)
            page.locator('#strict-toggle').press('Space')
    elif name == 'connect-four-lab':
        columns = named('group', '按列落子')
        expect(columns.get_by_role('button')).to_have_count(7)
        expect(columns.get_by_role('button', name='在第 1 列落子')).to_have_count(1)
    elif name == 'faceted-filter-lab':
        chips = named('group', '已选筛选条件')
        page.locator('#cat-list input').first.press('Space')
        remove = chips.get_by_role('button', name='移除筛选')
        expect(remove).to_have_count(1)
        remove.press('Enter')
        expect(chips).to_contain_text('未选条件')
    elif name == 'mental-math-lab':
        page.locator('#start').press('Space')
        named('region', '答题区').get_by_role('button', name='跳过').press('Space')
        wrong = named('region', '错题本')
        wrong.get_by_role('button', name='移出').press('Space')
        expect(wrong.get_by_role('button', name='重练错题')).to_be_disabled()
    elif name == 'mention-completion-lab':
        editor = page.locator('#editor')
        summary = named('group', '已提及成员汇总')
        expect(editor).to_have_attribute('aria-controls', 'popup')
        expect(page.locator('#popup')).to_have_count(1)
        page.locator('#sampleBtn').press('Enter')
        popup = named('listbox', '提及候选成员')
        expect(popup).to_have_id('popup')
        option = popup.get_by_role('option', selected=True)
        expect(option).to_contain_text('林小满')
        expect(editor).to_have_attribute('aria-activedescendant', option.get_attribute('id'))
        expect(editor).to_be_focused()
        editor.press('Enter')
        expect(popup).to_have_count(0)
        expect(summary).to_contain_text('@林小满')
        page.locator('#clearBtn').press('Enter')
        expect(summary).to_contain_text('暂无')
    elif name == 'merge-conflict-lab':
        common = named('group', '双方一致段')
        expect(common).to_have_count(5)
        page.locator('#conflict-port').press('c')
        expect(common).to_have_count(5)
        expect(named('group', '状态读数')).to_contain_text('未解决：3 处')
        preview = named('group', '合并结果预览，未解决块以冲突标记占位')
        expect(preview.get_by_role('table')).to_contain_text('retry = 2')
        preview.focus()
        expect(preview).to_be_focused()
    elif name == 'message-motion-lab':
        log = named('log', '聊天消息')
        expect(log.get_by_role('group')).to_have_count(3)
        bubble = named('group', '对方：可以右滑这条消息，也可以点「回复」。')
        bubble.press('r')
        expect(page.locator('#message-input')).to_be_focused()
        expect(page.locator('#reply-text')).to_contain_text('可以右滑这条消息')
        page.locator('#change-chat').press('Enter')
        expect(log.get_by_role('group')).to_have_count(2)
        page.locator('#message-input').fill('已复核')
        page.locator('#message-input').press('Enter')
        expect(named('group', '我：已复核')).to_be_visible()
    elif name == 'moving-service-lab':
        labels = page.locator('#itemGrid .item > div > b')
        check_quantities(page, labels, 10)
        sofa = named('group', '三人沙发数量')
        sofa.get_by_role('button', name='增加三人沙发').press('Enter')
        expect(sofa.locator('b')).to_have_text('2')
        expect(page.locator('#itemGrid b[aria-label]')).to_have_count(0)
    elif name == 'prescription-refill-lab':
        labels = page.locator('#medicineList label b')
        check_quantities(page, labels, 3)
        medicine = named('group', '示例药品 A数量')
        medicine.get_by_role('button', name='减少示例药品 A').press('Enter')
        expect(medicine.locator('output')).to_have_text('1 盒')
        page.locator('[data-rx="rx-b"]').press('Enter')
        expect(medicine).to_have_count(0)
        check_quantities(page, labels, 2)
    elif name == 'search-suggest-lab':
        results = named('region', '搜索结果')
        expect(results.get_by_role('heading')).to_have_text('尚未搜索')
        query = page.get_by_role('combobox')
        query.fill('甘特图')
        query.press('Enter')
        expect(results.get_by_role('listitem')).to_contain_text('甘特图')
    elif name == 'scroll-velocity-lab':
        stage = page.locator('#velStage')
        expect(stage.get_by_role('article', name='演示长文（虚构）')).to_have_count(1)
        stage.focus()
        expect(stage).to_be_focused()
    elif name == 'packet-journey-lab':
        buttons = named('group', '站点索引').get_by_role('button')
        readout = named('group', '状态读数')
        expect(buttons).to_have_count(6)
        for index, latency in enumerate((0, 18, 42, 54, 60, 91)):
            buttons.nth(index).press('Enter')
            expect(buttons.nth(index)).to_have_attribute('aria-current', 'true')
            expect(readout.locator('#stationReadout')).to_have_text(str(index))
            expect(readout.locator('#latencyReadout')).to_have_text(f'{latency} ms')
    elif name == 'pinned-horizontal-scroll-lab':
        buttons = named('group', '展品索引').get_by_role('button')
        expect(buttons).to_have_count(6)
        buttons.nth(1).press('Enter')
        expect(buttons.nth(1)).to_have_attribute('aria-current', 'true')
        expect(buttons.first).to_have_attribute('aria-current', 'false')
    elif name == 'parallax-gallery-lab':
        stage = named('group', GROUPS[name][1])
        stage.press('ArrowRight')
        expect(stage).to_be_focused()
        expect(page.locator('#statTarget')).to_have_text('0.20')
    elif name == 'progress-bar-lab':
        expect(named('group', '四条任务的进度条').get_by_role('progressbar')).to_have_count(4)
    elif name == 'carousel-lab':
        track = page.locator('#track')
        expect(track.get_by_role('group')).to_have_count(6)
        for index, slide in enumerate(track.locator('.slide').all(), 1):
            title = slide.locator('h3').inner_text()
            expect(slide).to_have_accessible_name(f'{title}（第 {index} 张，共 6 张）')
            expect(slide).to_have_attribute('aria-roledescription', 'slide')
        page.locator('#next-btn').press('Enter')
        expect(page.locator('[data-dot="1"]')).to_have_attribute('aria-disabled', 'true')
        expect(page.locator('[data-dot="0"]')).not_to_have_attribute('aria-disabled', 'true')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable', help='Path to Playwright Firefox')
    parser.add_argument('--demos', type=Path, default=DEMOS)
    args = parser.parse_args()
    failures = []
    with sync_playwright() as pw:
        browser = pw.firefox.launch(executable_path=args.executable)
        for width in (320, 390, 768, 1280):
            for theme in ('light', 'dark'):
                context = browser.new_context(viewport={'width': width, 'height': 850}, has_touch=True,
                                              color_scheme=theme, reduced_motion='reduce', service_workers='block')
                context.route('**/*', lambda route: route.abort())
                page = context.new_page()
                page.set_default_timeout(5000)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                for name in ENTRIES:
                    errors.clear()
                    section = 'curated' if name.endswith('-lab') else 'components'
                    html = (args.demos / section / name / 'index.html').read_text(encoding='utf8')
                    try:
                        page.goto('about:blank')
                        page.set_content(html, wait_until='domcontentloaded')
                        if name == 'glass-panel':
                            page.evaluate('theme => document.body.dataset.theme = theme', theme)
                        check(page, name)
                    except Exception as error:
                        errors.append(str(error))
                    if errors:
                        failure = f'{width} {theme} {name}: {errors}'
                        print(failure, flush=True)
                        failures.append(failure)
                context.close()
                print('checked', width, theme, len(ENTRIES), flush=True)
        browser.close()
    if failures:
        raise SystemExit(f'{len(failures)} failed checks')


if __name__ == '__main__':
    main()
