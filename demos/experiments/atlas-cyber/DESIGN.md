# Atlas · 赛博终端

## 设计依据
深黑背景、荧光色、终端字体与切角结构，营造高能量未来叙事。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#070909 / #D5FF38 / #FF2FAC / #365038 / #9BB39F。
- background：#070909。
- neon：#D5FF38。
- glitch：#FF2FAC。
- font：monospace。
- cutCorner：polygon(0 0,92% 0,100% 9%,100% 100%,8% 100%,0 91%)。

## 当前预览与具体取舍
- 实际 .preview-cyber：background: #070909； color: #d5ff38。
- 实际 .cyber-ui：border: 1px solid #365038； padding: 15px； clip-path: polygon(0 0, 92% 0, 100% 9%, 100% 100%, 8% 100%, 0 91%)。
切角轮廓与荧光色适合小范围系统状态，避免给每行文本添加发光。clip-path 可能裁切焦点环，必要时将焦点绘制在外层；避免快速闪烁，正文改为实色高可读区域。

## 适用与限制
适用：游戏、电竞与数字娱乐；安全、开发者和实验性工具；科幻活动页与作品集；音乐视觉与互动叙事。
风险：长时间阅读体验较差；颜色闪烁和动效需考虑光敏感用户；过多装饰会掩盖真实功能。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/cyber.json；实际页面：demos/experiments/atlas-cyber/index.html。
