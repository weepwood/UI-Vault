# 筛选条件与结果

参考 [Carbon 数据表格指南](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)的工具栏与筛选位置、[Carbon Filtering](https://v10.carbondesignsystem.com/patterns/filtering/)的提交方式、[Atlassian Tags](https://atlassian.design/components/tag/tag/usage)的标签语义，以及 [W3C 状态消息](https://www.w3.org/WAI/WCAG21/Understanding/status-messages)的结果反馈方式。

## 可复用方法

草稿与已应用条件分开，适合昂贵查询或多个字段需一次提交的工具。在应用按钮旁明确显示未应用提示，不将草稿写进结果数。移除单项也同步清空该字段的草稿；其他字段的未提交改动不被误应用。移动焦点到对应字段，避免删掉当前聚焦的按钮后失焦。清除全部时把焦点交回首个条件。AND 组合没有结果时提供减条件的路径，不把空列表当作数据错误。

接入远程查询时，增加加载中、失败和旧响应忽略；只有服务端应答后才显示真实结果数。即时全局搜索的产品不一定要套用「应用筛选」。

验收：选择两个条件但是不点击应用时结果不变；组合无结果；移除后出现正确结果并复位焦点；清除全部后回到初始范围。


代码、文案及样例数据为本仓原创；外部来源只作方法参考，未打包第三方代码或媒体。
