import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planCI} from '../scripts/ci-plan.mjs';
const pr=paths=>planCI({event:'pull_request',paths});
const fast={fast:true,build:false,visual:false,full:false};
const full={fast:true,build:true,visual:true,full:true};
test('普通资产、独立 Demo 与文档 PR 不启动重型检查',()=>{
  assert.deepEqual(pr(['catalog/assets/demo.json','content/assets.json','demos/components/demo/index.html','README.md']),fast);
});
test('核心预览与权限改动仅升级 Linux 构建和浏览器验证',()=>{
  assert.deepEqual(pr(['src/components/PreviewFrame.jsx']),{...fast,build:true,visual:true});
  assert.deepEqual(pr(['assets/core/preview-policy.js']),{...fast,build:true,visual:true});
});
test('跨平台构建改动仅升级构建，Windows 独立手动运行',()=>{
  assert.deepEqual(pr(['scripts/run-python.mjs']),{...fast,build:true});
});
test('工作流自身变更、版本 tag、手动 full 与基线重生成完整验收',()=>{
  assert.deepEqual(pr(['.github/workflows/deploy.yml']),full);
  assert.deepEqual(planCI({event:'push',ref:'refs/tags/v1.0.0'}),full);
  assert.deepEqual(planCI({event:'workflow_dispatch',mode:'full'}),full);
  assert.deepEqual(planCI({event:'workflow_dispatch',mode:'quick',regenerate:true}),full);
});
test('main push 和定期刷新仅构建部署，手动 quick 可额外验证',()=>{
  const build={...fast,fast:false,build:true};
  assert.deepEqual(planCI({event:'push',ref:'refs/heads/main'}),build);
  assert.deepEqual(planCI({event:'schedule',ref:'refs/heads/main'}),build);
  assert.deepEqual(planCI({event:'workflow_dispatch',mode:'quick'}),{...fast,build:true});
});

test('主站共享 CSS、目录和参数控件变更触发 Chromium 验收',()=>{
  for(const path of ['assets/styles.css','assets/ui/controls.css','assets/ui/dialog.css','src/components/ProjectList.jsx','src/components/VirtualProjectList.jsx','src/components/DemoParameterPanel.jsx','src/components/MaterialActions.jsx','src/components/GradientStopEditor.jsx','src/components/BezierEditor.jsx','assets/core/demo-parameters.js'])assert.deepEqual(pr([path]),{...fast,build:true,visual:true});
});

test('发布浏览器审计代码变更触发完整验收',()=>{
 assert.deepEqual(pr(['scripts/release-browser-audit.py']),{fast:true,build:true,visual:true,full:true});
});

test('明确版本升级的 main push 触发完整验收，普通 main push 保持快速部署',()=>{
  assert.deepEqual(planCI({event:'push',ref:'refs/heads/main',release:true}),full);
  assert.deepEqual(planCI({event:'push',ref:'refs/heads/main',release:false}),{...fast,fast:false,build:true});
});

test('共享图标、知识复用和真实展厅/实验室独立改动触发视觉验收',()=>{
 for(const path of ['src/components/Icon.jsx','src/components/KnowledgeRecord.jsx','src/components/RegistryBrowser.jsx','demos/components/workbench-system/index.html','demos/components/workbench-system/demo.css','demos/components/workbench-system/demo.jsx','demos/experiments/design-recipe-lab/index.html','demos/components/liquid-orb/index.html','demos/components/endfield-nav-tab/index.html','demos/experiments/notion-design-demo/script.js','demos/experiments/notion-design-demo/library.js'])assert.deepEqual(pr([path]),{...fast,build:true,visual:true});
 assert.deepEqual(pr(['demos/components/ordinary/index.html','docs/ROADMAP.md']),fast);
});

test('知识交付与设计规范单独修改仍触发真实浏览器验收',()=>{
 for(const path of ['src/components/DesignPlan.jsx','src/components/DesignPlanPreview.jsx','src/components/DesignRegistryDelivery.jsx','src/components/DesignMaterialDelivery.jsx','assets/core/design-material.js','assets/core/design-registry-delivery.js','assets/core/design-plan.js','assets/core/design-plan-style.js','assets/core/knowledge-composition.js','assets/core/knowledge-record.js','assets/core/knowledge-search.js','assets/core/knowledge-template.js'])assert.deepEqual(pr([path]),{...fast,build:true,visual:true});
 assert.deepEqual(pr(['assets/core/knowledge-experimental.js','docs/KNOWLEDGE-INDEX.md']),{...fast,build:true,visual:true});
});

test('材质交付样式触发构建，主站参数契约同时触发视觉检查',()=>{assert.deepEqual(pr(['subprojects/ui-foundation-kit/materials/material.css']),{...fast,build:true});assert.deepEqual(pr(['src/components/material-contract.js']),{...fast,build:true,visual:true});});

test('新资产预览、连续开合及历史状态走视觉门禁，声明走构建门禁',()=>{
 for(const path of ['src/components/RegistryAssetPreview.jsx','src/components/ContinuousDisclosure.jsx','src/components/material-history.js'])assert.deepEqual(pr([path]),{...fast,build:true,visual:true});
 for(const path of ['src/components/ContinuousDisclosure.d.ts','src/components/GradientStopEditor.d.ts'])assert.deepEqual(pr([path]),{...fast,build:true});
});

test('TypeScript 原生资产及编译配置纳入构建和视觉风险',()=>{assert.deepEqual(pr(['src/typed/SpringDisclosure.tsx']),{...fast,build:true,visual:true});assert.deepEqual(pr(['tsconfig.json']),{...fast,build:true});});

test('新增核心源码或未知根路径不静默降级，独立演示保留快路径',()=>{
 for(const path of ['src/components/NewAsset.jsx','assets/core/new-protocol.js','src/typed/future.ts'])assert.deepEqual(pr([path]),{...fast,build:true,visual:true});
 assert.deepEqual(pr(['new-build-config.json']),{...fast,build:true});
 assert.deepEqual(pr(['demos/independent/new/index.html']),fast);
});

test('Windows 专项仅手动触发，主发布不依赖 Windows',()=>{
  const main=readFileSync(new URL('../.github/workflows/deploy.yml',import.meta.url),'utf8');
  const windows=readFileSync(new URL('../.github/workflows/windows-dev-check.yml',import.meta.url),'utf8');
  assert.doesNotMatch(main,/validate-windows|windows-latest|outputs\.windows/);
  assert.match(windows,/^on:\n {2}workflow_dispatch:\npermissions:/m);
  assert.match(windows,/runs-on: windows-latest/);
  assert.doesNotMatch(windows,/^ {2}(push|pull_request|schedule):/m);
  assert.doesNotMatch(windows,/deploy-pages|gh release create/);
});
