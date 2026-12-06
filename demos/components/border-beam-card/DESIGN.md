# 流光边框卡片

卡片边框上有一段高亮光束持续巡游一周，用 @property 角度动画 + mask 只保留边框环带；速度三档可调，可暂停，不支持 @property 时退化为静态光斑。

交互形态参考 [Magic UI 的 Border Beam](https://magicui.design)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/border-beam-card/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 一道光束沿边框巡游，点亮唯一主推卡片；具体操作见 Demo 内说明文字。
- 支持键盘操作与可见焦点，状态变化按需用 aria-live 播报。
- `prefers-reduced-motion` 时取消位移/弹性/循环动画，保留全部功能。

## 关键实现要点

- conic-gradient 光束层用 mask-composite 只保留 2px 边框环带，正文层不受影响。
- @property 注册 --a 角度变量后 keyframes 直接补间角度；无 @property 的浏览器走 @supports 退化分支。
- 速度用 --dur 变量切换，暂停用 animation-play-state，不销毁动画状态。

## 复用注意事项

- 一页只给一张卡用流光，多张同时巡游会互相稀释主次。
- 光束颜色与品牌色绑定，不要用高饱和彩虹渐变。
- 它是纯装饰：卡片信息不得只靠边框状态传达。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「流光边框卡片」组件：一张内容卡片（标题+正文），边框上有一段高亮光束沿四边持续巡游。实现方式：卡片伪元素用 conic-gradient 画一段高亮弧光，用 mask 只保留约 2px 的边框环带；用 @property 注册角度变量并以 keyframes 补间实现巡游，不支持 @property 时退化为静态光斑。上方有「慢速/常速/快速」三档速度按钮（aria-pressed 标记当前档）和一个暂停/继续按钮。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用任何外部库、CDN、字体或图片；中文文案；用 CSS 变量与 light-dark() 同时支持浅色和深色；320px 宽度可用、不横向溢出；按钮键盘可达且有可见焦点；prefers-reduced-motion 时光束静止但内容与控制完整可用。如需 React 版：改写为 JSX，速度与暂停用 useState，样式参数保持一致。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
