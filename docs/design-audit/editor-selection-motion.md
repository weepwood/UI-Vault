# 编辑器选区 · 连续形变

## 11S 第一轮 · P2 精调

2027-01-02，基线 `d5f3770b`，组件精选阶段保持 `draft`。本轮保留单一装饰选区边框、多选包围盒、对象布局切换和中断重定向，只处理慢放入口的位置。

- **入口通过。** `#duration` 从检查器移到顶栏操作区，仍保留自然 280ms、慢速观察 700ms 和即时 0ms 三档。桌面、390px 和 320px 下均能在首个工作区操作段直接找到并切换慢速观察。
- **交互通过。** 慢速选择后切换对象，选区标题、包围盒读数和 `aria-pressed` 立即更新。多选、布局切换和画布内 Escape 清空均通过，慢速设置不会被这些操作重置。
- **布局通过。** 浏览器测得 1280、390、320 三档 `scrollWidth` 分别等于视口宽度，无横向溢出。

## 浏览器验收

Git 外脚本 `/tmp/stage11s_browser.py` 用 Python `/home/hatch/workspace/goals/ui-vault/hidden_files/visual-venv/bin/python` 启动单个本地 `ThreadingHTTPServer` 和一个预置 Chromium headless shell，页面逐一串行加载。本页 3 个视口场景通过，整组 9 个页面/视口组合全部通过。axe 4.10.3 抽查无明确违规。编辑器对象名称和 `aria-hidden` 的“已选”文本被 axe 标为 `color-contrast` 未判定，浏览器实际浅色值为正文 `rgb(38,49,61)` 对白底约 13.2:1，选中标签 `rgb(40,93,157)` 对白底约 6.7:1，未发现可复现的对比度失败。

截图对照见 `/tmp/ui-vault-stage11s/compare.png`，原始图在 `/tmp/ui-vault-stage11s/round1/editor-{desktop,390,320}-{start,after}.png`。

## 定向测试与边界

`node --test --import ./tests/helpers/jsx-register.mjs tests/stage11s-motion-selection.test.mjs` 通过 3/3。未覆盖实体设备、读屏器、其他浏览器引擎和长期性能。未修改队列台账、Catalog、共享资源或 `curationStage`。
