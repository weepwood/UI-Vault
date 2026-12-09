# 电光边框 · 湍流位移、电弧抖动与强度口径

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 React Bits 中人工选定 Electric Border 精调（第二批开源丰富），不做批量仓库扫描。电光边框的关键不在滤镜参数本身，而在强度口径要同源：位移、辉光、抖动都由 chaos 与 speed 派生，避免各调各的、拼出假电弧。

## 来源与授权

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 Electric Border 组件，MIT 许可证，复用已注册参考项目 `ref-davidhdev-react-bits`。
- 方式：只参考实现思路（SVG feTurbulence + feDisplacementMap 扭曲描边），独立重实现，未复制源码、未引入依赖；页面页脚保留署名与原链接。文案为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一强度状态是 `chaos`（0–60）：feDisplacementMap 的 scale 直接取 chaos，辉光层 opacity = chaos/60 × 0.55 同源派生；chaos=0 时位移与辉光同时消失，边框退化为普通圆角描边，可作对照基线。
- 抖动口径：换籽只经 tick()——seed 递增、baseFrequency 在基准 0.035 的 ±8% 内随机；换籽间隔 jitterMs = 120 / speed，由 stepFrame 的逻辑时钟累计（单步 dt 钳制 100ms）。电弧是「定格一帧 → 跳到下一帧」的跳动，不是平滑流动，这正是与流光边框的区别。
- 几何口径：SVG rect 的 x/y/宽高由 layoutRects 按包裹层实测尺寸回填（resize 时重算），圆角 rx 与卡面 borderRadius 同由 radius 一处写入，两者必须一致否则描边与卡面错位。

## 键盘与减少动效口径

- 键盘：全部控件为原生元素；卡内按钮是普通按钮（点击计数演示），焦点样式与正文一致。
- 减少动效：prefers-reduced-motion 时 tick 停转，电弧定格在当前种子的一帧，chaos 等参数口径保留；CSS 侧关掉卡内按钮过渡。

## 近邻区别

- 普通资产 `border-beam-card`（流光边框卡片）：渐变光点沿边框周长行进，推进的是周长位置；本实验整条描边被噪声位移，推进的是换籽节奏。
- curated `lamp-glow-lab` / `spotlight-lab`：都是光的几何与跟随；本实验的「光」是描边自身的扭曲与辉光，无独立光源。

## 复用边界

- 滤镜性能：feTurbulence + 位移对大面积元素很贵，本实验只用在卡片描边这种细长区域；整页背景级别的使用会明显掉帧，生产应改用预渲染噪声图或 Canvas。
- 浏览器差异：SVG filter 在 Safari 上的合成路径与 Chromium 不完全一致，电弧边缘可能略糊；本实验未做浏览器视觉验收，差异以实测为准。
- 内容可读性：chaos 高值时描边会侵入卡内文字区，本实验以 inset -3px 外扩缓解；生产应在高强度时同步加大卡内边距。
