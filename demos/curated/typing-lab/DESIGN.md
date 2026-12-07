# 在线打字 · 文本筛选、逐字输入与速度统计

## 来源与授权

- 交互方向参考 [Carbon Design System · Patterns](https://carbondesignsystem.com/patterns/overview/) 的筛选、表单与状态反馈模式：Filtering 是增删数据集条目的机制，Forms 是一组相关输入控件，Notifications 是与用户沟通并提供反馈的重要方式。实施前实际打开官方模式总览页核实。
- 上游 carbon-design-system/carbon（IBM）为 Apache-2.0，复用已注册参考项目 `ref-carbon-design-system`。
- 独立重实现，未复制 Carbon 源码或图标，未引入依赖；页面页脚保留署名与原链接。练习文本虚构，输入只在页面内存，不联网、不保存成绩。

## 状态模型

- 唯一状态 `state`：语言/难度/长度筛选、所选文本、模式（全文/限时）与限时秒数、当前位置 `pos`、逐字结果 `results`、击键计数、用时、打卡累计。
- `filterTexts`/`sortTexts`/`lengthBand` 按语言、难度与字数分档筛选并按长度排序；筛选后所选不在结果中时自动切到首篇并重开。
- `processChar` 逐字比对并记录对错，首字启动计时；`backspace` 回退一位并截断结果，可修正错字（击键计数保留，准确率按总击键计）。
- `wordsPerMinute`/`charsPerMinute`/`accuracyRate`/`progressRate` 同源派生：WPM = 正确字符 ÷ 5 ÷ 分钟，准确率 = 正确击键 ÷ 总击键。
- `tickTimer` 每秒推进，限时模式到时 `finishSession('time')`；全文打完 `finishSession('done')`。`prefers-reduced-motion` 时不自动计时，用「推进 10 秒」静态计数。
- `practiceCheckin` 须完成一轮才可打卡，累计次数与约分钟数。
- 输入双通道：练习区聚焦后键盘逐字输入；下方输入框支持中文输入法（组合输入期间不处理，确认后逐字送入）。

## 近邻区别

- `multi-cursor-lab` 是代码编辑多光标与选区操作；本实验是逐字对照输入与速度统计。
- `mention-completion-lab` 是提及补全浮层；本实验无补全，只有对错高亮与光标推进。
- `mental-math-lab` 是限时速算与错题本；本实验是文本逐字输入、WPM 与准确率。

## 复用边界

- 真实打字平台的成绩持久化、排行榜与防作弊（粘贴检测、异常速度）需服务端校验，本实验不做。
- WPM 口径各平台不一（中文常以字/分钟计），本实验双口径同屏展示，迁移时按产品口径选一。
- 文本版权：练习文本须自有或授权，本实验文本为虚构演示。
- 输入法组合、移动端软键盘与无障碍播报节奏需在真实设备上验收。
