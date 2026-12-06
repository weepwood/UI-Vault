# 色彩科学与视觉感知

## 机制与推导
OKLCH 是 Oklab 的极坐标：a=C cos(h)，b=C sin(h)。L 不是 WCAG 相对亮度，C 也不等于 HSL saturation。色相在 C=0 时没有视觉意义；色域外的颜色要映射后再显示。研究用固定 L/h 二分降低 C 是简单的 sRGB 内色域策略，不声称实现 CSS Color 4 的完整色域映射。
sRGB 编码值 c≤0.04045 时 c/12.92，否则 ((c+0.055)/1.055)^2.4。线性 RGB 亮度 Y=0.2126R+0.7152G+0.0722B；实色对比 (Ymax+0.05)/(Ymin+0.05)。普通文本 AA 4.5:1，大文本及必要非文本边界通常 3:1；具体例外按 WCAG。透明、渐变需在真实合成背景多点检查，不能拿 OKLCH L 差当对比度。
色彩心理是情境、文化、任务与个体的交互，不以红=兴奋、蓝=信任作跨人群因果断言。视觉重心可由面积、亮度反差、位置、纹理和语义共同影响；不将面积加权质心误作人眼注视概率。

## 实验设计
同一语义界面保持布局与内容不变，仅改变 L/C/h；比较量化后的色域、对比度与局部同时对比。色板由原创示例构造，不宣称来自画作采样。静态配色记录可重现参数；暗色独立检查。用现有 Foundation tokens/theme、gradient-editor 与 atmospheric-color/ restrained-reading 配方，禁止批量覆盖全站。

## 来源
- [W3C CSS Color 4](https://www.w3.org/TR/css-color/)：色域、Oklab/OKLCH 与转换。
- [WCAG 2.2](https://www.w3.org/TR/2023/REC-WCAG22-20231005/)：1.4.3、1.4.11、1.4.1。
- [Elliot & Maier 2014, Color Psychology](https://doi.org/10.1146/annurev-psych-010213-115035)：综述及方法学限制；非产品因果验证。
- [The Met, Monet, Bridge over a Pond of Water Lilies](https://www.metmuseum.org/art/collection/search/437127)：同一桥、水面和倒影的观察线索。
