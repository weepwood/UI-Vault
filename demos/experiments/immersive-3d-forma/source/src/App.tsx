import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,ArrowUpRight,Maximize,Minimize,MoveHorizontal,Pause,Play,X} from 'lucide-react'
import Scene from './Scene'

const works=[
 {title:'Flux',cn:'液态流光',text:'一条连续的曲线，三次交叠。光从银色表面滑过，在扭转处汇成深蓝。拖动它，寻找三个空隙同时打开的角度。',shape:'三叶纽结'},
 {title:'Orbit',cn:'环形潮汐',text:'圆环在四个方向升起、折返。正面看似平静的轨道，旋转到侧面，便涌起连绵的波峰。',shape:'波形圆环'},
 {title:'Echo',cn:'无限回响',text:'两个彼此映照的弧圈在中心错身而过。沿着流动的高光走一圈，终点又回到了起点。',shape:'双曲回环'}]
const finishes=['镜面银','电光蓝','曜石黑']
// 部分浏览器在受限嵌入页读取 fullscreenEnabled 就会报告策略错误。
function canFullscreen(){
  const policy=(document as Document & {featurePolicy?:{allowsFeature:(feature:string)=>boolean}}).featurePolicy
  if(window.top!==window&&!policy?.allowsFeature('fullscreen'))return false
  return Boolean(document.fullscreenEnabled&&document.documentElement.requestFullscreen)
}
function App(){
 const [paused,setPaused]=useState(false)
 const [notice,setNotice]=useState('')
 async function toggleFullscreen(){
   setNotice('')
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else await document.documentElement.requestFullscreen()
   }catch{setNotice('当前环境无法切换全屏，可继续在窗口中浏览。')}
 }
 const [index,setIndex]=useState(0),[finish,setFinish]=useState(0),[panel,setPanel]=useState(''),[full,setFull]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const work=works[index]
 function step(n:number){setIndex(i=>(i+n+works.length)%works.length)}
 useEffect(()=>{
   const key=(e:KeyboardEvent)=>{if(dialog.current?.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}
   const change=()=>setFull(!!document.fullscreenElement)
   document.addEventListener('keydown',key);document.addEventListener('fullscreenchange',change)
   return ()=>{document.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',change)}
 },[])
 useEffect(()=>{if(panel)dialog.current?.showModal();else dialog.current?.close()},[panel])
 return <main className="relative isolate min-h-svh overflow-hidden" data-paused={paused||Boolean(panel)}>
 <header className="flex items-center justify-between">
 <button className="brand flex items-center" onClick={()=>{setIndex(0);setFinish(0)}} aria-label="Forma 首页"><svg viewBox="0 0 44 42" fill="currentColor">{[0,1,2].map(i=><ellipse key={i} cx={13+i*9} cy="21" rx="5.3" ry="21" transform={`rotate(29 ${13+i*9} 21)`}/>)}</svg>Forma<sup>®</sup></button>
 <nav className="flex items-center"><button className="active" onClick={()=>{setIndex(0);setFinish(0)}}>作品展厅</button><button onClick={()=>setPanel('作品索引')}>作品索引</button><button onClick={()=>setPanel('关于')}>关于</button></nav>
 <div className="settings flex items-center">
 <button className="pause" aria-label={paused?'继续自动旋转':'暂停自动旋转'} title={paused?'继续自动旋转':'暂停自动旋转'} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={18}/>:<Pause size={18}/>}</button>
 {canFullscreen()&&<button className="screen" aria-label={full?'退出全屏':'全屏'} onClick={toggleFullscreen}>{full?<Minimize size={20}/>:<Maximize size={20}/>}</button>}</div>
 </header>
 <p role="status" className="notice">{notice}</p>
 <div className="shadow-floor"/><Scene index={index} finish={finish} paused={paused||Boolean(panel)} name={work.cn}/>
 <section key={index} className="copy" aria-live="polite">
 <div className="eyebrow flex items-center">FORM 00{index+1}</div>
 <h1>{work.title}<span>.</span></h1>
 <h2>{work.cn}</h2>
 <button className="explore inline-flex items-center" onClick={()=>setPanel('作品详情')}>探索作品 <ArrowUpRight size={19}/></button>
 </section>
 <footer className="flex justify-between items-center">
 <div className="controls flex items-center"><button className="round" aria-label="上一件" onClick={()=>step(-1)}><ArrowLeft/></button><button className="round" aria-label="下一件" onClick={()=>step(1)}><ArrowRight/></button>
 <div className="progress flex items-center">0{index+1}<div><i style={{transform:`translateX(${index*100}%)`}}/></div><span>03</span></div></div>
 <div className="hint flex items-center gap-2.5"><MoveHorizontal size={20} strokeWidth={1.5}/>拖动旋转</div>
 <div className="materials flex items-center"><span>材质</span>{finishes.map((f,i)=><button key={f} title={f} aria-label={f} aria-pressed={finish===i} className={`material m${i}`} onClick={()=>setFinish(i)}/>)}</div>
 </footer>
 <dialog aria-labelledby="panel-title" ref={dialog} onCancel={()=>setPanel('')} onClick={e=>{if(e.target===dialog.current)setPanel('')}}>
 <article><div className="flex justify-between items-center"><b id="panel-title">{panel}</b><button className="round" aria-label="关闭" onClick={()=>setPanel('')}><X/></button></div>
 {panel==='作品索引'?works.map((w,i)=><button key={i} className="row flex items-center w-full" onClick={()=>{setIndex(i);setPanel('')}}><small>0{i+1}</small>{w.title}<span>{w.cn}</span><ArrowUpRight/></button>):panel==='关于'?<><h3>Forma®</h3><p>Forma 是一间在线 3D 形态实验室。本期展览以三条闭合曲线为起点，探索光线、材质与曲面之间的关系。</p><p>点击材质球改变表面。聚焦雕塑后用方向键旋转，按 Home 复位。焦点在其他位置时，可用左右键切换作品。</p></>:<><h3>{work.title}<span>.</span></h3><strong>{work.cn} · {work.shape}</strong><p>{work.text}</p><button className="explore inline-flex items-center" onClick={()=>{step(1);setPanel('')}}>下一件作品<ArrowRight size={18}/></button></>}
 </article></dialog>
 </main>
}
export default App
