import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('完整验收包含锁定的 axe、跨浏览器冒烟和可复核报告',()=>{
 const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));
 assert.equal(pkg.devDependencies['axe-core'],'4.10.3');
 assert.equal(lock.packages['node_modules/axe-core'].version,'4.10.3');
 const script=read('scripts/release-browser-audit.py');
 assert.match(script,/iframes: false/);
 assert.match(script,/axe-\{name\}\.json/);
 assert.match(script,/"firefox","webkit"/);
 assert.match(script,/raise AssertionError/);
 const workflow=read('.github/workflows/deploy.yml');
 assert.match(workflow,/playwright install webkit --with-deps/);
 assert.doesNotMatch(workflow,/playwright install firefox/);
 assert.match(script,/if args.include_firefox else \("webkit",\)/);
 assert.match(workflow,/run: python scripts\/release-browser-audit.py/);
});
test('独立运行网络隔离使用 context.route 而非重复页面夹具',()=>{
 const script=read('scripts/visual-regression.py');
 assert.match(script,/service_workers="block"/);
 assert.match(script,/context\.route\("\*\*\/\*",route_request\)/);
 assert.equal((script.match(/page\.route\(/g)||[]).length,1);
 assert.match(script,/assert not external/);
});

test('发布验收收集全部 Chromium 场景结果，失败仍阻断发布',()=>{
 const script=read('scripts/visual-regression.py'),workflow=read('.github/workflows/deploy.yml');
 assert.match(script,/Math\.abs\(frame\.getBoundingClientRect\(\)\.width-Math\.min\(640,stage\.clientWidth\)\)<3/);
 assert.match(script,/for check in checks:/);
 assert.match(script,/except Exception as exc:/);
 assert.match(script,/chromium-interaction-results\.json/);
 assert.match(script,/if failures:\s*raise AssertionError\("Chromium 完整验收失败/);
 assert.match(workflow,/!cancelled\(\) && steps\.chromium_environment\.outcome == 'success'/);
 assert.match(workflow,/!cancelled\(\) && steps\.release_browser_environment\.outcome == 'success'/);
 assert.match(workflow,/needs\.validate\.result == 'success'/);
});

test('项目说明按钮在首屏 HTML 与 React 中具有独立于响应式文字的可访问名称',()=>{
 for(const path of ['index.html','src/components/PreviewToolbar.jsx']){
  const button=read(path).match(/<button\b[^>]*\bid="preview-info"[^>]*>/)?.[0];
  assert.ok(button,path);
  assert.match(button,/aria-label="项目说明 \/ 源码"/);
  assert.match(button,/aria-haspopup="dialog"/);
 }
 assert.match(read('scripts/release-browser-audit.py'),/get_by_role\("button",name="项目说明 \/ 源码",exact=True\)/);
});
