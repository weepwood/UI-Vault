# Design Vocabulary · 设计词汇库

核对日期：2026-11-28。来源：[Topinspo Design Vocabulary](https://topinspo.design/vocabulary?feel=new)。公开搜索索引核对英文名称 80 项；上一轮 85 项中的 Bottom-Aligned CTA、Status Dot、Card Stack、Inline Edit、Secret Field 作为独立补充保留。未核实原站各项详情及许可，中文解释、实践与指令均独立撰写，未复制原站代码、图片或原始文案。

唯一数据源：`demos/experiments/design-vocabulary/index.html` 中的 vocabulary-data JSON；页面直接读取内嵌数据，兼容 opaque-origin 沙箱及离线打开。以下为本次同步索引；更新词条时同步本页与测试。通过主站设计资源或 `?asset=design-vocabulary` 访问。四项可操作示例：Gap、Line Clamp、Concentric Radius、Tabular Numbers。其余为知识条目，不宣称已有可操作 Demo。

## 布局与空间

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Padding | 内边距 | 内容与容器边缘之间的距离，决定组件内部的空间感。 | Topinspo 目录 |
| Gap | 元素间距 | 同级元素之间的间隔，用来建立稳定的布局节奏。 | Topinspo 目录 |
| Line Height | 行高 | 文字行框的高度，影响多行阅读密度。 | Topinspo 目录 |
| Proximity | 邻近性 | 相关元素靠近、不同组拉开距离，表达信息归属。 | Topinspo 目录 |
| Whitespace | 留白 | 利用空白建立焦点、分组与阅读节奏。 | Topinspo 目录 |
| Divider vs. Space | 分割线与空间分隔 | 根据内容关系选择边线或留白，减少视觉噪声。 | Topinspo 目录 |
| Key-Value Alignment | 键值对齐 | 统一属性名称与值的排列方式，便于扫读和比较。 | Topinspo 目录 |
| Bottom-Aligned CTA | 底部对齐行动按钮 | 让不同内容高度的卡片的主要操作保持在相同底部位置。 | UI-Vault 补充 |

## 排版与文字

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Hierarchy | 信息层级 | 通过字号、字重、颜色、位置区分主要与次要信息。 | Topinspo 目录 |
| Font Weight | 字重 | 文字笔画的粗细，决定强调程度和视觉重量。 | Topinspo 目录 |
| Tracking | 字符间距 | 调整字符之间的整体距离，改善排版密度。 | Topinspo 目录 |
| Tabular Numbers | 等宽数字 | 数字采用相同字宽，避免数值变化造成视觉抖动。 | Topinspo 目录 |
| Text Balance | 文本平衡 | 优化短标题的多行换行，使行长更均衡。 | Topinspo 目录 |
| Line Clamp | 多行文本截断 | 限制展示行数，将溢出的文字截断并提供完整内容访问方式。 | Topinspo 目录 |
| Baseline Alignment | 基线对齐 | 依据文字基线对齐不同字号的文本，而非几何中心。 | Topinspo 目录 |
| Shortcut Hint | 快捷键提示 | 在命令附近提示可用键盘快捷键，帮助熟练用户。 | Topinspo 目录 |
| Middle Truncation | 中间截断 | 保留文件名、路径或标识符首尾，从中间省略。 | Topinspo 目录 |
| Inline Code | 行内代码 | 在正文中明确区分代码、标识符与普通叙述。 | Topinspo 目录 |

## 色彩与状态

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Accent | 强调色 | 用于主要操作、选中状态和重点信息的颜色。 | Topinspo 目录 |
| Contrast | 对比度 | 元素之间的明暗、颜色或视觉重量差异。 | Topinspo 目录 |
| Muted Text | 弱化文字 | 降低辅助文本的视觉权重，同时维持可读性。 | Topinspo 目录 |
| Semantic Color | 语义色 | 以稳定的颜色含义表达成功、错误、警告和信息。 | Topinspo 目录 |
| Tint & Shade | 色彩明暗变体 | 通过与白色或黑色混合生成浅色与深色变体。 | Topinspo 目录 |
| Disabled State | 禁用状态 | 明确表达控件当前不可操作。 | Topinspo 目录 |
| Destructive Action | 破坏性操作 | 明确区别删除、清空等可能造成损失的操作。 | Topinspo 目录 |
| Status Dot | 状态圆点 | 用小型圆点辅助表示在线、运行或异常等状态。 | UI-Vault 补充 |

## 视觉细节与材质

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Border Radius | 边框圆角 | 控制边角曲率，建立统一的几何语言。 | Topinspo 目录 |
| Concentric Radius | 同心圆角 | 按嵌套间距协调内外圆角，使曲线自然衔接。 | Topinspo 目录 |
| Nested Cards | 嵌套卡片 | 通过容器层级组织内容，避免无意义的重复包装。 | Topinspo 目录 |
| Hairline Border | 极细边框 | 用纤细、低视觉重量的边线区分界面区域。 | Topinspo 目录 |
| Optical Alignment | 视觉对齐 | 按人眼感知微调元素，弥补几何对齐的视觉偏差。 | Topinspo 目录 |
| Avatar Stack | 头像堆叠 | 通过部分重叠头像紧凑展示多人关系。 | Topinspo 目录 |
| Icon Container | 图标容器 | 统一图标承载区域的尺寸和形状，稳定视觉权重。 | Topinspo 目录 |
| Badge Counter | 计数徽标 | 以紧凑数字标记未读数量或待办数。 | Topinspo 目录 |
| Aspect Ratio | 宽高比 | 约束媒体或容器的比例，减少响应式布局抖动。 | Topinspo 目录 |
| Layered Shadow | 多层阴影 | 组合接触阴影与环境阴影，表达空间层级。 | Topinspo 目录 |
| Scrim | 遮罩层 | 覆盖半透明表面以弱化背景或改善前景可读性。 | Topinspo 目录 |
| Edge Fade | 边缘渐隐 | 用透明度渐变弱化边缘或暗示更多滚动内容。 | Topinspo 目录 |
| Sticky Header | 粘性头部 | 滚动时让标题栏保持在指定位置。 | Topinspo 目录 |
| Floating Bar | 悬浮工具栏 | 将高频操作独立于正文流并保持可达。 | Topinspo 目录 |
| Card Stack | 卡片堆叠 | 借助位置偏移、遮挡和尺寸表达多个卡片的关系。 | UI-Vault 补充 |

## 动画与交互

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Easing | 缓动曲线 | 控制过渡随时间变化的速度与节奏。 | Topinspo 目录 |
| Directional Motion | 方向性动效 | 用运动方向表达进入、返回和空间关系。 | Topinspo 目录 |
| Spring | 弹簧动画 | 依据刚度、阻尼等参数模拟自然运动和回弹。 | Topinspo 目录 |
| Stagger | 交错动画 | 为多个元素设置时间偏移，形成依次出现的节奏。 | Topinspo 目录 |
| Press State | 按压状态 | 按下控件时提供即时视觉反馈。 | Topinspo 目录 |
| Shared Element | 共享元素过渡 | 在不同状态间连续变换同一视觉对象。 | Topinspo 目录 |
| Origin-Aware Motion | 感知起点的动效 | 让浮层从触发位置附近展开并合理收回。 | Topinspo 目录 |
| Hover Reveal | 悬停揭示 | 指针悬停时显示辅助操作或信息。 | Topinspo 目录 |
| Loading Button | 加载状态按钮 | 异步处理时展示进度或等待状态并防止重复提交。 | Topinspo 目录 |
| Exit Motion | 退出动效 | 元素关闭或移除时提供自然过渡。 | Topinspo 目录 |
| Scroll Snap | 滚动吸附 | 滚动停止时将内容对齐预设位置。 | Topinspo 目录 |

## 组件与交互模式

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Button Hierarchy | 按钮层级 | 按操作优先级区分主按钮、次按钮与弱化操作。 | Topinspo 目录 |
| Touch Target | 触控目标区域 | 提供足够点击面积以减少误触。 | Topinspo 目录 |
| Empty State | 空状态 | 在没有内容时解释原因并提供合理下一步。 | Topinspo 目录 |
| Inline Validation | 行内校验 | 在输入附近显示具体的校验结果和修复方法。 | Topinspo 目录 |
| Skeleton | 骨架屏 | 以接近实际布局的占位结构表示加载。 | Topinspo 目录 |
| Popover vs. Tooltip | 弹出层与工具提示 | Popover 可承载交互内容，Tooltip 通常用于简短非交互说明。 | Topinspo 目录 |
| Modal vs. Drawer | 模态弹窗与抽屉 | 模态聚焦独立任务，抽屉用于边缘展开的辅助内容。 | Topinspo 目录 |
| Tabs vs. Segmented | 页签与分段控件 | 页签切换内容面板，分段控件通常切换少量互斥选项。 | Topinspo 目录 |
| Switch vs. Checkbox | 开关与复选框 | 开关常表达即时生效设置，复选框表达选择或确认。 | Topinspo 目录 |
| Command Palette | 命令面板 | 统一搜索入口帮助快速访问命令与页面。 | Topinspo 目录 |
| Bento Grid | 便当盒布局 | 组合不同尺寸的网格模块，形成紧凑的空间节奏。 | Topinspo 目录 |
| Progressive Disclosure | 渐进式披露 | 先呈现核心信息，再按需展开高级选项。 | Topinspo 目录 |
| Combobox | 组合输入框 | 结合文本输入与选项列表，支持搜索或选择。 | Topinspo 目录 |
| Input Affix | 输入框前后缀 | 在输入附近加入单位、图标或辅助操作。 | Topinspo 目录 |
| Split Button | 分裂按钮 | 组合默认操作和其他相关操作的选择入口。 | Topinspo 目录 |
| Breadcrumb | 面包屑导航 | 显示当前位置的层级路径，便于返回上级。 | Topinspo 目录 |
| Step Indicator | 步骤指示器 | 展示多步骤任务的当前、完成及待处理阶段。 | Topinspo 目录 |
| Selection Card | 选择卡片 | 将单选或多选的可点击范围扩展到整张卡片。 | Topinspo 目录 |
| OTP Input | 一次性验证码输入框 | 为短验证码提供清晰输入、粘贴及焦点体验。 | Topinspo 目录 |
| Inline Edit | 原位编辑 | 直接在内容位置修改，减少打开独立编辑器的成本。 | UI-Vault 补充 |
| Secret Field | 敏感信息输入框 | 默认遮蔽密码或密钥，并允许受控查看。 | UI-Vault 补充 |

## AI 界面设计

| English | 中文 | 说明 | 来源 |
| --- | --- | --- | --- |
| Prompt Composer | 提示词编辑器 | 整合文字、附件、模型及上下文配置的 AI 输入区域。 | Topinspo 目录 |
| Streaming Text | 流式文本 | 生成时逐步呈现结果，降低等待感。 | Topinspo 目录 |
| Thinking Disclosure | 思考过程披露 | 按需展示可公开的处理阶段或推理摘要。 | Topinspo 目录 |
| Citation Pill | 引用胶囊 | 用紧凑的引用标记关联内容与真实来源。 | Topinspo 目录 |
| Slash Command | 斜杠命令 | 通过斜杠唤起可搜索命令列表。 | Topinspo 目录 |
| Diff View | 差异视图 | 对比修改前后，突出新增、删除和替换。 | Topinspo 目录 |
| Undo Toast | 可撤销通知 | 操作后反馈结果并提供短期撤销入口。 | Topinspo 目录 |
| Suggested Prompts | 推荐提示词 | 提供可直接采用的示例问题或后续操作。 | Topinspo 目录 |
| Tool Call Steps | 工具调用步骤 | 展示 AI 实际调用工具的状态和结果。 | Topinspo 目录 |
| Context Chips | 上下文标签 | 紧凑表示文件、页面或数据等输入上下文。 | Topinspo 目录 |
| Approval Gate | 授权确认关卡 | 在高风险动作前要求用户审核并明确授权。 | Topinspo 目录 |
| Structured Output | 结构化输出 | 按约定字段、表格或 JSON 组织生成结果。 | Topinspo 目录 |

## 维护约定

- 增加稳定词条 ID、分类、双语名称、原创定义、实践边界、实现关键词及来源状态；不复制上游完整详情。
- 通过原有目录协议注册和发布，不新增主站依赖、权限或布局；词库内部不请求外部网络。
- 运行 `node --test tests/design-vocabulary.test.mjs`，再运行目录校验与针对性浏览器检查。术语释义与工程建议不是生产组件认证。


交付边界：原站目录许可未核实，整页仅学习预览，不标记为可复制源码；逐词原创实践指令可在演示中复制。
