import {useReducer,useState} from 'react';
import {HexColorInput} from './MaterialColorInput.jsx';
import {GradientStopEditor} from './GradientStopEditor.jsx';
import {ShadowActions} from './ShadowLayerEditor.jsx';
import {ContinuousDisclosure} from './ContinuousDisclosure.jsx';
import {SpringDisclosure} from './SpringDisclosure.jsx';
import {MATERIAL_FIELDS,MATERIAL_DEFAULTS,materialStyle} from './material-contract.js';
import {createMaterialHistory,reduceMaterialHistory} from './material-history.js';
const materialIds=['foundation-react-hex-color','foundation-react-gradient-editor','foundation-react-shadow-editor'];
const motionId='foundation-react-continuous-disclosure',springId='foundation-react-spring-disclosure';
export function supportsRegistryPreview(id){return materialIds.includes(id)||id===motionId||id===springId;}
function MaterialPreview({id}){
 const [state,dispatch]=useReducer(reduceMaterialHistory,{...MATERIAL_DEFAULTS,gradient:true,gradientMid:true,gradientMid2:true,shadowOpacity:15,shadow2Opacity:20},createMaterialHistory);
 const [disabled,setDisabled]=useState(false);
 const patch=patch=>dispatch({type:'patch',patch}),begin=()=>dispatch({type:'begin'}),end=()=>dispatch({type:'end'});
 const props={values:state.values,disabled,onPatch:patch,onEditStart:begin,onEditEnd:end,numberProps:key=>{
  const field=MATERIAL_FIELDS.find(f=>f.key===key);
  return {type:'number',min:field.min,max:field.max,step:field.step||1,value:state.values[key],disabled,onChange:e=>{if(e.target.value!==''&&Number.isFinite(e.target.valueAsNumber))patch({[key]:Math.round(Math.min(field.max,Math.max(field.min,e.target.valueAsNumber)))})}};
 }};
 return <>
  <div className="registry-material-sample" style={materialStyle(state.values)} aria-label="实际材质预览"/>
  <div className="registry-preview-tools"><button type="button" disabled={!state.past.length||!!state.transaction} onClick={()=>dispatch({type:'undo'})}>撤销</button><button type="button" disabled={!state.future.length||!!state.transaction} onClick={()=>dispatch({type:'redo'})}>重做</button><label><input type="checkbox" checked={disabled} onChange={e=>setDisabled(e.target.checked)}/>禁用编辑</label></div>
  {id===materialIds[0]?<HexColorInput color={state.values.surface} disabled={disabled} label="表面 HEX" onCommit={surface=>patch({surface})}/>:id===materialIds[1]?<GradientStopEditor {...props} onStart={begin} onMove={(key,value)=>patch({[key]:value})} onEnd={end}/>:<ShadowActions {...props}/>}
 </>;
}
function MotionPreview({spring}){
 const Panel=spring?SpringDisclosure:ContinuousDisclosure;
 const [open,setOpen]=useState(true),[count,setCount]=useState(2);
 return <><Panel open={open} onOpenChange={setOpen} label="进度面板"><div className="registry-motion-content">{Array.from({length:count},(_,i)=><label key={i}><input type="checkbox"/>阶段 {i+1}</label>)}</div></Panel><div className="registry-preview-tools"><button type="button" onClick={()=>setCount(n=>Math.min(5,n+1))} disabled={count===5}>增加内容</button><button type="button" onClick={()=>setCount(n=>Math.max(1,n-1))} disabled={count===1}>减少内容</button></div></>;
}
export function RegistryAssetPreview({id}){
 const [theme,setTheme]=useState('light');
 if(!supportsRegistryPreview(id))return null;
 return <section className="registry-asset-preview" data-preview-theme={theme} aria-label="Registry 实际组件预览">
  <div className="registry-preview-tools"><strong>实际组件预览</strong><label>预览主题 <select value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label></div>
  {id===motionId||id===springId?<MotionPreview spring={id===springId}/>:<MaterialPreview key={id} id={id}/>}
  <p>使用当前站点内置源码进行交互，不执行下载的 JSON；宿主安装结果仍须 CLI 复验。</p>
 </section>;
}
