# 编辑器布局 · 四种设计语言

同一个只读编辑器，以相同文件、标签、搜索和状态模型比较四种原创 Web 设计语言。不是原生系统控件、官方认证或精确复刻。

## 视觉结构

| 语言 | 布局与反馈 | 桌面工具轨道 / 侧栏 |
| --- | --- | --- |
| 工业紧凑（原默认） | 连续平面、紧凑文件行、底部标签指示 | 46 / 206px |
| Apple 启发 | 独立圆角分区、8px 间隙、内容画布、选中标签胶囊 | 50 / 224px |
| Fluent 启发 | 3px 左侧选中指示、40px 文件行、线性标签强调 | 48 / 216px |
| 现代主义网格 | 直角、强结构分隔、较大标题、对齐与留白 | 48 / 232px |

各模式支持独立深浅主题及系统偏好。保留系统字体与 Lucide 图标许可；不加载 Apple/Microsoft 字体或商标、无真实玻璃折射。原工业暗色仍为默认。语义色控制文本、次级文本、边界、焦点、选中面和代码关键词。660px 以下，工具轨道改为水平、文件浏览与代码区交替展示，保留 44px 文件操作及导航入口。窄屏不是把桌面直接缩小。

## 可复用方法

- 同一活动文件 ID 驱动目录、标签、路径、源码、语言；过滤独立，零结果保留当前文件。风格及主题切换只更新样式属性，不重建文件状态。原始只读模型不变。
- 标签使用 roving tabindex，左右键、Home/End；选中标签滚入可见区。查找 Enter 打开首项、Escape 清空，输入法合成阶段不触发命令。
- 桌面与窄屏文件面板开合偏好分离。窄屏打开文件后关闭目录并聚焦活动标签；空搜索 Esc 关闭目录，非空先清空；跨断点时隐藏区域中的焦点回到文件入口。
- 使用明确的分区、文字层级、对齐和状态指示，而不是将不同设计语言等同于颜色替换。真实宿主接入应复用成熟原生控件、导航和主题系统，按实际密度与可访问性要求调整。

## 参考与边界

参考 Apple [Split views](https://developer.apple.com/design/human-interface-guidelines/split-views)、[Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos) 的分区及可调整工作区思路；Fluent 2 [Layout](https://fluent2.microsoft.design/layout)、[Nav](https://fluent2.microsoft.design/components/web/react/core/nav/usage) 的间距与导航层级；现代主义网格参考 [Design Museum: Wim Crouwel](https://designmuseum.org/designers/wim-crouwel)。仅借鉴原则，无官方组件或专有素材复制。独立单文件，不访问真实文件系统、无编辑/保存/运行、无持久化主题或完整语法高亮。真实操作系统字体、辅助技术和宿主项目仍需验收。

验收：构建后运行 scripts/visual-designed-to-scale.py 的 editor 专项，以及双浏览器风格、主题和窄屏文件导航专项。
