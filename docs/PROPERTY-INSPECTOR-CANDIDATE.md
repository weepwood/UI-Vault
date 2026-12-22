# 专业属性检查器 · 数值输入研发候选

范围：02-A 首批独立受控数值输入，不修改现有 Demo 参数协议、材质编辑器、公开 Registry 版本或真实宿主。

## 契约

- 权威实现：`src/typed/components/NumberField.tsx` 和 `src/typed/components/number-field.ts`；JS/JSX 与声明由 types:sync 确定性生成。
- 宿主拥有 value，通过 onCommit 接收最终值。输入草稿仅在 Enter 或合法失焦时提交；非法草稿保留并提示，Escape 恢复已提交值。
- 步进采用以 min 为基点的固定十进制格点，最多六位小数，绝对值上限 10^9；min/max/step 必须有限且 max 对齐步进。当前支持十进制点输入，不接受指数、单位后缀或逗号，不执行单位转换。
- 方向键与加减按钮均为非拖动操作路径；拖动手柄每六像素一个步进，中间预览不触发宿主提交，释放最多一次提交，取消/丢失捕获不提交。宿主值、范围或禁用状态改变时清理过期交互。
- CSS 为独立候选，不加载主站或新增第三方运行依赖。暂不登记 Registry；待属性检查器组合、独立安装以及宿主试验后再晋升。

## 检查

`npm run types:sync`、`npm run typecheck`、`node --test tests/number-field.test.mjs`。

真实浏览器：`node scripts/verify-number-field-runtime.mjs`，需要明确指定 Git 外验收父目录、已存在的 Playwright 测试宿主以及 Chromium 可执行文件路径。脚本新建独立结果子目录，不覆盖历史结果，不修改宿主。

验收关注小数步进、非法草稿、提交次数、Esc、键盘、拖动取消、外部值与范围切换、禁用、280px 容器、浅深主题及页面异常。不宣称硬件触控、跨浏览器正式认证、宿主业务历史集成或完整属性检查器已经完成。
