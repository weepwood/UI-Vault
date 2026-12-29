// UI Vault 设置中心：独立于资源目录和收藏状态，静态部署无需后端。
export const SETTINGS_KEY='ui-vault:preferences:v1';
export interface Settings {
  theme:'system'|'light'|'dark';
  accent:string;font:string;fontSize:string;
  density:'comfortable'|'compact';sidebar:'standard'|'narrow';motion:'system'|'reduced';
  preview:'fluid'|'mobile'|'tablet'|'desktop'
}
export const DEFAULT_SETTINGS=Object.freeze({
  theme:'system',accent:'blue',font:'yuan',fontSize:'13',
  density:'comfortable',sidebar:'standard',motion:'system',
  preview:'fluid'
});
const OPTIONS: Readonly<Record<keyof Settings, readonly string[]>>={
  theme:['system','light','dark'],accent:['blue','teal','violet'],
  font:['yuan','system','serif'],fontSize:['12','13','14','15'],
  density:['comfortable','compact'],sidebar:['standard','narrow'],
  motion:['system','reduced'],preview:['fluid','mobile','tablet','desktop']
};
// 调用方只会传入 DEFAULT_SETTINGS 的键；未知键得 undefined，照旧判为不允许。
function isAllowed(key:string,value:unknown):boolean{
  // 保留旧版数字字号，损坏的对象或数组只回退该字段，不能影响其他偏好。
  if(typeof value!=='string'&&!(key==='fontSize'&&typeof value==='number'))return false;
  return OPTIONS[key as keyof Settings]?.includes(String(value))??false;
}
export function loadSettings():Settings {
  try{
    const raw: unknown=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}');
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return {...DEFAULT_SETTINGS};
    // 已确认 raw 是非数组对象，按键读取是安全的。
    const stored=raw as Record<string,unknown>;
    // 每个键要么取 OPTIONS 白名单里的字符串，要么取 DEFAULT_SETTINGS 的默认值；键集合与值域都由这两个常量限定。
    return Object.fromEntries(Object.entries(DEFAULT_SETTINGS).map(([key,value]) =>
      [key,isAllowed(key,stored[key])?String(stored[key]):value])) as unknown as Settings;
  }catch{return {...DEFAULT_SETTINGS};}
}
export function applySettings(settings: Settings) {
  const root=document.documentElement;
  const theme=settings.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):settings.theme;
  root.dataset.theme=theme;
  root.dataset.accent=settings.accent;
  root.dataset.font=settings.font;
  root.dataset.fontSize=settings.fontSize;
  root.dataset.density=settings.density;
  root.dataset.sidebar=settings.sidebar;
  root.dataset.motion=settings.motion;
  root.style.colorScheme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#171c21':'#f5f6f5');
}
// 设置面板的交互、持久化与多标签页同步由 src/components/SettingsPanel.jsx 和 src/useWorkbench.js 负责；
// 原生的设置页控制器 initSettings 已随 React 迁移移除（2026-11-22）。
