# Logo 轮播 · 无缝横滚、悬停减速与方向口径

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 React Bits 中人工选定 LogoLoop 精调（第四批开源丰富），不做批量仓库扫描。Logo 轮播与文本走马灯共用位移取模的底子，差别在待客之道：Logo 带是给人「停下来看」的，悬停应该是减速滑行而不是急停，单个 Logo 还要能被指认（灰度转彩色）。

## 来源与授权

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 LogoLoop 组件，MIT 许可证，复用已注册参考项目 `ref-davidhdev-react-bits`。
- 方式：只参考交互方向（Logo 序列无缝循环 + 悬停减速），独立重实现，未复制源码、未引入依赖；品牌为本地虚构字母标，无图片、无网络。页面页脚保留署名与原链接，状态只在页面内存，不联网、不保存。

## 状态模型

- 位移口径与 marquee-lab 同源：loopOffset 是唯一位移状态，呈现位移 = loopOffset 对单份总长取模；单份总长由 DOM 实测回填（measureSet），改间距/尺寸/方向重建后经 reanchor 保相位。
- 减速口径：speedFactor 是独立状态，每帧向 targetFactor（悬停/聚焦时 0.12、否则 1）以 0.06 比例逼近，位移增量 = 基准速度 × speedFactor × dt——进出悬停都是滑行，读数可核对逼近过程。手动暂停是另一路硬开关，与减速同时生效时以暂停为准，两者不混账。
- 方向口径：left/right/up/down 共用同一 loopOffset，横向写 translateX、纵向写 translateY，符号在 render 内映射；切方向重建序列（纵向改列排布与外边距方向），loopOffset 不清零。
- 单个 Logo：默认灰度，hover/focus 时恢复彩色并微放大；副本集的 Logo 不可聚焦（tabIndex=-1）且整集 aria-hidden，避免键盘与读屏重复。

## 键盘与减少动效口径

- 键盘：Logo 是原生按钮可逐个聚焦，聚焦冒泡触发整带减速（focusin/focusout 带 contains 判断）；读屏有静态品牌名单，不朗读滚动副本。
- 减少动效：prefers-reduced-motion 时不自动滚动，序列静态换行只呈现第一份，减速/暂停口径保留；CSS 侧关掉单个 Logo 过渡。

## 近邻区别

- curated `marquee-lab`：公告文本、三路暂停（停/走开关式）；本实验是 Logo、悬停减速（滑行逼近式），且多纵向轴——两者是同一底子的两种待客口径，按先例并存。
- curated `word-rotate-lab`：索引式整词切换；本实验是连续位移。

## 复用边界

- 真实 Logo：换成真实品牌 SVG 时灰度滤镜对彩色 Logo 有效，对纯黑字标 Logo 效果弱；生产可改用 opacity 单一手段，不要两套并行。
- 份数：本实验固定两份，单份总长小于带宽时会露空——Logo 少时应按 ceil（带宽/单份长）+1 派生份数。
- 纵向高度：纵向模式带高写死 320px，是演示台尺寸；生产应由容器决定，取模逻辑不变。
