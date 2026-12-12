# 网格渐变背景

四个大面积高斯模糊色斑在舞台内以不同周期缓慢漂移、交叠融合，形成网格渐变（mesh gradient）背景；前景是毛玻璃文案卡。可切换三套色板，可暂停漂移。

交互形态参考 [Magic UI](https://magicui.design) 与 Aceternity UI 的渐变背景类组件，代码、文案与样例内容均为本仓原创，未复制第三方源码。预览：`demos/components/gradient-mesh-background/index.html`（自包含单文件，可直接复制复用）。

与既有资产的区别：`website-style-gradient-mesh` 是整页风格展示，`aurora-field`（effects）是极光光带实验，本组件是可直接搬进任意页面的背景层 + 色板切换控件。

## 交互说明

- 4 个色斑（按舞台宽高的比例布置）以 21–27s 不同周期、不同方向的关键帧漂移（只动 transform），交叠处因模糊自然融合。
- 色板切换（晨曦 / 深海 / 霓虹）：色斑背景色以 1s 过渡平滑换色，前景文案卡的标题与说明同步更换。
- 暂停按钮冻结全部漂移动画（`animation-play-state`），方便截图或降低干扰；色斑上叠一层细点纹理（径向渐变平铺 + overlay 混合）增加质感。
- `prefers-reduced-motion` 时动画全部静止，背景呈静态渐变。暂停按钮同步标明已减弱动态并禁用；退出系统减弱动态后恢复此前的手动暂停状态。

## 关键实现要点

- 色斑用 `border-radius:50%` + `filter:blur(46px)`，动画只写 `transform: translate/scale`，避免触发布局；舞台 `overflow:hidden` 裁掉溢出。
- 色板数据单点维护（`palettes` 对象：label/title/desc/4 色），切换时按序给 4 个色斑赋值，CSS transition 负责平滑过渡。
- 前景卡用 `backdrop-filter: blur` + 半透明底色，与背景的融合方式在深浅两种底色下都成立。
- 色斑数量控制在 4 个：blur 滤镜开销随面积增长，移动端再增加容易掉帧。

## 复用注意事项

- 用作整页背景时把 `.stage` 改为 `position:fixed; inset:0; z-index:-1`，并确认内容层有足够对比度（必要时给内容加半透明底）。
- `will-change: transform` 只给色斑加；不要给大面积容器滥用。低端设备可把 blur 降到 32px 并减一个色斑。
- 本例两套主题的色斑不透明度均为 .9，前景卡使用独立深浅色底，而不是直接把文字压在变动的色斑上。下方四枚样片提供可选中的十六进制颜色值。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「网格渐变背景」组件：舞台内有 4 个大号圆形色斑（大小相对舞台自适应，filter: blur(46px)，不透明度 .9），各自以 21–27 秒不同周期、不同方向的关键帧缓慢漂移（只动画 transform 的 translate/scale），交叠融合出网格渐变效果；色斑上叠一层细点纹理（径向渐变平铺 + mix-blend-mode: overlay）。舞台左下角放一张毛玻璃文案卡（backdrop-filter: blur + 半透明底）承载标题与说明。提供三套可切换色板（如晨曦：橙/玫红/靛蓝/青；深海：蓝/青碧/深蓝/紫；霓虹：紫/品红/荧光绿/黄），切换时色斑颜色以约 1 秒过渡平滑换色、文案同步更换；另有暂停/继续漂移按钮（切换 animation-play-state）。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；颜色用 light-dark() 给深浅两套；375px 不横向溢出（舞台 overflow:hidden）；prefers-reduced-motion 时动画全部静止、只保留静态渐变与色板切换。
```

代码、文案及样例内容为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
