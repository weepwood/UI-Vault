import React,{useState} from 'react';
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
function App(){
 const [id,setId]=useState(examples[0][0]);
 return <><header><h1>材质与连续交互组件</h1><p>直接体验原有组件实现，选择浅色、深色或窄容器状态。</p></header>
 <label className="example-choice">组件<select aria-label="组件" value={id} onChange={e=>setId(e.target.value)}>{examples.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <RegistryAssetPreview key={id} id={id}/></>;
}
createRoot(document.getElementById('interaction-examples')).render(<App/>);
