# Atlas · OLED 深夜

## 设计依据
纯黑画布、精确亮度层级与高对比悬浮面板。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#050505 / #161616 / #D8D8D8 / #88F4C2 / #424242。
- background：#050505。
- surface：#161616。
- line：#383838。
- radius：14px。
- accent：#88F4C2。

## 当前预览与具体取舍
- 实际 .preview-oled：background:#050505；color:#e9e9e9。
- 实际 .nsp-oled：padding:16px；background:#050505；font-family:system-ui,sans-serif。
黑色底、环形封面和时间轨道突出媒体或状态焦点；亮色只用于当前进度与主要操作。用灰阶区分多个黑色表面，保留播放控制文字语义；避免以纯黑视觉推断实际省电幅度。

## 交互与状态
播放、暂停和拖动进度只演示 100 秒时间轴。没有音频请求或音频输出。键盘可用方向键微调进度，Home 与 End 可跳到两端。

## 适用与限制
适用：影音播放器；开发者阅读工具；低光环境客户端。
风险：纯黑和纯白对比容易刺眼；主动控制发光色面积。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/oled.json；实际页面：demos/experiments/atlas-oled/index.html。
