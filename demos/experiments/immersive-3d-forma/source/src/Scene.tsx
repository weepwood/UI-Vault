import {useEffect, useRef, useState} from 'react'
import * as T from 'three'

const tau=Math.PI*2
const {sin,cos}=Math
function path(id:number,t:number){
  if(id===1)return new T.Vector3(2.35*cos(t),2.35*sin(t),1.15*sin(4*t))
  if(id===2)return new T.Vector3(2.62*cos(t),1.62*sin(2*t),1.23*sin(t))
  return new T.Vector3(sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.06*sin(3*t))
}
function sculpture(id:number){
  const vertices=[], indices=[], shade=[]
  const N=420,M=84
  const points=Array.from({length:48},(_,i)=>path(id,tau*i/48))
  for(let i=0;i<N;i++){
    const t=i*tau/N,p=path(id,t)
    const tangent=path(id,t+.001).sub(path(id,t-.001)).normalize()
    const u=new T.Vector3(-tangent.y,tangent.x,0).normalize(), v=tangent.clone().cross(u)
    const twist=[t*1.5+.55*sin(3*t),t*2,t*1.5][id]
    u.applyAxisAngle(tangent,twist);v.applyAxisAngle(tangent,twist)
    for(let j=0;j<M;j++){
      const a=j*tau/M
      const r=(1+.055*cos(3*a+2*t+(id===1?0:t*.5))+.018*sin(5*a-3*t+(id===1?0:t*.5)))*(1+.104*sin(3*t+.4))
      const normal=u.clone().multiplyScalar(cos(a)*[1.02,1.07,1.16][id]).addScaledVector(v,sin(a)*[.69,.45,.76][id])
      const pos=p.clone().addScaledVector(normal,r)
      vertices.push(...pos.toArray())
      let occ=0
      normal.normalize()
      // 每个顶点采样 48 个中心点。直接求标量，避免在内层循环分配临时向量。
      for(const center of points){
        const x=center.x-pos.x,y=center.y-pos.y,z=center.z-pos.z
        const l=Math.max(1e-9,Math.sqrt(x*x+y*y+z*z))
        occ+=Math.max(0,(x*normal.x+y*normal.y+z*normal.z)/l+.22)/(l*l+.2)
      }
      shade.push(Math.max(.18,Math.exp(-occ*.29)))
      const shift=i===N-1 && id!==1?M/2:0
      const k=i*M+j,b=i*M+(j+1)%M,c=((i+1)%N)*M+(j+shift)%M,d=((i+1)%N)*M+(j+1+shift)%M
      indices.push(k,b,c,b,d,c)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('ao',new T.Float32BufferAttribute(shade,1));g.setIndex(indices);g.computeVertexNormals();g.center()
  return g
}
const vertexShader=`attribute float ao;varying vec3 n;varying vec3 p;varying float light;
void main(){vec4 pos=modelViewMatrix*vec4(position,1.);p=pos.xyz;n=normalMatrix*normal;light=ao;gl_Position=projectionMatrix*pos;}`
const fragmentShader=`varying vec3 n; varying vec3 p;varying float light;uniform float finish;uniform float time;
float band(float x,float a,float b,float blur){return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));}
void main(){
 vec3 N=normalize(n);vec3 V=normalize(-p);vec3 R=reflect(-V,N);
 float x=R.x,y=R.y,z=R.z;
 float h=y+.19*x+.09*sin(5.*x+time*.4)+.08*z;
 float b=.52+.39*smoothstep(.02,.8,h)+.34*smoothstep(.0,.8,-h);
 b-=.46*band(h,-.28,.08,.095);
 b+=.44*band(h,.12,.42,.035);
 b-=.69*band(x+.26*y,.34,.84,.08)*smoothstep(-.2,.4,z);
 b-=.78*band(x-.17*y,-.94,-.51,.045)*smoothstep(.1,.5,-z);
 b+=.42*band(x-.17*y,-.68,-.61,.02);
 b-=.49*band(z+.3*x,-.46,.24,.1)*smoothstep(.38,.9,y);
 b+=.39*band(h,-.63,-.54,.04)+.23*band(h,-.32,-.3,.012);
 b+=.4*band(z-.12*y,.89,1.1,.07);
 float rim=pow(max(0.,1.-abs(dot(V,N))),3.);
 b=mix(b,.93,rim);b=max(.032,b);
 vec3 col=vec3(b*.96,b*.98,b)+vec3(.0,.012,.038);
 float blue=band(h,-.49,-.22,.082)*smoothstep(-.9,.5,z)+band(x+.21*y,.76,.96,.06)*smoothstep(-.5,.2,-z);
 col=mix(col,vec3(.025,.14,.94)*(.55+.68*b),min(1.,blue));
 vec3 cobalt=vec3(.015,.075,.62)*(.14+b*b*1.4)+vec3(.12,.23,.45)*pow(b,5.);
 vec3 dark=vec3(.015,.02,.033)+vec3(.33,.35,.38)*pow(b,3.);
 col=mix(col,cobalt,clamp(finish,0.,1.));col=mix(col,dark,max(0.,finish-1.));
 col+=smoothstep(1.,1.39,b)*.55;
 col*=light;col+=vec3(.18,.22,.3)*rim;
 gl_FragColor=vec4(col,1.);
}`
type View = {index:number; finish:number; paused:boolean; name:string}

function Outline({index,finish,name}:View){
  const curve=Array.from({length:240},(_,i)=>{
    const p=path(index,tau*i/240)
    return (p.x*58).toFixed(2)+','+(-p.y*58).toFixed(2)
  })
  return <div className="scene outline-view">
    <svg role="img" aria-label={name+'的曲线轮廓'} viewBox="-230 -230 460 460">
      <path d={'M'+curve.join('L')+'Z'} fill="none" stroke={['#64718a','#193ad8','#181d27'][finish]}
        strokeWidth="38" strokeLinejoin="round"/>
    </svg>
    <p>此设备未启用 WebGL 2，当前显示作品轮廓。</p>
  </div>
}

export default function Scene(view:View){
  const host=useRef<HTMLDivElement>(null)
  const [outline,setOutline]=useState(false)
  const props=useRef(view)
  const update=useRef<()=>void>(()=>{})
  useEffect(()=>{props.current=view;update.current()},[view])
  useEffect(()=>{
    if(outline)return
    const el=host.current!
    const canvas=document.createElement('canvas')
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
    if(!context){setOutline(true);return}
    const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
    canvas.setAttribute('aria-hidden','true')
    el.append(canvas)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,100)
    const uniforms={finish:{value:props.current.finish},time:{value:0}}
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
    const geometries=new Map<number,T.BufferGeometry>()
    function shape(id:number){
      if(!geometries.has(id))geometries.set(id,sculpture(id))
      return geometries.get(id)!
    }
    let idx=props.current.index
    const mesh=new T.Mesh(shape(idx),mat);scene.add(mesh)
    const sphere=new T.SphereGeometry(1,64,40)
    sphere.setAttribute('ao',new T.Float32BufferAttribute(new Array(sphere.attributes.position.count).fill(1),1))
    const positions=[[-4.04,2.15,.33],[4.02,-1.85,.49],[3.68,2.65,.165]]
    const moons=positions.map(([x,y,s])=>{
      const m=new T.Mesh(sphere,mat);m.position.set(x,y,0);m.scale.setScalar(s);scene.add(m)
      return m
    })
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    let pointer:number|null=null,lastX=0,lastY=0,rx=0,ry=0,vx=0,vy=0,mx=0,my=0
    let size=1,t=0,prev=performance.now(),frame=0,inView=true
    const moving=()=>!props.current.paused&&!reduced.matches
    function schedule(){
      if(!frame&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
    }
    function invalidate(){
      if(!moving())vx=vy=0
      if(!inView||document.hidden){cancelAnimationFrame(frame);frame=0}
      prev=performance.now()
      schedule()
    }
    function draw(now:number){
      frame=0
      const dt=Math.max(0,Math.min(.05,(now-prev)/1000))
      prev=now
      const animate=moving()
      if(animate){
        t+=dt
        if(pointer===null){
          vx*=Math.exp(-6*dt);vy*=Math.exp(-6*dt);rx+=vx*60*dt;ry+=vy*60*dt
        }
      }
      if(idx!==props.current.index){
        size=animate?Math.max(0,size-dt*4):0
        if(!size){
          idx=props.current.index;mesh.geometry=shape(idx)
          rx=ry=vx=vy=0
        }
      }else size=Math.min(1,size+dt*2.7)
      if(!animate)size=1
      mesh.scale.setScalar((1-Math.pow(1-size,2))*[1,1.1,1.03][idx])
      mesh.rotation.set(rx+.18*sin(t*.57)+my*.32,ry+.28*sin(t*.43)+mx*.4+(1-size)*1.7,-.41+.1*sin(t*.39))
      mesh.position.y=.1*sin(t*1.15)
      moons.forEach((m,i)=>{m.position.y=positions[i][1]+.18*sin(t*1.2+i*2);m.position.z=.5*cos(t+i)})
      uniforms.time.value=t
      uniforms.finish.value+=(props.current.finish-uniforms.finish.value)*(animate?1-Math.exp(-10*dt):1)
      renderer.render(scene,camera)
      if(animate)schedule()
    }
    function resize(){
      const w=el.clientWidth,h=el.clientHeight
      if(!w||!h)return
      camera.aspect=w/h;camera.position.z=17*Math.max(1,1.09/camera.aspect)
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h)
      schedule()
    }
    const observer=new ResizeObserver(resize)
    const intersection=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;invalidate()})
    observer.observe(el);intersection.observe(el)
    update.current=invalidate
    reduced.addEventListener('change',invalidate)
    document.addEventListener('visibilitychange',invalidate)
    canvas.addEventListener('webglcontextrestored',invalidate)
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      el.setPointerCapture(e.pointerId)
      pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;vx=vy=0
    }
    el.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null}
    el.onpointercancel=()=>{pointer=null;vx=vy=0}
    function move(e:PointerEvent){
      if(!e.isPrimary)return
      if(moving()){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}
      if(pointer!==e.pointerId)return
      vx=(e.clientY-lastY)*.008;vy=(e.clientX-lastX)*.008
      rx+=vx;ry+=vy;lastX=e.clientX;lastY=e.clientY
      if(!moving())vx=vy=0
      schedule()
    }
    el.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const step=Math.PI/12
      switch(e.key){
        case 'ArrowLeft': ry-=step;break
        case 'ArrowRight': ry+=step;break
        case 'ArrowUp': rx-=step;break
        case 'ArrowDown': rx+=step;break
        case 'Home': rx=ry=mx=my=t=0;break
        default:return
      }
      e.stopPropagation();e.preventDefault()
      vx=vy=0;schedule()
    }
    window.addEventListener('pointermove',move)
    resize()
    return ()=>{
      update.current=()=>{}
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove',move)
      reduced.removeEventListener('change',invalidate)
      document.removeEventListener('visibilitychange',invalidate)
      canvas.removeEventListener('webglcontextrestored',invalidate)
      el.onpointerdown=null;el.onlostpointercapture=null;el.onpointercancel=null;el.onkeydown=null
      observer.disconnect();intersection.disconnect()
      geometries.forEach(g=>g.dispose());sphere.dispose();mat.dispose()
      renderer.dispose();canvas.remove()
    }
  },[outline])
  if(outline)return <Outline {...view}/>
  return <div className="scene" ref={host} role="group" tabIndex={0}
    aria-label={view.name+'，可拖动或用方向键旋转，Home 复位'}/>
}
