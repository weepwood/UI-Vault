# 设计画布 · 智能吸附与对齐

## 视觉结构
1080px 工作区、16px 外壳圆角、248px 属性面板。640×420 世界坐标场景，16px 网格、三张原创对象卡片。桌面视口高390px，700px 以下检查器内联、视口高280px。选中轮廓与独立屏幕空间洋红色参考线明确区分对象状态与临时吸附反馈。

## 可复用方法
- 世界坐标与视口分离：screen = world × zoom + offset，逆变换为 (screen-offset)/zoom。CSS transform-origin:0 0，平移不影响对象数据，缩放以视口中心的世界点为锚，0.25–2 倍。适应画布恢复视口，窗口变化重新适应。有限场景，平移可以越出场景，适应按钮可返回。
- 对象单选、主指针捕获和4px屏幕激活阈值，从手势起点计算绝对位移，避免增量累计误差。拖动按实际缩放换算世界坐标。对象保持在场景边界内；取消、捕获丢失、失焦、尺寸变化恢复手势开始的坐标与视口。
- 参考 tldraw 的边缘/中心与屏幕像素阈值思想：逐轴比较对象左/中/右或上/中/下的候选对齐点，以6屏幕px阈值选择最近合法候选，排除自身；对象吸附优先，未命中才使用16世界px网格，关闭两者则使用整数世界坐标。参考线为屏幕空间1px，不随缩放变粗；释放清除。候选保持在合法边界。精确坐标及显式对齐不经吸附；对齐目标越界时拒绝，而不是静默截断。视口操作不覆盖尚未应用的坐标草稿。
- 原生对象选择、X/Y整数坐标、显式应用、左/顶对齐、平移和缩放按钮是非拖拽路径；触屏保留垂直滚动。坐标无效时提示且不提交，不静默截断输入。对象移动单步撤销，不撤销视口移动。选中身份在撤销时保留。
- 不使用第三方画布库；为单文件示例保持小范围。真实宿主宜复用成熟编辑器引擎，补足空间索引、多选/旋转/缩放对象、图层、历史事务、键盘快捷键、可视范围管理、触屏双指手势等。不宣称完整无限画布或屏幕阅读器认证。

参考 [tldraw Snapping](https://tldraw.dev/sdk-features/snapping)、[tldraw Options](https://tldraw.dev/sdk-features/options)、[MDN Pointer capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) 与 [CSS transform-origin](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin)。原创 HTML/CSS/JS，无外部请求、素材与依赖。
