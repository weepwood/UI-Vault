# Atlas · 新粗野主义

## 设计依据
粗边框、硬阴影与大胆排版，直接制造强烈而叛逆的品牌记忆。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#FFDD00 / #101010 / #FFFDF3 / #FF4C34 / #4978FF。
- border：4px solid #101010。
- hardShadow：10px 10px 0 #101010。
- radius：0px。
- accent：#FFDD00。
- headingWeight：900。

## 当前预览与具体取舍
- 实际 .preview-brutal：padding: 14px； background: #ffdd00； color: #101010。
- 实际 .brutal-ui：border: 4px solid #101010； background: #fffdf3； box-shadow: 10px 10px 0 #101010。
实际边框 4px、硬阴影偏移 10px，形成强烈的实体边界；强调色应集中于主动作而非所有输入。为密集业务缩小装饰尺度，验证焦点与边框能区分、阴影不会遮住相邻元素。

## 适用与限制
适用：创意机构与设计作品集；音乐、潮流和青年文化；活动页与短期营销页面；强调个性的个人主页。
风险：强烈视觉会迅速造成疲劳；边框、阴影和颜色必须建立统一规则；对金融、医疗等严肃场景可能不合适。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/brutal.json；实际页面：demos/experiments/atlas-brutal/index.html。
