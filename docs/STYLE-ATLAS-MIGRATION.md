# Style Atlas → UI Vault：拆分迁移清单

源仓库：[weepwood/style-atlas](https://github.com/weepwood/style-atlas)，原网站 [Style Atlas](https://weepwood.github.io/style-atlas/)。

## 已迁入的三组资产

| 类型 | 数量 | 资源 ID | 预览 | 设计资料 |
| --- | ---: | --- | --- | --- |
| 独立视觉主题 | 30 | `atlas-<theme-id>` | `demos/experiments/atlas-*/index.html` | `content/tokens/style-atlas/<id>.json` |
| 客户端设计参考 | 14 | `atlas-client-<id>` | `demos/experiments/atlas-client-*/index.html` | `content/tokens/style-atlas/client-<id>.json` |
| Frame Lab 样例 | 12 | `atlas-frame-<id>` | `demos/experiments/atlas-frame-*/index.html` | `content/tokens/style-atlas/frame-<id>.json` |

总计 **56 个独立条目**，通过 `?asset=atlas-glass` 等链接接入 UI Vault 三栏工作台；不影响已有 ID 和收藏数据。

每个条目的元数据独立保存在 `catalog/assets/<id>.json`，修改时执行 `npm run catalog:sync`；聚合清单 `content/assets.json` 为自动生成产物。三组资产分别保留原色值、名称、用途与来源；主题样机依照源项目 JSX 和 CSS 做静态化转换，客户端案例保留各自品牌结构，其中 Ant Design 和 Material 页面使用本地打包的组件库，其余 12 套客户端使用原创模拟布局；Frame Lab 案例提供轻量可操作的独立 Dashboard 示例。

## 维护、授权与已知边界

- 56 个条目均为多文件示例，标记 `copyable:false`。迁移时请同时检查 HTML 引用的样式、脚本、字体及各自许可。12 套 Frame Lab 依赖 `assets/style-atlas/reference-shell.css` 和 `reference-shell.js`。复制参数只取得设计数据。
- 预览内通过工作台的页面信息查阅来源。直接打开时，30 套主题、12 套模拟客户端和 12 套 Frame Lab 也可用页头的“页面信息”展开资料，按 Esc 收起。浏览器拒绝写入剪贴板时，可手动复制已选中的内容。
- Frame Lab 的“项目”只列出未完成的项目。“设置”可调整强调色和圆角，复制当前参数或恢复原值。改动仅保留到本次预览关闭，来源与“页面信息”中的原始参数始终不变。
- 独立条目均可以直接在 `/UI-Vault/demos/experiments/<id>/index.html` 打开；路径均为相对路径。
- 原有 `catalog/assets/style-atlas.json` 外部入口和 `frame-design-lab.json` 本地实验均保留，便于对照原完整体验。
- 源仓库未包含明确的通用 LICENSE；迁移仅在原作者自身资源库内使用，**不得据此推断所有资源均为 MIT 授权**。
- Ant Design 组件库使用 MIT 许可，Material 图鉴中的 `@material/web` 使用 Apache-2.0。其余客户端案例为学习示例，不是第三方产品的原始源码、官方截图或精确复刻。订单、音乐、内容等样例数据为本地虚构数据；官方规范链接仅作为资料来源。
- 原网页的复杂全站主题切换、动态比较功能仍保留在原项目中；独立页面针对单个风格做局部预览，不宣称完全等价。
- 建议通过 `npm run check` 验证目录、构建和静态测试，并以实际浏览器进行后续逐页视觉确认。

## 操作与浏览器回归

- 12 个模拟客户端可以搜索当前区域的示例内容，回车选中首项，Esc 清空搜索并回到开关。切换分区时重置筛选。查看订单不创建订单，创建频道、分支等操作不改变成员或待审数量。媒体界面只模拟播放状态。
- 新拟物样板支持专注倒计时。Material You 样板可新增和撤销示例任务。OLED 样板支持静音播放、暂停和进度调整。其余主题以静态构图为主。
- 运行以下命令前，请安装与主站视觉回归相同的 Playwright 浏览器。检查采用内存剪贴板，不修改系统剪贴板。宽度默认取 320 和 1024 像素，并对 30 张风格样板另测 1024 × 460 的内部裁切。

```sh
npm run check
python3 scripts/verify-style-atlas.py --output visual-output/style-atlas
```

脚本逐页比对沙箱首发与再次请求的资料。另选三类各一个真实工作台入口，两次打开“页面信息”，核对摘要、来源和参数。可加 `--prefix atlas-frame-` 或 `--browser webkit` 缩小范围。
