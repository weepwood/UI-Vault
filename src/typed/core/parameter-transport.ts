// 单在途请求 + 单最新值槽位；不积压过时的滑块输入。
export type TimerHandle = ReturnType<typeof setTimeout>;
export interface TransportState {busy:boolean;blocking:boolean;queued:boolean}
/** `live` 由 transport 写入：滑块输入为 true（非阻塞），手动读取/应用为 false（阻塞）。 */
export type LiveJob<Job extends object> = Job & {live: boolean};
export interface TransportOptions<Job extends object, Token, Result extends object> {
  send: (job: LiveJob<Job>) => Token;
  onState?: (state: TransportState) => void;
  onResult?: (job: LiveJob<Job>, result: Result, info: {queued: boolean}) => void;
  onFailure?: (job: LiveJob<Job>, message: string) => void;
  interval?: number;
  timeout?: number;
  setTimer?: (callback: () => void, ms: number) => TimerHandle;
  clearTimer?: (handle: TimerHandle) => void;
}
export interface ActiveRequest<Job extends object, Token> {job: LiveJob<Job>;token: Token}
export interface ParameterTransport<Job extends object, Token, Result extends object> {
  enqueue: (job: Job) => boolean;
  manual: (job: Job) => boolean;
  current: () => ActiveRequest<Job, Token>|null;
  complete: (token: Token, result: Result) => boolean;
  cancelQueued: () => void;
  dispose: () => void;
}
export function createParameterTransport<Job extends object, Token, Result extends object>({send,onState=()=>{},onResult=()=>{},onFailure=()=>{},interval=50,timeout=3000,setTimer=setTimeout,clearTimer=clearTimeout}: TransportOptions<Job,Token,Result>): ParameterTransport<Job,Token,Result> {
 let active: ActiveRequest<Job,Token>|null=null,latest: LiveJob<Job>|null=null,tick: TimerHandle|null=null,deadline: TimerHandle|null=null,disposed=false;
 const state=():void=>{if(!disposed)onState({busy:Boolean(active),blocking:Boolean(active&&!active.job.live),queued:Boolean(latest)});};
 function clearTick():void{if(tick!==null)clearTimer(tick);tick=null;}
 function clearDeadline():void{if(deadline!==null)clearTimer(deadline);deadline=null;}
 function fail(job: LiveJob<Job>,message: string):void{clearTick();clearDeadline();active=null;latest=null;state();onFailure(job,message);}
 function launch(job: LiveJob<Job>):void{if(disposed)return;try{const token=send(job);active={job,token};const entry=active;deadline=setTimer(()=>{if(active===entry)fail(job,'未收到 Demo 响应，请重新读取或手动应用');},timeout);state();}catch(error){const message=error!==null&&typeof error==='object'&&'message' in error?String(error.message):'';fail(job,message||'发送失败');}}
 function pump():void{if(disposed||active||!latest||tick!==null)return;tick=setTimer(()=>{tick=null;if(active||!latest||disposed)return;const job=latest;latest=null;launch(job);},interval);}
 function cancelQueued():void{clearTick();latest=null;state();}
 return {
  enqueue(job):boolean{if(disposed)return false;latest={...job,live:true};state();pump();return true;},
  manual(job):boolean{if(disposed||active)return false;cancelQueued();launch({...job,live:false});return true;},
  current(){return active;},
  complete(token,result):boolean{if(disposed||!active||active.token!==token)return false;const job=active.job;if('error' in result&&result.error){fail(job,String(result.error));return true;}clearDeadline();active=null;onResult(job,result,{queued:Boolean(latest)});state();pump();return true;},
  cancelQueued,
  dispose(){disposed=true;clearTick();clearDeadline();active=null;latest=null;}
 };
}
