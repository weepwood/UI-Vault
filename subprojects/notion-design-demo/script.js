const $ = (sel) => document.querySelector(sel);
const icon = name => `<i data-lucide="${name}"></i>`;
const appContent = $('#page-content');
const breadcrumb = $('#breadcrumb');
function readNote(){try{return window.localStorage.getItem('notion-demo-notes')}catch{return null}}
const storedNote=readNote();
let noteSaved=storedNote!==null;
function noteStatus(){
  return noteSaved?'已保存到浏览器':'当前内容仅在本页保留。编辑时会尝试保存到此浏览器。';
}
function saveNote(value){try{window.localStorage.setItem('notion-demo-notes',value);return true}catch{return false}}
const state = {
  page: 'home', draft: '',
  tasks: [
    {label:'完善网站首页', done:true, date:'今天'},
    {label:'整理品牌设计规范', done:false, date:'明天'},
    {label:'准备周五团队分享', done:false, date:'周五'}
  ],
  notes: storedNote ?? '会议主题：新产品设计方向\n\n• 明确本周核心目标\n• 讨论新版组件库\n• 下周二进行设计评审'
};
const pageNames = {home:'团队主页',projects:'项目看板',notes:'会议笔记',wiki:'知识库'};
const escapeHtml = (v) => String(v).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
}
function taskHtml(item,i){return `<label class="todo-item ${item.done?'done':''}"><input type="checkbox" data-task="${i}" ${item.done?'checked':''}><span>${escapeHtml(item.label)}</span><em>${escapeHtml(item.date)}</em></label>`}
function switchPage(page){
  state.page=page;
  renderPage();
  const title=$('.page-title');
  title.tabIndex=-1;
  title.focus({preventScroll:true});
  title.scrollIntoView({block:'nearest'});
}
function renderPage(){
  breadcrumb.textContent=pageNames[state.page];
  document.querySelectorAll('.sidebar-link').forEach(b=>{const active=b.dataset.page===state.page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  const tasks=state.tasks.map(taskHtml).join('');
  const taskActions=`<button type="button" class="add-todo" id="add-task" aria-expanded="false" aria-controls="new-task">${icon('plus')} 添加新任务</button>
      <div id="new-task" class="task-form" role="group" aria-label="新增待办" hidden>
        <label for="task-name">新增待办</label>
        <input type="text" id="task-name" maxlength="80" placeholder="输入任务名称" aria-describedby="task-error" autocomplete="off" required>
        <button type="button" id="submit-task" class="btn btn-primary">添加</button>
        <button type="button" class="btn btn-ghost" id="cancel-task">取消</button>
        <p id="task-error" role="alert"></p>
      </div>`;
  const pages={
    home:`<div class="app-page"><div class="page-emoji">👋</div><h3 class="page-title">早上好，团队！</h3><p class="page-subtitle">新的想法从这里开始。一起让今天变得更有意义。</p><div class="app-grid"><button type="button" class="app-tile" data-target="projects"><span class="tile-icon" aria-hidden="true">🚀</span><strong>进行中的项目</strong><small>3 个项目进行中</small></button><button type="button" class="app-tile" data-target="notes"><span class="tile-icon" aria-hidden="true">📝</span><strong>团队会议记录</strong><small>每一次讨论都很重要</small></button><button type="button" class="app-tile" data-target="wiki"><span class="tile-icon" aria-hidden="true">📚</span><strong>知识与资源</strong><small>团队共同的知识库</small></button></div><div class="page-block"><h3>✅ 本周待办</h3>${tasks}${taskActions}</div></div>`,
    projects:`<div class="app-page"><div class="page-emoji">🗂️</div><h3 class="page-title">项目看板</h3><p class="page-subtitle">从最初的想法到最终交付，每一步都清晰可见。</p><div class="app-grid"><div class="app-tile"><div class="tile-icon">💡</div><strong>品牌视觉升级</strong><small>规划中 · 设计团队</small></div><div class="app-tile"><div class="tile-icon">🎨</div><strong>新版官网</strong><small>进行中 · 产品团队</small></div><div class="app-tile"><div class="tile-icon">✨</div><strong>组件库建设</strong><small>准备发布 · 开发团队</small></div></div><div class="page-block"><h3>项目任务</h3>${tasks}${taskActions}</div></div>`,
    notes:`<div class="app-page"><div class="page-emoji">📝</div><h3 class="page-title">会议笔记</h3><p class="page-subtitle">自由记录每一个好点子；支持浏览器存储时自动保存，否则仅保留当前页面会话。</p><textarea class="note-input" id="note-input" aria-label="编辑会议笔记" placeholder="开始输入会议笔记…">${escapeHtml(state.notes)}</textarea><div style="margin-top:12px"><span class="page-status" id="note-status" role="status" data-persisted="${noteSaved}">${noteStatus()}</span></div><div class="page-block"><h3>记录小技巧</h3><p class="page-subtitle">写下关键决策、下一步计划和负责人，让每次讨论都有结果。</p></div></div>`,
    wiki:`<div class="app-page"><div class="page-emoji">📚</div><h3 class="page-title">团队知识库</h3><p class="page-subtitle">让知识井井有条，重要信息总在需要的时候出现。</p><div class="app-grid"><div class="app-tile"><div class="tile-icon">🧭</div><strong>入职指南</strong><small>从这里开始</small></div><div class="app-tile"><div class="tile-icon">🎨</div><strong>设计规范</strong><small>品牌与组件</small></div><div class="app-tile"><div class="tile-icon">🛠️</div><strong>团队工作流</strong><small>协作最佳实践</small></div></div><div class="page-block"><h3>最近更新</h3><p class="page-subtitle">✳ 设计系统 v1.0<br>✳ 产品路线图<br>✳ 团队协作约定</p></div></div>`
  };
  appContent.innerHTML=pages[state.page];
  renderLucide(appContent);
  appContent.querySelectorAll('[data-target]').forEach(button=>{
    button.addEventListener('click',()=>switchPage(button.dataset.target));
  });
  appContent.querySelectorAll('[data-task]').forEach(input=>input.addEventListener('change',()=>{
    state.tasks[Number(input.dataset.task)].done=input.checked;
    input.closest('.todo-item').classList.toggle('done',input.checked);
  }));
  const form=$('#new-task');
  if(form){
    const add=$('#add-task'), field=$('#task-name');
    add.onclick=()=>{
      add.hidden=true;add.setAttribute('aria-expanded','true');
      form.hidden=false;field.value=state.draft;field.focus();
    };
    field.oninput=()=>{
      state.draft=field.value;
      field.removeAttribute('aria-invalid');
      $('#task-error').textContent='';
    };
    $('#cancel-task').onclick=()=>{
      state.draft='';field.value='';field.oninput();
      form.hidden=true;add.hidden=false;add.setAttribute('aria-expanded','false');add.focus();
    };
    form.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Escape'){$('#cancel-task').click();e.preventDefault()}
      if(e.key==='Enter'&&e.target===field){e.preventDefault();$('#submit-task').click()}
    };
    $('#submit-task').onclick=()=>{
      const label=field.value.trim();
      if(!label){
        field.setAttribute('aria-invalid','true');
        $('#task-error').textContent='请输入任务名称';
        field.focus();return;
      }
      state.tasks.push({label:label.slice(0,80),done:false,date:'新建'});
      state.draft='';renderPage();
      appContent.querySelectorAll('[data-task]')[state.tasks.length-1].focus();
      toast('任务已添加（仅当前页面）');
    };
  }
  $('#note-input')?.addEventListener('input',e=>{state.notes=e.target.value;const saved=saveNote(state.notes);noteSaved=saved;$('#note-status').dataset.persisted=String(saved);$('#note-status').textContent=saved?'✓ 已保存到浏览器':'当前预览仅保留会话内容，刷新后不会保存'});
}
document.querySelectorAll('.sidebar-link').forEach(btn=>{
  btn.title=pageNames[btn.dataset.page];
  btn.setAttribute('aria-label',btn.title);
  btn.addEventListener('click',()=>switchPage(btn.dataset.page));
});
const search=$('#workspace-search'), find=$('#find-page'), results=$('#workspace-results');
function updateResults(){
  results.replaceChildren();
  const query=find.value.trim().toLowerCase();
  for(const [id,name] of Object.entries(pageNames)){
    if(!(name+' '+id).includes(query))continue;
    const row=document.createElement('button');
    row.textContent=name;
    row.onclick=()=>{search.close();switchPage(id)};
    results.append(row);
  }
  if(!results.children.length){
    const empty=document.createElement('p');
    empty.setAttribute('role','status');empty.textContent='没有匹配页面，请换个关键词。';
    results.append(empty);
  }
}
function openSearch(){
  find.value='';updateResults();search.showModal();find.focus();
}
$('.sidebar-search').onclick=openSearch;
function closeSearch(){search.close();$('.sidebar-search').focus()}
$('#close-search').onclick=closeSearch;
search.addEventListener('cancel',e=>{e.preventDefault();closeSearch()});
find.oninput=updateResults;
search.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 const choices=[find,...results.querySelectorAll('button')];
 if(e.key==='Enter'&&e.target===find){e.preventDefault();choices[1]?.click()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();
  const delta=e.key==='ArrowUp'?-1:1;
  choices[(choices.indexOf(e.target)+choices.length+delta)%choices.length].focus();
 }
});
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.isComposing&&e.key.toLowerCase()==='k'){
    e.preventDefault();if(!info.open)search.open?closeSearch():openSearch();
  }
});
document.querySelectorAll('[data-action="get-started"]').forEach(btn=>btn.addEventListener('click',()=>{document.getElementById('workspace').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});toast('欢迎体验！点击模拟工作空间中的导航开始探索')}));
const info=$('#page-info'),more=$('#more-button'),proceed=$('#page-continue');
more.addEventListener('click',()=>{
  const notes=state.page==='notes',wiki=state.page==='wiki';
  const finished=state.tasks.filter(task=>task.done).length;
  $('#page-info-title').textContent=pageNames[state.page]+' · 页面信息';
  $('#page-info-summary').textContent=notes
    ? '当前笔记共 '+Array.from(state.notes).length+' 个字符。'
    : wiki?'入职指南、设计规范与团队工作流是三张知识分类样例。'
    : '本周待办已完成 '+finished+' / '+state.tasks.length+' 项。团队主页与项目看板共享此清单。';
  $('#page-info-storage').textContent=notes?noteStatus():wiki?'这是本地示例，未连接团队账户。':'任务只保留在当前页面，刷新后恢复初始内容。';
  proceed.textContent=notes?'继续编辑笔记':wiki?'搜索工作空间':state.draft?'继续填写待办':'添加待办';
  info.showModal();
  $('#close-info').focus();
});
function closeInfo(){info.close();more.focus({preventScroll:true})}
$('#close-info').onclick=closeInfo;
info.addEventListener('cancel',e=>{e.preventDefault();closeInfo()});
info.addEventListener('click',e=>{
  if(e.target!==info)return;
  const rect=info.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeInfo();
});
proceed.onclick=()=>{
  info.close();
  if(state.page==='notes')$('#note-input').focus();
  else if(state.page==='wiki')openSearch();
  else if($('#new-task').hidden)$('#add-task').click();
  else $('#task-name').focus();
};
['primary','secondary','ghost'].forEach(kind=>$('#'+kind+'-demo').addEventListener('click',()=>{$('#component-feedback').textContent=`已触发 ${kind==='primary'?'主要':kind==='secondary'?'次要':'轻量'}按钮 · 包含 Hover、Active 和 Focus 状态`;toast('按钮交互正常')}));
const mobileToggle=$('.mobile-toggle');const mobileNav=$('#mobile-nav');
mobileToggle.addEventListener('click',()=>{const open=mobileNav.hidden;mobileNav.hidden=!open;mobileToggle.setAttribute('aria-expanded',String(open))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!info.open&&!search.open&&!mobileNav.hidden){mobileNav.hidden=true;mobileToggle.setAttribute('aria-expanded','false');mobileToggle.focus()}});
mobileNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mobileNav.hidden=true;mobileToggle.setAttribute('aria-expanded','false')}));
renderPage();
