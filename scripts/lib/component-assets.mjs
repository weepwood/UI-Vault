// One explicit registration for typed public component delivery.
// Existing Foundation module entries keep their historical order and byte paths.
const jsx=name=>({name,extension:'jsx'});
const js=name=>({name,extension:'js'});
const paths=sources=>sources.flatMap(({name,extension})=>['src/components/'+name+'.'+extension,'src/components/'+name+'.d.ts']);
const materials=[js('material-contract'),js('material-history')];
const materialFiles=['assets/core/demo-parameters.js'];
const motionFiles=['assets/ui/continuous-disclosure.css','LICENSE'];
const layoutFiles=['assets/ui/layout-motion.css','LICENSE'];
const make=(id,title,dependencies,sources,files,extra=[],runtime={})=>({
 id:'foundation-react-'+id,title,kind:'framework-source',framework:'react',runtime:{react:'>=19 <20',...runtime},
 dependencies:dependencies.map(name=>'foundation-'+name),sources,files,publicFiles:[...paths(sources),...extra]
});
export const componentAssets=[
 make('hex-color','React HEX 颜色输入',['tokens'],[jsx('MaterialColorInput')],['materials/material.css','materials/README.md'],['LICENSE']),
 make('gradient-editor','React 渐变色标编辑器',['react-hex-color'],[jsx('GradientStopEditor'),...materials],[],materialFiles),
 make('shadow-editor','React 双层阴影编辑器',['react-hex-color'],[jsx('ShadowLayerEditor'),...materials],[],materialFiles),
 make('continuous-disclosure','React 连续开合面板',['tokens'],[jsx('ContinuousDisclosure')],['materials/MOTION.md'],motionFiles),
 make('spring-disclosure','React 弹簧手势开合面板',['tokens'],[jsx('SpringDisclosure'),js('spring-motion')],['materials/MOTION.md'],motionFiles),
 make('animated-tabs','React 连续动态页签',['tokens'],[jsx('AnimatedTabs')],['materials/LAYOUT-MOTION.md'],layoutFiles,{'radix-ui':'1.4.3'}),
 make('sortable-list','React 手势与键盘排序列表',['tokens'],[jsx('SortableList'),js('dnd-kit-react19')],['materials/LAYOUT-MOTION.md'],layoutFiles,{'@dnd-kit/core':'6.3.1','@dnd-kit/sortable':'10.0.0','@dnd-kit/utilities':'3.2.2','react-dom':'>=19 <20'})
];
export function componentGeneratedEntries(){
 const files=[...new Set(componentAssets.flatMap(asset=>paths(asset.sources)))];
 return files.map(path=>[path.replace('src/components/','src/typed/components/'),path]);
}
export function componentPublicFiles(){return [...new Set(componentAssets.flatMap(asset=>asset.publicFiles))];}
