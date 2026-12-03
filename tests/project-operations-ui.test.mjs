import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('历史项目状态模块保留源码但不进入主站导航或运行路径',()=>{
 const app=read('src/react-workbench.jsx'),html=read('index.html');
 assert.doesNotMatch(html,/id="operations-(open|view)"/);
 assert.doesNotMatch(app,/ProjectOperationsPanel|operationsActive|nodes\.operations/);
 assert.match(read('src/components/ProjectOperationsPanel.jsx'),/filterProjectStatusRows/);
 assert.doesNotMatch(read('src/components/PreviewFrame.jsx'),/projectStatusRows|deployment\.state|collectPreviewHealth/);
 assert.match(read('src/useWorkbench.js'),/fetchJSON\('content\/preview-health\.json'/);
});
