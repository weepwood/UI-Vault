# 材质与计算机图形学

## 机制与推导
BRDF f_r(ω_i,ω_o)=dL_o/dE_i；Lambert 漫反射为 ρ/π。微表面镜面近似 D·G·F/(4(N·L)(N·V))；D 是法线分布，G 是遮蔽，F 是 Fresnel。Schlick F=F0+(1-F0)(1-cosθ)^5，非吸收介质正入射 F0=((n1-n2)/(n1+n2))²；空气到 n=1.5 的玻璃约 4%。Snell n1 sinθ1=n2 sinθ2，超过临界角发生全反射。
金属：导体反射具波长依赖，常见 metallic 工作流将 baseColor 解释为镜面颜色；陶瓷：非金属基底 + 可能的釉层高光；玻璃：反射、透射、折射、吸收，不能把 alpha 或 blur 当成折射。粗糙度影响微法线分布，非简单亮度。PBR 还需要线性光照、环境照明、色调映射、几何及能量检查。
## 实验设计
固定视角、光源和背景，改变 F0、粗糙度、材质参数。独立实验只计算 Fresnel 与 GGX D 截面，并给出标量曲线，不是完整 BRDF、Shader 或 PBR 渲染器。网页交互层复用已有 frosted-overlay、material-contract 和梯度/阴影编辑器，原生 Apple 材质不声称被 CSS 复刻。
## 来源
- [glTF 2.0 HTML 规范](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)：metallic-roughness、BRDF。
- [PBRT 4e 微表面粗糙度](https://www.pbr-book.org/4ed/Reflection_Models/Roughness_Using_Microfacet_Theory)
- [PBRT 4e 粗糙介质 BSDF](https://www.pbr-book.org/4ed/Reflection_Models/Rough_Dielectric_BSDF)
