import {getPreviewPolicy} from './preview-policy.js';
import {isCatalogDemoPath,isCatalogHttps} from './catalog-runtime-validation.js';
import {getSingleFilePath,isPrivateSourceAsset} from './source-files.js';
import { iconMarkup } from './icons.js';
import { escapeHtml, resolveAsset } from './render.js';
import type {CatalogAsset,CatalogLabels,CurationStage} from './catalog-types.js';

const safe=escapeHtml;
const stageLabels:Record<CurationStage,string>={draft:'待精调',refining:'精调中',stable:'已定稿'};
// 固定的 emoji 池；通过项目 ID 生成稳定的伪随机索引，避免筛选、排序时图标跳变。
const PROJECT_EMOJIS=Object.freeze([
  '🌌','🪐','🌿','💠','🧩','🎐','🌈','🪄','🍀','🎨',
  '🔮','🪷','🧭','🎭','🛸','🌸','💎','✨','🌀','🎮',
  '🧪','🎲','🎧','📚','🌙','🦋','☀️','🪁','🧸','🚀'
]);
export function projectEmoji(id:unknown):string|undefined {
  let hash=2166136261;
  for(const char of String(id??''))hash=Math.imul(hash^(char.codePointAt(0)??0),16777619);
  return PROJECT_EMOJIS[(hash>>>0)%PROJECT_EMOJIS.length];
}

// 项目目录条目的副标题（不含搜索命中说明）：分类或精调阶段 · 可运行状态。
// React 的 ProjectRow 渲染它；纯函数便于在 Node 测试中直接验证。
export function projectRowSubtitle(asset:CatalogAsset,labels:CatalogLabels={}):string {
  const kind=asset.curated ? '手工精选 · '+(asset.curationStage&&stageLabels[asset.curationStage]||'待精调') : labels[asset.type]||asset.type;
  const status=asset.privateSnapshot?(asset.privateViews?.length?'真实运行':'源码档案'):asset.source==='local'?'可运行网页':asset.siteUrl?'在线预览':'外部项目';
  return kind+' · '+status;
}

// 来源可能同时登记在 url、originRepo、sourceUrl 和署名段。保留原地址及片段，按实际目标去重。
function linkKey(href:string){
  const url=new URL(href);
  return url.origin+url.pathname.replace(/\/$/,'')+url.search+url.hash;
}
export function projectSourceLinks(asset:CatalogAsset,credited=false){
  const links:{href:string;label:string}[]=[];
  if(isPrivateSourceAsset(asset))return links;
  const seen=new Set<string>();
  if(credited)for(const url of [asset.originRepo,asset.originDemoUrl])if(isCatalogHttps(url))seen.add(linkKey(url));
  const add=(href:string|undefined,label:string)=>{
    if(!isCatalogHttps(href))return;
    const key=linkKey(href);
    if(seen.has(key))return;
    seen.add(key);
    links.push({href,label});
  };
  if(asset.source==='local'){
    if(isCatalogDemoPath(asset.code))add('https://github.com/weepwood/UI-Vault/blob/main/'+asset.code,'本仓源码');
  }else add(asset.url,asset.url===asset.originRepo?'项目仓库':'原始项目');
  add(asset.originRepo,'来源仓库');
  if(isCatalogHttps(asset.sourceUrl)){
    const {hostname,pathname}=new URL(asset.sourceUrl);
    const code=hostname==='github.com'&&/^\/[^/]+\/[^/]+\/(?:blob|tree)\//.test(pathname)&&!/[.]md$/i.test(pathname);
    add(asset.sourceUrl,code?'关键源码':pathname==='/'?'项目网站':'参考资料');
  }
  add(asset.siteUrl,'在线站点');
  add(asset.originDemoUrl,'原版演示');
  return links;
}
function sourceAnchors(asset:CatalogAsset,credited=false,blocked=false){
  const links=projectSourceLinks(asset,credited);
  if(blocked&&isCatalogHttps(asset.siteUrl)){
    const siteKey=linkKey(asset.siteUrl);
    const item=links.find(link=>linkKey(link.href)===siteKey);
    if(item){
      item.label='在原站查看';
      links.splice(links.indexOf(item),1);
      links.unshift(item);
    }
  }
  return links.map(link=>
    '<a href="'+safe(link.href)+'" target="_blank" rel="noopener noreferrer">'+safe(link.label)+iconMarkup('external-link')+'</a>').join('');
}

// 只插入经过转义的目录文字、HTTPS 链接和自带图标。静态预览与工作台共享这一段。
export function referenceSheetMarkup(asset:CatalogAsset,blocked=false){
  const notes=asset.reuseNotes||[];
  const tech=[...new Set(asset.technologies||[])];
  return '<article class="reference-sheet" aria-label="外部项目参考">'+
    (blocked?'<div class="reference-warning" role="status">检测到原站限制嵌入，请在新标签页查看。</div>':'')+
    '<div class="reference-byline">'+iconMarkup('git-branch')+'外部参考</div>'+
    '<h2>'+safe(asset.title)+'</h2>'+
    (asset.description?'<p>'+safe(asset.description)+'</p>':'')+
    '<div class="reference-actions">'+sourceAnchors(asset,false,blocked)+'</div>'+
    (notes.length?'<section><h3>复用要点</h3><ol>'+notes.map(note=>'<li>'+safe(note)+'</li>').join('')+'</ol></section>':'')+
    '<dl>'+(tech.length?'<div><dt>技术</dt><dd>'+safe(tech.join(' · '))+'</dd></div>':'')+
    '<div><dt>许可</dt><dd>'+safe(asset.license||'请查阅来源项目')+'</dd></div></dl>'+
    (blocked?'':'<small>此处收录设计参考，尚未纳入可独立运行的网页 Demo。</small>')+'</article>';
}

export function projectInfoMarkup(asset:CatalogAsset,labels:CatalogLabels):string {
  if(isPrivateSourceAsset(asset))return '<p>'+safe(asset.description)+'</p><p>仅本地 · 版本与文件证据请在主预览区查看。不得视为可安装组件。</p>';
  const copyable=Boolean(getSingleFilePath(asset));
  const hasOriginCredit=Boolean(isCatalogHttps(asset.originRepo)&&asset.originName&&isCatalogHttps(asset.originDemoUrl));
  // 仅 Liquid Orb 的已登记改编使用编辑器署名。其他来源的许可见下方资产元数据。
  const orb=(asset.id==='liquid-orb'||asset.id==='liquid-orb-thinking-dialog')&&asset.originRepo==='https://github.com/LerSent001/orb';
  const originLabel=orb?'原版编辑器':'原版演示';
  // External links belong to the parent ProjectDialog, never the sandboxed iframe.
  // The catalog validator restricts originRepo and originDemoUrl to HTTPS URLs.
  const credit=hasOriginCredit?
    '<div class="project-credit" aria-label="原版项目来源"><span>'+(orb?'基于':'来源')+'</span>'+
    '<a href="'+safe(asset.originRepo)+'" target="_blank" rel="noopener noreferrer" title="打开原版项目仓库">'+safe(asset.originName)+'</a>'+
    (orb&&/\bMIT\b/.test(asset.license)?'<span>改编 · MIT ·</span>':'')+
    '<a href="'+safe(asset.originDemoUrl)+'" target="_blank" rel="noopener noreferrer" title="打开'+originLabel+'">'+originLabel+iconMarkup('external-link')+'</a></div>':'';
  return '<p>'+safe(asset.description)+'</p>'+credit+
    '<dl class="meta-grid">'+
      '<div><dt>分类</dt><dd>'+safe(labels[asset.type]||asset.type)+'</dd></div>'+
      '<div><dt>技术</dt><dd>'+safe((asset.technologies||[]).join(' / '))+'</dd></div>'+
      '<div><dt>收录日期</dt><dd>'+safe(asset.created)+'</dd></div>'+
      '<div><dt>许可</dt><dd>'+safe(asset.license)+'</dd></div></dl>'+
    '<div class="tag-list">'+(asset.tags||[]).map(tag=>'<span>'+safe(tag)+'</span>').join('')+'</div>'+
    ((asset.reuseNotes?.length||asset.tuningPoints?.length)?'<ul class="reuse-notes">'+
      [...(asset.reuseNotes||[]),...(asset.tuningPoints||[])].map(note=>'<li>'+safe(note)+'</li>').join('')+'</ul>':'')+
    '<div class="project-links">'+sourceAnchors(asset,hasOriginCredit)+
    (copyable?'<button type="button" data-copy="'+safe(asset.id)+'">'+iconMarkup('code-xml')+'复制单文件源码</button>':'')+
    '<button type="button" data-copy-link="true">'+iconMarkup('copy')+'复制项目链接</button></div>';
}

// 本地 Demo 优先显示可操作的真实网页。外部项目只有核实 siteUrl 才尝试嵌入。
// 没有可嵌入的站点时展示来源说明，不使用虚构的网站截图。
export function projectPreviewMarkup(asset:CatalogAsset):string {
  const title=safe(asset.title);
  const policy=getPreviewPolicy(asset);
  const allow=policy.allow?' allow="'+safe(policy.allow)+'"':'';
  if(asset.source==='local') {
    if(!isCatalogDemoPath(asset.preview,asset.privateSnapshot?asset.id:undefined))return '<p>本地预览路径无效。</p>';
    return '<iframe class="live-frame" data-preview-frame="local" title="'+title+' 的可交互预览"'+
      ' src="'+safe(resolveAsset(asset.preview))+'"'+allow+
      ' sandbox="'+policy.sandbox+'"'+(policy.allowFullScreen?' allowfullscreen':'')+
      ' referrerpolicy="no-referrer"></iframe>';
  }
  if(isCatalogHttps(asset.siteUrl)) {
    return '<iframe class="live-frame" data-preview-frame="external" title="'+title+' 的外部网站"'+
      (asset.externalLinkBridge===true?' data-external-link-bridge="true"':'')+
      ' src="'+safe(asset.siteUrl)+'"'+allow+' sandbox="'+policy.sandbox+
      '" referrerpolicy="no-referrer"></iframe>';
  }
  return '<div class="reference-scroll" tabindex="0">'+referenceSheetMarkup(asset)+'</div>';
}
