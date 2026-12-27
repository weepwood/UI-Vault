# 霞鹜 975 圆体 · 字体加载优化

UI-Vault 主界面采用 [lxgw/975Yuan](https://github.com/lxgw/975Yuan)，源版本固定为提交 `37b753f408b25d3ab3d25cbddb5dd9dacca0289a`。许可证为 SIL OFL 1.1。按网页嵌入优化目的进行子集化与 WOFF2 格式转换，保留原始字体名称和许可证，不提供可安装的修改版字体。

## 策略

- 不向浏览器分发上游 3 个 TTF（原始每份约 14–15 MB）。
- 使用 fontTools + Brotli 把 3 个字重收敛为 **两档**（400 覆盖 `400–599`，700 覆盖 `600–900`），每档拆为 **latin / ui-core / ui-tail / common** 四份 WOFF2，总计 8 个文件；浏览器借助各不重叠的 `unicode-range` 只下载当前文字需要的分组和字重。
- `latin` 覆盖 ASCII、拉丁扩展、通用标点、货币符号与箭头。
- `ui-core` 是首屏与界面高频字：入口 HTML、React 界面文案（`src/typed/components`、`react-workbench.tsx`、`useWorkbench.ts`）以及资产清单的标题和标签元数据；这些字符保证首屏目录、分类索引与设置面板无需等待长尾分片。
- `ui-tail` 是其余公开资产说明与正文的长尾字符，只在打开具体详情或出现生僻字时按需加载。
- `common` 从 GB2312 一级常用汉字提取，用户输入常用汉字时才按需加载；其他极少见字符由系统字体回退。
- `font-display: swap` 让文字优先显示；字体可在设置中切换为系统无衬线 / 衬线，切换后浏览器无需下载霞鹜字体。
- 页面通过同源 `assets/fonts/975-yuan.css` 引用同源 WOFF2，不再依赖外部 raw.githubusercontent.com 地址。

## 本地

先准备 Node >= 22 与 Python 3.12（建议建立 Python 虚拟环境），然后：

```bash
python3 -m pip install -r scripts/requirements-fonts.txt   # Windows 用 python
npm run fonts:build        # 生成 assets/fonts/，不会提交到 Git
npm run dev
npm run check
```

`npm run fonts:build`、`npm run dev`、`npm run build` 和 `npm run check` 均通过 `scripts/run-python.mjs` 自动探测可用的 Python 解释器（Windows 上 `python3` 通常是商店占位符，会回退到 `python`）后调用字体生成器；第二次运行若字符与版本未变化会直接命中本地缓存。上游原版 TTF 缓存在 `.cache/fonts/975yuan/`，不会打包到站点中。

CI 会安装 Python 字体依赖，在 Node 静态构建前生成网页字体。构建检查确保包含字体 CSS、8 个 WOFF2 文件及 OFL 许可证，不允许分发原版 TTF。GitHub Pages 产物仍保留内容指纹入口。

## 预算

- **首屏 WOFF2 ≤ 500 KiB**：只统计清单里 `initial: true` 的 `latin` 与 `ui-core` 两档字重（当前实测约 474 KiB）；`ui-tail` 与 `common` 不计入首屏，但全站 WOFF2 总量仍需 ≤ 3 MiB。
- 预算同时在字体生成阶段（`scripts/build-fonts.py` 超出即失败）、单测夹具（`tests/performance-budget.test.mjs`）与发布产物校验（`scripts/check-dist.mjs` 调用 `scripts/lib/performance-budget.mjs`）执行。新增首屏文案或扩大资产标题/标签词表导致超预算时，应把非首屏字符降级到 `ui-tail`，而不是提高阈值。

## 验证与升级

- Network 按 `woff2` 过滤请求，首次访问只应加载 `latin` 与 `ui-core` 两档字重（即清单中 `initial: true` 的分组），不应触发 `ui-tail` 或 `common`。
- `dist/assets/fonts/manifest.json` 记录各文件字节数、字重、分组、glyph 数量与 `initial` 标记，可用于对比体积。
- 修改上游版本需要同步修改固定提交、检查许可证和生成结果；不要直接使用未经审查的动态 master 链接。
- 本地首次生成需要下载原始 TTF；若构建环境无法访问 GitHub，构建应失败，而不是发布缺失字体的站点。

注意：字形子集是针对 **UI-Vault 工作台** 的，嵌入的其他 React/Vue/页面镜像项目有其独立样式，不会自动改变字体。
