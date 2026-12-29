import {iconMarkup} from './icons.js';
import {isCatalogDemoPath,isCatalogHttps,isCatalogPath} from './catalog-runtime-validation.js';
import {getPreviewPolicy} from './preview-policy.js';
import {getSingleFilePath,isPrivateSourceAsset} from './source-files.js';
import type {CatalogAsset,CatalogLabels} from './catalog-types.js';

export const escapeHtml=(value:unknown):string=>String(value??'').replace(/[&<>"']/g,c=>
  // 正则保证 c 只会是这几个已登记的键，按名称查表后直接得到对应实体。
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[c]??c);
export const resolveAsset=(path:string):string=>new URL(path,document.baseURI).href;

function referenceVisual(asset:CatalogAsset):string {
  const safe=escapeHtml, repo=isCatalogHttps(asset.url) ? new URL(asset.url).pathname.replace(/^\/|\/$/g,'') : asset.id;
  return '<div class="reference-cover">'+
    '<span class="reference-overline"><span>项目参考</span><span>'+iconMarkup('git-branch')+' GitHub</span></span>'+
    '<strong class="reference-name">'+safe(asset.title)+'</strong>'+
    '<span class="reference-origin">'+safe(repo)+'</span></div>';
}
function visual(a:CatalogAsset,detail=false):string {
  const safe=escapeHtml;
  // 本仓 Demo 依旧优先运行真实界面，避免展示伪造的装饰封面。
  const cover=a.coverImage;
  if(isCatalogPath(cover,'media/')&&(!detail||a.source!=='local'))
    return '<img class="asset-cover-image" src="'+safe(resolveAsset(cover))+'" alt=""'+(a.source==='local'?' loading="lazy"':'')+'>';
  if(a.source==='local') {
    if(!isCatalogDemoPath(a.preview,a.privateSnapshot?a.id:undefined))return '<p>本地预览路径无效。</p>';
    const policy=getPreviewPolicy(a);
    return '<iframe class="'+(detail?'detail-frame':'card-preview')+'" '+(detail?'src':'data-src')+'="'+safe(resolveAsset(a.preview))+'" loading="lazy" sandbox="'+policy.sandbox+'"'+
      (policy.allow?' allow="'+safe(policy.allow)+'"':'')+(policy.allowFullScreen?' allowfullscreen':'')+' referrerpolicy="no-referrer" '+(detail?'':'tabindex="-1"')+' title="'+safe(a.title)+(detail?' 互动预览':' 预览')+'"></iframe>';
  }
  return referenceVisual(a);
}
export function cardMarkup(a:CatalogAsset,favorites:ReadonlySet<string>,labels:CatalogLabels):string {
  const safe=escapeHtml, liked=favorites.has(a.id);
  return '<article class="asset-card" data-id="'+safe(a.id)+'">'+
    '<div class="card-visual" data-cover="'+safe(a.cover||'style')+'">'+visual(a)+
    '<button type="button" class="card-open" data-open="'+safe(a.id)+'" aria-label="查看'+safe(a.title)+'的详细信息"></button>'+
    '<button type="button" class="card-favorite" data-favorite="'+safe(a.id)+'" aria-pressed="'+liked+'" aria-label="'+(liked?'取消收藏':'收藏')+safe(a.title)+'">'+iconMarkup('heart')+'</button></div>'+
    '<div class="card-bottom">'+
    '<div class="card-topline"><span>'+safe(labels[a.type]||a.type)+'</span><span class="card-origin">'+(a.curated?'手工实验 · '+(({draft:'待精调',refining:'精调中',stable:'已定稿'} as Record<string,string>)[a.curationStage??'']||'待精调'):a.source==='local'?'本站 Demo':'外部项目')+'</span></div>'+
    '<button type="button" class="card-title" data-open="'+safe(a.id)+'">'+safe(a.title)+'</button>'+
    '<p class="card-desc">'+safe(a.description)+'</p>'+
    '<div class="card-tech">'+a.technologies.slice(0,3).map(t=>'<span>'+safe(t)+'</span>').join('')+'</div></div></article>';
}
export function detailMarkup(a:CatalogAsset,favorites:ReadonlySet<string>,labels:CatalogLabels):string {
  const safe=escapeHtml, local=a.source==='local',liked=favorites.has(a.id);
  const repoURL=local&&!isPrivateSourceAsset(a)&&isCatalogDemoPath(a.code)?'https://github.com/weepwood/UI-Vault/blob/main/'+a.code:undefined;
  const canCopy=Boolean(getSingleFilePath(a));
  const sourceLinks=[
    ...(isCatalogHttps(a.originRepo)?[{label:'原始项目',href:a.originRepo}]:[]),
    ...(isCatalogHttps(a.sourceUrl)?[{label:'关键源码',href:a.sourceUrl}]:[]),
    ...(isCatalogHttps(a.siteUrl)?[{label:'在线演示',href:a.siteUrl}]:[])
  ];
  const notesBlock=(a.reuseNotes?.length||sourceLinks.length)?
    '<section class="detail-resource-notes" aria-label="跨仓库资源信息">'+
      (a.reuseNotes?.length?'<h3>可借鉴的设计点</h3><ul>'+a.reuseNotes.map(note=>'<li>'+safe(note)+'</li>').join('')+'</ul>':'')+
      (sourceLinks.length?'<div class="detail-origin-links">'+sourceLinks.map(link=>'<a href="'+safe(link.href)+'" target="_blank" rel="noopener noreferrer">'+safe(link.label)+iconMarkup('external-link')+'</a>').join('')+'</div>':'')+
    '</section>':'';
  const stageText=({draft:'待精调',refining:'精调中',stable:'已定稿'} as Record<string,string>)[a.curationStage??'']||'待精调';
  const tuningBlock=a.curated?'<section class="detail-resource-notes" aria-label="人工精调目标">'+
    '<h3>手工精调 · '+stageText+'</h3><ul>'+(a.tuningPoints??[]).map(t=>'<li>'+safe(t)+'</li>').join('')+'</ul>'+
    '<div class="detail-origin-links"><a href="https://github.com/weepwood/UI-Vault/blob/main/docs/CURATED-LABS.md" target="_blank" rel="noopener noreferrer">查看逐项精调指南 '+iconMarkup('external-link')+'</a></div></section>':'';
  const viewportControl = local ? '<div class="preview-toolbar"><span>预览宽度</span><div class="preview-options" role="group" aria-label="预览尺寸">'+
    '<button type="button" data-preview-size="fluid" aria-pressed="true">'+iconMarkup('maximize-2')+'<span>自适应</span></button>'+
    '<button type="button" data-preview-size="mobile" aria-pressed="false">'+iconMarkup('smartphone')+'<span>手机</span></button>'+
    '<button type="button" data-preview-size="tablet" aria-pressed="false">'+iconMarkup('tablet')+'<span>平板</span></button>'+
    '<button type="button" data-preview-size="desktop" aria-pressed="false">'+iconMarkup('monitor')+'<span>桌面</span></button></div></div>' : '';
  return '<span class="detail-eyebrow">'+safe(labels[a.type]||a.type)+' · '+(local?'本站 Demo':'外部参考')+'</span>'+
    '<h2 class="detail-title">'+safe(a.title)+'</h2><p class="detail-subtitle">'+safe(a.subtitle||'')+'</p>'+
    viewportControl+'<div class="detail-preview" '+(local?'data-preview-container="true"':'')+'>'+visual(a,true)+'</div><p class="detail-copy">'+safe(a.description)+'</p>'+
    '<div class="detail-tags">'+a.tags.map(t=>'<span class="detail-tag">'+safe(t)+'</span>').join('')+'</div>'+
    '<div class="detail-actions">'+
      (canCopy?'<button class="detail-button primary" type="button" data-copy="'+safe(a.id)+'">'+iconMarkup('code-xml')+'<span>复制 Demo 源码</span></button>':'')+
      (local?'<button class="detail-button" type="button" data-preview="'+safe(a.id)+'">'+iconMarkup('external-link')+'<span>单独打开预览</span></button>':
        isCatalogHttps(a.url)?'<a class="detail-button primary" target="_blank" rel="noopener noreferrer" href="'+safe(a.url)+'">'+iconMarkup('git-branch')+'<span>打开原始仓库</span>'+iconMarkup('external-link')+'</a>':'')+
      '<button class="detail-button" type="button" data-copy-link="true">'+iconMarkup('copy')+'<span>复制资源链接</span></button>'+
      '<button class="detail-button" type="button" data-detail-favorite="'+safe(a.id)+'" aria-pressed="'+liked+'">'+iconMarkup('heart')+'<span>'+(liked?'已收藏':'收藏')+'</span></button></div>'+
    '<div class="details-label">资源信息</div><div class="details-grid">'+
      '<div><small>资产类型</small><span>'+safe(labels[a.type]||a.type)+'</span></div>'+
      '<div><small>技术栈</small><span>'+safe(a.technologies.join(' / '))+'</span></div>'+
      '<div><small>收录时间</small><span>'+safe(a.created)+'</span></div>'+
      '<div><small>授权与来源</small><span>'+safe(a.license)+'</span></div></div>'+
    (repoURL?'<div class="details-label">源代码 <a href="'+safe(repoURL)+'" target="_blank" rel="noopener noreferrer" style="float:right;color:var(--accent)">在 GitHub 中查看 '+iconMarkup('external-link')+'</a></div>'+
      (canCopy?'<pre class="source-code" id="source-code">正在读取源码…</pre>':
        '<p class="detail-note">此 Demo 依赖多文件或构建工具，请通过 GitHub 查看完整实现。</p>'):
      local?'':'<p class="detail-note">本条目是原始仓库的设计索引。具体授权、运行方式与更新记录请以源项目为准。</p>')+notesBlock+tuningBlock;
}
