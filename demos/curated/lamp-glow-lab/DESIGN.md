# 台灯光晕 · 锥形光束、辉光与升起入场口径

手工精选实验，状态 `draft`，待人工评审。本轮从 2026-12-09 新登记的设计资源（Aceternity UI）中人工选定 Lamp Effect 一个组件精调，不做批量仓库扫描。这个效果的关键不在渐变画法，而在光的几何要自洽：光源（灯体）、方向（双束夹角）、落点（辉光与标题）三者由同一组参数派生，改任何一个参数其余呈现要跟着变，入场进度则独立于几何参数。

## 来源与授权

- 来源：[Aceternity UI · Lamp Effect](https://ui.aceternity.com/components/lamp-effect)，实施前核实其站内条款：免费层组件可用于个人/商用项目，禁止转售或再分发组件本身；本仓已登记 `aceternity-ui` 参考资产并注明该边界（其无公开仓库，projectId 沿用 `ui-vault` 的既有登记口径）。
- 方式：只借鉴视觉形态（顶部灯体 + 双锥形光束 + 标题升起），独立重实现，未复制其代码、未引入依赖（CSS conic-gradient/clip-path + 原生 JS 逻辑时钟）；页面页脚保留署名与原链接。文案为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一状态：`power` 开关、`beamAngle` 夹角、`beamWidth` 落点宽度、`glow` 辉光、`hue` 色相、`risePx` 升起距离、`introMs` 入场时长、`progress` 入场进度。呈现全部由 render() 纯函数派生：单束倾角 tilt = beamAngle/2；光束不透明度 = glow/100 × easeOutCubic(progress)；辉光椭圆宽 = beamWidth × 1.15；标题位移 = risePx × (1 − easeOutCubic(progress))。
- 入场口径：replayIntro() 只重置 progress 与起始时刻，进度由 stepFrame 的逻辑时钟推进（单步 dt 钳制 DT_CLAMP=100ms）；几何参数的 setter 只重派生呈现、不动 progress，所以调参时入场不重播、标题不跳位。
- 开关口径：关灯只切换舞台的 .off 类（光束/辉光淡出、灯芯熄灭、标题降亮），结构与参数保留，开灯即恢复——便于对照同一几何在有光/无光下的版式。

## 键盘与减少动效口径

- 键盘：全部控件为原生元素（开关按钮带 aria-pressed、滑杆），Tab 顺序即视觉顺序；舞台本身无交互，不设焦点。
- 减少动效：prefers-reduced-motion 时 progress 直接置 1，replayIntro 只落位到终态并给出文字说明；CSS 侧 `@media (prefers-reduced-motion: reduce)` 关掉舞台内过渡。

## 近邻区别

- `aurora-field`（背景效果实验室）：整页氛围背景的集合与调参台，光是环境、无明确光源与落点；本实验的光有灯体、夹角与落点，是舞台灯。
- curated `spotlight-lab`：光跟随指针在卡片内移动；本实验光源固定、几何可调，不跟随指针。
- 普通资产 `background-beams`：静态装饰光束背景，无入场进度与开关口径。

## 复用边界

- 光束实现：conic-gradient + clip-path 的梯形光柱在超宽舞台上边缘会显糊，生产可叠加一层 blur 渐变或改用 SVG 路径；本实验保留纯 CSS 方案以便单文件精调。
- 色相范围：hue 限制在 190–360（冷色到紫红）是刻意的——暖黄灯光需要同时改灯芯与文案配色，不在本实验参数内，硬套会与深蓝底打架。
- 标题落点：标题固定在舞台 56% 高度处，文案行数变化时落点与辉光中心会错位；生产应让辉光中心跟随标题盒中心派生，而不是写死百分比。
