# 链接与导航项状态审计 · 第 49–51 批

基线 `4ba949a`。沿用[选中态对比度专项](../tests/curated-selected-contrast.test.mjs)与[输入控件审计](DEMO-FIELDS-AUDIT.md)的单文件范围，扫描 `demos/components/*/index.html` 和 `demos/curated/*/index.html`。去掉跳转入口与外部脚本、外部样式表依赖后，共 364 个入口（116 个组件、248 个精选实验）。

## 五类候选（修复前基线）

[扫描脚本](../scripts/audit-demo-links.py)按入口统计。一个入口中任一目标、任一测量组合缺一项，该家族就计一次。不同家族可以重叠。只统计实际控件，CSS 中出现类名、正文提到交互或脚本含有 HTML 字符串都不单独计数。

| 候选 | 含目标的入口 | 有缺口的入口 | 检查内容 |
| --- | ---: | ---: | --- |
| 链接与导航项 | 249 | 242 | 悬停、键盘聚焦、按下、已有当前项 |
| 列表行 | 31 | 15 | 可操作行的悬停 |
| 开关、复选、单选 | 88 | 4 | 悬停、键盘聚焦、勾选、禁用 |
| 标签页与分段控件 | 43 | 3 | 悬停、键盘聚焦、按下、选中 |
| 可点击卡片 | 15 | 0 | 整卡操作区、指针事件、键盘入口 |

- 取 Firefox 页面初始化后的 DOM，阻断外部请求，开启减少动效。390px 与 1280px 各测浅、深两种环境，保留固定配色。对手动主题按页面自身属性切换。除下述展开步骤外，未进入的业务流程及未生成的控件不推定通过。
- 列表取可操作的选项、树节点、列表项中的单一按钮、可聚焦列表项、行或条目按钮和标签、带选行控件的表格行。导航地标另计。标签页取 `role=tab` 和明确命名的标签、分段键与键组。
- 开关等取原生单选及复选、相关 ARIA 角色（含菜单项）和带开关指示器的按压按钮。原生勾选外观沿用浏览器反馈，透明或自绘控件检查本体和关联标签。禁用只计作者样式。这里增加了自绘控件与勾选态，范围和输入家族不同。
- 卡片只取以整卡或整块磁贴为操作目标的按钮、链接、标签、瀑布流卡片及卡片展开键。操作区至少 44 × 44 CSS px，可接收指针，有原生或可聚焦入口。排除棋盘格和仅内含局部操作的容器，不要求整张内容卡可点击。

候选数反映可由 CSS 表达但未测得的状态，不等同于功能故障数。菜单勾号的显隐、开关滑块的左右位置、插画标签页与父层同步的选中类均纳入复核。纯脚本更新字形、星级填充或指示层的效果，不能由伪类模拟完全判定。卡片的 0 项限于上述命中范围，不推断所有内容卡的设计意图。

按入口去重后，链接与导航项的缺口最多。249 个入口中，242 个缺少按下反馈，另外 7 个仅有导航控件且已具备对应状态。

## 链接与导航项口径

- 取 `a[href]`、链接角色、导航地标和侧栏的操作键、当前页按钮及项目导航项。保留来源与许可链接，排除禁用、inert 元素和不可点击的面包屑末级。自动触发后即销毁的下载节点不计。
- 触发表单空提交、展开折叠路径与导航菜单、聚焦悬浮卡片触发器。版本目录若尚未收到滚动侦测回调，按页面逻辑给首项设置 `aria-current="true"`。已挂载的响应式隐藏导航和未激活菜单面板也参与样式检查。
- 用同权重属性替换作者 CSS 伪类，暂停过渡和动画，比较目标与直接子节点的文字装饰、颜色、底色、描边、阴影、字重、变换等计算样式。仅改光标、声明没有生效或只有浏览器默认反馈均不计。悬停与静止应有差异，按下叠加悬停后还要区别于悬停、静止两态。键盘聚焦单独与静止比较。
- 只对已有的有效 `aria-current` 比较移除标记前后的样式，联动的 `.current` 同步移除。当前项也测悬停、按下、焦点。普通来源链接不添加当前页语义。

## 修复进度

| 缺项 | 基线入口 | 第一组消除 | 第二组消除 | 第三组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 悬停 | 239 | 27 | 30 | 30 | 152 |
| 键盘聚焦 | 165 | 15 | 22 | 17 | 111 |
| 按下 | 242 | 30 | 30 | 30 | 152 |
| 已有当前项与普通项无样式差异 | 0 | 0 | 0 | 0 | 0 |
| **至少一项缺口** | **242** | **30** | **30** | **30** | **152** |

同页同一维度只计一次。各维度共 646 项，前三组分别消除 72、82、77 项，剩余 415 项。按入口去重后，组件区 8 个缺口已清零，精选区从 234 个依次降至 212、182、**152 个**。

## 第一组（第 49 批）

优先处理组件区和含动态导航、菜单、文内链接的入口，再按目录顺序补齐 30 个入口。保留链接地址、来源、颜色体系与导航语义。文字链接用下划线粗细及线型区分悬停和按下，键盘焦点有独立轮廓。导航使用原位描边或下划线，不移动指示层，不覆盖当前项底色。

| 目录 | 入口 | 核对要点 |
| --- | --- | --- |
| components | `animated-breadcrumb`、`form-error-summary` | 动态路径、折叠菜单序号、校验后生成的两个跳转目标 |
| components | `animated-hero-section`、`changelog-page`、`dashboard-overview-page`、`pricing-page-section` | 顶部与侧栏导航、当前版本和日期、当前页 |
| components | `glass-panel`、`mega-footer-section` | 手动明暗主题、深底页脚、社交图标与文字链接 |
| curated | `anchor-nav-lab`、`breadcrumb-lab`、`gooey-nav-lab`、`navigation-menu-lab`、`rare-interactions` | 当前章节、折叠路径、画布指示器、菜单面板、筛选与胶囊导航 |
| curated | `hover-card-lab`、`link-preview-lab` | 悬浮卡片内的链接、文内预览与来源 |
| curated | `accordion-lab`、`activity-rings-lab`、`alert-dialog-lab`、`angle-slider-lab`、`animated-beam-lab`、`appliance-repair-lab`、`audio-waveform-lab`、`avatar-group-lab` | 自适应主题、深色活动环、暖色维修页与波形页的参考链接 |
| curated | `ballpit-lab`、`breakout-lab`、`calligraphy-lab`、`car-maintenance-lab`、`card-swap-lab`、`carousel-lab`、`cascade-tree-lab` | 页脚来源、多个出处、各页强调色和焦点色 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐动态父级链接、折叠项与序号、错误摘要、章节、菜单和版本目录。[选中态专项](../tests/curated-selected-contrast.test.mjs)单独要求命中当前路径、菜单序号和版本日期。序号在浅色选中底上的对比度原为 4.48∶1，改用该页强调色。大型页脚在系统浅色模式下仍是深底，原悬停文字仅 1.70∶1，改用浅绿。活动环页脚采用页面已有的金色。

唯一的脚本调整在 `breadcrumb-lab`。按钮重绘后，文档级点击处理原来会把旧按钮误判为外部目标，导致菜单立即关闭。现在按事件原始路径判定。430px 及以下菜单锚定导航栏，320px 视口内两侧边缘为 34px 和 286px。验证了展开、方向键、Esc 归还焦点、Enter 重新展开和点击外部关闭。

## 第二组（第 50 批）

从 `6bfa34a` 的 212 个缺口入口中，按目录顺序取前 28 个，再纳入页内跳转和当前页分页两个实验。30 个入口都在 `demos/curated/`，仅修改各页 CSS。悬停加粗下划线，按下改为双线并切换到本页正文色或按下色，触屏按下不依赖悬停。22 页补齐键盘焦点环，其余 8 页沿用已有轮廓。

| 入口 | 核对要点 |
| --- | --- |
| `chart-brush-lab`、`drop-upload-lab` | 顶部来源与页脚的底色不同，各有 3 个链接 |
| `modal-dialog-lab`、`pagination-lab` | 「回到顶部」、页脚来源、当前页与普通页码、下一页，保留浅深主题和 44px 操作区 |
| `click-spark-lab`、`decay-card-lab`、`dock-magnify-lab`、`clipboard-lab`、`combobox-lab` | 青绿、紫色与靛蓝链接，沿用各自的焦点色 |
| `chess-lab`、`coding-lab`、`counseling-lab`、`dance-course-lab`、`connect-four-lab`、`coupon-promo-lab` | 沿用棋盘、课程、咨询与促销页的强调色或深色变体 |
| `collab-cursor-lab`、`email-thread-lab`、`diff-viewer-lab` | 灰蓝底上的文字对比度和原有通用焦点环 |
| `color-picker-lab`、`count-badge-lab`、`count-up-lab`、`date-input-lab` | 同一页脚内多处来源、文档与许可证链接 |
| `character-mix-lab`、`checkbox-group-lab`、`circular-text-lab`、`confetti-lab`、`curved-loop-lab`、`day-night-lab`、`electric-border-lab`、`equal-height-lab` | 固定浅色页脚与局部选中态主题分别取色 |

`collab-cursor-lab` 和 `email-thread-lab` 的强调色在页脚底色上只有 4.41∶1，链接分别复用该页选中文字和主按钮悬停时的深蓝色。链接测试按实际背景检查静止、悬停、叠加按下、单独按下与键盘聚焦时的文字对比度。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)按分页首屏在 `#page-window` 内放入第 1、2、24 页及省略号，只有第 1 页带 `aria-current="page"` 和指示线。选中态专项明确要求命中当前页码。已禁用的上一页和省略号不计入可操作目标，普通来源与页内链接不添加当前页标记。

## 第三组（第 51 批）

从 `a07200e` 剩余的 182 个入口中按目录顺序取前 30 个。只改精选页内的 CSS，保留地址与来源。链接悬停时加粗下划线，按下时用正文色和双下划线。17 页补上键盘焦点环，流程图页脚的半透明轮廓改用不透明的主题强调色，其余沿用原有焦点样式。

| 入口 | 核对要点 |
| --- | --- |
| `flip-grid-lab`、`inertia-throw-lab`、`faceted-filter-lab` | 两处顶部来源、页脚文档与仓库链接分别取色 |
| `field-lab`、`frozen-panes-lab`、`gantt-lab` | 浅深主题与原有操作区 |
| `flight-checkin-lab`、`gomoku-lab`、`guitar-practice-lab`、`housekeeping-lab` | 参考链接与当前步骤、当前棋谱分开验证 |
| `eyewear-lab`、`fitness-live-lab`、`florist-lab`、`go-game-lab`、`hover-preview-list-lab` | 延续各页强调色和独立焦点色 |
| `floating-panel-lab`、`flowing-menu-lab`、`hyperspeed-lab`、`image-trail-lab` | 段落式页脚的青绿文字与暖色焦点环 |
| `flow-graph-lab`、`image-crop-lab`、`import-mapping-lab` | 灰蓝底上的链接、轮廓和页脚说明 |
| `evervault-card-lab`、`falling-blocks-lab`、`feed-lab`、`flickering-grid-lab`、`fuzzy-text-lab`、`glitch-text-lab`、`hex-minesweeper-lab`、`icon-cloud-lab` | 保留固定浅底、红蓝强调色及局部控件主题 |

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐值机步骤的当前序号、已完成和禁用步骤，五子棋复盘的当前与普通手次，以及陪练、家政订单的当前阶段。选中态专项要求实际命中这些当前项的文字。它们不额外计入链接统计，来源链接不加当前项标记。

## 复查

从仓库根目录运行。浏览器扫描执行本地单文件 Demo 的脚本，使用项目已有的 Playwright Firefox。可用 `--executable` 指定浏览器，用 `--demos` 指定基线导出的同名目录。全库报告候选分布。分组专项核对每页目标数、当前项与状态缺项，第一组另测折叠菜单，失败时返回非零。

```bash
python3 scripts/audit-demo-links.py --json /tmp/ui-vault-links.json
python3 scripts/audit-demo-links.py --first-group
python3 scripts/audit-demo-links.py --second-group
python3 scripts/audit-demo-links.py --third-group
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{demo-links,demo-fields,curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,component-families,field-lab,flight-checkin-lab,gantt-lab,endfield-nav-tab,theme-studio-colors}.test.mjs
git diff --check
```

首组在 390px 每个主题测 140 个链接与导航项，1280px 每个主题测 139 个。窄屏动效面包屑多一个折叠触发器。四组共 558 次目标测量，链接家族均无缺项。另在 320、390、768、1280px 浅深两种环境复核页面宽度与文字颜色，抽查真实指针悬停、按下和键盘焦点。未截图，未做视觉验收。

第二组在 390px 和 1280px 的浅深两种环境中，每组测 41 个文字链接、4 个分页按钮，共 180 次目标测量，链接家族均无缺项。另在 320、390、768、1280px 的浅深两种环境复核页面宽度、文字颜色和键盘翻页。390px 和 1280px 逐一实测 Tab 聚焦、指针悬停和按下，链接文字最低对比度为 4.542∶1，焦点环与底色最低为 4.295∶1。未截图，未做视觉验收。

第三组在 390px 和 1280px 的浅深两种环境中各测 35 个链接，共 140 次目标测量，均无缺项。与第 50 批全库报告逐项比对，目标数与目标类型不变。用本组复测结果更新这 30 页，其余 334 页沿用原报告。未截图，未做视觉验收。
