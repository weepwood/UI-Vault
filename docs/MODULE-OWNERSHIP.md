# 历史模块归属核对

2026-12-27 UTC，A06 第二批基于 `1c19ecf` 复核第一批（`5347ed6`）的静态证据。只调整公开静态站点的复制范围，保留仓库源码、生成映射、兼容文件、历史 CLI 和测试。公开源码白名单、单文件复制及 ZIP 交付资格不变。

**下次发布后，下表 12 个 `assets/core/*.js` 的公开 URL 将返回 404**，包括带 `?v=` 的旧链接。仓库内未找到需要保留这些公开地址的消费者或兼容承诺。仓库外直接引用、历史书签和旧缓存无法从仓库内排除，发布前需审查这项风险。

## 复查方式

从仓库根目录运行。默认摘要按入口可达性筛选核心模块，指定兼容路径或规范源码可查详细证据，JSON 包含所有记录。

```sh
node scripts/check-module-ownership.mjs
node scripts/check-module-ownership.mjs assets/core/design-material.js src/typed/core/knowledge-template.ts src/components/RegistryAssetPreview.jsx
node scripts/check-module-ownership.mjs --json
node --test --import ./tests/helpers/jsx-register.mjs tests/module-graph.test.mjs tests/module-ownership.test.mjs
```

- [入口解析](../scripts/lib/site-entries.mjs)读取 [打包声明](../scripts/build-react.mjs)，用输出路径关联实际加载它的 HTML、JS 或 Worker。检查器不执行构建脚本，不要求已有 `dist/`。测试另用 esbuild 的 `write:false`、`metafile:true` 和外部包模式逐入口比较全部本地输入。
- [运行时图](../scripts/lib/module-graph.mjs)追踪相对 import、重导出和字面量动态 import。归属检查另识别 Worker、页面基址、本地脚本、样式表和 CSS @import。循环检查仍只走静态运行时边。类型导入、声明文件、第三方包和注释不计入运行时可达性。
- [归属报告](../scripts/lib/module-ownership.mjs)先分别追踪真实路径，再用 [typedOutputPlan](../scripts/lib/typed-outputs.mjs) 汇总。链尾保留实际使用的 TS 或 JS 路径。`main`、`showcase` 记录从页面出发的链，`bundles` 记录各打包入口的本地依赖。主包启动 Worker 的边仅用于页面可达性。
- `references` 给出直接引用的位置、种类与目标。`scripts`、`tests` 记录从各 JS/TS 脚本、库或测试文件出发的一条最短链，含传递引用。文件数包含规范脚本和兼容脚本，不能用来推断命令执行次数。普通路径字符串另列在 `pathHints`。无法解析的动态表达式列入 `unresolved`，无可靠归属的文件标为待确认。
- `sourceFiles` 只记公开目录中逐项登记且通过 [源码白名单](../src/typed/core/source-files.ts) 的路径和资产 ID。`publish`、历史组件的 `registryFiles` 和公开复制依据 `copiedBy` 分列。单文件 `code` 回退、独立 ZIP 和可再分发许可沿用各自的判定。源码登记不会创建运行时边。
- [显式清单](../scripts/lib/public-assets.mjs)由构建、产物检查和归属报告共用。JSON 中 `rules.excludedCore` 给出完整路径，`excludedFromAssets: true` 表示跳过递归复制。若排除项重新进入页面链、打包输入、公开登记或保留文件的直接依赖，归属检查报告冲突。构建遇到显式登记冲突也会失败。
- 此图限于仓库内的静态证据。它不执行 Demo，不跟踪任意运行时字符串拼接、第三方包内部、库外历史链接或旧缓存。脚本和测试通向独立子项目及文档示例的边不继续展开。每次调整范围前需重新运行并复查人工证据。

## 入口与公开路径

| 打包入口 | 输出 | 本地输入数 |
| --- | --- | ---: |
| `src/typed/react-workbench.tsx` | `assets/react-workbench.js` | 73 |
| `src/typed/source-highlight-worker.ts` | `assets/source-highlight-worker.js` | 2 |
| `demos/components/interaction-examples/demo.jsx` | `assets/showcase/interaction-examples.js` | 14 |
| `demos/components/workbench-system/demo.jsx` | `assets/showcase/workbench-system.js` | 34 |
| `demos/experiments/atlas-client-ant/src/main.jsx` | `assets/style-atlas/ant-design-demo.js` | 2 |
| `demos/experiments/atlas-client-material/src/main.js` | `assets/style-atlas/material3-demo.js` | 2 |

主站从 `index.html` 加载 `assets/app.js`（规范源码 `src/typed/app.ts`），再导入主包。高亮 Worker 由 `SourceCode.tsx` 请求。与第一批相比，`aab2c5f` 提取的 `catalog-runtime-validation` 增加了一个共享输入。52 个核心运行模块中，40 个从主站可达，23 个从展厅或图鉴可达，后者均与主站重叠。公开目录覆盖 500 个去重的本地预览、版本及 publish 页面，42 项资产显式登记的 87 条源码路径全部可查。共享的 `assets/style-atlas/reference-shell.js` 和同名 CSS 各有 56 个页面引用。

**交互示例是实际消费者。** [页面](../demos/components/interaction-examples/index.html) 加载 `assets/showcase/interaction-examples.js`。[入口第 3 行](../demos/components/interaction-examples/demo.jsx#L3)导入 `src/components/RegistryAssetPreview.jsx`，[第 35 行](../demos/components/interaction-examples/demo.jsx#L35)渲染它。测试还核对该组件在内存打包输出中的字节贡献大于零。它同时是 [interaction-examples 的公开源码](../catalog/assets/interaction-examples.json)，即使主站不挂载历史 Registry 面板也必须保留。另一个需要区分的例子是主站仍使用 `project-operations.ts` 的预览快照函数。

## 12 个历史兼容模块

下表每项均位于 `assets/core/`，对应同名 `src/typed/core/*.ts`。逐项核对的共同结果如下。

- 主站、Worker、两个组件展厅、两个图鉴和其他登记预览均未发现入口链。各项的 `sourceFiles`、`publish` 和历史组件 `registryFiles` 登记均为空。
- [生成映射](../scripts/lib/typed-outputs.mjs)对这 12 个 TS 各自只登记一个运行时 JS，没有同名声明输出。规范 TS 和同名 `.d.ts` 均未进入前后两份 `dist/`，无需另加排除项。唯一与核心 JS 同目录的内部声明 `workbench-state.d.ts` 继续单独跳过。
- 基线中各 JS 都由 `assets/` 递归复制。第二批在 [copyTree](../scripts/build.mjs) 中按仓库相对路径精确匹配普通文件，跳过复制和指纹输入。保留隐藏文件、符号链接、私有前缀和扩展名检查。下表字节取自基线产物，已包含依赖的版本参数。
- 工程脚本与测试列括号内为可达文件总数，省略 `scripts/`、`tests/` 和测试文件的 `.test.mjs` 后缀。历史组件列指向 `src/typed/components/` 下的直接引用者。

| 兼容文件 | 历史组件或核心引用者 | 工程脚本举例 | 测试举例 | 公开静态处理 | 减少字节 |
| --- | --- | --- | --- | --- | ---: |
| design-plan.js | DesignPlan、design-plan-style | verify-knowledge-handoff.mjs（2） | design-plan、knowledge-handoff（2） | 排除 | 11,401 |
| knowledge-composition.js | DesignPlan、KnowledgeRecord、design-plan | verify-knowledge-handoff.mjs（2） | knowledge-handoff、product-registry 动态导入（3） | 排除 | 6,245 |
| design-plan-style.js | DesignPlan、DesignPlanPreview、DesignRegistryDelivery | verify-registry-frameworks.mjs 动态导入（1） | design-plan（1） | 排除 | 6,132 |
| registry-browser.js | RegistryBrowser、DesignRegistryDelivery、design-registry-delivery | install-registry.mjs、typed/registry-install.mts（12） | registry-browser、layout-motion-assets（10） | 排除 | 5,850 |
| knowledge-template.js | KnowledgeRecord | 未发现（0） | knowledge-handoff（1） | 排除 | 2,579 |
| knowledge-record.js | KnowledgeRecord、knowledge-composition | verify-knowledge-handoff.mjs（2） | knowledge-index、knowledge-handoff（4） | 排除 | 2,190 |
| knowledge-search.js | KnowledgeRecord | search-knowledge.mjs（1） | knowledge-search 经 search-knowledge.mjs（1） | 排除 | 2,074 |
| design-registry-delivery.js | DesignRegistryDelivery | verify-knowledge-handoff.mjs（2） | knowledge-handoff（1） | 排除 | 2,060 |
| reuse-manifest.js | 未发现组件或核心直接引用 | lib/knowledge-index.mjs（1） | single-zip、reuse-registry（5） | 排除 | 1,993 |
| project-health.js | ProjectHealthPanel、ProjectOperationsPanel | project-health.mjs、lib/project-health.mjs（2） | project-health、project-health-ui（3） | 排除 | 1,620 |
| design-material.js | DesignMaterialDelivery、DesignPlan、design-plan | verify-knowledge-handoff.mjs 经 design-plan.js（2） | design-plan、knowledge-handoff（2） | 排除 | 958 |
| registry-profiles.js | RegistryBrowser、DesignRegistryDelivery、design-registry-delivery | lib/registry-profiles.mjs、verify-registry-frameworks.mjs 动态导入（3） | knowledge-index、knowledge-handoff 均为传递引用（2） | 排除 | 655 |

## 动态加载和链接核对

对照归属图、仓库内文本及基线产物逐项检查。12 项均未发现下列途径的公开消费者。审查范围包括拼接用的目录、文件名片段和加载调用点。

- **动态导入和字符串**。归属报告的 `issues`、`unresolved` 均为空。命中候选文件的三处动态导入分别在 [verify-registry-frameworks.mjs 第 22 行](../scripts/verify-registry-frameworks.mjs#L22)和[第 34 行](../scripts/verify-registry-frameworks.mjs#L34)、[product-registry.test.mjs 第 174 行](../tests/product-registry.test.mjs#L174)，均相对仓库脚本或测试路径解析。生成器重写、CI 路径匹配和测试拼接也只使用仓库路径。其余保留的公开文件没有导入这 12 项。主站取数使用三份目录、预览快照和登记源码白名单。
- **Worker 和脚本**。[SourceCode.tsx](../src/typed/components/SourceCode.tsx#L25) 启动 `assets/source-highlight-worker.js`。[高亮 Worker](../src/typed/source-highlight-worker.ts) 动态导入的 Prism 已打包，关闭默认消息处理并调用 `tokenize`。没有其他指向候选的 Worker、服务工作线程、`importScripts` 或脚本注入路径。液态球导出时写入内联预设。
- **iframe**。[PreviewFrame](../src/typed/components/PreviewFrame.tsx) 使用本地预览或外部 `siteUrl`。液态球别名和[旧对话框](../demos/components/liquid-orb-thinking-dialog/dialog.js#L6)指向液态球 HTML。网页风格预览直接使用目录登记的 HTML，[历史导入清单](../demos/experiments/website-designs/imported-styles.json)仅供归档核对。组件展厅的设备示例使用 `srcdoc`。这些路径不加载历史核心 JS。
- **公开链接**。[README](../README.md)、文档、历史记录、工作流、Demo、子项目和公开目录中未发现这 12 个模块的站点直链或特定旧 URL 承诺。[架构说明](ARCHITECTURE.md)中的源码链接、研究记录及历史 CI 的路径过滤仍由仓库文件满足。原来的入口兼容路径、资产 ID、预览地址、URL 参数和存储键不变。

## 构建清单对比

本次在隔离目录用相同的 `npm run react:build` 产物和字体输入，分别运行基线及改动后的 `node scripts/build.mjs`、`node scripts/check-dist.mjs`。两次静态构建和产物检查均通过。沙箱阻止 `npm run build` 下载锁定的 975 Yuan，本地没有原字体缓存。隔离目录使用标明来源的本地 Noto Sans CJK SC 字体测试夹具，未写入仓库。下表为该环境下的原始文件长度之和，完整字体构建及浏览器交互未验收。

| 范围 | 基线 | 第二批 | 净减少 |
| --- | ---: | ---: | ---: |
| `dist/` 普通文件 | 1,204 | 1,192 | 12 |
| `dist/assets/core/` 运行时 JS | 52 | 40 | 12 |
| `dist/` 字节 | 20,201,937 | 20,158,180 | 43,757 |

- 原始清单移除 14 条路径、新增 2 条，包括 `assets/app.<指纹>.js`、`assets/styles.<指纹>.css` 两个入口换名。隔离构建指纹由 `209c194686cfbadb` 变为 `52481043e5cf5729`。同名内容变化仅有 `index.html` 和 15 个核心 JS。仅归一化这两个入口名、HTML 引用及 JS 的 `?v=` 参数后，剩余 1,192 个文件的长度和 SHA-256 全部一致。
- 6 个打包输出、87 条登记源码和 7 个 ZIP 原始字节均相同。检查了主站和 500 个登记页面的本地脚本与样式依赖，用 `readSourceText` 以本地文件响应逐项读回 87 条源码。543 项资产、369 个可复制单文件和 AI 参考计划不变。首屏请求文件未减少。
- [产物检查](../scripts/check-dist.mjs)逐项拒绝清单内文件，并继续禁止 `registry/`、`content/knowledge-index.json`、`content/project-health.json`、`downloads/ui-foundation-kit-project.zip` 和 `demos/private-registry/`。在隔离产物中逐项放回 12 个 JS 和上述 5 个空占位文件或目录，均触发拒绝。恢复后再次通过。
- 13 条待确认路径维持原状态，包括 `assets/ui/property-inspector.css`、旧对话框的两个 publish 文件及十个兼容组件。未按文件名前缀、目录或可达性批量排除。

## 回退与复查

1. 从 [EXCLUDED_CORE_MODULES](../scripts/lib/public-assets.mjs) 移除要恢复的路径。全量回退可清空数组。局部恢复需连同依赖一起移除，用 `node scripts/check-module-ownership.mjs` 查冲突。例如恢复 `design-plan.js` 还需恢复 `design-material.js`、`knowledge-composition.js` 及后者依赖的 `knowledge-record.js`。
2. 在有固定字体缓存或能获取上游字体的环境运行 `npm run build`、`node scripts/check-dist.mjs`，核对恢复的文件及其依赖。隔离演练中清空数组再构建，`diff -qr` 与基线完全一致。
3. 持久调整范围时同步更新[固定清单测试](../tests/module-ownership.test.mjs)与本表，运行上方专项测试。回退不需要修改历史模块、源码登记或交付资格。
