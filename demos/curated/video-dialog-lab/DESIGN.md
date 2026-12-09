# 视频弹窗 · 对话框口径、模拟播放与进度派生

手工精选实验，状态 `draft`，待人工评审。2026-12-09 从已注册开源项目 Magic UI 中人工选定 Hero Video Dialog 精调（第四批开源丰富），不做批量仓库扫描。视频弹窗的关键不在缩略图样式，而在对话框生命周期与播放状态的衔接：打开要不要自动播、关闭必须暂停、重开是续播还是回零——这三条口径不定，实现就会各行其是。

## 来源与授权

- 来源：[Magic UI（magicuidesign/magicui）](https://github.com/magicuidesign/magicui) 的 Hero Video Dialog 组件，MIT 许可证，复用已注册参考项目 `ref-magicuidesign-magicui`。
- 方式：只参考交互方向（Hero 缩略图 + 弹窗播放器），独立重实现，未复制源码、未引入依赖；无真实视频文件，画面是本地 CSS 场景、时长 48s 为模拟值。对话框用原生 `<dialog>`。页面页脚保留署名与原链接，状态只在页面内存，不联网、不保存。

## 状态模型

- 生命周期只经 openDialog / closeDialog 两入口：打开计数、入场进度重置、按 autoplay 决定是否开播都在前者；关闭必暂停（playing=false）并保留 playhead、焦点回触发按钮在后者。Esc 与背景点击都汇入 closeDialog（cancel 事件被接管），没有第三条关闭路径。
- 播放头是唯一时间状态：进度条、时间码、扫描线与云层位置全部由 playhead 派生；seek 只经 seekTo 钳制写入，拖到末尾自动置停；播完停在末帧不循环，再按播放从 0 重播（togglePlay 内处理）。
- 入场口径：entryProgress 是唯一入场状态（逻辑时钟推进），zoom/expand 两模式只差 scale 起点与缓动映射，模式切换只影响下一次打开；减少动效时入场直接落位。

## 键盘与减少动效口径

- 键盘：缩略图可聚焦、回车/空格打开；弹窗内焦点由原生 dialog 困住，Esc 关闭后焦点回缩略图。
- 减少动效：prefers-reduced-motion 时入场 progress 直接为 1、云层静态；播放头仍可推进（播放是内容不是装饰，此取舍写明）。

## 近邻区别

- curated `modal-dialog-lab`：研究对话框本体（焦点栈、惰性、多层）；本实验研究媒体弹窗与播放状态的衔接，对话框本体直接用原生能力不重复造。
- curated `link-preview-lab`：同为浮层，但对方是悬停预览、不抢焦点；本实验是模态，必须抢焦点且关闭要收尾播放状态。

## 复用边界

- 真实视频：换成真 `<video>` 时，playhead 应改为读 video.currentTime、seek 改为写它，本实验的状态口径（关必暂停、重开续播）可直接沿用，不要另起一套。
- 展开入场：expand 模式是近似（以固定原点缩放），不是 FLIP 量测缩略图矩形的真展开；生产要真展开需量测并做首帧定位，成本明显更高。
- 自动播放策略：真实视频带声音时浏览器会拦截 autoplay，本实验的模拟播放器无此约束；生产应默认静音自动播或等用户点播。
