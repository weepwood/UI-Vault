# 复古网格 · 透视地平线、无限滚动与偏移派生

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 Magic UI 中人工选定 Retro Grid 精调（第三批开源丰富），不做批量仓库扫描。复古网格的关键不在配色，而在滚动的数学：地面是透视倾倒的平面，无限滚动靠背景偏移对格距取模实现，改格距时相位要衔接而不是跳变。

## 来源与授权

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Retro Grid 组件，MIT 许可证，复用已注册参考项目 `ref-magicuidesign-magicui`。
- 方式：只参考视觉方向（透视网格地面 + 条纹太阳 + 向地平线滚动），独立重实现，未复制源码、未引入依赖（CSS 3D 变换与 repeating-linear-gradient + 原生 JS 逻辑时钟）；页面页脚保留署名与原链接。文案为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- 唯一推进状态是 `scrollOffset`（已滚距离，带符号）与累计格数 `cycles`；呈现时横线组的 background-position-y = scrollOffset 对 cellSize 取模，竖线组静止——透视滚动里只有横线该动，这条分工是刻意的。
- 透视口径：平面层 rotateX(tilt) 绕底边倾倒（transform-origin 底部），舞台 perspective 900px；太阳是远景，底边贴地平线、只随 horizon 参数走，不吃 offset。
- 参数口径：speed/tilt/cellSize/horizon/hue 只经 setter 钳制；改 cellSize 经 reanchor 把 scrollOffset 按新旧格距等比缩放，相位比例（offset/cell）不变；方向切换只翻符号。暂停分手动与聚焦两路，任一生效冻结 offset。

## 键盘与减少动效口径

- 键盘：全部控件为原生元素；舞台可聚焦，聚焦即暂停滚动方便观察。
- 减少动效：prefers-reduced-motion 时 offset 不推进，网格静态呈现，参数与读数保留；CSS 侧关掉太阳过渡。

## 近邻区别

- `aurora-field`（背景效果实验室）：氛围光影背景集合，无透视几何与格距口径。
- curated `lamp-glow-lab`：固定光源的舞台灯；本实验是整幅远景的纵深滚动。
- curated `marquee-lab`：同为位移取模的无缝手法，但对方是平面公告条平移；本实验是透视平面上的背景偏移，取模对象是格距而非内容总宽。

## 复用边界

- 平面尺寸：平面层左右各外扩 25% 是为了倾倒后不露边，倾角与舞台更宽时要同步加大外扩，否则边缘穿帮。
- 太阳遮罩：条纹太阳用 mask 渐变切条，条纹位置是按当前太阳尺寸调的百分比，换尺寸时条纹疏密会变，生产应改用 repeating 遮罩按像素定义。
- 性能：repeating-linear-gradient 背景偏移每帧重绘整层，大面积使用时应把平面层尺寸控制在舞台量级，不要全屏铺设。
