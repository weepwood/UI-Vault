# 客户端 · Shopify · Polaris

## 设计依据
针对商家日常任务进行有层次的操作组织，重视主操作、状态反馈和常用业务流。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：data；密度：中；圆角：12px。
- 画布 #f5f5f2、表面 #fff、正文 #202a24、强调 #137c46。
- 设计观察：高可读性业务卡片；明确的状态/操作；柔和的管理界面。

## 实际预览与适配
通用数据表格可参考商品/订单信息层级；真实电商流程需货币、订单状态、权限与批量操作，不能把示例指标当订单数据。
预览的局部主题变量：--ca-accent:#137c46；--ca-bg:#f5f5f2；--ca-panel:#fff；--ca-text:#202a24；--ca-radius:12px。

## 使用与核对
适用：电商运营；商家管理客户端。
风险：电商场景规范并不适用于所有行业；需与宿主平台最新版组件说明保持一致。
登记来源（未重新核验最新版）：
- [Polaris App Home 指南](https://shopify.dev/docs/api/app-home/latest)
- [Polaris Web Components](https://shopify.dev/docs/api/polaris/using-polaris-web-components)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-polaris.json；实际页面：demos/experiments/atlas-client-polaris/index.html。
