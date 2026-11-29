# 数学与生成艺术

## 机制与推导
Mandelbrot: z0=0, z(n+1)=z(n)^2+c；|z|>2 足以判定逃逸（常用参数域内），有限迭代未逃逸不构成成员证明。Voronoi：区域 V_i={x: d(x,p_i)≤d(x,p_j) 对所有 j}，平局需稳定规则；小栅格可 O(像素×种子数)，大规模优先成熟 Delaunay 实现。
Gray–Scott：∂u/∂t=Du∇²u−uv²+F(1−u)，∂v/∂t=Dv∇²v+uv²−(F+k)v。五点 Laplacian、周期边界、双缓冲显式 Euler；纯扩散二维稳定必要条件 dt·D/h²≤1/4，反应项另有约束。此实验 h=1, Du=.16, Dv=.08, dt=1，有限步检查非负与有限；不把纯扩散条件当全系统证明。
噪声：连续值噪声通过格点值和插值生成，Perlin 梯度噪声使用梯度与平滑插值，二者不混称。流体：速度场平流 u(x−dt·v)，压力投影使速度近似无散度；半拉格朗日有数值耗散，稳定不等于准确。粒子：离散积分速度、位置与寿命，固定种子与时间步便于复现，限制数量、避免无限 rAF。参数化曲面需检查退化与自交；数据艺术需保存映射及数据来源。
## 实验设计
独立实验含 Mandelbrot、最近种子 Voronoi、Gray–Scott 有限步、值噪声和规定旋转速度场粒子轨迹；后者不是 Navier–Stokes 求解器。固定分辨率与迭代预算，手动重绘，没有持续动画。检验已知点、平局、平衡场、重现性和有限性；未来另行验证真流体求解器、GPU Shader、误差收敛。
## 来源
- [Karl Sims Gray–Scott 教程](https://www.karlsims.com/rd.html)
- [Stam 1999 Stable Fluids](https://doi.org/10.1145/311535.311548)：本轮核对论文题录和摘要，非全文复现。
- [Perlin 2002 Improving Noise](https://doi.org/10.1145/566654.566636)：本轮核对题录；实验不是 Perlin 实现。
- [D3 Delaunay](https://d3js.org/d3-delaunay)：生产选型参考，不新增依赖。
