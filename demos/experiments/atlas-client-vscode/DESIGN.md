# 客户端 · VS Code · Workbench

## 设计依据
活动栏、资源面板、编辑器、终端和状态栏是可复用的桌面生产力工具范式。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：editor；密度：高；圆角：4px。
- 画布 #171b21、表面 #232831、正文 #eff3f8、强调 #3794ff。
- 设计观察：可停靠的多区域工作台；紧凑工具栏；明确的激活状态。

## 实际预览与适配
样板含资源树、编辑页签、代码区及终端区；真实工作区须支持文件状态、键盘导航、可调整分栏与焦点。示例代码/终端输出不是实际文件系统。
预览的局部主题变量：--ca-accent:#3794ff；--ca-bg:#171b21；--ca-panel:#232831；--ca-text:#eff3f8；--ca-radius:4px。

## 使用与核对
适用：IDE 与开发工具；复杂桌面实用工具。
风险：多窗格需要解决小屏压缩；高信息密度需配合清楚的可视分隔。
登记来源（未重新核验最新版）：
- [VS Code 用户界面官方文档](https://code.visualstudio.com/docs/getstarted/userinterface)
- [VS Code 源代码](https://github.com/microsoft/vscode)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-vscode.json；实际页面：demos/experiments/atlas-client-vscode/index.html。
