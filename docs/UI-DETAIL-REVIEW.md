# 主站 UI 细节复核 · 2026-12-04

范围：公共工作台、搜索筛选、预览工具栏、项目资料、源码阅读、设置、实时参数与 AI 参考；不重写所有独立 Demo。

- 顶栏：复制给 AI 为主操作，单独打开为次操作，手机窄屏保留 AI 文字标识及 44px 操作目标。
- 资料：取消重复的卡片式元数据背景；明暗主题一致，标题、说明、辅助信息与操作层级分离。Design.md 标签显示为设计指南。
- 源码：只保留文件目录作为选择入口，显示当前文件名及数量；保留键盘操作、复制下载、原位重试、换行与高亮。
- 筛选：资产过滤优先，显示密度与分组放在后面；删去冗长选项提示，保留已有方案及筛选语义。
- 设置：标题使用语义 ink，窄屏靠左并减去重复英文 eyebrow；真实测量深色标题对比度 14.2:1。
- 参数：扩大实时应用整块点击区域并提供焦点环；不改参数同步协议。
- AI：附可发布时访问的资产深链接、明确设计证据与目标项目适配边界；Workbench 参考补入既有 REUSE.md 与 reuse-theme.css，不自动附图标或扩大外部授权。显示指南/源码/遗漏数量，不把资料叫完整工程。

证据：480/480 单元测试，TypeScript、Lint、静态构建与既有独立包通过。桌面、390、320 实际复制内容校验通过（Workbench 32299 bytes，1 份指南、7 份源码/样式，4 项未附）。12 组主站相关交互回归及 WebKit 下载通过；末次调整后重测顶栏、筛选、减少动效、AI、设置定位及实时参数。短视口设置滚动测试改为断言真实位移后关闭，不降低验收阈值。

截图及浏览器证据：Git 外 artifacts/UI-Vault/simplify-20261204/detail-polish/。旧四项视觉基线差异与 Firefox 环境阻塞仍未关闭；未再次执行最终全部 56 场景，不将本轮专项验收等同于发布验收。全部资产逐个内部设计检查及真实手机硬件体验不在本轮完成范围内。

## 第 02 批 · 表单控件

2026-12-04：新增普通单文件资产 form-controls（原生 date/time/number、checkbox switch、应用与重置），附真实设计指南；不新增依赖、Registry、安装或属性管理功能。日期和时间是本地民用值，原生弹层不保证跨平台像素一致；应用回执无网络或持久化。搜索 IME 组词期间不执行 Enter/Escape；共享下拉失效值不冒充首项、空选项禁用并关闭旧菜单，恢复选项后可正常选择。保留原 Workbench 实际源码和接入说明，去除旧安装流程要求。

481/481 单元测试、完整构建与静态检查通过；最终 Chromium 5 组专项（表单、展厅状态、展厅交互、设置下拉、AI 复制）通过。新表单在 1440/390/320px 下实际校验、焦点、键盘开关、恢复默认及剪贴板内容通过，复制 11004 字节；WebKit 三尺寸操作与写入成功反馈通过，未直接读回 WebKit 剪贴板。截图：visual-output/native-form-*；Git 外证据：artifacts/UI-Vault/simplify-20261204/asset-polish-02/。536 项资产，原始 534 项均保留。未执行发布、全量视觉基线更新或 Firefox 复验。

## 第 03 批 · 浮层交互

2026-12-04：新增单文件 anchored-overlays（Popover 与 Tooltip）和设计指南；非模态草稿与提交分离，锚点翻转、视口限制、滚动边界、Escape、焦点离开及恢复、可悬停提示与减少动效。Tooltip 顶部空间不足时向下展开，Escape 后重新悬停可恢复。主站及 Workbench 原生 dialog 只在同一主指针真实遮罩按下和释放时关闭；Rare UI 模型菜单按空间展开，焦点/外层滚动/分类切换关闭，Toast 统一计时器清理、悬停/焦点暂停及关闭后的焦点恢复。更新既有设计指南与 REUSE.md。

最终产品检查 481/481、类型、Lint、静态构建及独立包通过；Chromium/WebKit 各三尺寸的浮层交互及短视口 Tooltip 复验通过；Chromium 真实剪贴板 12004 字节（HTML 和 DESIGN.md），WebKit 验证写入成功反馈而未读回。Chromium 主站 Dialog 手势/焦点、Rare UI 菜单和 Toast、展厅、Tab 动效、设置定位专项通过。新增 Tooltip 回归已纳入现有脚本并复测。证据：artifacts/UI-Vault/simplify-20261204/asset-polish-03/review-check.log、review-browser.log、persistent-final.log。537 项公开资产；未更新旧截图基线、未复验 Firefox 或最终全量场景，未发布。

## 第 04 批 · 连续性动效

2026-12-04：保留原有 Radix、dnd-kit、Grid 与临界阻尼弹簧；修复弹簧静止抓握误提交、4px 手势阈值、指针归属及禁用时取消，页签 ResizeObserver 缺失回退；终末地导航极小视口缩放下限。新增独立 shared-element-motion（同一 DOM 卡片 FLIP、260/500/0ms、快速反向、语义状态即时提交、减少动效），无新依赖。附 DESIGN.md；整体缩放会暂时变形文字，不保证严格速度连续。更新 interaction-examples 设计说明。

481/481 单元测试、严格 TS、Lint、构建与静态制品通过。Chromium/WebKit 三尺寸的反向矩形差值均 <0.001px（暂停于 180ms 的确定性测量，非真实帧率承诺）；弹簧静止抓握、拖动、内容尺寸更新及页签反向/减少动效均通过；既有七组件展厅 Chromium 专项通过。Chromium 真实剪贴板 10732 字节，WebKit 只验证写入成功反馈。关键 FLIP 和弹簧断言纳入既有回归脚本并复测。证据 artifacts/UI-Vault/simplify-20261204/asset-polish-04/{check.log,browser-final.log,persistent.log}。538 项公开资产；原始资产均保留，未推送或发布。没有重新审查 dnd-kit 全部边界、全部最终浏览器场景、旧截图基线或 Firefox；未宣称跨页面共享元素及真实触屏验收。

## 第 05 批 · 视觉材质

2026-12-04：修复 HEX 输入法与外部颜色变更时草稿边界、渐变主指针及禁用/移除色标后事务结束；背景实验室恢复非法存储值，静态玻璃背景与减少动效悬停暂停，保护输入控件快捷键。补充 aurora-field 与 liquid-orb 的 DESIGN.md、更新七组件材质设计指南，不新增资产或依赖，不扩大源码授权或自动附带大小限制。

481/481 单元测试、严格 TypeScript、Lint、完整构建、静态产物通过；Chromium/WebKit 均通过损坏配置恢复、静态玻璃、减少动效悬停与材质编辑。Chromium 42 场景目录、搜索、模板、参数及导出专项通过；强制无 GPU 时的 CSS 降级及加载待定场景通过。实际拖动中禁用后撤销恢复初始值，回归已固化并复测。真实剪贴板：背景指南 4670 字节、液态玻璃指南 5177 字节，均明确报告大型源码超限；WebKit 仅验证复制成功反馈。证据 artifacts/UI-Vault/simplify-20261204/asset-polish-05/{check-final.log,browser.log,persistent.log}。538 项资产，未推送发布。没有进行真实 GPU 性能基准、低端手机实测、全资产逐项视觉审核、Firefox 或最终全量回归；背景导出不保证每个 GPU 兼容路径，现有视觉基线不改。

## 第 06 批 · 设计参考（首轮）

2026-12-04：新增 gr8r-task-workbench、endfield-nav-tab、frame-design-lab、design-recipe-lab、notion-design-demo、ui-foundation-kit、liquid-orb-thinking-dialog、atlas-glass、atlas-bento、atlas-client-apple、atlas-client-linear 共 11 份 DESIGN.md，只登记指南，不扩大源码、内嵌媒体、品牌或第三方字体授权。实际渲染值与登记 Token 区分，官方规范引用为原登记来源，不宣称最新官方认证。公开指南阅读复用 readSourceText，同站安全路径、拒绝重定向、2MiB/15s 上限、取消与失败重试，保留有界缓存。

538 项资产、653 个资产及版本组合；指南或获准源码覆盖 540→546（82.7%→83.6%），11 份指南中 5 份补充已有源码，6 份新增覆盖。剩余 107（本地53、外部54）；此指标仅登记覆盖，不代表所有文件实际成功读取或 AI 设计还原质量。最终 npm run check 482/482、TS、Lint、静态构建、七个既有独立包通过。Chromium 22 组真实剪贴板（11项×2尺寸），六项仅参考型资产只附指南；最终 Chromium/WebKit 44 组指南渲染及 4 组 HTTP 503 重试通过。证据 artifacts/UI-Vault/simplify-20261204/asset-polish-06/{browser.log,final-browser.log,final-check.log}。未进行剩余 Atlas 全部逐项研究、外部站点最新核实、独立 AI 盲测、Firefox 或最终全量发布验收。原始素材与旧截图基线保留，未推送发布。

## 第 06 批 · 设计参考（第二轮）

新增 Style Atlas 52 份独立 DESIGN.md（28 个视觉样板、12 个 Frame Lab 布局、12 个客户端参考）及 design-resource-library 使用说明，共 53 份。依据已登记 Token、实际 HTML 与 CSS 局部声明和真实组件展厅区分设计值、渲染与产品行为，逐项补充适配及风险说明。部分指南从已核对的结构化数据生成基础段落并添加具体建议，不等于全部风格的独立深度研究或逐像素审查。外部官方资料为原登记来源，未核验最新版本。维持 copyable、license、preview、code、sourceFiles、bundleFiles、publish 原登记，不增加素材授权。

538 项资产、653 个资产与版本组合；指南或获准自动附带源码的登记覆盖 546→599（83.6%→91.7%）；本地 599/599，外部剩余 54 项，后者继续作为有来源的参考线索。该指标不是文件完整交付率或 AI 还原成功率。新增 Atlas/资源索引指南读取及授权边界回归；npm run check 483/483，类型、Lint、完整构建及静态产物检查通过。Chromium 53 项桌面与12项手机宽度的实际剪贴板全文比对通过（65组）；指南渲染 Chromium 65组、WebKit 12组，共77组，无横向溢出；WebKit 验证写入成功反馈而非直接读回。证据 artifacts/UI-Vault/simplify-20261204/asset-polish-06-atlas/{final-check.log,browser.log,ids.json}。原始534项资产保留，未增加依赖，未提交、推送或发布。未逐项审查全部预览内部控件或独立AI还原、真实手机硬件、Firefox、旧视觉基线及最终全量验收。

## 最终收口 · P0 全量目录、安全与 Chromium 交互

- 实际从本地公开构建读取 653 个资产/版本的 AI 资料，599 个本地预览 HTTP 200 非空，597 个登记指南均成功读取；21 个组合获准源码实际附带，520 个组合有明确省略，521 个文件为仅浏览、2 个文件超限（文件与组合计数不同）。其余54个外部组合仅登记与资料生成，未访问外站。未发现越权自动附件；599个 HTTP 验收不代表每个独立 Demo 的真实交互全覆盖。
- 正确的数据根目录为 UI-Vault-Data，rc-v011 是审查产物目录。首次路径错误后重跑通过：538公开、25私有、117私有哈希排除；历史预览、隔离 CSP、跨站拒绝、退役交付路由与私有 AI 入口检查通过。未改原私有数据，仅写新审查目录。八个其他工作区的 Git 状态与精简前记录完全一致。
- 完整 Chromium 交互 62/62 通过，旧截图 5/9 通过、4/9 差异未关闭（桌面明暗弹窗 MAE 11.94/12.42、工具栏 MAE 28.96、手机弹窗 358x654→358x696）。整体脚本因此退出1；未改旧基线和门限。当前截图为 macOS Chromium，不能标为 Linux 基线。服务端断开的连接产生 BrokenPipe/ConnectionReset 日志，交互断言无失败。原483/483 npm run check 已通过，本轮仅 README 与审查记录文档改动。
- 修正 README 的旧项目状态管理说明、过期资产数量、组件分发要求及视觉基线兼容表述；保留历史契约、源码与离线预览证据。静态产物继续不发布 Registry、knowledge-index、project-health、Foundation 独立工程 ZIP 或私有目录。
- 证据：Git 外 artifacts/UI-Vault/simplify-20261204/final-p0/{catalog-audit.json,private-retest.log,full-visual.log,chromium-interaction-results.json,current-screenshots/}。待处理：P1视觉基线与 Firefox、真实 AI 独立复用；P2性能与最终工程审查。无推送、合并、发布；未将全量交互成功等同发布验收。

## 资产优先 · 高频业务模式精调

用户调整优先级：Firefox 专项与性能优化后置，优先完善 UI 资产。三个已有业务模式新增深色语义主题与窄屏 44px 操作目标；批量选择表格整块复选框命中、键盘可聚焦滚动区和文本状态点；空态四种原因有区别的线性图标、恢复态反馈；复核编辑器真正移动至对应字段行、取消/保存回焦、保护输入法、空错误不占空间。更新三份设计指南和路线图，无新增资产或依赖。483/483 单元测试及完整静态构建通过；Chromium/WebKit × 1440/390/320 × 三资产，18组专项通过（真实操作、状态、焦点、窄屏、主题），已抽查截图。三个实际公开构建 AI 上下文包含当前完整单文件及指南，未另行测试系统剪贴板。证据 artifacts/UI-Vault/simplify-20261204/asset-quality-workflows/。未复验全量截图、Firefox、性能或真实硬件；不修改既有发布门禁，未推送发布。
