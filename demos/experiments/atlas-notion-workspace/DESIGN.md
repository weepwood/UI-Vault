# Atlas · 文档工作台

## 设计依据
克制灰阶、低干扰编辑、文档优先与侧边树结构。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F7F7F5 / #FFFFFF / #292929 / #9B9B96 / #E6E6E2。
- surface：#FFFFFF。
- sidebar：#F7F7F5。
- radius：7px。
- font：system-ui。
- spacing：16px。

## 当前预览与具体取舍
- 实际 .preview-notion-workspace：background:#f7f7f5；color:#292929。
- 实际 .nsp-notion-workspace：white-space:nowrap；font-size:9px；font-weight:800；margin-bottom:14px。
文档侧栏、面包屑、正文、细分隔线和提示块是主结构。优先连续阅读和稳定导航，避免把每个段落都包进卡片；真实编辑器需实现文档状态、焦点及可撤销编辑，本样板并未提供。

## 适用与限制
适用：知识库与 Obsidian 类工具；文档、笔记和待办；协作型内容产品。
风险：低对比操作入口不易发现；复杂层级必须支持快速定位。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/notion-workspace.json；实际页面：demos/experiments/atlas-notion-workspace/index.html。
