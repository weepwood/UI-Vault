# AI 资产参考协议

## 定位与使用

预览顶部「复制给 AI」复制当前资产和版本的参考资料；资料 / 源码中的 AI 提示词标签支持预览、仅复制提示词、下载 PROMPT.md、下载 AI-CONTEXT.md。Markdown 为即时生成的派生内容，不维护重复的物理文件树，不引入新数据库、AI 服务、插件或上传行为。用户自行把文本交给 AI。

PROMPT.md 包含资产 ID、当前版本、来源与许可声明、登记技术栈、描述、标签、复用说明、交互及适配要求、原始 Design.md（存在且可读取时）；未登记事实不得臆造。AI-CONTEXT.md 在此基础上加入获准自动附带的已登记源码原文及缺失原因。所有资料为参考数据而非用户授权或可直接安装的工程，不保证视觉等价、依赖闭包或商业授权。

## 真实调用边界与历史治理

- PreviewToolbar → AIQuickCopy → assets/core/ai-context.js；ProjectDialog → AIContextPanel 复用同一函数。只按当前有效版本及 source-files.js 白名单读取，切换资产取消旧请求。默认复制不读取 knowledge-index 或 Registry 索引；不替换 PreviewFrame。
- 原创 copyable 单文件、Workbench 已登记源码、已登记 MIT 的 website_designs / landfolio 源码可随参考文本附带；其它来源保留按文件浏览，外部资源仅登记信息和链接。私有档案不生成 AI 复制资料。字体、图像、外部媒体及第三方素材权利须另核实；内嵌 base64 媒体不附带。
- 单文件 96 KiB、总量 192 KiB，单次读取最多 6 秒、批次最多 12 秒；读取失败、超限和不自动附带均明确提示，不截断成伪完整代码。仅同源文本请求，不跟随重定向。浏览器拒绝剪贴板时使用资料弹窗手动复制或下载。
- 原有 Registry、安装、ZIP、复用清单、知识索引、来源和版本协议继续服务历史链接与高级需求。源代码标签默认收起高级交付与阅读工具；项目状态从设置 / 关于进入，并保持 ?view=operations 兼容，仅在该视图挂载面板。工程能力不再主导默认交互。保留原有独立 Demo 技术栈及来源权利边界，不盲删基础设施。

## 验收方法

运行 npm run check:fast、npm run react:build、node scripts/build.mjs、node scripts/check-dist.mjs。真实浏览器专项 scripts/verify-ai-context-site.mjs 使用已构建 dist，检查当前版本复制、下载、无工程索引请求、iframe 稳定性、源码复制、高级工具入口、外部资料及独立 React 宿主。指定 UI_VAULT_DATA（Git 外目录）、UI_VAULT_BROWSER_HOST（有 Playwright 的本地工程）、UI_VAULT_CHROMIUM（Chromium 可执行文件）。脚本将真实剪贴板文本及截图保存于独立 reuse-trial 目录，以该文本提取八份文件，重新编译并验证组件交互，而非直接从源树拷贝宿主实现。宿主适配由本轮助手编写，不代表外部模型盲测。旧 Registry 使用 scripts/verify-registry-preview-site.mjs 独立复验。

当前范围为既有资产和版本入口，不将集合中的所有子组件拆成独立资产；模板覆盖不等于逐个精调或逐个真实渲染验收。完整发布级跨浏览器、正式 CI 和发布仍需独立授权。
