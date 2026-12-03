# 高级设置渐进展开

参考 [Carbon Disclosures](https://www.carbondesignsystem.com/building-blocks/core/patterns/disclosures)及 [React Aria Disclosure](https://react-aria.adobe.com/Disclosure)的原生键盘语义与展开原则。

## 可复用方法

默认只显示主任务和高级设置摘要。不要隐藏必须填写、风险较高或真正决定权限的设置。收起时组件保持挂载，保留草稿；摘要列出会改变结果的值。用户提交时，若隐藏字段需要修复，先展开对应分组，再移动焦点到字段，复用相同的错误说明。不要仅靠展开动画表达变化。

验收：键盘能展开和收起；改值后收起仍显示合适的值；隐藏非法值提交后打开并聚焦；修正后可以确认且不会自动触发真实任务。


代码、文案及样例数据为本仓原创；外部来源只作方法参考，未打包第三方代码或媒体。
