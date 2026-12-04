# 光流场 · 程序化光影

## 视觉结构
1000px 工作台、16px 外壳、236px 检查器；720×400 固定逻辑像素画布。深色光场独立于工作台主题，冰蓝、琥珀、靛紫三套色盘。宽屏并排、700px 以下内联。标题示例位于不透明 #101a29 内容层，文字和操作不受装饰像素亮度影响。

## 可复用方法
- 以归一化横向参数 t 和流线索引计算二维曲线；正弦包络约束曲率，索引控制相位与线间距。每条线采样81个点，低透明宽描边与细亮描边形成局部光泽。沿线光点通过相同曲线函数定位，不是物理粒子仿真、WebGL shader 或真实体积光。
- 色盘、8–40条流线、0–100%曲率、0–359°相位及光点可独立调整。固定参数/相位可重现同一浏览器像素。内容层开关不改变画布数据。固定画布以 cover 适配，窄屏可能裁切左右，不宣称高DPI原生精度。
- 默认静态；主动播放后按RAF时间戳以18°/秒推进。暂停冻结相位，手动拖相位先暂停，重置恢复初始帧。系统减少动效、页面隐藏或渲染失败立即停止；重新可见不自动播放。静态帧仍可通过用户输入修改。Canvas不可用时保留静态色盘渐变与内容，禁用无法生效的参数。
- 真实接入应选择适度的视觉强度，并让背景永远不承担语义反馈。复杂渲染优先采用成熟工具，保证降级、暂停、可读性与资源预算。

参考 [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)、[Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)、[W3C SCR40](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40)。独立原创 HTML/CSS/JS，无外部请求、素材或依赖。
