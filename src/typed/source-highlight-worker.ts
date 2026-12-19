import {flattenHighlightTokens,languageForHighlight,MAX_HIGHLIGHT_LENGTH} from './source-highlight.js';
// Worker 全局对象上挂载的 Prism 配置；Prism 自身没有类型声明。
const scope=globalThis as unknown as {Prism:unknown;addEventListener(type:'message',listener:(event:MessageEvent<unknown>)=>void):void;postMessage(message:unknown):void};
// Prism 的默认 Worker handler 不适合本项目消息协议，初始化前显式关闭。
scope.Prism={manual:true,disableWorkerMessageHandler:true};
scope.addEventListener('message',async event=>{
 try{
  const {text,language}=(event.data??{}) as {text?:unknown;language?:unknown};
  const grammarName=languageForHighlight(language);
  if(typeof text!=='string'||text.length>MAX_HIGHLIGHT_LENGTH||!grammarName)throw Error('不支持高亮');
  const {default:Prism}=await import('prismjs');
  const grammar=Prism.languages[grammarName];
  if(!grammar)throw Error('缺少语言');
  const tokens=flattenHighlightTokens(Prism.tokenize(text,grammar));
  scope.postMessage({tokens});
 }catch{scope.postMessage({tokens:null});}
});
