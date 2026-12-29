'use strict';
(() => {
  const data = window.UI_VAULT_DESIGN_RESOURCES;
  if (!Array.isArray(data)) return;
  const $ = s => document.querySelector(s);
  const results = $('#results'), count = $('#count'), query = $('#query');
  const filters = [...document.querySelectorAll('[data-kind]')];
  const favoriteIds = new Set(); // iframe sandbox 为不持久化环境，收藏只在当前页面会话有效
  const labels = {skill:'AI Skill',site:'设计网站',doc:'规范文档',tool:'组件与工具',book:'书籍'};
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons = {
    skill:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
    site:'M3 4H21V20H3ZM3 9H21M7 6.5h.1m3 0h.1',
    doc:'M6 2H14L19 7V22H6ZM14 2V7H19M9 11H16M9 15H14',
    book:'M2 4Q8 3 12 6Q16 3 22 4V19Q16 18 12 21Q8 18 2 19ZM12 6V21',
    tool:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 17.5H21M17.5 14V21',
    star:'M12 2L15 8.7L22 9.5L16.8 14.6L18.2 22L12 18.2L5.8 22L7.2 14.6L2 9.5L9 8.7Z',
    arrow:'M6 18L18 6M6 6H18V18'
  };
  function icon(name){
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
  }
  let active='all';
  const index=data.map(item=>({
    item,
    text:[item.title,item.source,item.summary,item.usage,item.topic,...item.tags].join(' ').toLocaleLowerCase()
  }));
  const totals=new Map(filters.map(btn=>[btn,btn.appendChild(document.createElement('span'))]));
  function card(item){
    const marked=favoriteIds.has(item.id);
    const tags=item.tags.slice(0,4).map(tag=>
      '<button type="button" data-tag="'+escape(tag)+'" aria-label="搜索标签 '+escape(tag)+'">'+escape(tag)+'</button>'
    ).join('');
    return '<article class="resource" role="listitem">'+
      '<div class="meta"><span class="kind" data-type="'+escape(item.kind)+'">'+icon(item.kind)+escape(labels[item.kind])+'</span><span>'+escape(item.source)+'</span></div>'+
      '<h2>'+escape(item.title)+'</h2><p class="desc">'+escape(item.summary)+'</p><p class="usage">适合：'+escape(item.usage)+'</p>'+
      '<div class="actions"><div class="tags">'+tags+'</div>'+
      '<a class="open" href="'+escape(item.url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="访问 '+escape(item.title)+' 原站">访问原站'+icon('arrow')+'</a>'+
      '<button class="star" type="button" data-fav="'+escape(item.id)+'" aria-label="'+(marked?'取消收藏 ':'收藏 ')+escape(item.title)+'" aria-pressed="'+marked+'">'+icon('star')+'</button></div></article>';
  }
  function render(){
    const terms=query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches=index.filter(({text})=>terms.every(term=>text.includes(term))).map(({item})=>item);
    const inGroup=(item,kind)=>kind==='all'||(kind==='favorite'?favoriteIds.has(item.id):item.kind===kind);
    const list=matches.filter(item=>inGroup(item,active));
    results.innerHTML=list.map(card).join('');
    const empty=$('#empty');
    empty.classList.toggle('hidden',list.length!==0);
    empty.textContent=active==='favorite'&&!favoriteIds.size
      ? '点击资料旁的星标，即可加入本次收藏。刷新页面后收藏会清空。'
      : '没有找到匹配的资料。试试减少关键词或切换分类。';
    count.textContent='匹配 '+list.length+' / '+data.length+' 条资料';
    filters.forEach(btn=>{
      const kind=btn.dataset.kind;
      btn.setAttribute('aria-pressed',String(kind===active));
      totals.get(btn).textContent=matches.filter(item=>inGroup(item,kind)).length;
    });
  }
  const views=[...document.querySelectorAll('[data-view]')];
  views.forEach(btn=>btn.addEventListener('click',()=>{
    views.forEach(other=>other.setAttribute('aria-pressed',String(other===btn)));
    results.classList.toggle('compact',btn.dataset.view==='compact');
  }));
  filters.forEach(btn=>btn.addEventListener('click',()=>{active=btn.dataset.kind;render()}));
  query.addEventListener('input',render);
  $('#clear').addEventListener('click',()=>{query.value='';active='all';render();query.focus()});
  results.addEventListener('click',event=>{
    const tag=event.target.closest('[data-tag]');
    if(tag){
      query.value=tag.dataset.tag;
      render();
      query.focus();
      return;
    }
    const button=event.target.closest('[data-fav]');
    if(!button)return;
    const id=button.dataset.fav;
    const slot=[...results.querySelectorAll('[data-fav]')].indexOf(button);
    if(favoriteIds.has(id))favoriteIds.delete(id);else favoriteIds.add(id);
    render();
    // On removal the card disappears in 本次收藏. Keep a predictable tab stop.
    const visible=results.querySelectorAll('[data-fav]');
    const next=visible[Math.min(slot,visible.length-1)];
    (next || filters.find(filter=>filter.dataset.kind===active)).focus();
  });
  const preselected=new URLSearchParams(location.search).get('kind');
  if(filters.some(btn=>btn.dataset.kind===preselected))active=preselected;
  render();
})();
