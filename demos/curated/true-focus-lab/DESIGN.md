# 焦点框 · 逐词聚焦、框体量测与虚实口径

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 React Bits 中人工选定 True Focus 精调（第六批开源丰富），不做批量仓库扫描。焦点框的关键在框不存位置：它每次都由当前词的量测矩形派生，所以改字号、改窗口宽、换词表都不会让框飘在错的位置——存位置的实现迟早会飘。

## 来源与授权

- 来源：[React Bits（DavidHDev）](https://github.com/DavidHDev/react-bits) 的 True Focus 组件，MIT 许可证，复用已注册参考项目 `ref-davidhdev-react-bits`。
- 方式：只参考交互方向（焦点框逐词移动、其余虚化），独立重实现，未复制源码、未引入依赖（offset 量测 + CSS 过渡 + 原生 JS 逻辑时钟）；页面页脚保留署名与原链接。句子为自写虚构，状态只在页面内存，不联网、不保存。

## 状态模型

- focusIndex 是唯一位置状态，移动只经 moveFocus 单入口（自动、点击、方向键、按钮都走它，switchCount 入口统一累计）——与 word-rotate-lab 的索引口径同源，两个实验可对照读。
- 量测口径：measureFrame() 用当前词的 offsetLeft/Top/Width/Height 加 7px 外扩派生框矩形，resize 与参数变更都重派生；框的 CSS transition 只管呈现平滑，逻辑时钟只管索引推进，两层不混。
- 虚实口径：当前词 blur(0)、其余 blur(blurPx）+ opacity .55，逐词由 focusIndex 派生；悬停不抢焦点（避免与自动轮播打架）是刻意取舍。

## 键盘与减少动效口径

- 键盘：舞台聚焦后左右方向键逐词移动；点击任意词直接聚焦（绝对索引入口）。
- 减少动效：prefers-reduced-motion 时自动轮播停、框过渡关，索引保留手动推进，虚实对比保留（虚实是信息层级不是装饰）。

## 近邻区别

- curated `word-rotate-lab`：词本身在换（内容变）；本实验词不动、焦点在走（注视点变）。
- curated `lens-lab`：连续坐标取景；本实验是离散索引 + 量测派生。

## 复用边界

- 换行句子：本实验句子单行；多行时框的 top 量测同样成立，但自动轮播逐词跨行跳动是否符合预期要逐案定，必要时按行分组轮播。
- 字体晚加载：offset 量测在字体切换后会变，生产应在 document.fonts.ready 后重新量测一次。
- 词表动态增删：本实验词表写死 8 词；生产动态词表时 moveFocus 的取模分母要随词表长度走，不要缓存 n。
