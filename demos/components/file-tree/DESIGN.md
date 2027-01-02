# 文件树

一棵可浏览的项目文件树：文件夹展开折叠、文件按类型区分、定位文件后打开，查看路径与摘要。

交互形态参考 [beUI file-tree](https://beui.dev/components/motion/file-tree.md)，代码、文案与样例数据均为本仓原创，未复制第三方源码。预览：`demos/components/file-tree/index.html`（自包含单文件，可直接复制复用）。

## 交互说明

- 文件夹可展开/折叠，子项以弹性分支动画滑出（grid-template-rows 0fr→1fr），展开箭头同步旋转 90°。
- 选中项有一条滑动高亮背景跟随移动（弹性缓动），顶部「当前定位」跟随选中行，底部「已打开」只在打开文件或切换文件夹时更新。初始均为 ui-vault/index.html。
- 文件用文字符号 + 类型徽标区分：HTML / CSS / JS / MD / JSON / PNG 各有标记。
- 点击文件，下方读出区显示完整路径与一行内容摘要；点击文件夹读出内含项数与展开状态。
- 键盘：↑/↓ 在可见节点间移动，→ 展开文件夹或进入第一个子项，← 折叠文件夹或返回父级，Enter 打开（文件夹切换展开、文件读出摘要），Home/End 跳到首尾。采用 roving tabindex，全树只有一个 Tab 停靠点。

## 关键实现要点

- 树是原生 button 组成的 role="tree" / role="treeitem" 结构，每行用文件名或目录名命名，图符不参与命名。aria-level 表示层级，aria-selected 与唯一的 tabindex="0" 同步，只有文件夹设置 aria-expanded。
- 文件夹展开时以 aria-owns 关联相邻的 role="group"，移除 inert 并恢复辅助树。折叠时先将子级定位和焦点归还给父行，随即解除关联并设 inert 和 aria-hidden，不等动画结束。只展开 assets 时辅助树可见项数应为 6 → 9 → 6。
- 展开动画用 grid-template-rows 的 0fr→1fr 过渡，避免 height:auto 无法过渡的问题；内层 .inner 设 overflow:hidden 裁剪。
- 滑动高亮是树容器内一个绝对定位条，用 getBoundingClientRect 换算相对偏移并以 transform 移动，不触发布局抖动；树高和窗口尺寸变化时重新定位。点按在 click 时更新路径，避免按下时换行导致目标移动。
- 颜色用 light-dark() 成对给深浅两套；窄屏下文件名过长用省略号，不撑出横向滚动。

## 复用注意事项

- 本组件只做浏览导航与展开折叠，不做拖拽、不做多选、不做移动——需要编辑树结构请用「资源树 · 层级拖拽」（hierarchy-resource-tree），不要把移动逻辑塞进本组件。
- 真实文件系统接入时，把节点数据换成「id / parentId / 名称 / 类型」结构，渲染层只管展开与选中。
- 节点很多时不要一次性渲染整棵树：先只渲染根级，展开时再挂载子项，或改虚拟滚动。
- 摘要文案来自节点数据本身，读出区用 textContent 拼接，不要把未转义的路径拼进 innerHTML。

## AI 复刻提示词

把下面整段粘贴给 AI，即可重新生成一个等效组件；也可以在段末追加目标框架或宿主设计 Token 的要求。

```text
请生成一个「文件树」组件：展示一棵项目文件树，文件夹可展开/折叠（子项用 grid-template-rows 0fr→1fr 的弹性分支动画滑出，箭头同步旋转 90°），文件按类型用文字符号与小徽标区分（HTML/CSS/JS/MD/JSON/PNG）。选中项有一条滑动高亮背景跟随移动（弹性缓动），顶部「当前定位」随选中行移动，底部「已打开」保留上次打开的内容，初始均为 ui-vault/index.html。点击文件在下方读出区显示完整路径与一行内容摘要，点击文件夹读出内含项数与展开状态。键盘支持：全树只有一个 Tab 停靠点（roving tabindex），↑/↓ 在可见节点间移动，→ 展开文件夹或进入第一个子项，← 折叠文件夹或返回父级，Enter 打开，Home/End 跳到首尾。语义：容器 role="tree"，每行是 button 且带 role="treeitem"、aria-level、aria-selected，名称只读文件名或目录名。文件夹用 aria-expanded 和 aria-owns 关联展开的子组，折叠前将内部焦点移至父行，折叠后子组立即 inert、aria-hidden 并移除关联。技术约束：单个 HTML 文件，CSS 与 JavaScript 全部内联，不使用外部库、CDN、字体或图片；中文文案；颜色用 light-dark() 给深浅两套；375px 宽不横向溢出，文件名过长省略；prefers-reduced-motion 时取消展开与滑动动画。如需 React 版：节点数据用 id/parentId 结构，展开状态用 Set 管理。
```

代码、文案及样例数据为本仓原创；外部来源只作交互形态参考，未打包第三方代码或媒体。
