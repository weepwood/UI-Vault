# Thinking 胶囊 · 液态玻璃状态提示

## 实现依据
旧入口跳转到统一 liquid-orb 展示的对话框模式，保留收藏和深链接。实际统一页面共用一个 Canvas 与 GPU 设备。历史独立 dialog.js / dialog.css 使用宽度 min(790px,100vw - 36px) 的横向胶囊，720/420px 等断点收缩；左侧球体、文字区与独立关闭按钮。加载期间显示真实初始化进度和重试，不展示假成功。
独立实现 iframe sandbox=allow-scripts、allow=webgpu，以明确的来源 window 与 channel 检查 postMessage。只有 ready 后发送状态/播放命令；状态限 idle/thinking。关闭暂停、销毁清理；需要验证真实模态焦点隔离，历史独立实现不是当前主站模态原语。

## 适配建议
状态文字本身应清晰，不依赖持续旋转辨别。复用目标项目已有 Dialog，球体用已验证渲染或静态图形降级；不要将 CSS 模拟宣称为原版 WGSL。缩小球体而不是无限放大模糊区域。尊重用户减少动效、页面可见性、显式暂停。
原版 LerSent001/orb MIT，Copyright © 2026 LerSent001；当前胶囊为集成改编。源码浏览不等于允许自动附带，保留原授权与文件关系；没有必要复制历史 iframe 管理代码。
