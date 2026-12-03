# 前后对照滑杆

用于在构图相同的两张静态画面中核对调色、像素级改动或修图。用原创暖陶与海盐两版封面示范。同一底图、同一文字位置只换色，不让差异同时来自布局、内容和配色。

## 可复用方法

- 两画面先归一化到同一长宽比、裁剪和坐标系。底层完整绘制新版，上层用 `clip-path: inset()` 从左裁出旧版。不要缩放画面来填百分比区域。
- 使用带标签的原生 `input[type=range]`；拖动、触屏及方向键共用原生行为。0% 只显示新版，100% 只显示旧版。拖过任意位置及时更新，不加过渡延迟。
- 额外提供 0%、50%、100% 三个按钮，无需拖拽也能对照。触发按钮时播报结果并保留焦点；滑杆操作本身使用原生值语义，不叠加 live region 播报。
- 截图和 SVG 内部不是可操作内容。把有意义的变化同时写成文字。如果两版存在布局漂移、内容缺失或交互差异，优先并排预览并逐条记录，不使用这一组件替代可访问性验收。
- 在目标项目内替换为有授权的截图，只复用此处的布局和控制逻辑。大图应有加载、尺寸不匹配及缺图反馈；该离线样例使用内嵌 SVG，不模拟这些网络状态。

验收：键盘方向键、Home/End、触屏和预设均可工作；两端不残留分隔线；320px 下按钮不溢出。确认旧版百分比、实际裁切和文字反馈一致。

参考 [GitHub 图像差异说明](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files#viewing-image-differences)、[img-comparison-slider 开源项目](https://github.com/sneas/img-comparison-slider) 和 [MDN 原生范围输入](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range)。只参考对照方式、交互与语义，未复制第三方代码或图像。
