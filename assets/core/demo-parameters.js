// Generated from canonical TypeScript by npm run types:sync; do not edit.
export const PARAMETER_CHANNEL = 'ui-vault:demo-parameters';
export const PARAMETER_VERSION = 1;
export const FOUNDATION_ID = 'ui-foundation-kit';
export const FOUNDATION_PREVIEW = 'demos/experiments/ui-foundation-kit/index.html';
export const FOUNDATION_FIELDS = Object.freeze([
    { key: 'canvas', label: '画布颜色', type: 'color', css: '--ui-canvas' },
    { key: 'surface', label: '表面颜色', type: 'color', css: '--ui-surface' },
    { key: 'text', label: '文字颜色', type: 'color', css: '--ui-text' },
    { key: 'muted', label: '次级文字', type: 'color', css: '--ui-muted' },
    { key: 'border', label: '边框颜色', type: 'color', css: '--ui-border' },
    { key: 'accent', label: '强调色', type: 'color', css: '--ui-accent' },
    { key: 'accent-on', label: '强调色文字', type: 'color', css: '--ui-accent-on' },
    { key: 'radius', label: '基础圆角', type: 'number', css: '--ui-radius-md', min: 0, max: 32, unit: 'px' },
    { key: 'space', label: '基础间距', type: 'number', css: '--ui-space-4', min: 4, max: 32, unit: 'px' },
    { key: 'control', label: '控件高度', type: 'number', css: '--ui-size-control', min: 24, max: 64, unit: 'px' },
    { key: 'font', label: '基础字号', type: 'number', css: '--ui-type-base', min: 12, max: 22, unit: 'px' },
    { key: 'motion', label: '基础动效时长', type: 'number', css: '--ui-motion-fast', min: 0, max: 600, unit: 'ms' }
].map(item => Object.freeze(item)));
const enumField = (key, label, choices) => Object.freeze({ key, label, type: 'enum', options: Object.freeze(choices.map(item => item.value)), choices: Object.freeze(choices.map(item => Object.freeze(item))) });
export const BACKDROP_FIELDS = Object.freeze([
    enumField('effect', '背景效果', [{ "value": "aurora", "label": "流动极光" }, { "value": "mesh", "label": "网格渐变" }, { "value": "silk", "label": "丝绸流彩" }, { "value": "lava", "label": "流体色团" }, { "value": "holo", "label": "镭射幻彩" }, { "value": "fluted", "label": "渐变条屏" }, { "value": "grainy", "label": "颗粒渐变" }, { "value": "horizon", "label": "暮光地平线" }, { "value": "beams", "label": "舞台光束" }, { "value": "sunburst", "label": "日芒" }, { "value": "ring", "label": "霓虹光环" }, { "value": "bokeh", "label": "光斑散景" }, { "value": "retro", "label": "赛博网格" }, { "value": "memphis", "label": "孟菲斯" }, { "value": "isogrid", "label": "等距晶格" }, { "value": "arches", "label": "彩虹拱门" }, { "value": "topo", "label": "等高线" }, { "value": "swiss", "label": "瑞士构成" }, { "value": "bauhaus", "label": "包豪斯构成" }, { "value": "papercut", "label": "剪纸层叠" }, { "value": "stars", "label": "夜空星点" }, { "value": "ribbed", "label": "棱纹玻璃" }, { "value": "cv-tiles", "label": "包豪斯方阵" }, { "value": "cv-iso", "label": "等距方柱" }, { "value": "cv-halftone", "label": "半调波点" }, { "value": "cv-orbits", "label": "轨道刻度" }, { "value": "gl-moire", "label": "摩尔纹" }, { "value": "cv-tri", "label": "三角镶嵌" }, { "value": "cv-spiro", "label": "繁花曲线" }, { "value": "cv-tunnel", "label": "方阵旋涡" }, { "value": "gl-hex", "label": "蜂巢脉冲" }, { "value": "gl-kaleido", "label": "几何万花筒" }, { "value": "gl-liquid", "label": "液态流光" }, { "value": "gl-ribbon", "label": "丝带光流" }, { "value": "gl-cells", "label": "细胞光晶" }, { "value": "gl-nebula", "label": "涡旋星云" }, { "value": "gl-chrome", "label": "液态金属" }, { "value": "cv-particles", "label": "粒子星座" }, { "value": "cv-flow", "label": "流场笔触" }, { "value": "cv-ridge", "label": "山脊波线" }, { "value": "cv-rain", "label": "数字雨" }, { "value": "cv-truchet", "label": "弧线拼贴" }]),
    enumField('palette', '配色方案', [{ "value": "0", "label": "极地" }, { "value": "1", "label": "落日" }, { "value": "2", "label": "赛博" }, { "value": "3", "label": "深海" }, { "value": "4", "label": "石墨金" }, { "value": "5", "label": "森野" }, { "value": "6", "label": "奶油" }, { "value": "7", "label": "雾蓝" }, { "value": "8", "label": "莫兰迪" }, { "value": "9", "label": "黑白" }]),
    { key: 'intensity', label: '强度（%）', type: 'number', min: 20, max: 100 },
    { key: 'speed', label: '速度（%）', type: 'number', min: 25, max: 300, step: 5 },
    { key: 'blur', label: '柔化', type: 'number', min: 0, max: 70 },
    enumField('motion', '动态模式', [{ value: 'dynamic', label: '动态' }, { value: 'static', label: '静态' }]),
    { key: 'grain', label: '颗粒纹理', type: 'boolean' },
    { key: 'vignette', label: '暗角', type: 'boolean' },
    { key: 'follow', label: '指针跟随', type: 'boolean' }
].map(item => Object.freeze(item)));
export const ORB_FIELDS = Object.freeze([
    { key: 'speed', label: '流速（%）', type: 'number', min: 25, max: 200, step: 5 },
    { key: 'playing', label: '播放动画', type: 'boolean' },
    { key: 'glass', label: '玻璃外壳', type: 'boolean' }
].map(item => Object.freeze(item)));
export const WARM_LAYOUT_FIELDS = Object.freeze([
    { key: 'canvas', label: '画布颜色', type: 'color', css: '--warm-canvas', default: '#f4f0eb' },
    { key: 'surface', label: '卡片颜色', type: 'color', css: '--warm-surface', default: '#fdfbf8' },
    { key: 'accent', label: '进度条强调色', type: 'color', css: '--warm-accent', default: '#db976e' },
    { key: 'sidebar', label: '侧栏宽度', type: 'number', css: '--warm-sidebar', min: 160, max: 300, unit: 'px', default: 205 },
    { key: 'radius', label: '卡片圆角', type: 'number', css: '--warm-radius', min: 0, max: 32, unit: 'px', default: 14 },
    { key: 'gap', label: '卡片间距', type: 'number', css: '--warm-gap', min: 8, max: 32, unit: 'px', default: 14 },
    { key: 'padding', label: '卡片内边距', type: 'number', css: '--warm-padding', min: 12, max: 32, unit: 'px', default: 21 },
    { key: 'gradient', label: '启用表面渐变', type: 'boolean', group: '表面渐变', default: false },
    { key: 'gradientEnd', label: '渐变终点颜色', type: 'color', group: '表面渐变', default: '#efdecf' },
    { key: 'gradientAngle', label: '渐变角度', type: 'number', group: '表面渐变', min: 0, max: 360, unit: '°', default: 135 },
    { key: 'gradientMid', label: '启用中间色标', type: 'boolean', group: '表面渐变', default: false, extension: 2 },
    { key: 'gradientMidColor', label: '中间色标颜色', type: 'color', group: '表面渐变', default: '#e5c8ac', extension: 2 },
    { key: 'gradientMidPosition', label: '中间色标位置', type: 'number', group: '表面渐变', min: 0, max: 100, unit: '%', default: 50, extension: 2 },
    { key: 'gradientMid2', label: '启用第二个中色标', type: 'boolean', group: '表面渐变', default: false, extension: 2 },
    { key: 'gradientMid2Color', label: '第二个中色标颜色', type: 'color', group: '表面渐变', default: '#f7e6d5', extension: 2 },
    { key: 'gradientMid2Position', label: '第二个中色标位置', type: 'number', group: '表面渐变', min: 0, max: 100, unit: '%', default: 75, extension: 2 },
    { key: 'shadowColor', label: '阴影颜色', type: 'color', group: '阴影', default: '#493a32' },
    { key: 'shadowOpacity', label: '阴影不透明度', type: 'number', group: '阴影', min: 0, max: 50, unit: '%', default: 0 },
    { key: 'shadowBlur', label: '阴影模糊', type: 'number', group: '阴影', min: 0, max: 48, unit: 'px', default: 16 },
    { key: 'shadowY', label: '阴影纵向偏移', type: 'number', group: '阴影', min: 0, max: 24, unit: 'px', default: 6 },
    { key: 'shadow2Color', label: '第二层阴影颜色', type: 'color', group: '阴影', default: '#493a32', extension: 2 },
    { key: 'shadow2Opacity', label: '第二层阴影不透明度', type: 'number', group: '阴影', min: 0, max: 50, unit: '%', default: 0, extension: 2 },
    { key: 'shadow2Blur', label: '第二层阴影模糊', type: 'number', group: '阴影', min: 0, max: 48, unit: 'px', default: 8, extension: 2 },
    { key: 'shadow2X', label: '第二层阴影横向偏移', type: 'number', group: '阴影', min: -24, max: 24, unit: 'px', default: 0, extension: 2 },
    { key: 'shadow2Y', label: '第二层阴影纵向偏移', type: 'number', group: '阴影', min: -24, max: 24, unit: 'px', default: 2, extension: 2 },
    { key: 'shadow2Spread', label: '第二层阴影扩展', type: 'number', group: '阴影', min: -12, max: 12, unit: 'px', default: 0, extension: 2 },
    { key: 'shadowReversed', label: '反转阴影层顺序', type: 'boolean', group: '阴影', default: false, extension: 3 },
    { key: 'curveX1', label: '控制点 X1', type: 'number', group: '动效曲线', min: 0, max: 100, unit: '%', default: 20 },
    { key: 'curveY1', label: '控制点 Y1', type: 'number', group: '动效曲线', min: 0, max: 100, unit: '%', default: 80 },
    { key: 'curveX2', label: '控制点 X2', type: 'number', group: '动效曲线', min: 0, max: 100, unit: '%', default: 20 },
    { key: 'curveY2', label: '控制点 Y2', type: 'number', group: '动效曲线', min: 0, max: 100, unit: '%', default: 100 },
    { key: 'motionDuration', label: '悬停动效时长', type: 'number', group: '动效曲线', min: 0, max: 600, step: 20, unit: 'ms', default: 0 },
    { key: 'motionLift', label: '悬停抬升距离', type: 'number', group: '动效曲线', min: 0, max: 8, unit: 'px', default: 0 }
].map(item => Object.freeze(item)));
// 单文件动效只内嵌本项字段和协议函数。默认值同时用于独立运行与重置。
const numberField = (key, label, min, max, value, unit = 'ms') => ({ key, label, type: 'number', min, max, default: value, unit });
const textField = (label, maxLength, value) => ({ key: 'text', label, type: 'text', maxLength, default: value });
const motionEntry = (id, fields) => [id, Object.freeze({
        preview: 'demos/components/' + id + '/index.html',
        fields: Object.freeze(fields.map(item => Object.freeze(item)))
    })];
// 已有交互控件按真实值域登记。倍率以百分比传输，避免把浮点步长写进整数协议。
const control = (key, label, min, max, value, unit = '', step = 1) => ({ ...numberField(key, label, min, max, value, unit), step });
const toggle = (key, label, value) => ({ key, label, type: 'boolean', default: value });
const choice = (key, label, items) => ({ ...enumField(key, label, Object.entries(items).map(([value, name]) => ({ value, label: name }))), default: Object.keys(items)[0] });
const controlEntry = (id, fields, folder = 'components') => [id, Object.freeze({
        preview: 'demos/' + folder + '/' + id + '/index.html', nativeControls: true, fields: Object.freeze(fields.map(field => Object.freeze(field)))
    })];
export const MOTION_DEMOS = Object.freeze(Object.fromEntries([
    controlEntry('dither-background', [
        control('cell', '点阵格距', 4, 13, 7, 'px'), control('speed', '波纹流速', 0, 240, 100, '%', 20)
    ]),
    controlEntry('heatwave-background', [
        control('speed', '热环流速', 0, 200, 100, '%', 20), control('heat', '指针热量', 0, 200, 100, '%', 20)
    ]),
    controlEntry('luminous-flow-field', [
        choice('palette', '光色', { ice: '冰蓝', ember: '琥珀', violet: '靛紫' }),
        control('density', '流线数量', 8, 40, 24, '条', 4), control('bend', '弯曲幅度', 0, 100, 60, '%'),
        control('phase', '静态相位', 0, 359, 0, '°'), toggle('particles', '沿线光点', true), toggle('caption', '显示内容层', true)
    ]),
    controlEntry('meteors-background', [control('rate', '流星密度', 1, 10, 5)]),
    controlEntry('flickering-grid-lab', [
        control('cell', '方格尺寸', 6, 28, 12, 'px'), control('gap', '网格间距', 2, 10, 4, 'px'),
        control('chance', '闪烁概率', 1, 30, 8, '%'), control('opacity', '最高不透明度', 20, 100, 75, '%', 5),
        control('hue', '色相', 0, 360, 205, '°', 5)
    ], 'curated'),
    controlEntry('interactive-grid-lab', [
        control('cell', '网格尺寸', 18, 44, 28, 'px', 2), control('radius', '扩散半径', 10, 40, 25, '⁄10 格', 5),
        control('decay', '亮度保留率', 90, 99, 95, '%'), control('hue', '色相', 180, 330, 210, '°', 5)
    ], 'curated'),
    controlEntry('vortex-lab', [
        control('count', '粒子数量', 60, 420, 240, '颗', 20), control('speed', '旋转速度', 20, 250, 100, '%', 10),
        control('drift', '径向漂移', 0, 16, 6, '‱', 2), control('fade', '尾迹淡出', 8, 40, 18, '%', 2), control('hue', '色相', 190, 320, 225, '°', 5)
    ], 'curated'),
    controlEntry('sparkles-lab', [
        control('density', '星点数量', 20, 220, 110, '颗', 10), control('speed', '闪烁速度', 20, 300, 100, '%', 10),
        control('size', '星点尺寸', 6, 26, 16, '⁄10 px', 2), control('hue', '色相', 190, 330, 215, '°', 5)
    ], 'curated'),
    controlEntry('scroll-velocity-marquee', [control('base', '基准速度', 0, 60, 24, 'px/s', 2), control('gain', '滚动增益', 0, 300, 140, '%', 20)]),
    controlEntry('text-generate-effect', [control('gap', '逐词间隔', 40, 220, 110, 'ms', 10)]),
    controlEntry('parallax-gallery-lab', [control('shift', '视差距离', 20, 90, 60, 'px', 5)], 'curated'),
    controlEntry('scroll-velocity-lab', [
        control('base', '基准速度', 10, 120, 40, 'px/s', 5), control('gain', '滚动增益', 50, 400, 150, '%', 25),
        control('fontSize', '字号', 20, 44, 30, 'px', 2)
    ], 'curated'),
    controlEntry('pinned-horizontal-scroll-lab', [control('scrollFactor', '滚动距离系数', 60, 180, 100, '%', 10)], 'curated'),
    controlEntry('sticky-card-stack-lab', [
        control('scale', '缩小比例', 0, 100, 55, '‰', 5), control('dim', '暗化', 0, 45, 28, '%'), control('lift', '上移', 0, 36, 18, 'px')
    ], 'curated'),
    controlEntry('sticky-scrollytelling-lab', [
        control('offset', '吸顶距离', 8, 160, 24, 'px', 4), control('height', '段落高度', 62, 112, 82, 'vh', 2)
    ], 'curated'),
    controlEntry('scroll-snap-lab', [
        control('decay', '衰减', 5, 60, 22, '%'), control('proximity', '吸附距离', 40, 200, 120, 'px', 20)
    ], 'curated'),
    controlEntry('directional-material-swatch', [
        choice('preset', '材质', { aluminum: '铝', ceramic: '陶瓷', titanium: '钛' }),
        control('rough', '粗糙度', 0, 100, 32), control('aniso', '各向异性', 0, 100, 78), control('angle', '纹理方向', 0, 180, 0, '°', 5),
        control('grain', '颗粒', 0, 100, 38), control('light-x', '光源 X', 0, 100, 32, '%'), control('light-y', '光源 Y', 0, 100, 35, '%'),
        toggle('rim', '边缘光', true)
    ]),
    controlEntry('refractive-glass-panel', [
        choice('mode', '模式', { refract: '折射', flat: '平面', solid: '实色' }),
        control('bend', '折射强度', 0, 28, 18), control('edge', '边缘', 8, 40, 26), control('frost', '磨砂', 0, 12, 3),
        control('tint', '染色', 0, 60, 12, '%'), control('offset', '偏移', -100, 100, 0, 'px', 5)
    ]),
    controlEntry('noise-overlay-lab', [control('grain', '颗粒', 1, 4, 2, 'px'), control('opacity', '不透明度', 0, 60, 25, '%', 5)], 'curated'),
    controlEntry('editorial-composition-study', [
        choice('mode', '构图', { grid: '网格', editorial: '编辑', geometry: '几何' }), choice('palette', '色板', { paper: '纸张', ember: '余烬', night: '夜色' }),
        control('seed', '种子', 0, 9999, 42), control('margin', '边距', 5, 11, 7, '%'), control('density', '密度', 3, 10, 6), toggle('guides', '辅助线', false)
    ]),
    controlEntry('animated-breadcrumb', [control('width', '容器宽度', 300, 880, 880, 'px', 10)]),
    controlEntry('frame-design-lab', [control('gap', '布局间距', 4, 28, 12, 'px'), control('padding', '布局内边距', 4, 30, 15, 'px')], 'experiments'),
    motionEntry('split-flap-display', [
        textField('首条标语 · 最多 8 字', 8, '先看清，再动手'),
        numberField('step', '单片时长', 36, 180, 118),
        numberField('stagger', '字格错峰', 0, 180, 46),
        numberField('hold', '落定停留', 800, 9000, 4300),
        { key: 'ink', label: '字面颜色', type: 'color', default: '#f2f0e9' }
    ]),
    motionEntry('decrypted-text', [
        textField('目标文案 · 最多 24 字', 24, '信号已锁定，欢迎回来'),
        numberField('perChar', '逐字间隔', 20, 240, 90),
        numberField('hold', '乱码停留', 0, 1200, 260)
    ]),
    motionEntry('shine-text', [
        textField('流光文案 · 最多 24 字', 24, '让每一次发布都闪闪发光'),
        numberField('duration', '扫光周期', 500, 9000, 3200),
        numberField('angle', '光束角度', 0, 180, 110, '°'),
        numberField('width', '高光半宽', 3, 40, 10, '%')
    ]),
    motionEntry('split-text-reveal', [
        numberField('stagger', '逐字间隔', 0, 180, 45),
        numberField('duration', '上浮时长', 100, 1800, 700),
        numberField('delay', '副标题延迟', 0, 2000, 500),
        numberField('phrase', '分句间隔', 0, 500, 160)
    ]),
    motionEntry('circular-text', [
        numberField('speed', '转速', 0, 36, 14, '°/s'),
        numberField('hover', '悬停速度比例', 0, 100, 12, '%'),
        numberField('inertia', '转向缓动', 50, 1200, 350)
    ]),
    motionEntry('magnetic-button', [
        numberField('pull', '吸附强度', 0, 65, 38, '%'),
        numberField('radius', '感应半径', 60, 240, 170, 'px'),
        numberField('spring', '回弹系数', 5, 30, 14, '%')
    ]),
    motionEntry('hold-to-confirm-button', [
        numberField('duration', '确认时长', 500, 3000, 1200),
        numberField('decay', '回退时长', 40, 500, 180),
        numberField('radius', '按钮圆角', 0, 26, 12, 'px')
    ]),
    motionEntry('like-particle-button', [
        numberField('count', '粒子数量', 4, 32, 10, '颗'),
        numberField('radius', '扩散距离', 20, 90, 52, 'px'),
        numberField('duration', '飞散时长', 160, 1400, 520)
    ]),
    motionEntry('dock-magnifier', [
        numberField('zoom', '额外放大', 0, 80, 55, '%'),
        numberField('radius', '影响范围', 40, 220, 130, 'px'),
        numberField('lift', '上浮系数', 0, 42, 16, 'px')
    ]),
    motionEntry('glare-hover', [
        numberField('angle', '初始光角', 0, 360, 115, '°'),
        numberField('width', '高光半宽', 2, 30, 8, '%'),
        numberField('duration', '扫光时长', 200, 2400, 800),
        { key: 'follow', label: '跟随指针', type: 'boolean', default: true }
    ]),
    motionEntry('border-beam-card', [
        numberField('duration', '巡游周期', 1000, 15000, 7000),
        numberField('width', '光束粗细', 1, 8, 2, 'px'),
        numberField('radius', '卡片圆角', 0, 40, 12, 'px')
    ]),
    motionEntry('animated-counter', [
        numberField('duration', '计数时长', 200, 5000, 1300),
        numberField('power', '减速强度', 1, 16, 10, ''),
        numberField('stagger', '依次启动', 0, 600, 0)
    ])
]));
export function isMotionDemo(asset) {
    return asset?.source === 'local' && Object.hasOwn(MOTION_DEMOS, asset.id) && MOTION_DEMOS[asset.id]?.preview === asset.preview;
}
const REGISTRY = Object.freeze({
    ...MOTION_DEMOS,
    [FOUNDATION_ID]: { preview: FOUNDATION_PREVIEW, fields: FOUNDATION_FIELDS },
    'aurora-field': { preview: 'demos/effects/aurora-field/index.html', fields: BACKDROP_FIELDS },
    'liquid-orb': { preview: 'demos/components/liquid-orb/index.html', fields: ORB_FIELDS },
    'warm-workbench': { preview: 'demos/layouts/warm-workbench/index.html', fields: WARM_LAYOUT_FIELDS }
});
export function parameterSchemaFor(asset) {
    if (asset?.source !== 'local' || !Object.hasOwn(REGISTRY, asset.id))
        return null;
    const entry = REGISTRY[asset.id];
    return entry && asset.preview === entry.preview ? entry.fields : null;
}
export function validParameter(field, value) {
    if (field.type === 'text')
        return typeof value === 'string' && value.trim().length > 0 &&
            Array.from(value).length <= field.maxLength && !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value);
    if (field.type === 'color')
        return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
    if (field.type === 'number')
        return typeof value === 'number' && Number.isInteger(value) && value >= field.min && value <= field.max && (!field.step || (value - field.min) % field.step === 0);
    if (field.type === 'boolean')
        return typeof value === 'boolean';
    if (field.type === 'enum')
        return typeof value === 'string' && field.options.includes(value);
    return false;
}
export function normalizeParameters(fields, values, { complete = false } = {}) {
    if (!values || typeof values !== 'object' || Array.isArray(values))
        throw new TypeError('参数必须为对象');
    const result = {};
    // 值尚未校验：仅把已确认是对象的输入按键遍历，每一项仍以 unknown 交给 validParameter。
    for (const [key, value] of Object.entries(values)) {
        const field = fields.find(item => item.key === key);
        if (!field || !validParameter(field, value))
            throw new TypeError('无效参数：' + key);
        result[key] = field.type === 'color' ? value.toLowerCase() : value;
    }
    if (complete && fields.some(field => !Object.hasOwn(result, field.key)))
        throw new TypeError('缺少参数');
    return result;
}
// 仅文件导入/旧存储迁移允许补齐新字段，消息协议仍要求完整值。
export function normalizeStoredParameters(asset, values) {
    const fields = parameterSchemaFor(asset);
    if (!fields)
        throw TypeError('未登记的 Demo');
    const checked = normalizeParameters(fields, values);
    if (asset.id === 'warm-workbench') {
        const legacy = fields.filter(f => !f.group), advanced = fields.filter(f => f.group && !f.extension), extension = fields.filter(f => f.extension === 2), ordering = fields.filter(f => f.extension === 3);
        const hasAll = (items) => items.every(f => Object.hasOwn(checked, f.key));
        const hasNone = (items) => items.every(f => !Object.hasOwn(checked, f.key));
        if (hasNone(ordering)) {
            if (hasAll(legacy) && hasNone(advanced) && hasNone(extension)) {
                // WARM_LAYOUT_FIELDS 的每个字段都带 default，补齐时直接取用。
                for (const field of [...advanced, ...extension, ...ordering])
                    checked[field.key] = field.default;
            }
            else if (hasAll(legacy) && hasAll(advanced) && hasNone(extension)) {
                for (const field of [...extension, ...ordering])
                    checked[field.key] = field.default;
            }
            else if (hasAll(legacy) && hasAll(advanced) && hasAll(extension)) {
                for (const field of ordering)
                    checked[field.key] = field.default;
            }
        }
    }
    return normalizeParameters(fields, checked, { complete: true });
}
// 固定字段生成 CSS，而非透传 CSS 文本；颜色、范围及布尔值均经过完整校验。
export function warmLayoutCssValues(values) {
    // complete:true 已保证 WARM_LAYOUT_FIELDS 的每个键都存在且类型经过 validParameter 校验。
    const v = normalizeParameters(WARM_LAYOUT_FIELDS, values, { complete: true });
    const css = Object.fromEntries(WARM_LAYOUT_FIELDS.filter(f => f.css).map((f) => [f.css ?? '', String(v[f.key]) + (f.unit || '')]));
    const stops = [];
    if (v.gradientMid)
        stops.push([v.gradientMidPosition, v.gradientMidColor]);
    if (v.gradientMid2)
        stops.push([v.gradientMid2Position, v.gradientMid2Color]);
    stops.sort((a, b) => a[0] - b[0]);
    css['--warm-card-gradient'] = v.gradient ? 'linear-gradient(' + v.gradientAngle + 'deg, ' + [v.surface, ...stops.map(([position, color]) => color + ' ' + position + '%'), v.gradientEnd].join(', ') + ')' : 'none';
    const rgba = (color, opacity) => 'rgba(' + (color.slice(1).match(/../g) ?? []).map(part => parseInt(part, 16)).join(', ') + ', ' + opacity / 100 + ')';
    const shadows = [];
    if (v.shadowOpacity)
        shadows.push('0 ' + v.shadowY + 'px ' + v.shadowBlur + 'px ' + rgba(v.shadowColor, v.shadowOpacity));
    if (v.shadow2Opacity)
        shadows.push(v.shadow2X + 'px ' + v.shadow2Y + 'px ' + v.shadow2Blur + 'px ' + v.shadow2Spread + 'px ' + rgba(v.shadow2Color, v.shadow2Opacity));
    if (v.shadowReversed)
        shadows.reverse();
    css['--warm-card-shadow'] = shadows.join(', ') || 'none';
    css['--warm-motion-curve'] = 'cubic-bezier(' + [v.curveX1, v.curveY1, v.curveX2, v.curveY2].map(x => x / 100).join(', ') + ')';
    css['--warm-motion-duration'] = v.motionDuration + 'ms';
    css['--warm-motion-lift'] = v.motionDuration && v.motionLift ? -v.motionLift + 'px' : '0px';
    return css;
}
export function parameterMessage(action, requestId, values, assetId = FOUNDATION_ID) {
    return { channel: PARAMETER_CHANNEL, version: PARAMETER_VERSION, assetId, action, requestId, ...(values === undefined ? {} : { values }) };
}
export function validParameterMessage(data, actions, assetId = FOUNDATION_ID) {
    // postMessage 数据属于外部输入：这里只做属性读取与全等比较，非对象或字段缺失的数据自然返回 false。
    const message = data;
    return !!message && message.channel === PARAMETER_CHANNEL && message.version === PARAMETER_VERSION && message.assetId === assetId && typeof message.action === 'string' && actions.includes(message.action) && typeof message.requestId === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(message.requestId);
}
export function tokenExport(values, format) {
    const normalized = normalizeParameters(FOUNDATION_FIELDS, values, { complete: true });
    const tokens = Object.fromEntries(FOUNDATION_FIELDS.map((field) => [field.css ?? '', typeof normalized[field.key] === 'number' ? normalized[field.key] + (field.unit ?? '') : normalized[field.key]]));
    if (format === 'css')
        return '/* UI Foundation: 当前编辑参数快照；非完整主题。 */\n:root {\n' + Object.entries(tokens).map(([key, value]) => '  ' + key + ': ' + value + ';').join('\n') + '\n}\n';
    if (format === 'json')
        return JSON.stringify({ format: 'ui-vault-token-snapshot', version: 1, tokens }, null, 2) + '\n';
    if (format === 'ts')
        return 'export const tokens = ' + JSON.stringify(tokens, null, 2) + ' as const;\n';
    throw new TypeError('未知导出格式');
}
export function exportDemoParameters(asset, values) {
    const fields = parameterSchemaFor(asset);
    if (!fields)
        throw new TypeError('未登记的 Demo');
    return JSON.stringify({ format: 'ui-vault-demo-parameters', version: 1, assetId: asset.id, values: normalizeParameters(fields, values, { complete: true }) }, null, 2) + '\n';
}
// 同一站点父窗口、精确资产 ID；不接收外站命令。
export function installParameterBridge(assetId, fields, { read, apply, reset }) {
    if (window.parent === window)
        return;
    window.addEventListener('message', event => {
        if (event.source !== window.parent || event.origin !== location.origin || !validParameterMessage(event.data, ['read', 'apply', 'reset'], assetId))
            return;
        // 数据已通过 validParameterMessage 校验，且 source 已确认为同源父窗口。
        const { action, requestId, values } = event.data;
        try {
            if (action === 'apply')
                apply(normalizeParameters(fields, values, { complete: true }));
            else if (action === 'reset')
                reset();
            event.source.postMessage(parameterMessage('state', requestId, normalizeParameters(fields, read(), { complete: true }), assetId), event.origin);
        }
        catch {
            event.source.postMessage(parameterMessage('error', requestId, undefined, assetId), event.origin);
        }
    });
}
