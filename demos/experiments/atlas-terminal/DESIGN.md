# Atlas · 开发者终端

## 设计依据
通过等宽字体、命令提示符和日志结构，建立直接、可信的开发者语境。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#10130F / #B7FF76 / #FFFFFF / #36462E / #66805A。
- background：#0B0E0A。
- text：#B7FF76。
- dim：#66805A。
- font：Consolas, monospace。
- border：#36462E。

## 当前预览与具体取舍
- 实际 .preview-terminal：background: #10130f； color: #b7ff76。
- 实际 .terminal-ui：border: 1px solid #36462e； background: #0b0e0a； box-shadow: 0 0 35px rgba(140,255,80,.08) inset； font-family: "SFMono-Regular",Consolas,monospace。
终端栏、提示符、输出和光标为样板组成，实际不是 shell。等宽字体仅用于命令与数据，普通说明可用比例字体；接入真实运行状态、错误与取消，避免把模拟输出当执行结果。

## 适用与限制
适用：开发者工具与 API 产品；技术文档和命令演示；安全、运维和基础设施产品；工程师个人主页。
风险：大量等宽文字会降低普通用户阅读效率；黑绿配色容易陷入陈词滥调；必须保留清晰的导航与图形反馈。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/terminal.json；实际页面：demos/experiments/atlas-terminal/index.html。
