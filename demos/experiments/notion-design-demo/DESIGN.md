# Notion 风格 · 营销与文档工作区参考

## 可观察的设计
本仓原有研究文档 subprojects/notion-design-demo/Notion-DESIGN.md（alpha）是设计参考，不是 Notion 官方规范。实际演示以白色/暖灰 #F6F5F4、黑色正文、#615D59 辅助文字与 #0075DE CTA 建立克制层级。图文卡片少量使用桃色、淡紫、淡黄；装饰不替代内容。营销区强调大标题与留白，组件区以 12px 圆角、细边框和轻阴影组织。移动 700px 以下营销卡片单列、文档侧栏收窄至 62px，导航改为移动菜单。

## 四页分工
index.html 展示营销与文档样板，components.html 展示控件，patterns.html 展示交互模式，tokens.html 展示设计值。共享 styles.css、library.css、script.js、library.js 和本地 icons.js；不是单文件。示例待办与笔记有本地交互，不是完整编辑器或云同步。
优先借鉴文档工具的暖中性色、弱边框、明确正文宽度、少量蓝色操作与文字层级；实际字体使用目标系统可用字体，不声称 Notion Inter 或 Lyon 已授权。弱化文字必须验证对比度。保留 Lucide ISC 许可；Notion 商标与视觉参考不意味着官方合作或认证。
