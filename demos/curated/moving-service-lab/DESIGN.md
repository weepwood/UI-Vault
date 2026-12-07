# 搬家服务 · 物品估价、车辆调度与搬运进度

链式内嵌第 58 轮（2026-12-07，搬家服务实验），`curationStage: draft`，待 fa 人工评审，不自动升级。

## 来源与授权

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的表单与状态反馈方向（模式由多个组件组合解决一个用户需求，状态变化须有明确反馈；Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）。实施前实际打开官方模式总览页核实；上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 方式：独立重实现，未复制 Carbon 源码或图标，未引入依赖；物品、车型、师傅与预约均为虚构演示数据，他人预约由本地脚本模拟并明确标注，不真下单、不联网、不保存。页面页脚保留署名与原链接。

## 状态模型

- 唯一状态 `state`：物品数量 `qty`、所选车型 `vehicleId`（null 时跟随推荐）、附加服务、起终点楼层/电梯、距离、已选时段 `picked`、模拟他人占用 `othersTaken`、模拟时钟 `nowHours`、订单 `order`、动态 `log`。
- 体积估价：`totalVolume`/`totalWeight` 由物品清单同源派生，`recommendedVehicle` 取同时满足容积与载重的最小车型；`overloadInfo` 派生装载率，选小车型或超过最大车型时 `orderBlocker` 拦截下单并说明建议（改选推荐车型或拆分两车）。`estimatedHours` 由体积推导搬运时长并约束时段完工时间。
- 试算：`computeQuote` 整数分逐项明细——车型起步价（含师傅人数与 10 公里）、超里程费、起终点无电梯楼层费（`floorFeeCents`）、钢琴专项费、附加服务；定金 20%，验收后付尾款。
- 时段与订单：未来五天每日四时段，每时段 2 支车队，`slotState` 三源合并判定占用（`seedTakenCount` 种子预置、`othersTaken` 模拟他人、我的订单），下单确认前复检被抢约报错；`advanceDispatch` 按钢琴/打包专长与评分距离匹配车队（`assignCrew`），`advanceMove` 推进打包/装车/运输/卸货/验收五阶段；改期取消按距开始时长判定（`cancelFeeCents`，>24 小时免费、≤24 小时 20%），开始打包后拦截变更。aria-live 播报关键事件，时段方向键漫游，prefers-reduced-motion 关闭过渡。

## 与近邻实验的区别

- `housekeeping-lab`：保洁按面积推导时长与阿姨派单；本实验是物品体积/重量推导车型与车队调度。
- `car-maintenance-lab`：保养周期到期推导与工单增项；本实验是装载率、超载拦截与搬运阶段。
- `order-timeline-lab`：物流履约节点与异常；本实验是下单前估价试算与时段占用。

## 复用边界

- 真实体积估算需上门勘测或拍照识别，物品拆解后体积、异形大件与小区限高/限行都会改变车型选择；演示为固定单件体积重量口径。
- 车队调度在真实产品中是服务端库存：时段容量、车辆位置、师傅排班与改期释放须原子占用并防超卖；演示占用为本地种子加脚本模拟。
- 楼层费、超里程与取消费口径各平台不同，贵重物品保险涉及真实承保与理赔条款；演示金额均为虚构试算，不构成报价承诺。
