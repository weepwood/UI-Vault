import {installSelectMenus} from '../../../assets/core/select-menu.js';
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {RegistryAssetPreview} from '../../../src/components/RegistryAssetPreview.jsx';
const examples=[
 ['foundation-react-hex-color','HEX 颜色输入'],
 ['foundation-react-gradient-editor','渐变色标'],
 ['foundation-react-shadow-editor','双层阴影'],
 ['foundation-react-continuous-disclosure','连续开合面板'],
 ['foundation-react-spring-disclosure','弹簧手势面板'],
 ['foundation-react-animated-tabs','连续动态页签'],
 ['foundation-react-sortable-list','拖拽与键盘排序']
];
const exampleHash=id=>'#'+id.slice('foundation-react-'.length);
function selectedExample(){
 return examples.find(([id])=>exampleHash(id)===location.hash)?.[0]||examples[0][0];
}
function App(){
  useEffect(()=>installSelectMenus(document),[]);
 const [id,setId]=useState(selectedExample);
 const embedded=window.self!==window.top;
 // Only standalone pages own history. Adding iframe entries would break Back in the workbench.
 useEffect(()=>{
  if(embedded)return;
  const sync=()=>setId(selectedExample());
  window.addEventListener('hashchange',sync);
  return ()=>window.removeEventListener('hashchange',sync);
 },[embedded]);
 function choose(next){
  setId(next);
  if(!embedded)location.hash=exampleHash(next);
 }
 const direct=new URL('demos/components/interaction-examples/index.html',document.baseURI);
 direct.hash=exampleHash(id);
 return <><header><h1>材质与连续交互组件</h1><p>直接体验原有组件实现，选择浅色、深色或窄容器状态。</p></header>
 <label className="example-choice">组件<select aria-label="组件" value={id} onChange={e=>choose(e.target.value)}>{examples.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <RegistryAssetPreview key={id} id={id}/>
 <footer className="example-reference">
  <label>示例直链<input aria-label="示例直链" type="text" readOnly value={direct.href}
    onFocus={event=>event.target.select()} onClick={event=>event.target.select()}/></label>
  <p>{embedded?'选中后用系统快捷键复制。打开主站「项目说明」，可按场景查找页签、搜索与拖拽示例。':'链接定位到当前组件，不含主题与编辑状态。'} </p>
 </footer></>;
}
createRoot(document.getElementById('interaction-examples')).render(<App/>);
