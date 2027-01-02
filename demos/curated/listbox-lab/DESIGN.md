# 在线列表框 · 选项导航、多选口径与滚动跟随

链式内嵌第 140 轮手工精选实验，状态 `draft`，待人工评审。本轮继续 `component` 类，补 APG 经典模式的剩余薄弱处：独立列表框（listbox）。仓库里的 listbox 此前只作为 combobox 的弹出层出现（`mention-completion-lab`、`search-suggest-lab`，依附输入框、选中即写回/关闭），没有一个常驻列表框摊开它自己的选择状态机：焦点值与选中值分离、单选互斥与多选锚点范围两种口径、roving tabindex 与 aria-activedescendant 两种焦点路线对照、定高列表的滚动跟随派生。

## 来源与授权

- 规范方向参考 [W3C APG · Listbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)。实施前实际打开官方模式页核实以下条目：容器 role=listbox、选项 role=option 且被容器（或其中的 role=group）所含；独立列表框以 aria-labelledby 或 aria-label 命名；多选时容器 aria-multiselectable="true"；选中状态用 aria-selected 或 aria-checked 二选一（全列表统一，本实验取 aria-selected）；焦点与选中是不同状态（模式页注记 1）；单选列表框获得焦点时落到已选项（无已选则第一项），多选落到第一个已选项（无已选则第一项且不自动改选中）；↓/↑ 移焦（单选时选中可跟随焦点，属可选），Home/End 可选但长列表强烈建议，首字母定位推荐（尤其超过 7 项）；多选有两种模型——推荐模型无需按住修饰键：Space 切换焦点项、Shift+↓/↑ 移焦并切换新焦点项选中、Shift+Space 选「最近选中项到焦点项」的连续段、Ctrl+Shift+Home/End、Ctrl+A 全选（全选时可再按取消）；替代模型要求按住修饰键导航；aria-activedescendant 是与移动 DOM 焦点并行的焦点管理路线（模式页注记 2）。
- 独立重实现：未复制或移植 APG 示例源码，未引入依赖（原生事件 + 手写状态机）；页面页脚保留显著署名与原链接。上游 WAI-ARIA Authoring Practices Guide（W3C / w3c/aria-practices）为 W3C Software and Document License，复用已注册参考项目 `ref-w3c-apg`。值班人员名单（云岭观测站 15 人）为自写虚构，状态只在页面内存，不联网、不保存。

## 先选人，再看读数

桌面从 900px 起采用双栏，左侧放焦点路线、计数和按键说明，右侧放值班名单。窄屏按文档顺序先展示已选人数、单选与多选、恢复默认和名单。焦点姓名与实际滚动范围紧贴列表底边，下面保留操作反馈和已选名单。沿用蓝色焦点线、选中浅蓝底和勾号。禁用行显示班次和原因。

## 状态模型

- 焦点与选中分离：状态只存 `focusId`、`selected`（id 数组）、`anchorId`、`mode`、`route`、`scrollTop` 与计数。移焦只经 `moveFocus`（`stepFocus`/`goBoundary`/`typeahead` 都汇入它），选中只经 `toggleSelect`/`selectFocused`/`rangeToFocus`/`shiftStep`/`selectAllToggle`/`clearSelection`，底层落值统一走 `applySelection`（单选互斥也在这里收口）。移焦永不改选中，读数把焦点项与已选项分开呈现。
- 单选口径：选中互斥（选中新项自动取消旧项并计 deselects），Space/Enter 或点选经 `selectFocused`/`toggleSelect` 选中焦点项，已选再按不取消（单选无「取消到零」的键盘口径，清空走名单下方按钮）。切到单选时收敛：多项已选只保留名单顺序最靠前的一项、其余取消并在反馈区注明数量，锚点若被收敛掉则改指保留项。
- 多选口径（APG 推荐模型）：Space 切换焦点项，切换为选中时把锚点设为该项；Shift+↑/↓ 先移焦一步、再把锚点到新焦点的整段可用项置为选中；Shift+Space 把锚点到焦点项的连续段置为选中；Ctrl+A 在全选/全清间切换（只计可用项）。范围段由 `rangeIds` 按名单顺序取闭区间并剔除禁用项，两条范围路径共用。
- 每行 44px，七行高 308px。列表只留左右内边距，纵向没有额外留白。15 行的最大滚动量为 352px。用 `visibleRangeFor` 计算与视口相交的行，首序号为 `floor(scrollTop / 44) + 1`，末序号为 `ceil((scrollTop + 308) / 44)`，最多到 15。滚到 71px 时第 2–9 项部分或全部可见，滚到底为第 9–15 项。
- `syncScroll` 从容器实读 `scrollTop`，滚轮、触摸及滚动条只更新位置和范围，保留焦点、锚点与选择。选项节点只创建一次。`renderAll` 不写滚动位置。导航由 `revealFocus` 用 `scrollForFocus` 就近露出整行，再用 `focus({preventScroll:true})` 防止二次滚动。页面本身也滚出目标时才用最近边缘对齐。由顶部按 End 时尾部两项禁用，落到第 13 项，264px，对应第 7–13 项。
- 空格、Shift + 空格或 Enter 按下时检查实时位置与页面可见性，包括滚动事件还在排队的时候。焦点行不完整时，第一次只露出目标并播报姓名，保持选择不变。忽略长按连发，松开再按才执行。点击可见人员可直接选择。
- 焦点路线对照：`setRoute` 在 roving tabindex（焦点项 tabindex=0、真实 DOM 焦点落在选项元素）与 aria-activedescendant（容器 tabindex=0 且焦点留在容器、aria-activedescendant 指向焦点项 id、选项恒 tabindex=-1）之间切换，只改呈现路线，focusId 与选中集不变，读数单独呈现当前路线。两种路线下键盘事件都挂在容器上（roving 时从选项冒泡），处理路径同一套。
- 首字母定位：`typeahead(ch, elapsedMs)` 与菜单按钮轮同一缓冲口径——超过 1000ms 先清缓冲，同字符连按从当前焦点之后循环同首项，多字按整段前缀从当前焦点（含）起环绕查找；只在可用项里找，命中经 `applyFocus` 落焦（不改选中），未命中计数。经过时间由 DOM 层实测传入，逻辑层不读时钟。

## 与 APG 的自觉差异

- Shift+↑/↓ 的范围口径：模式页推荐模型原文是「移焦并切换（toggle）新焦点项的选中状态」，本实验按本轮规划取锚点口径——移焦后把锚点到新焦点的整段置为选中（不逐项切换、不取消段外已选）。差别在于回退方向键时行为：原文切换会把刚选的项再取消，本实验整段置选只增不减、要收缩选区用 Space 逐项取消或清空。页面解释本实验操作，本节记录与模式页的差异，生产迁移时二选一。
- 选中不跟随焦点：模式页把「selection follows focus」列为单选可选模型，并提醒它在某些场景会严重损害可用性；本实验单选口径不采用——↑/↓ 只移焦，Space/Enter 才选中，焦点与选中的分离正是本实验要摊开对照的状态机。
- 禁用项口径：模式页没有给 listbox 禁用项专门条目，本实验取产品通行口径——禁用项以 aria-disabled 保留在列表中呈现原因（外出培训/休假中），但不进焦点序：方向键与首字母定位跳过，点选与编程移焦经拦截计数并说明原因。
- ↑/↓ 不环绕：模式页只写移到上/下一项（菜单模式才有环绕条目），本实验到首尾可用项即停并计 boundary，不绕回。
- Enter 与 Space 同路：模式页多选模型只列 Space，本实验 Enter 在两种口径下都与 Space 同义（单选选中、多选切换），是便利扩展，不冒充原文条目。
- Ctrl+Shift+Home/End 未做：模式页列为可选，本实验只做 Home/End 移焦与 Ctrl+A；长名单的整段选到首尾可用 Shift+方向逐段扩展替代，生产若需要应另行补齐并计数。

## 键盘与减少动效口径

- 键盘：↑/↓ 移焦跳过禁用、到界停住；Home/End 到首尾可用项；可打印字符首字母定位；单选 Space/Enter 选中焦点项；多选 Space 切换、Shift+↑/↓ 锚点整段置选、Shift+Space 选锚点段、Ctrl+A 全选/全清；点选与键盘同口径（点禁用项拦截）。容器在两种焦点路线下都可 Tab 进入（roving 落焦点项、descendant 落容器）。
- 减少动效：普通与减少动效模式下键盘都直接定位，`prefers-reduced-motion` 另关闭按钮位移和过渡。

## 近邻区别

- `mention-completion-lab`（第 14 轮）/ `search-suggest-lab`（第 35 轮）：两者的 listbox 是 combobox 的弹出层——依附输入框、随输入过滤、选中即把文本写回并关闭；本实验是常驻列表框本体，不依附任何输入、选中不写回，摊开的是焦点/选中/锚点/滚动四者的状态机。
- `cascade-tree-lab`（第 11 轮）：对方是树形层级勾选，父级状态由子级派生（半选向上传播）；本实验是扁平名单、无层级、无父子派生，难点在范围锚点与焦点路线。
- `checkbox-group-lab`（第 124 轮）：对方每项是独立 checkbox、组与总父级半选派生；本实验是 listbox/option 语义（aria-selected 而非 aria-checked），选中是集合、焦点是单值，两者分开存储。
- `menu-button-lab`（第 139 轮）：对方是瞬时弹出菜单（打开移焦入内、激活即收起），方向键环绕；本实验是常驻列表，方向键不环绕，激活（选中）不退出。

## 复用边界

- 选项很多时：本实验固定 15 项、定高滚动全量渲染；成百上千项应走 virtual-scroll-lab 的虚拟化路线，并补 aria-setsize/aria-posinset（模式页对动态加载有专门条目），不要在本实验上无限叠加项数。
- 分组未做：模式页允许 role=group 分组选项并要求组有可访问名；本实验名单用班次标签平铺，分组列表框的组内导航与组名播报应单独成实验。
- 选中后果未建模：选中只记在页面状态里，不真正排班、不校验班次冲突；生产排班的冲突校验是另一套规则，不要在本实验里顺手加。
- 替代选择模型未做：模式页的替代模型（无修饰键移焦会丢选区）对长名单误操作风险高，本实验只实现推荐模型；若目标平台是桌面专业软件且用户习惯修饰键导航，需整套替换而非混用。
