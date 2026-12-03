# 客户端 · Spotify · 沉浸式媒体

## 设计依据
暗色内容底板、媒体封面网格、发现推荐和独立播放器，是典型的多媒体探索型客户端。

本地登记数据（教学模拟的参考值，不是官方最新规范）：
- 布局：media；密度：中；圆角：14px。
- 画布 #111413、表面 #212523、正文 #f6fff8、强调 #1ed760。
- 设计观察：深色沉浸式画布；内容封面驱动；固定播放控制区。

## 实际预览与适配
媒体封面、曲目行、时长与播放器分区形成内容层级；预览非真实媒体播放服务。目标需合法封面、播放/暂停状态、进度可访问性及错误处理。
预览的局部主题变量：--ca-accent:#1ed760；--ca-bg:#111413；--ca-panel:#212523；--ca-text:#f6fff8；--ca-radius:14px。

## 使用与核对
适用：音乐/视频/图片客户端；娱乐内容聚合。
风险：媒体卡片不能替代必要的文本信息；封面应有合法使用权限。
登记来源（未重新核验最新版）：
- [Spotify 官方客户端](https://open.spotify.com/)
- [Spotify 设计与品牌资源](https://developer.spotify.com/documentation/design)

此为本地参考，不承诺官方精确还原。遵循第三方规范与许可；不自动附带源码、品牌、字体或媒体。

数据依据：content/tokens/style-atlas/client-spotify.json；实际页面：demos/experiments/atlas-client-spotify/index.html。
