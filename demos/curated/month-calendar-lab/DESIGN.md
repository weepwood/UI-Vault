# 日历月视图 · 跨周拖选建日程与事件条排布

## 来源与授权

- 交互方向参考 [FullCalendar 月视图（dayGridMonth）](https://fullcalendar.io/docs/month-view) 与 [selectable 拖选](https://fullcalendar.io/docs/selectable)：月历网格含相邻月填充日、点击拖拽高亮多日选区、跨天事件以条形跨格渲染、同日过多时折叠溢出。实施前实际打开官方文档核实；上游 [fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar) 为 MIT 许可证，复用已注册参考项目 `ref-fullcalendar-fullcalendar`（第 16 轮周视图已注册）。
- 独立重实现：未复制或移植 FullCalendar 源码，未引入任何依赖；网格生成、周分段、lane 排布、拖选与键盘状态机均为自写。日程为虚构演示数据，不保存、不外发。页面页脚保留署名与原链接。

## 状态模型

- 唯一状态 `state`：视图年月、事件数组、选区（anchor + selection 含端点）、焦点日、展开周集合、选中事件、撤销栈与排布参数（每格最多显示条数、周起始、是否显示填充日）。网格日期、事件分段、溢出计数与读数全部派生，不存第二份。
- 日期一律用 UTC 零点毫秒（`Date.UTC` + `DAY` 步进），避免本地时区与夏令时让「加一天」漂移；演示「今天」固定为 2026-12-07，保证每次打开排布一致。
- `monthGrid(year, month, weekStart)` 单入口生成 6 周 × 7 天（含相邻月填充日），周起始切换只改偏移，不改事件数据。
- `layoutWeek(weekDays, events, maxLanes, expanded)` 单入口做一周排布：跨天事件先裁剪到本周成分段（带 `contLeft/contRight` 续接标记），按起始列、时长降序贪心分 lane（长事件优先占低 lane，短事件填空），超过 `maxLanes` 的分段不渲染，逐列累计溢出数供「+N 更多」；展开周不截断。格高由可见 lane 数派生，展开/收起不抖动其他周。
- 选区单入口 `setSelection(a, b)` 自动归一化顺序；指针拖选、键盘 Shift 扩选共用。创建/删除走 `createEvent/deleteEvent` 并快照入撤销栈，`undoLast` 恢复事件数组。
- 焦点日移动跨月时自动切视图月并清展开状态；roving tabindex 保证网格只有一个 Tab 停靠点。

## 与近邻的区别

- `week-schedule-lab`：周时间网格内按分钟定位、重叠分栏、拖拽改期；本实验是月网格按天排布、跨周分段与溢出折叠，没有分钟粒度。
- `gantt-lab`：任务依赖排期与关键路径；本实验事件之间无依赖关系，核心是同日堆叠上限与拖选建日程。
- `calendar-picker` / 日期范围类：单日或范围选择控件；本实验是带事件条的完整月视图，选区服务于创建日程。
- `full-calendar-shadcn`：外部组件索引条目；本实验是可运行的独立实现源码。

## 复用边界

- 真实产品需处理：重复规则（RRULE）展开与例外、跨时区全天事件的日期归属、事件拖拽改期与跨月拖选自动翻页、服务端冲突校验。
- 大数据量时 `layoutWeek` 应只对可见月事件预过滤，并对 lane 排布做增量缓存；本实验 14 条虚构事件全量派生足够。
- 溢出展开目前整周展开；真实产品可改为单日浮层列出全部事件，注意浮层焦点管理与 Esc 返回。
- 触摸拖选使用 `touch-action:none` 占用格内手势，页面滚动需从格外开始；真实产品可加长按进入拖选模式。
- 键盘扩选与指针拖选共用选区状态；若接入真实创建表单，提交失败应保留选区与标题草稿。
