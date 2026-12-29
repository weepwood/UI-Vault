# 在线速算 · 题型筛选、限时答题与错题本

链式内嵌第 82 轮（2026-12-07），`curationStage: draft`，待人工评审。

## 来源与授权

- 来源：[Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈方向（Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式）；实施前实际打开官方模式总览页核实。
- 上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 独立重实现，未复制 Carbon 源码或图标，未引入依赖；页面页脚保留署名与原链接。

## 状态模型

- 唯一状态 `state`：题型（加减/乘除/混合/估算）、难度（入门/进阶/挑战）、题量、每题秒数、种子、限时开关。
- `mulberry32` 确定性种子 + `generateQuestion`/`generateSet` 本地生成题目，同种子同题型同难度题目可复现，题面去重；估算题答案为四舍五入到整百。
- 待练时按当前题型、难度和种子预览第一题。输入首位数字即开练，该数字同时写入答案。也可用开始按钮进入答题，等待预览不计时。
- 阶段机：`idle → answering → feedback → finished`；`submitAnswer`/`skipQuestion`/`tickTimer` 超时统一走 `gradeAnswer` 即时判分并给出解析，`nextQuestion` 推进。
- 限时：真实倒计时每秒 `tickTimer`；`prefers-reduced-motion` 时不自动计时，改为静态计数、手动「推进 1 秒」；关闭限时则不限时。
- 统计同源派生：答对/已答、正确率 `accuracy`、当前连对与最高连对、进度条。
- 错题本：答错、跳过、超时自动 `addWrong`（按题面去重）；`retryWrong` 以错题为题集重练，重练答对 `removeWrong` 移出；可手动移出或清空。
- 打卡：完成一轮后 `practiceCheckin` 按 15/30/45 分钟累计，只记页面内存。
- 输入：数字键盘（方向无关的大按钮）与电脑键盘数字/退格/负号/回车均可，输入框聚焦时不拦截。

## 近邻区别

- `online-course-lab` 是录播课程章节解锁与测验判分；本实验是种子生成题、限时逐题倒计时与错题本重练。
- `coding-lab` 是编程题单与模拟判题；本实验是四则速算即时判分与连对统计。
- `counseling-lab` 是量表自评计分分级；本实验无量表、无分级结论。

## 复用边界

- 题目为本地生成演示，难度梯度与估算取整口径不代表任何考试或测评标准；真实产品需题库审校与难度标定。
- 成绩、错题与打卡只在页面内存，刷新即失；真实产品需账号体系、服务端成绩与错题持久化，并注意未成年人数据合规。
- 计时为前端示意，可被改表或暂停；真实限时测评需服务端计时与防作弊。
- 解析文案为模板生成，真实产品应由教研内容审核。
