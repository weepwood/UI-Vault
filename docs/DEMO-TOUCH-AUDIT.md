# 非按钮触控目标审计 · 第 57–59 批

基线 `8e6fb139`。沿用[链接与导航审计](DEMO-LINKS-AUDIT.md)的单文件范围，扫描 `demos/components/*/index.html` 和 `demos/curated/*/index.html`。排除跳转入口及依赖外部脚本或样式表的页面，共 364 个入口（116 个组件、248 个精选实验）。

## 七类候选

[扫描脚本](../scripts/audit-demo-accessibility.py)在 Playwright Firefox 执行各页本地脚本，阻断外部请求，开启触控模拟和减少动效。在 390 × 850、1280 × 850 CSS px 下各测浅、深两种系统主题，手动主题沿用链接审计的切换方式。按页面初始化后已渲染的 DOM 统计，包含首屏以下可滚动到的内容。隐藏面板、未触发的业务流程和移出 DOM 的虚拟行不推定通过。

同一入口在任一组合下有一项命中即计一次，家族之间可重叠。下表是候选筛查结果，需结合具体控件判断实际影响。

| 候选 | 含目标入口 | 修复前缺口 | 第 57 批消除 | 第 58 批消除 | 第 59 批消除 | 剩余 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 图片、媒体缺替代信息或尺寸占位 | 21 | 0 | 0 | 0 | 0 | 0 |
| 标题层级跳跃 | 362 | 10 | 0 | 0 | 0 | 10 |
| 非按钮触控目标小于 44 × 44px | 296 | 239 | 30 | 30 | 30 | **149** |
| 动画缺减少动效处理线索 | 198 | 32 | 0 | 0 | 0 | 32 |
| 滚动容器缺显式键盘入口 | 52 | 1 | 0 | 0 | 0 | 1 |
| 表单控件缺标签关联或可访问名称 | 224 | 3 | 0 | 0 | 0 | 3 |
| 选中状态可能仅靠颜色表达 | 220 | 74 | 0 | 0 | 0 | 74 |

### 筛查边界

- **图片与媒体**取 `img`、音视频、画布、带图像角色的 SVG 和 SVG `image`，排除标记为装饰或隐藏的内容。检查替代文本、可访问名称、标题或后备文字。图片允许显式空 `alt`，不判断描述质量。尺寸检查采用宽高属性、行内宽高、纵横比或 SVG 视框，音频与自带绘图尺寸的画布不要求额外占位。不含 CSS 背景图。
- **标题**取文档顺序的可见原生标题和标题角色，后一个级别比前一个增加两级及以上才算跳跃。首个标题的级别、同级重复和向上返回不计。
- **减少动效**筛查样式中的关键帧和脚本中的 `requestAnimationFrame`、`.animate()`。记录相关代码缺少 `prefers-reduced-motion` 线索，或减少动效环境下仍检测到运行时间超过 100ms 的动画。32 个候选均来自脚本线索缺失。调度布局也可能使用动画帧，检测到媒体查询也无法证明所有分支已降级。
- **滚动容器**取可见且设置 `overflow: auto/scroll` 的内容区，任一轴溢出超过 1px 且自身和子项都没有可用 Tab 入口时计入。排除原生输入控件内部滚动。命中 `command-palette`，需复核组合控件的方向键处理及浏览器原生滚动行为。
- **表单**取可见的非按钮型 `input`、`select`、`textarea`，核对包裹或通过 `for` 关联的标签、非空 `aria-label` 和能解析到文字的 `aria-labelledby`。占位符不算标签。命中 `hover-preview-list-lab`、`liquid-orb`、`pinned-horizontal-scroll-lab`。
- **颜色之外的信号**只对现有有效的 `aria-checked`、`aria-selected`、`aria-pressed`、`aria-current` 临时切到 false，再恢复。比较目标、直接子元素及其前后伪元素的计算样式。前景、底色、边框色或 SVG 颜色有变化，但字重、文字装饰、轮廓、形状、位移、可见性等未测得差异时列为候选。原生输入的勾选外观、脚本替换字形、祖先联动和独立指示层需要人工复核。

## 选定家族与测量方式

非按钮触控目标缺口最多。基线有 205 个入口的缺口仅来自页脚链接，适合先局部扩大命中区。44px 是本项目的触控尺寸目标。行内来源文字也纳入检查，统计结果不直接等同于无障碍规范违规数。

- 取链接、`summary`、非按钮表单控件、可编辑区、明确的链接、开关、单选、复选、标签页、选项、树节点、滑杆、菜单项、数字输入等角色，以及带行内点击处理的节点和有 `tabindex` 的列表项、动作或棋谱节点。排除原生按钮、按钮角色及其内部节点、按钮型输入、禁用或 inert 项、隐藏目标和原生选择器内部选项。
- 使用 CSS 像素读取 `getClientRects()`，对控件和可接收指针的关联标签，取短边最长的一块矩形。任一边小于 44px 即命中。换行链接逐片取矩形，不用包含片段间空白的总包围盒。没有可测区域的节点不计数。
- 三组另在 320、390、768、1280px 宽、850px 高的浅深环境下逐页检查。要求页脚目标数量不变、每个链接只占一个连续矩形、宽高均至少 44px、横向不超出视口、文字未被水平裁切。滚动到目标后，在中心及横纵各偏移 20px 的九个位置调用 `elementFromPoint`，全部命中该链接或其子元素。页面中其余命中的非按钮目标有尺寸缺口也会报错。

| 维度 | 修复前入口 | 第一组消除 | 第二组消除 | 第三组消除 | 剩余入口 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 高度不足 | 238 | 30 | 30 | 30 | 148 |
| 宽度不足 | 21 | 4 | 1 | 0 | 16 |
| 至少一个维度不足 | 239 | 30 | 30 | 30 | 149 |

## 第一组（第 57 批，已完成）

按精选目录名称排序，取仅页脚来源链接存在触控尺寸缺口的前 30 个入口，共 38 个链接。每个文件均为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `accordion-lab`、`alert-dialog-lab`、`animated-beam-lab`、`appliance-repair-lab`、`audio-waveform-lab`、`avatar-group-lab`、`ballpit-lab`、`breakout-lab` |
| 1 | `car-maintenance-lab`、`card-swap-lab`、`carousel-lab`、`character-mix-lab`、`chess-lab`、`circular-text-lab`、`click-spark-lab`、`coding-lab` |
| 1 | `collab-cursor-lab`、`combobox-lab`、`confetti-lab`、`connect-four-lab`、`counseling-lab`、`curved-loop-lab`、`dance-course-lab` |
| 2 | `anchor-nav-lab`、`angle-slider-lab`、`calligraphy-lab`、`clipboard-lab`、`color-picker-lab`、`count-up-lab` |
| 3 | `count-badge-lab` |

只改各页已有的 `footer a` 或 `.footer a` 规则。用行内弹性布局使长链接可在自身区域内换行，短链接有独立的最小宽高。保留每页的文字颜色、下划线、焦点环、地址、授权说明和脚本。树行、组合控件、拖动手柄、正文内的其他操作等留待后续按实际交互处理。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步家电维修阶段的序号、标题和说明，书法点评、车辆保养、判题、咨询、舞蹈课的当前步骤及组合框的选中项。[选中态专项](../tests/curated-selected-contrast.test.mjs)要求实际命中阶段文字，[链接专项](../tests/demo-links.test.mjs)覆盖来源语义、尺寸声明和原有交互样式。

## 第二组（第 58 批，已完成）

从 `7fd97c0d` 复扫得到的 209 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 33 个链接。文件路径仍为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `day-night-lab`、`decay-card-lab`、`diff-viewer-lab`、`dock-magnify-lab`、`electric-border-lab`、`equal-height-lab`、`evervault-card-lab` |
| 1 | `eyewear-lab`、`falling-blocks-lab`、`feed-lab`、`fitness-live-lab`、`flickering-grid-lab`、`flight-checkin-lab`、`floating-panel-lab` |
| 1 | `florist-lab`、`flow-graph-lab`、`flowing-menu-lab`、`fuzzy-text-lab`、`gantt-lab`、`glitch-text-lab`、`go-game-lab` |
| 1 | `gomoku-lab`、`gooey-nav-lab`、`guitar-practice-lab`、`hex-minesweeper-lab`、`housekeeping-lab`、`hover-preview-list-lab` |
| 2 | `date-input-lab`、`faceted-filter-lab`、`hover-card-lab` |

沿用首组的局部页脚规则。30 页原本均有高度缺口，其中 `hover-card-lab` 还有宽度缺口。长来源名可在链接内部折行，正文链接、各页主题、布局断点和脚本保持原样。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)补齐当前日期、增删行及词级高亮、配镜和花店订单、跟练动作、流程图节点、围棋棋谱、吉他陪练阶段和预览列表文字。[选中态专项](../tests/curated-selected-contrast.test.mjs)合并同一页的断言，`gooey-nav-lab` 同时检查当前导航项和分段按钮。

## 第三组（第 59 批，已完成）

从 `0812e128` 复扫得到的 179 个入口中，按精选目录名排序，继续取仅页脚链接有尺寸缺口的 30 个入口，共 35 个链接。文件路径为 `demos/curated/<入口>/index.html`。

| 每页链接数 | 入口 |
| ---: | --- |
| 1 | `hyperspeed-lab`、`icon-cloud-lab`、`image-crop-lab`、`image-trail-lab`、`import-mapping-lab`、`infinite-menu-lab`、`interactive-grid-lab` |
| 1 | `isometric-icon-lab`、`lamp-glow-lab`、`lanyard-lab`、`legal-consult-lab`、`lens-lab`、`link-match-lab`、`logo-loop-lab` |
| 1 | `logo-wall-lab`、`magic-bento-lab`、`magnet-button-lab`、`magnet-lines-lab`、`map-cluster-lab`、`memory-match-lab`、`mental-math-lab` |
| 1 | `mention-completion-lab`、`meta-balls-lab`、`meter-lab`、`minesweeper-lab` |
| 2 | `magnetic-hover-lab`、`marquee-lab`、`masonry-lab`、`menu-button-lab`、`merge-conflict-lab` |

本组 30 页均有高度缺口，宽度缺口为 0。只扩展各页原有的 `footer a` 或 `.footer a` 规则，短链接保留独立的 44 × 44px 最小区域，长链接在自身区域内换行。各页主题、布局断点、正文控件、来源和脚本不变。

[选中态夹具](../tests/helpers/selected-fixtures.mjs)同步裁剪比例、连连看图案与网格状态、扫雷的八种提示数字，以及合并冲突标题和提示。[选中态专项](../tests/curated-selected-contrast.test.mjs)在原有条目内补测门店选项、律师价格、扫雷数字和已解决、未解决两种徽章。连连看使用实际图形符号和可访问名称，符号不计入文字配色。

## 复查

使用项目已有的 Playwright Python 环境，可通过 `--executable` 指定本地 Firefox。全库模式输出分布和供比对的 JSON，`--first-group`、`--second-group` 和 `--third-group` 分别对三组尺寸、命中和数量断言，失败返回非零。复测基线可用 `--demos` 指向导出的 `8e6fb139`、`7fd97c0d` 或 `0812e128` 的 `demos` 目录。

```bash
python3 scripts/audit-demo-accessibility.py --json /tmp/ui-vault-touch.json
python3 scripts/audit-demo-accessibility.py --first-group
python3 scripts/audit-demo-accessibility.py --second-group
python3 scripts/audit-demo-accessibility.py --third-group
node --test --test-isolation=none --import ./tests/helpers/jsx-register.mjs tests/{demo-links,demo-fields,curated-selected-contrast,curated-demos,curated-button-states,button-family-completion,motion-button-states,motion-demo-shells,component-families,field-lab,magic-bento-lab,endfield-nav-tab,theme-studio-colors}.test.mjs
git diff --check
```

Firefox 在第 59 批修复前后分别复扫 364 个入口。四种组合的触控目标类型、标识和数量不变，本组非页脚目标的宽高也不变。触控缺口从 179 个入口降至 **149 个入口**（组件 10 个、精选 139 个）。其中仅页脚有缺口的入口从 145 个降至 **115 个**（组件 2 个、精选 113 个）。其余六类候选的缺口名单没有变化。

各组链接的尺寸和九点命中检查均已通过。第 58 批复测第一组 38 个链接共 304 次，最小宽度约 62.03px，第二组 33 个链接共 264 次，最小宽度 52.75px。第 59 批测量第三组 35 个链接共 280 次，最小宽度约 50.30px。三组最小高度均为 44px。

13 个相关测试文件共 430 项通过，无失败或跳过。选中态文字浅色测得 1137 项、深色 1132 项，低于 4.5∶1 的均为 0。插画标签与动态主题仍有浅色 1 项、深色 6 项无法静态取色，已运行各自专项。未截图，未做视觉验收。
