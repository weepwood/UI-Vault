# 当前工作台性能基线

2026-12-26 UTC 建立口径。脚本手动运行，耗时只用于同环境、同构建的重复对照。沿用[历史测量](REUSE-REGISTRY.md)的做法，原始运行证据保存在 Git 外。仓库仅维护测量方法、脚本和确定性测试，避免把设备负载和本机路径写入长期基准。

## 复跑

在仓库根目录运行。默认路径只需要项目的 Node 依赖和本地公开文件。它不启动服务器，不需要 Registry、私有目录或浏览器。

```sh
node scripts/measure-workbench.mjs
node scripts/measure-workbench.mjs --json > /tmp/ui-vault-source.json
```

- 默认 `source` 使用工作区入口、样式依赖和已生成的主包。新检出时先按现有流程生成资源，缺失文件列在 `transfer.missing`。此时只能比较已知小计。
- `--dist` 读取已经构建好的公开目录，保留指纹入口、合并样式和紧凑清单的实际大小。脚本不会执行构建。测量前确保目录来自同一工作树，Node 函数来自当前工作区的兼容 JS。不要混比两种模式。
- `--json` 将完整 JSON 写到标准输出，人读摘要写到标准错误。每次使用独立的仓库外输出文件。若只需要摘要，省略此选项。
- `--browser` 额外使用 Playwright Chromium。在已有 Playwright 的 Node 工程中可指定 `UI_VAULT_BROWSER_HOST` 指向该工程根目录，非默认 Chromium 用 `UI_VAULT_CHROMIUM` 指向可执行文件。缺少浏览器时仍保留 Node 数据。对照前检查每组 `browser.status`，只有 `measured` 表示本次浏览器流程跑完，还需复查取消结果与节点稳定性。
- 历史脚本通过 `node scripts/measure-workbench.mjs --registry` 单独运行。它沿用旧快照、外部浏览器宿主、`UI_VAULT_DATA`、`UI_VAULT_PERF_NAME` 及仓库外证据约束，包含原来的 Registry、循环切换及堆采样。当前产品基线不会进入这一分支。

例如，在已生成同一版本 dist 且具备浏览器的环境中运行两次。

```sh
node scripts/measure-workbench.mjs --dist --browser --json > /tmp/ui-vault-run-1.json
node scripts/measure-workbench.mjs --dist --browser --json > /tmp/ui-vault-run-2.json
```

## 数据和比较口径

`environment` 记录 UTC 日期、Git 短哈希、平台、CPU、Node、浏览器版本和视口配置。未能启动浏览器时版本为空，视口仅为目标设置。每组的 `transfer.fingerprint` 由实际测量文件的路径、长度、gzip 大小和 SHA-256 生成。Node 自带的压缩库版本可能改变 gzip 大小及指纹。跨版本时逐文件比对路径、原始字节数和 SHA-256，同一版本再比较压缩量。优先核对构建、输入文件、查询序列、命中 ID 摘要、各分面选项数和 AI 读取结果，随后比较时长。

| 数据集 | 目录和查询 | 分面及分组 |
| --- | --- | --- |
| real | 使用当前公开清单，初次记录为 543 项。查询含中英文、混合词和无匹配 | 技术分面 React，全部结果按第一项技术分组 |
| synthetic | 复用 [visual-regression.py](../scripts/visual-regression.py) 的 5000 条 stress 样本规则。复制 ui-foundation-kit 元数据并替换 ID、标题和技术，在内存编码成 v2 | 技术分面 Tech 042，全部结果共 100 组，每组 50 项 |

合成项共用同一预览和源码，重复字段使 gzip 压缩率偏高。它适合观察目录规模，不代表 5000 个不同 Demo 的网络成本。原 `benchmark-search.mjs` 的轮换样本和搜索微基准单独保留。两组的查询、命中分布不同，耗时比值不能直接解释为复杂度变化。

构建预算和浏览器计时分开核对。`readBudgetedAssets` 按模块依赖统计工作台入口及静态依赖，gzip 上限 150 KiB。加入按需块后另外检查 600 KiB 原始和 192 KiB gzip 的总上限。启动测量还会统计 `app.js` 等外壳脚本，浏览器会拒绝首次交互前意外请求的按需模块。比较面板打开耗时时应注明是否已通过指针或焦点预取，区别于下述输入至结果可见的时间。

## 六组指标

Node 预热 2 轮，正式采样 10 轮，分位数取升序第 `ceil(n × q)` 项。每组搜索纳入 6 个查询，共 60 个样本。小样本的 P95 可能就是最大值。浏览器按 1440 × 900、zh-CN、减少动态效果运行，使用 Playwright 本地响应夹具，启用离线模式并在每个文档初始化时阻止 Service Worker 注册。沙箱子页不读取受限的 navigator.serviceWorker，保留原始页面异常记录。每轮结束前保持离线路由生效，待所有在途响应和等待期间新来的请求完成后再注销路由、关闭上下文，避免并发文件读取与自动放行竞争。

1. **首次打开**。从 HTML 追踪 CSS 导入及 JS 静态依赖，加上 assets.index、categories 和 projects 三份启动清单。原始响应体逐文件计字节，分别 gzip 后相加。未计响应头、字体二进制、预览内容、后加载的 Worker、preview-health、拼音、选中项的详情分片和全文清单。浏览器新建三个独立上下文，从导航时间原点量到首个目录行具备布局尺寸的首个动画帧。
2. **目录加载**。对三份 JSON 文本计解析总耗时，单独记录资产驻留解码以及三份数据的运行时校验。磁盘读取和夹具准备均在计时外。
3. **全局搜索**。Node 对完整目录调用 `searchCommandAssets`，保存每个查询的数量和有序 ID 摘要。浏览器先用仅能通过拼音命中的词检查拼音索引，单列首个输入至全文结果就绪的耗时和按需清单字节数。离线夹具要求当前详情只请求一桶，完整清单只能在首次输入时请求一次。浏览器预热 1 轮、采样 5 轮，从输入事件捕获到首条结果 ID 匹配且具有布局尺寸的动画帧，空结果需等空状态出现。该口径不包含 Playwright 操作前等待，不测屏幕合成时间。
4. **目录筛选**。复用已排序的基础范围，分别计分面匹配、`catalogFacetOptions` 候选数计算和全量技术分组。记录匹配项、选项与组数。
5. **资产切换**。记录收藏与全局搜索后的 iframe 身份和累计 load 次数。三次本地选择从结果点击量到路由、标题与 `data-preview-url` 对齐，另核对实际子框架 URL。合成目录只测同址切换。最后离开会读取 AI 资料的概览，暂扣源码标签的请求，执行历史返回切换资产，观察原请求的 AbortSignal 并排除读取超时。测量完成后才中止暂扣的夹具响应，等待路由回调退出再关闭上下文，夹具清理不计为应用取消。加载状态不作为可交互证据。
6. **AI 参考**。执行 A05 的 `loadAIContext`，含计划生成、获准文件的本地读取、资格与字节预算检查、文本组装。逐资产报告候选数、实读数、附带数、遗漏原因和总时长。不向系统剪贴板写入资料，不记录文件正文。此口径不包含真实网络或剪贴板耗时。

[现有体积预算](../tests/performance-budget.test.mjs)、[发布体积检查](../scripts/lib/performance-budget.mjs)和浏览器专项阈值保持独立。基线不新增耗时门禁。
