# 连线光束 · 节点间光脉冲、曲线派生与相位口径

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 Magic UI 中人工选定 Animated Beam 精调（第二批开源丰富），不做批量仓库扫描。连线光束的关键不在渐变画法，而在：路径要由锚点与弯度纯函数派生、光脉冲的位置只能由相位一处派生、多条线错峰要可核对。

## 来源与授权

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Animated Beam 组件，MIT 许可证，复用已注册参考项目 `ref-magicuidesign-magicui`。
- 方式：只参考交互方向（节点间贝塞尔连线 + 渐变亮段行进），独立重实现，未复制源码、未引入依赖（原生 SVG + JS 逻辑时钟）；页面页脚保留署名与原链接。节点文案为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一推进状态是全局相位 `phase`（0–1 循环）与累计圈数 `pulseCount`；每条线的相位 =（phase + 序号 × 1/3）取模 1，亮段以 pathLength=100 归一化，dasharray = 脉冲长度 + 余量、dashoffset = −相位 × 100，全部纯函数派生。
- 路径口径：buildPath 以源/目标锚点与 curvature 生成三次贝塞尔（控制点横向偏移 ±curvature）；锚点写死在与 viewBox 同一的 800×500 坐标系，节点百分比位置与锚点对应——改版式要同时改两处，这是本实验刻意保留的显式耦合，DESIGN 在此写明。
- 参数口径：speed/curvature/pulseLen/strokeW 只经 setter 钳制写入；改弯度与脉冲长度只重派生路径与 dash，不动 phase，所以调参当场不跳位；反向行进只翻 direction 符号，相位连续。

## 键盘与减少动效口径

- 键盘：全部控件为原生元素；舞台可聚焦，聚焦即暂停行进（focusHold），方便停下来看清某条线的亮段位置，失焦恢复。
- 减少动效：prefers-reduced-motion 时 phase 不推进，三条亮段静态停在各自相位 0.15 起点分布，参数口径保留。

## 近邻区别

- 普通资产 `background-beams`：静态装饰光束背景，无节点、无路径派生。
- curated `flow-graph-lab`：可编辑的流程图画布（拖拽建图），研究的是编辑状态机；本实验不做编辑，只研究光在既定连线上的行进口径。
- curated `lamp-glow-lab`：光源固定的舞台灯，几何派生；本实验的光沿路径行进，推进的是相位。

## 复用边界

- 锚点耦合：节点位置用百分比、路径用 viewBox 坐标，两套坐标靠人工对齐；生产应改为运行时量测节点位置生成路径，避免改版式漏改锚点。
- 响应式：viewBox 用 preserveAspectRatio="none" 拉伸，极端宽高比下曲线会变形；生产若在意形状，应按实际尺寸重算路径而非拉伸。
- 线数扩展：错峰间隔写死 1/3（按 3 条线），线数变化时应改为 1/n 派生。
