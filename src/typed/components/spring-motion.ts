// Exact critically damped scalar step from the independent motion study.
// Units: px, px/s, seconds. No browser or framework dependency.
export type MotionState =
 | {status:'idle';position:number;velocity:0;target:number}
 | {status:'springing';position:number;velocity:number;target:number}
 | {status:'dragging';position:number;velocity:number;target:number;pointerId:number;lastTime:number};
const finite=(n:number)=>{if(!Number.isFinite(n))throw new RangeError('非有限动效参数');return n;};
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
export function idleMotion(position:number):MotionState{
 position=Math.max(0,finite(position));return {status:'idle',position,velocity:0,target:position};
}
export function retargetMotion(state:MotionState,target:number,reduced=false):MotionState{
 target=Math.max(0,finite(target));
 if(reduced||state.position===target&&state.velocity===0)return idleMotion(target);
 return {status:'springing',position:state.position,velocity:state.velocity,target};
}
export function advanceMotion(state:MotionState,dt:number,omega=21):MotionState{
 if(!Number.isFinite(dt)||dt<0||!Number.isFinite(omega)||omega<=0)throw new RangeError('动效时间或频率无效');
 if(state.status!=='springing'||dt===0)return state;
 const d=state.position-state.target,b=state.velocity+omega*d,e=Math.exp(-omega*dt);
 const position=state.target+(d+b*dt)*e,velocity=(state.velocity-omega*b*dt)*e;
 if(!Number.isFinite(position)||!Number.isFinite(velocity))throw new RangeError('动效数值溢出');
 if(Math.abs(position-state.target)<.08&&Math.abs(velocity)<.8)return idleMotion(state.target);
 return {...state,position:Math.max(0,position),velocity:position<0?0:velocity};
}
export function beginMotionDrag(state:MotionState,pointerId:number,time:number):MotionState{
 return {status:'dragging',position:state.position,velocity:state.velocity,target:state.target,pointerId,lastTime:finite(time)};
}
export function moveMotionDrag(state:MotionState,pointerId:number,position:number,time:number,max:number):MotionState{
 if(state.status!=='dragging'||state.pointerId!==pointerId)return state;
 const next=clamp(finite(position),0,Math.max(0,finite(max))),dt=(finite(time)-state.lastTime)/1000;
 if(dt<=0)return state;
 return {...state,position:next,velocity:clamp((next-state.position)/dt,-3000,3000),lastTime:time};
}
export function releaseMotionDrag(state:MotionState,pointerId:number,time:number,max:number,reduced=false):{state:MotionState;open:boolean}|null{
 if(state.status!=='dragging'||state.pointerId!==pointerId)return null;
 max=Math.max(0,finite(max));
 // A held still pointer must not retain stale fling velocity.
 const velocity=finite(time)-state.lastTime>100?0:state.velocity;
 const open=max>0&&state.position+velocity*.12>=max/2;
 return {state:retargetMotion({...state,velocity},open?max:0,reduced),open};
}
