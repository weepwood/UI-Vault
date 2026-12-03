# Atlas · 像素复古

## 设计依据
像素字体、阶梯边缘和有限色板，把界面变成可操作的复古游戏世界。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#1B1F3A / #F8E16C / #7CE38B / #EF5DA8 / #F7F3E8。
- background：#1B1F3A。
- pixel：4px。
- yellow：#F8E16C。
- green：#7CE38B。
- border：4px solid #101329。

## 当前预览与具体取舍
- 实际 .preview-pixel：padding:14px； background:#1b1f3a； color:#f7f3e8。
- 实际 .pixel-ui：border:4px solid #101329； background:#262b4d； box-shadow:7px 7px 0 #101329； font-family:monospace。
像素世界、云朵和角色是静态视觉装饰，4px 整数边框与硬阴影可迁移到小型游戏面板；正文使用常规可读字体，缩放时避免模糊；保留真实按钮键盘语义。

## 适用与限制
适用：独立游戏与游戏社区；开发者作品集；签到、积分和成就系统；复古主题活动页。
风险：像素字体不适合长文阅读；视觉尺寸需要按整数倍缩放；过度游戏化会削弱专业可信度。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/pixel.json；实际页面：demos/experiments/atlas-pixel/index.html。
