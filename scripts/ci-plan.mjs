// 按改动风险分层：普通 PR 只跑快速校验；核心交互、构建与跨平台改动按需升级。
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const visualRisk=/^(?:src\/typed\/.+|src\/components\/(?:SpringDisclosure\.jsx|spring-motion\.js)|src\/(?:react-workbench\.jsx|useWorkbench\.js|components\/material-history\.js|components\/(?:Icon|KnowledgeRecord|DesignPlan|DesignPlanPreview|DesignRegistryDelivery|DesignMaterialDelivery|RegistryBrowser|PreviewFrame|ProjectDialog|SourceCode|CompactSearchPanel|ViewportSwitcher|ProjectList|VirtualProjectList|DemoParameterPanel|ParameterDockResize|MaterialActions|RegistryAssetPreview|ContinuousDisclosure|GradientStopEditor|MaterialColorInput|ShadowLayerEditor|BezierEditor|WorkbenchSelect|SearchField|PreviewToolbar|CategoryNavigation|SettingsPanel)\.jsx)|src\/source-highlight(?:-worker)?\.js|assets\/core\/(?:preview(?:-policy)?|workbench-router|workbench-state|demo-parameters|parameter-dock-size|parameter-transport|virtual-window|design-plan(?:-style)?|design-registry-delivery|design-material|registry-browser|knowledge-(?:composition|record|search|template))\.js|assets\/(?:styles\.css|ui\/[^/]+\.css)|demos\/layouts\/warm-workbench\/index\.html|demos\/components\/endfield-nav-tab\/index\.html|demos\/components\/liquid-orb\/index\.html|demos\/experiments\/design-recipe-lab\/index\.html|demos\/experiments\/notion-design-demo\/(?:[^/]+\.(?:html|css|js))|index\.html|settings\.html|scripts\/(?:visual-regression|release-browser-audit)\.py|scripts\/requirements-visual\.txt|tests\/visual-baselines\.json)$/;
const buildRisk=/^(?:tsconfig(?:\.compat)?\.json|src\/typed\/|subprojects\/ui-foundation-kit\/|src\/components\/(?:material-(?:contract|history)\.(?:js|d\.ts)|(?:ContinuousDisclosure|GradientStopEditor|ShadowLayerEditor|MaterialColorInput)\.d\.ts)|package(?:-lock)?\.json|scripts\/|catalog\/[^/]+\.schema\.json|assets\/app\.js|\.github\/workflows\/)/;
// All maintained application sources are visual-risk by default. Explicit
// independent demos and ordinary metadata/docs retain their established lane.
const applicationSource=/^(?:src\/|assets\/core\/).+\.(?:js|jsx|ts|tsx|mjs|mts)$/;
const independentOrDocs=/^(?:docs\/|catalog\/(?:assets|projects)\/|demos\/|media\/|content\/|tests\/)|^(?:README|DESIGN|AGENTS|CHANGELOG|CONTRIBUTING|SECURITY|THIRD_PARTY_NOTICES)\.md$|^LICENSE$/;
// 这几个 Demo 由 build-react.mjs 打包，不能按独立静态页面跳过构建。
const atlasSource=/^demos\/experiments\/atlas-client-(?:ant|material)\/(?:src\/|index\.html$)/;
const showcaseSource=/^demos\/components\/(?:interaction-examples|workbench-system)\/.+\.(?:html|css|jsx?|tsx?)$/;
// 两个浏览器入口都依赖 visual_search 及其清单解码器。
const workflowRisk=/^(?:\.github\/workflows\/|scripts\/ci-plan\.mjs|scripts\/(?:release-browser-audit|visual_search|manifest_decode)\.py|tests\/ci-plan\.test\.mjs)/;

export function planCI({event,ref='',mode='',regenerate=false,release=false,paths=[]}){
  const pr=event==='pull_request';
  const full=(release&&event==='push'&&ref==='refs/heads/main')||regenerate||ref.startsWith('refs/tags/v')||(event==='workflow_dispatch'&&mode!=='quick')||
    (pr&&paths.some(path=>workflowRisk.test(path)));
  const visual=full||(pr&&paths.some(path=>visualRisk.test(path)||showcaseSource.test(path)||applicationSource.test(path)&&!path.endsWith('.d.ts')));
  return {fast:pr||full||event==='workflow_dispatch',build:!pr||full||visual||paths.some(path=>buildRisk.test(path)||atlasSource.test(path)||!independentOrDocs.test(path)),visual,full};
}

function main(){
  const {CI_EVENT:event,CI_REF:ref,CI_MODE:mode,CI_REGENERATE,CI_RELEASE,CI_BASE,GITHUB_SHA,GITHUB_OUTPUT}=process.env;
  let paths=[];
  if(event==='pull_request'){
    // 比较本次 PR 的实际合并树；关闭 rename 检测以同时检查旧路径与新路径。
    // diff 出错直接失败，不能静默降级到快速验证。
    if(!CI_BASE||!GITHUB_SHA)throw Error('缺少 PR 比较提交');
    paths=execFileSync('git',['diff','--name-only','--no-renames','-z',CI_BASE,GITHUB_SHA],{encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
  }
  const plan=planCI({event,ref,mode,regenerate:CI_REGENERATE==='true',release:CI_RELEASE==='true',paths});
  console.log(JSON.stringify({paths,plan},null,2));
  if(GITHUB_OUTPUT)appendFileSync(GITHUB_OUTPUT,Object.entries(plan).map(([key,value])=>key+'='+value+'\n').join(''));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
