# Atlas · 半调印刷

## 设计依据
印刷网点、套印错位、限制色与杂志式排版。

## 登记 Token（建议值，不等于实际 CSS）
- 调色板：#F2EFE4 / #162D5A / #90C2E7 / #EB765C / #213C6D。
- paper：#F2EFE4。
- ink：#162D5A。
- dot：radial-gradient(#162D5A 1px, transparent 1px)。
- grid：5px。
- radius：2px。

## 当前预览与具体取舍
- 实际 .preview-halftone：background:#f2efe4；color:#162d5a。
- 实际 .nsp-halftone：padding:17px；isolation:isolate；background:radial-gradient(#142e5b22 0.65px,transparent 1px),#f2efe4；background-size:6px 6px。
半调点阵仅放在图像或标题装饰区。实际底纹 6px 网格与登记 5px 不同，缩小时检查点阵摩尔纹；保留可读的实色文字区，不做闪烁的色版错位。

## 适用与限制
适用：文化与音乐海报；作品集和艺术活动；视觉实验专题。
风险：文字阅读区不覆盖密集纹理；避免彩色分离造成眩晕。
当前为静态或局部交互的教学风格样板，不是完整产品。原仓未声明许可证，仅用于参考；不自动附带源码或素材。

数据依据：content/tokens/style-atlas/halftone.json；实际页面：demos/experiments/atlas-halftone/index.html。
