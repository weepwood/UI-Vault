# 第二轮研究验收（2026-11-29）

基线：b81cf2c688bc38911d826f6ee9155ea41c260c25。79项研究均为 planned；四项具体馆藏题录核对，不代表取得图像或许可。六篇方法与五种生成算法、实色对比、Fresnel/GGX 截面、原有弹簧采样实验完成；真实流体、完整 PBR/Shader、79项独立资产和人群感知试验均未完成。

## 实测
- 项目级 npm run check:fast 通过：450/450 单测、类型生成一致性、资产校验、设计审计及 ESLint 全部通过。
- 定向 Node 测试 11/11 通过（研究4、配方1、弹簧3、布局及依赖3）。包含实际 Registry 安装、文件完整性和两种 JSX 编译；不是完整跨框架运行验收。
- Chromium 159.0.8154.6，1280px浅色、390px深色、320px浅色，实际无横向溢出，Foundation 24px 间距 Token 读取成功。
- 五种 Canvas 绘制重复生成摘要一致且互异；键盘改变颜色、折射率、弹簧反向时刻；原有网格配方实际 CSS gap 12→28px。
- 实验页面三种配置 axe 自动检查零违规；页面错误、外部请求均为零。未人工完成全部 WCAG 标准，也未对既有配方页面做完整 axe 验收。
- 三张真实截图已查看，布局单列/双列、曲线、滑块与输出可见；Gray–Scott 300步仅为早期斑图，Canvas 低分辨率用于数值教学，非最终艺术表现。
- 证据保留在 Git 外研究目录；报告记录基线与实际五份服务文件 SHA-256。正式构建、Firefox/WebKit、Windows 和生产发布不在本轮范围。

## 源码摘要（浏览器实际服务）
- `docs/art-style-research/lab/index.html` — `9d8324743cf7da31dbbde23044acaf22f13d18b96c27c847936d07b8b30a4a7c`
- `docs/art-style-research/lab/math.mjs` — `ab334c9df62c4bac6f1fcecc209072ad4190e486b01d81e7d34115c38b9c7476`
- `src/components/spring-motion.js` — `5ad0207eed41331618459a44ecdb1f6b66d4aeeb75592621a0729b3361d2c1e3`
- `demos/experiments/design-recipe-lab/index.html` — `cddf3911c4dfcd9cc9a8804b9f525e7408c6bd7d7c6a318d272d5128bbe0ec0c`
- `subprojects/ui-foundation-kit/dist/theme.css` — `039144c652d0159abe2202b1e466961c3a40ef20c0f4d4cfd60f124c6b8cf8bf`
