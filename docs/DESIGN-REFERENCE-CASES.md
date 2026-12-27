# UI 设计参考案例：从原文到可复用样例

## 为什么先做这批

本轮加入前，目录有 531 条资源，其中 459 条属于「设计风格」或「视觉风格」。已有客户端风格实验覆盖 Carbon 和 Atlassian，但目录中没有把提交前复核、批量选择、空态恢复登记为独立交互案例。首批补这三条，便于在 MRR、TODO 和 UI-Vault 复用具体行为，而不是再加同一套系统的入口。

| 案例 | 来源 | 先尝试用到 |
| --- | --- | --- |
| [提交前复核](../demos/experiments/review-before-submit/DESIGN.md) | [GOV.UK · Check answers](https://design-system.service.gov.uk/patterns/check-answers/) | 发布前确认、打印前核对 |
| [表格批量选择](../demos/experiments/batch-selection-table/DESIGN.md) | [Carbon · Data table](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) | 多选审核、任务归档 |
| [空态与解决路径](../demos/experiments/contextual-empty-states/DESIGN.md) | [Atlassian · Empty state](https://atlassian.design/content/designing-messages/empty-state/) | 首次使用、搜索无结果、加载失败和权限不足 |

## 按任务流程补充的案例

- [任务进度与失败重试](../demos/components/job-recovery-panel/DESIGN.md)：[Carbon 进度条](https://www.carbondesignsystem.com/building-blocks/core/components/progress-bar/guidelines)、[React Aria ProgressBar](https://react-aria.adobe.com/ProgressBar) 与 [React Spectrum 源仓](https://github.com/adobe/react-spectrum)。把可知总量、逐项回执和只重试失败做成一个可以实际操作的例子，而非只收录一个进度条外观。
- [前后对照滑杆](../demos/components/visual-comparison-slider/DESIGN.md)：参考 [GitHub 图像差异](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files#viewing-image-differences)和 [img-comparison-slider](https://github.com/sneas/img-comparison-slider)，用两份同构图的原创配色做对照。只裁切、不缩放，补无需拖动的键盘与单击路径。
- 打磨现有[空态与解决路径](../demos/experiments/contextual-empty-states/DESIGN.md)：补真实会等待的模拟重试、过期反馈与权限说明，区分请求状态和空数据。
- 方法参考：[Emil Kowalski：什么时候不做动画](https://emilkowal.ski/ui/you-dont-need-animations)与 [Rauno Freiberg：交互设计里不显眼的细节](https://rauno.me/craft/interaction-design)。本轮反馈靠稳定焦点与布局、状态文字和数量，不靠闪烁、连续位移或 Toast 替代结果。X 上检索到的线索以可直接核对的作者文档为准。另参照 [X Engineering 的组件化设计回顾](https://blog.x.com/en/engineering/buildingfasterwithcomponents)，用具有清楚输入、操作和结果的独立组件，而不拷贝完整宿主或视觉资产。

## 工具界面专题：按实际工作顺序补齐

| 组件 | 借鉴与改造 | 刻意保留的边界 |
| --- | --- | --- |
| [表单错误摘要](../demos/components/form-error-summary/DESIGN.md) | [GOV.UK Error summary](https://design-system.service.gov.uk/components/error-summary/)，克制的暖纸色与统一错误线 | 不把浏览器格式检查冒充业务校验，不因报错清空输入 |
| [筛选条件与结果](../demos/components/applied-filter-chips/DESIGN.md) | [Carbon Filtering](https://v10.carbondesignsystem.com/patterns/filtering/)与 [Atlassian Tags](https://atlassian.design/components/tag/tag/usage)，冷蓝色工具面和可移除条件 | 草稿不自动生效，空组合提示比单纯「0」有用 |
| [文件选择与校验队列](../demos/components/file-selection-queue/DESIGN.md) | [GOV.UK File upload](https://design-system.service.gov.uk/components/file-upload/)，柔紫中性表面，不靠大片成败色 | 不读取字节或上传；客户端预检不是安全验证 |
| [高级设置渐进展开](../demos/components/advanced-setting-disclosure/DESIGN.md) | [Carbon Disclosures](https://www.carbondesignsystem.com/building-blocks/core/patterns/disclosures) 与 [React Aria](https://react-aria.adobe.com/Disclosure)，用稳定摘要替代复杂过渡 | 必填、危险或权限决定项不应默认隐藏 |
| [草稿保存与冲突处理](../demos/components/draft-save-conflict/DESIGN.md) | [Primer Saving](https://primer.style/product/ui-patterns/saving/)与 [HTTP 条件请求](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests)，在原位显示保存、失败和冲突 | 不覆盖正在编辑的草稿；再次发现远端版本变化时重新确认；静态预览不联网 |
| [表格批量选择](../demos/experiments/batch-selection-table/DESIGN.md) | 归档保留单次撤销；撤销时回到当前可见的第一条恢复记录 | 保留当前页与筛选，找不到恢复项时回到状态提示 |

这些资产用不同的表面与强调色练习语义层次，但交互契约固定：焦点可见、键盘可达、核心动作清楚、状态不依赖动画或颜色。迁移时使用宿主自己的色板，不将示例 CSS 变成新的全站主题或依赖。表单演示在主站受限预览内执行本地动作，不打开表单提交权限；真实宿主可使用自身的 submit 流程。

## 后续怎么收集与集成

1. **按问题收集，不按品牌凑数。** 先写清「什么人、在什么情况下、完成什么动作」，再查已有资产是否已覆盖该行为。
2. **用一手来源。** 链接到官方说明或具体示例，记录能观察到的交互、不能确定的细节和许可边界。授权不清楚时保留外链，不打包源代码、字体、插画或截图。
3. **区分两种交付。** 仅收藏原站用外部参考；需要试用时，做最小的原创 HTML 样例和 DESIGN.md。只有确认自包含且允许再分发时才提供复制或 ZIP。
4. **把方法写成复用任务。** 每份指南包括适用场景、状态与操作规则、不适用边界、宿主接入与验收。通过现有「设计参考 → 项目说明 / 源码」交付，不新增导航或运行时依赖。
5. **验收后登记。** 在 `catalog/assets/` 登记 `sourceUrl`、`designGuidePath`、`reuseNotes`，执行 `npm run catalog:sync`。至少复验关键行为、键盘路径、明确的错误或空态，并检查预览能在现有 iframe 中运行。

使用时可把「宿主约束 + 指南行为 + 对应源码」一起交给 AI：保留项目自己的设计 Token、数据与授权机制，只移植已证明有意义的状态变化。

本批浏览器验收：构建后运行 `python scripts/visual-reference-cases.py`（需要 Playwright Chromium）。

## 精确范围控制

- [时间范围 · 双端裁剪](../demos/components/timeline-range-selector/DESIGN.md)：参考 W3C APG 双端滑杆与 MDN Pointer Events，独立时间区间、键盘和原子分秒输入。拖动取消恢复起始区间，应用只确认本地快照。适合媒体、时间窗口和范围处理，不宣称真实音频裁剪或屏幕阅读器完整认证。

本轮实际验收：以 ba4dcc5 为基线，公开资产 545→546，原始资产均保留。最终 npm run check 484/484、类型、Lint、构建及静态产物检查通过。Chromium/WebKit × 1440/390/320 三尺寸时间范围交互、真实鼠标拖动与模拟 pointercancel 后恢复均通过；320px 触控预设和独立 axe 检查通过。Chromium 三尺寸真实剪贴板均附最新 HTML 与指南（16740 字节）；WebKit 仅核对成功反馈。完整业务案例脚本 11/11 通过，320px 深色独立页面检查通过。原任务进度条关联 label 在本机旧 Chromium 驱动中可访问名称为空，补 aria-labelledby 后保留原断言并通过。外部波形为视觉示意，不验收真实媒体、物理触屏拖拽或屏幕阅读器。证据位于 Git 外 artifacts/UI-Vault/asset-refinement-20261204/。未运行性能、Firefox 或正式发布全量回归。

## 上下文操作

- [浮动工具栏 · 选区操作](../demos/components/contextual-floating-toolbar/DESIGN.md)：依据 W3C APG Toolbar Pattern，原创素材板真实多选、批量标记/复制/移除、单步撤销、锚点上下避让与窄屏底部备用；单 Tab 停靠点和方向导航，不修改真实文件，不建设通用浮层管理器。

本轮验收：公开资产 546→547。最终 484/484 单测、类型检查、Lint、静态构建通过；Chromium/WebKit × 1440/390/320 六组浮层与批量操作专项，双浏览器320px模拟触控与 axe 扫描均通过；实际选中卡片、复制达到12项上限、撤销、Escape回焦、单Tab停靠、锚点离屏后底部备用和视口边界断言通过。Chromium 三组系统剪贴板包含完整 HTML 与指南（20120字节），WebKit核对成功反馈。完整业务案例12/12、独立320px深色页面通过。实际截图发现数字属性选择器和选中悬停底色问题，已修复并复验；测试夹具因操作名称由标记变成取消重点而调整，保留真实名称和焦点断言。证据为 Git 外 artifacts/UI-Vault/asset-refinement-20261204/floating-toolbar/ 下 check-final-2.log、browser-final.log、reference-cases.log、截图。本地原创示例不修改真实文件，无真实硬件/屏幕阅读器全面验收，不涉及 Firefox、性能或发布全量回归；未推送发布。

## 可调整分栏与属性检查器

- [属性检查器 · 可调整分栏](../demos/components/adjustable-property-inspector/DESIGN.md)：独立的对象属性编辑、真实几何宽度约束、键盘 separator、捕获取消和内联降级。布局偏好与对象状态相互独立，避免将示例误作完整编辑器。

本轮验收：公开资产 547→548，最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组交互，双浏览器跨断点偏好恢复、320px 模拟触控与 axe 通过。桌面指针拖动及模拟 pointercancel 回退、两个对象属性隔离、键盘宽度约束、折叠恢复和窄屏内联通过。实际测得 690px 视口时原 clientWidth=647 而几何宽 646.625，画布 299.625px，已改用真实几何宽向下取整并保留最小 300px 断言；修复主内容内辅助地标为命名 section。Chromium 三尺寸系统剪贴板含完整 HTML 与指南（18822 字节），WebKit 验证成功反馈。完整业务案例13/13、独立320px深色页面通过。证据为 Git 外 artifacts/UI-Vault/asset-refinement-20261204/property-inspector/{check-final-2.log,browser-final-2.log,reference-cases.log} 和截图。未验证真实触屏拖分隔条、完整屏幕阅读器、宿主容器集成；未开展 Firefox、性能或发布全量回归。未推送发布。

## 资源树与层级移动

- [资源树 · 层级拖拽](../demos/components/hierarchy-resource-tree/DESIGN.md)：依据 W3C APG Tree View 的树形语义、焦点与多选模式；真实父子关系、前后插入、文件夹移入、祖先去重、循环拒绝、单步撤销和移动面板。触控使用非拖拽替代，不访问本机文件。

本轮验收：公开资产 548→549，最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组测试通过；桌面真实鼠标验证非法后代、前后插入、移入文件夹、取消、祖先与后代多选去重及撤销，窄屏键盘与移动面板验证根目录、文件目标拒绝、无变化不写历史。两次 320px 模拟触控与 axe 通过；完整业务模式14/14、独立320px深色页面通过。真实截图验证展开文件夹后方插入线位于子树末尾、窄屏层级无横向溢出。Chromium 三尺寸系统剪贴板含完整 HTML 与设计指南（23322 字节），WebKit 验证成功反馈。证据 Git 外 artifacts/UI-Vault/asset-refinement-20261204/resource-tree/{check-closure.log,browser-final.log,reference-cases.log} 及截图。本例无真实文件操作、触屏拖动、自动滚动/展开、连续范围选区及完整屏幕阅读器测试，未运行 Firefox、性能与正式发布全量回归。未推送发布。

## 局部折射与玻璃表面

- [玻璃浮层 · 背景折射](../demos/components/refractive-glass-panel/DESIGN.md)：自有 Canvas 的真实像素映射、圆角距离场与法线位移、五点漫射、色层、高光和双层阴影。无位移与实色对照，文字独立，能力失败时明确降级，不宣称系统级液态玻璃或任意 DOM 折射。

本轮验收：公开资产 549→550，最终 npm run check 484/484、类型、Lint、构建及静态产物通过。Chromium/WebKit × 1440/390/320 六组像素及布局测试通过：独立计算原位双线性采样的误差≤1.5，开启位移后边缘改变而中心不变，零位移与原位逐像素一致，背景偏移改变采样；两浏览器分别验证强制读取异常、模拟减少透明度偏好时不采样、320px 模拟触控与 axe。截图审查后桌面预览填满可用空间。Chromium 三尺寸系统剪贴板含完整 HTML 与设计指南（19185 字节），WebKit 验证成功反馈。完整业务模式 15/15、独立 320px 深色页面通过。证据 Git 外 artifacts/UI-Vault/asset-refinement-20261204/refractive-glass/{check-closure.log,browser-final.log,reference-cases.log} 与截图。此为原创局部二维采样近似，非三维物理光学或系统 Liquid Glass，不采集任意 DOM 或屏幕；未进行实际低端硬件、性能基准、Firefox 或发布全量回归。未推送发布。

## 编辑器选区与空间连续性

- [编辑器选区 · 连续形变](../demos/components/editor-selection-motion/DESIGN.md)：单一共享几何边框、真实多选包围盒、布局切换及动画中断重定向，不缩放对象文字。通过 WAAPI 中途暂停并测量前后矩形验证几何连续性；不是严格速度继承、自由框选或完整画布编辑器。

本轮验收：公开资产 550→551，最终 npm run check 484/484、类型、Lint、构建及静态产物通过。Chromium/WebKit × 1440/390/320 六组交互及几何测试；每组五次受控 WAAPI 中断重定向，30 次起始矩形最大误差均为 0 CSS px，始终只有一个当前动画，旧动画取消、结束后零残留；减少动效、跨尺寸收敛、双浏览器320px模拟触控及 axe 通过。单列布局原切换无可见变化，已调整为首尾强调高度交换并增加真实几何断言。Chromium 三尺寸系统剪贴板含 HTML 与指南（19183 字节）；WebKit 390px 首次最终测试系统剪贴板权限拒绝，应用明确反馈失败；独立重试三尺寸均成功反馈，未直接读回 WebKit 剪贴板。完整业务模式 16/16、独立真实动效回归及320px深色页面通过。证据 Git 外 artifacts/UI-Vault/asset-refinement-20261204/editor-selection-motion/{check-final.log,browser-final.log,webkit-retry.log,reference-cases.log} 与截图。本例仅同一未变换容器的装饰边框几何连续性，不等于严格速度继承或跨路由共享元素，不包含对象拖动、自由框选、完整屏幕阅读器验收；未开展 Firefox、性能或发布全量回归，未推送发布。

## 弹簧与手势停靠

- [弹簧停靠 · 手势驱动](../demos/components/spring-detent-slider/DESIGN.md)：临界/欠阻尼解析步进、连续目标重定向、抓握接管、释放预测和停顿清零。理论阶跃响应与实时运动数据独立显示；不是实际手势历史曲线或完整物理引擎。

本轮验收：公开资产551→552；最终 npm run check 484/484、类型、Lint、构建及静态产物通过。Chromium/WebKit × 1440/390/320 六组手势与解析模型测试、两个浏览器的320px模拟触控按钮与 axe 通过。受控同一时刻反向重定向保留 x=0.7、v=2.4；分段/一次解析步进最大数值误差 1.56e-15；零初速两段行程欠阻尼采样峰值 2.10849。真实鼠标取消、停顿后释放及减少动效通过。WebKit 实际事件出现共享时间戳，原实现丢失末端位置导致停顿后误判；改为总是更新坐标、仅正时间差估算速度、释放前清理陈旧速度，并加入确定性同时间戳回归。修复后全组通过。Chromium 三尺寸实际剪贴板含完整 HTML 和指南（16943字节）；WebKit 验证成功反馈。完整业务模式17/17、真实动效解析专项及320px独立页面通过。证据 Git 外 artifacts/UI-Vault/asset-refinement-20261204/spring-detent/{check-time-fix.log,browser-time-fix.log,reference-cases-final.log}及截图，保留之前失败日志。本例未验证真实触屏拖动、屏幕阅读器、任意初速下的视觉边界、实际业务集成、Firefox、性能及发布全量回归；无新增依赖，不推送发布。

## 方向性表面与程序纹理

- [方向性材质 · 拉丝与磨砂](../demos/components/directional-material-swatch/DESIGN.md)：固定种子方向噪声、旋转椭圆高光、粗糙度、方向性、角度与光源控制；独立边缘层、实色降级和三种原创艺术预设。参考方向粗糙度概念，不宣称真实 BRDF 或材料测量。

本轮验收：公开资产552→553，npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组像素与布局通过；0°/90° 高光红通道采样中心/右/下分别 225/219/150 与 225/153/216，各向同性且无纹理时旋转像素签名不变，粗糙度32%→100%中心红通道225→179，光源与纹理改变签名、重置恢复原签名、边缘层切换不改变底图；两浏览器320px模拟触控与 axe、强制 Canvas 不可用实色降级通过。实际三预设桌面及窄屏截图已复核。Chromium 三尺寸真实剪贴板含完整 HTML 和指南（16111字节），WebKit验证成功反馈。完整业务模式18/18、既有动效专项、独立320px页面通过。证据 Git 外 artifacts/UI-Vault/asset-refinement-20261204/directional-material/{check.log,browser.log,reference-cases.log}及截图。二维艺术近似而非完整物理 BRDF、真实测量材质、高DPI原生精度或生产性能认证；未测试实体触屏/完整屏幕阅读器、真实宿主集成、Firefox、性能和正式发布全量回归。无新增依赖，未推送发布。

## 活动数据与区间联动

- [活动时间轴 · 区间联动](../demos/components/linked-activity-timeline/DESIGN.md)：固定纵轴的28天堆叠总览、区间预览与提交分离、真实汇总与分类/单日明细共享数据口径。原生日期与预设作为非拖拽替代；明确标记合成数据，不连接用户活动。

本轮验收：公开资产553→554，最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组联动与布局通过；独立核对固定模拟记录28天合计8295分钟、默认14天4657分钟、最后7天2376分钟，零活动日期无峰值且分类比例0%，明细日期与范围约束一致。双浏览器桌面真实鼠标反向拖选、预览期间指标保持、模拟pointercancel回退、松开提交及点击零活动单日通过；两次320px模拟触控与axe通过。修复定义列表中非dt/dd说明节点；旧驱动对原生option通用禁用断言误判，改用disabled属性与:disabled双重核验，未放宽产品约束。Chromium三尺寸实际剪贴板含完整HTML和指南（19999字节），WebKit核对成功反馈。完整业务模式19/19、独立320px页面与既有动效专项通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/linked-timeline/{check-closure.log,browser-final.log,reference-cases.log}及截图，保留早期失败记录。固定28天合成记录，不连接真实个人数据；尚未验证实体触屏拖动（触屏走原生选择器）、完整屏幕阅读器、真实宿主数据集成、Firefox、性能或发布全量回归；无新增依赖，未推送发布。

## 画布坐标与智能吸附

- [设计画布 · 智能吸附与对齐](../demos/components/canvas-alignment-workbench/DESIGN.md)：世界/屏幕坐标分离、中心锚定缩放、边缘中心参考线、网格与合法边界、精确坐标及撤销。有限场景，不替代成熟无限画布引擎。

本轮验收：公开资产554→555，最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组交互与布局通过；0.5/1/2倍世界/屏幕坐标往返误差低于1e-9，6屏幕px吸附阈值内外候选分别验证；桌面真实指针拖动、模拟pointercancel回退、释放提交、撤销、中心锚定缩放、1px参考线位置与宽度、放大后网格吸附及平移不修改对象坐标通过。原生坐标校验、视口操作保留草稿、越界对齐拒绝、两次320px模拟触控和axe通过。Chromium三尺寸真实剪贴板含HTML与指南（20858字节），WebKit核对成功反馈。完整业务模式20/20、独立320px页面及既有动效专项通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/canvas-alignment/{check-closure.log,browser-final.log,reference-cases.log}及截图。本例为有限场景，不宣称完整无限画布；无真实多点触屏拖动、对象缩放旋转、多选、复杂历史或真实宿主集成，未完成完整屏幕阅读器、Firefox、性能或发布全量验收。未新增依赖，未推送发布。

## 构图、色彩与编辑排版

- [构图标本 · 生成式编辑排版](../demos/components/editorial-composition-study/DESIGN.md)：同一主题三种真实版式、有限色盘、比例排版、确定性程序图形及辅助网格；借鉴现代主义网格和编辑排版方法，全部原创，不复制历史作品。

本轮验收：公开资产555→556，最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组交互与布局通过；每组3版式×3色盘×2留白端点共18项几何检查，合计108组，另有密度端点、种子改变/恢复的真实SVG断言、辅助网格及模式切换。两次320px模拟触控及axe通过。真实截图复核后调松标题字距，页脚调整2:1，默认中文孤行消除；三色盘纸面文字对比度11.95/11.90/12.62:1（计算值）。Chromium三尺寸实际剪贴板含HTML与指南，WebKit核对成功反馈；最终指南章节名称统一为可复用方法，未改变原测试，完整业务模式21/21、独立320px页面与既有动效专项通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/editorial-composition/{check-closure.log,browser-final.log,reference-cases-final.log}及截图，保留首次指南格式断言失败日志。原创数字版面标本，未完成印刷色彩管理、导出、跨系统字体精确一致性、完整屏幕阅读器及真实宿主集成；未进行Firefox、性能或发布全量回归，无新增依赖，未推送发布。

## 既有资产深度精修（第12批）

锚点浮层与共享元素卡片两项精修，不新增资产。基线双浏览器复现 Shift+Tab 离开当前文档焦点、外置焦点描边被裁切的样式条件；修复明确键盘出口和内缩描边。密度设置由纯文字状态变为真实三行资源预览，标准/紧凑/舒展实测38/28/48px，未应用草稿及取消不改变行高；Popover开启抑制底层Tooltip，操作控件44px。外部背景点击保留浏览器默认焦点行为，不强制恢复。共享卡片保留同一DOM与FLIP，优化标题、矢量箭头、层叠和动画对象清理。最终npm run check 484/484、类型、Lint、构建与静态产物通过；Chromium/WebKit三尺寸分别验证两资产（12组），真实中断连续性专项双浏览器通过，四次320px模拟触控与axe通过，Chromium实际剪贴板含完整HTML与指南，WebKit验证成功提示。新增断言落入 scripts/visual-regression.py；完整业务模式21/21、独立320px页面及既有动效专项通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/deep-polish/{before.log,check-final.log,browser-final.log,reference-cases.log}及截图。资产仍556项。未测试真实屏幕阅读器、全部资产、Firefox、性能与发布全量回归；未新增依赖，未推送发布。

## 设计语言深化（第13批）

编辑器布局原型保留原工业紧凑默认样式，新增 Apple 启发的独立圆角分区、Fluent 启发的线性导航及现代主义网格三种设计语言，全部支持深浅及系统主题，独立于文件状态。基线实测320px文件导航与入口不可见，改为窄屏水平工具轨道、目录/代码交替与选择后回焦活动标签；桌面/窄屏目录状态分离，跨断点回焦，IME合成不触发查找命令。首轮axe发现标题及导航地标问题已修复；截图复核发现清除按钮断行，已修复并纳入回归。最终npm run check 484/484、类型、Lint、构建及静态产物通过；Chromium/WebKit三尺寸×四风格×两主题48组验证；两浏览器各三尺寸持久化文件状态、主题、IME、跨断点、清除按钮断言通过；两组320px模拟触控和各八种配色axe通过，原编辑器文件/标签/搜索专项双浏览器通过。Chromium三尺寸实际剪贴板含HTML与指南（35015字节），WebKit验证成功提示。完整业务模式21/21、独立320px页面及既有动效专项通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/design-language/{check-closure.log,browser-closure.log,reference-cases.log}及截图。原556项资产全部保留，仅editor-shell目录项改变。设计语言为原创Web启发实现，非原生控件或官方认证，无真实文件编辑、主题持久化、跨OS字体一致性及完整辅助技术验收；未开展Firefox、性能或正式发布全量回归。无新增依赖，未推送发布。

## 高级微交互（第14批）

[磁吸切换 · 稳定命中区](../demos/components/magnetic-view-switcher/DESIGN.md)：固定原生按钮与非命中装饰层分离，临界阻尼双轴解析状态、目标中断保留速度，真实列表/网格/画廊共享数据及DOM。可调强度、可见命中区及减少动效。最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组真实鼠标、布局、键盘及几何/速度连续性、离开归零、减少动效通过；两组320px模拟触控与axe通过。首轮命中测试选取圆角外坐标误判，改测直边内合法位置，不修改产品命中逻辑，保留失败日志。Chromium三尺寸真实剪贴板含HTML与指南（14709字节），WebKit验证成功提示。完整业务模式22/22、独立动效及320px页面通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/magnetic-view/{check-final.log,browser.log,browser-retry.log,reference-cases.log}及截图。目标幅度5px不等于任意初速严格瞬时幅度上限；非触屏拖拽、非完整屏幕阅读器或真实宿主验收；未进行Firefox、性能与发布全量回归。无新增依赖、不推送发布。

## 创意视觉效果（第15批）

[光流场 · 程序化光影](../demos/components/luminous-flow-field/DESIGN.md)：原创二维程序曲线、双层光泽、沿线光点、三套光色和独立不透明内容层；默认静态、显式播放、相位周期闭合、手动暂停与静态降级。审查时修正相位公式周期，避免360度回绕时几何跳变。最终 npm run check 484/484、类型、Lint、构建与静态产物通过。Chromium/WebKit × 1440/390/320 六组像素签名、曲线闭合、参数、内容层隔离、播放/暂停、减少动效、模拟页面隐藏测试通过；两组模拟触控与axe及两组Canvas不可用降级通过。Chromium三尺寸实际剪贴板完整HTML与指南（14982字节），WebKit验证成功反馈。完整业务模式23/23、独立光流生命周期及320px页面通过。真实截图已复核。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/luminous-flow/{check-final.log,browser.log,reference-cases.log}及截图。二维Canvas视觉近似而非GPU shader、流体动力学、体积光或高DPI原生精度；隐藏事件为模拟，未测试真实设备、完整屏幕阅读器、性能或发布全量回归。无新增依赖，未推送发布。

## 专业组件精修（第16批）

精修表格批量选择与筛选条件管理，不增加资产。表格新增常驻筛选范围、可见条目序号与总量、固定复选框列、行表头语义、最近一次归档数量；撤销时清除已有选区并提示。筛选新增放弃修改，只恢复草稿不提交；无差异禁用语义、保留焦点，等宽字段与清晰结果分组。基线320px截图确认原表格无溢出、原筛选缺少草稿恢复；最终截图发现WebKit原生选择器视觉偏矮，改为44px统一外观，保留原生交互。npm run check 484/484、类型、Lint、构建与静态产物通过；两资产×双浏览器×三尺寸12组通过，四组模拟触控与axe通过，240px横向滚动固定选择列双浏览器通过；Chromium各三尺寸实际剪贴板含HTML及指南（15488/12104字节），WebKit验证成功反馈。完整业务模式23/23及既有动效与320px独立页面通过。证据Git外 artifacts/UI-Vault/asset-refinement-20261204/component-polish/{check-final.log,browser-final.log,reference-cases.log}及前后截图。示例本地数据与单次撤销不代表生产权限、服务端事务或跨页选择机制；未验证真实屏幕阅读器、全部资产、Firefox、性能或发布全量回归。无新增依赖，未推送发布。

## 配色、选择、可视化与排印

以下六个案例均为自包含 HTML。每个案例在工作台中有单独的设计指南和可复制源码。演示不依赖运行时网络请求，表中的来源用于说明交互和计算依据。

| 案例 | 可直接尝试 | 复用边界与依据 |
| --- | --- | --- |
| [配色校样](../demos/components/contrast-proof/DESIGN.md) | 在白底上交替输入 #777 和 #767676，调整并撤销 | 按未舍入的比值判断纯色文字，[WCAG 2.2 文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| [跨时区排期](../demos/components/zone-planner/DESIGN.md) | 纽约切换夏令时、加德满都的 45 分钟偏移及跨年 | 通过 [Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/formatToParts) 单独换算每个时刻，无日历接入 |
| [双栏穿梭选择](../demos/components/transfer-picker/DESIGN.md) | 筛选后全选，加入展单，再撤销 | 仅移动当前筛选范围内可编辑的勾选项，参考 [Ant Design Transfer](https://ant.design/components/transfer/) |
| [交互桑基图](../demos/components/flow-allocation/DESIGN.md) | 筛选水厂、切换情景并展开逐条明细 | 固定三列，使用模拟数据，参考 [D3 Sankey](https://github.com/d3/d3-sankey) |
| [流式字号](../demos/experiments/fluid-type-ruler/DESIGN.md) | 比较两端与中点，试用固定字号及负截距 | 假设根字号为 16px，输出 [clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp) 或固定 rem |
| [双色套印](../demos/experiments/overprint-studio/DESIGN.md) | 切换印版并导出可独立打开的 SVG | 屏幕[混合模式](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/mix-blend-mode)模拟，实际印刷仍要校样 |

另登记十二条外部参考，按主题检索 React Aria、Ant Design Transfer、Floating UI、Radix Colors、Open Props、Primer Primitives、Tabler Icons、Observable Plot、D3 Sankey、IBM Plex、Rough.js 和 98.css。每条保留上游仓库、文档、许可与复用注意事项。仅收藏链接与解读，未导入其源码、字体或发行包。

构建后运行以下命令。专项验证读取真实主站深链接，使用内存剪贴板检查主站参考资料、预览内拒绝复制的回退，以及窄屏手势和导出文件。布局命令可以切换到 WebKit 或深色主题。

```sh
npm run build
python scripts/verify-practical-resources.py
npm run demos:audit -- contrast-proof zone-planner transfer-picker flow-allocation fluid-type-ruler overprint-studio --axe 1024 --strict-axe
```
