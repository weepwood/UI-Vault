# 高级动效与动态艺术

## 机制与推导
FLIP：读取 First 几何、应用真实 DOM 状态、读取 Last、用逆变换抵消差异再播放到 identity。平移取 First−Last；尺寸比 First/Last 仅在非零尺寸和明确 transform-origin 下成立。重排需要稳定 ID、批量读写、保留 DOM/键盘语义；取消前采样当前渲染几何，不能回到旧起点。
弹簧 m x''+c x'+k(x−target)=0，ζ=c/(2√km)；临界阻尼 ζ=1，ω=√(k/m)，以 y=x−target，y(t)=(y0+(v0+ωy0)t)e^(−ωt)。目标改变时保持当前 x/v，位置连续不等于速度连续。手势必须有 pointercancel、所属 pointer、边界及键盘等价，释放速度需排除陈旧样本。减少动效直接到终态，不改变功能。
## 实验设计与复用
现有 spring-motion.ts/js、SpringDisclosure、ContinuousDisclosure、AnimatedTabs、SortableList 已有独立登记。优先运行 spring-motion.test.mjs 与 layout-motion-assets.test.mjs，验证解析步进、速度继承、真实 Registry 文件闭包、React 编译与受控排序。独立数值实验仅显示现有弹簧模块的有限采样曲线，不构建第二个交互原语；实际手势跨端验证继续沿用正式 Registry 运行门禁。
## 来源
- [Motion 布局动画](https://motion.dev/docs/react-layout-animations)
- [Motion 拖动](https://motion.dev/docs/react-drag)
- [MotionConfig 减少动效](https://motion.dev/docs/react-motion-config)
- [MDN Animation.cancel](https://developer.mozilla.org/en-US/docs/Web/API/Animation/cancel)
