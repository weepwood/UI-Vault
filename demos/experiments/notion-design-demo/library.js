const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>[...root.querySelectorAll(q)];
const icon=(name)=>`<i data-lucide="${name}"></i>`;
const block=(id,title,desc,meta,content)=>`<section class="library-block" id="${id}"><div class="block-head"><div><h2>${title}</h2><p>${desc}</p></div><span class="block-meta">${meta}</span></div>${content}</section>`;
const surface=(html,classes='')=>`<div class="preview-surface ${classes}">${html}</div>`;
let toastTimeout;
function notify(value){const node=$('#toast');node.textContent=value;node.classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>node.classList.remove('visible'),2600)}
const page=document.body.dataset.libraryPage;
function storeRead(key){try{return window.localStorage.getItem(key)}catch{return null}}
function storeWrite(key,value){try{window.localStorage.setItem(key,value);return true}catch{return false}}
function storeRemove(key){try{window.localStorage.removeItem(key);return true}catch{return false}}
function storageAvailable(){try{return Boolean(window.localStorage)}catch{return false}}
function components(){return [
block('buttons','按钮 Buttons','四种视觉优先级，覆盖尺寸、禁用和加载状态。','01 / ACTIONS',surface(`<div class="demo-stack"><div><span class="demo-subtitle">VARIANTS</span><div class="demo-row"><button class="lib-btn primary" data-demo="主要操作">${icon('plus')} 创建页面</button><button class="lib-btn secondary" data-demo="次要操作">次要操作 ${icon('arrow-right')}</button><button class="lib-btn outline" data-demo="轮廓按钮">轮廓按钮</button><button class="lib-btn ghost" data-demo="轻量操作">${icon('more-horizontal')} 轻量操作</button><button class="lib-btn danger" data-demo="危险操作">${icon('trash-2')} 删除</button></div></div><div><span class="demo-subtitle">SIZES & STATES</span><div class="demo-row"><button class="lib-btn primary small" data-demo="小尺寸">Small</button><button class="lib-btn primary" data-demo="标准尺寸">Default</button><button class="lib-btn primary large" data-demo="大尺寸">Large ${icon('arrow-right')}</button><button class="lib-btn primary" disabled>Disabled</button><button class="lib-btn secondary" id="loading-button">${icon('loader-circle')} Loading demo</button><button class="lib-btn outline icon-only" aria-label="设置" data-demo="图标按钮">${icon('settings')}</button></div></div></div>`)),
block('forms','输入控件 Forms','标准输入、搜索、选择框与表单验证。','02 / INPUTS',`<div class="demo-grid"><div class="demo-card"><h3>文本输入</h3><p>带标签、辅助文字和输入状态。</p><div class="demo-stack"><div class="lib-field"><label for="demo-name">工作空间名称</label><input class="lib-input" id="demo-name" placeholder="例如：Acme Design" maxlength="50"><small>最多 50 个字符</small></div><div class="lib-field"><label for="demo-email">电子邮箱</label><input class="lib-input" id="demo-email" type="email" aria-describedby="email-hint" placeholder="you@example.com" aria-invalid="false"><small id="email-hint">输入有效邮箱地址</small></div><div class="lib-field"><label for="demo-disabled">禁用状态</label><input class="lib-input" id="demo-disabled" value="不可编辑" disabled></div></div></div><div class="demo-card"><h3>搜索与选择</h3><p>为不同密度的表单提供统一样式。</p><div class="demo-stack"><div class="lib-field"><label for="demo-search">搜索</label><div class="input-with-icon">${icon('search')}<input id="demo-search" class="lib-input" placeholder="搜索内容或标签"></div></div><div class="lib-field"><label for="demo-role">成员角色</label><select id="demo-role" class="lib-select"><option>管理员</option><option>编辑者</option><option>访客</option></select></div><div class="lib-field"><label for="demo-description">描述</label><textarea id="demo-description" class="lib-textarea" placeholder="添加一段简短的描述..."></textarea></div><div><button class="lib-btn primary" id="save-demo">${icon('check')} 保存设置</button></div></div></div></div>`),
block('selection','选择与切换 Selection','单选、多选和开关状态。','03 / CONTROLS',surface(`<div class="demo-grid"><div class="demo-stack"><span class="demo-subtitle">CHECKBOXES / RADIO</span><label class="lib-checkbox"><input type="checkbox" checked> 启用任务提醒</label><label class="lib-checkbox"><input type="checkbox"> 共享到团队空间</label><label class="lib-checkbox"><input type="checkbox" disabled> 系统限定设置</label><div class="demo-row"><label class="lib-radio"><input type="radio" name="viewmode" value="list" checked> 列表</label><label class="lib-radio"><input type="radio" name="viewmode" value="grid"> 网格</label><label class="lib-radio"><input type="radio" name="viewmode" value="board"> 看板</label></div></div><div class="demo-stack"><span class="demo-subtitle">SWITCHES</span><label class="switch-label"><button class="lib-switch" role="switch" aria-checked="true" aria-label="启用通知"></button> 启用通知</label><label class="switch-label"><button class="lib-switch" role="switch" aria-checked="false" aria-label="允许访客评论"></button> 允许访客评论</label><label class="switch-label"><button class="lib-switch" role="switch" aria-checked="false" disabled aria-label="禁用演示"></button> 管理员限定</label></div></div>`)),
block('navigation','导航 Navigation','可切换的分段选项卡及下拉菜单。','04 / NAVIGATION',surface(`<div class="demo-stack"><div><span class="demo-subtitle">TABS</span><div class="lib-tabs" role="tablist" aria-label="内容视图"><button class="lib-tab" role="tab" aria-selected="true" data-tab="overview">${icon('layout-dashboard')} 概览</button><button class="lib-tab" role="tab" aria-selected="false" data-tab="activity">${icon('clock')} 动态</button><button class="lib-tab" role="tab" aria-selected="false" data-tab="members">${icon('users')} 成员</button></div><p id="tab-result" class="preview-label" role="tabpanel" tabindex="0">这是项目概览视图。</p></div><div><span class="demo-subtitle">DROPDOWN MENU</span><div class="lib-menu-wrap"><button class="lib-btn outline" id="menu-trigger" aria-controls="demo-menu" aria-expanded="false" aria-haspopup="true">页面操作 ${icon('chevron-down')}</button><div class="lib-pop-menu" id="demo-menu" role="menu" aria-labelledby="menu-trigger" hidden><button data-menu-action="复制链接">${icon('copy')} 复制链接</button><button data-menu-action="重命名">${icon('file-text')} 重命名</button><button data-menu-action="邀请成员">${icon('users')} 邀请成员</button><hr><button class="danger-text" data-menu-action="删除页面">${icon('trash-2')} 删除页面</button></div></div></div></div>`)),
block('data','卡片与标记 Data display','圆角卡片、胶囊标签、人员头像及内容组合。','05 / DISPLAY',`<div class="demo-grid"><div class="demo-card"><span class="lib-tag tag-blue">${icon('circle-dot')} 进行中</span><h3 style="margin-top:15px">设计系统建设</h3><p>整理颜色、字体、组件和交互状态，保持视觉规范一致。</p><div class="demo-row" style="justify-content:space-between"><div class="avatar-group"><span class="lib-avatar">L</span><span class="lib-avatar" style="background:#ffe5c5;color:#8e5320">M</span><span class="lib-avatar" style="background:#d5f0e1;color:#26754a">Y</span></div><span style="font-size:11px;color:var(--muted)">${icon('calendar')} 11 月 28 日</span></div></div><div class="demo-card"><h3>状态与标签</h3><p>彩色仅用于表达局部语义，不取代整体信息架构。</p><div class="demo-row"><span class="lib-tag tag-muted">草稿</span><span class="lib-tag tag-blue">${icon('clock')} 进行中</span><span class="lib-tag tag-green">${icon('check')} 已完成</span><span class="lib-tag tag-violet">${icon('sparkles')} 新功能</span><span class="lib-tag tag-amber">待审核</span><span class="lib-tag tag-coral">阻塞</span></div></div></div>`),
block('feedback','反馈与浮层 Feedback','提示消息、模态框及错误反馈。','06 / FEEDBACK',`<div class="demo-grid"><div class="demo-card"><h3>提示与警告</h3><div class="demo-stack"><div class="lib-alert info">${icon('info')}<div><strong>提示信息</strong>该页面的更改会自动保存。</div></div><div class="lib-alert success">${icon('check-circle')}<div><strong>操作成功</strong>所有数据已同步。</div></div><div class="lib-alert warning">${icon('alert-triangle')}<div><strong>需要关注</strong>有一项任务即将到期。</div></div><div class="lib-alert error">${icon('alert-circle')}<div><strong>操作失败</strong>请检查输入后重试。</div></div></div></div><div class="demo-card"><h3>模态框与 Toast</h3><p>支持 Escape 关闭、焦点恢复与背景点击关闭。</p><div class="demo-row"><button class="lib-btn primary" id="open-dialog">${icon('plus')} 创建项目</button><button class="lib-btn outline" id="show-toast">${icon('bell')} 显示通知</button></div><div class="lib-empty">${icon('folder')}<h3>还没有内容</h3><p>从创建第一个项目开始。</p><button class="lib-btn secondary" id="empty-create">${icon('plus')} 新建项目</button></div></div></div>`)
].join('')}
function patterns(){return [
block('task-flow','任务管理工作流','支持状态筛选、勾选任务和新增任务。','01 / WORKFLOW',surface(`<div class="pattern-toolbar"><h3>${icon('check-circle')} 今日任务</h3><button class="lib-btn primary small" id="add-flow-task">${icon('plus')} 添加任务</button></div><div class="pattern-toolbar"><div class="lib-tabs" role="group" aria-label="任务筛选"><button class="lib-tab" data-filter="all" aria-pressed="true">全部</button><button class="lib-tab" data-filter="open" aria-pressed="false">未完成</button><button class="lib-tab" data-filter="done" aria-pressed="false">已完成</button></div><small id="task-count" role="status" style="color:var(--muted)"></small></div><div id="pattern-tasks" class="pattern-list"></div>`)),
block('command','命令面板 Command palette','桌面端按 Ctrl/⌘ + K 快速打开，支持搜索和键盘操作。','02 / SHORTCUTS',surface(`<div class="demo-row"><button class="lib-btn outline" id="open-command">${icon('command')} 打开命令面板 <kbd>⌘ K</kbd></button><span style="font-size:12px;color:var(--muted)">搜索组件页面、设计令牌和演示区域。</span></div>`)),
block('search-state','实时搜索 Search states','模拟常见的“输入 → 筛选 → 空状态”流程。','03 / SEARCH',surface(`<div class="input-with-icon" style="max-width:420px">${icon('search')}<input class="lib-input" id="library-filter" type="search" aria-label="搜索项目" placeholder="搜索项目名称..."></div><div id="search-results" class="demo-grid cols3" style="margin-top:14px"></div>`)),
block('settings','设置模式 Preferences','支持浏览器存储时保留设置；受限预览仅保留当前会话。','04 / SETTINGS',`<div class="demo-grid"><div class="demo-card"><h3>外观偏好</h3><p>演示控件状态如何被存储并恢复。<span id="storage-note" role="status"></span></p><div class="demo-stack"><label class="switch-label"><button class="lib-switch" role="switch" data-preference="hints" aria-checked="true"></button> 显示操作提示</label><label class="switch-label"><button class="lib-switch" role="switch" data-preference="sounds" aria-checked="false"></button> 提示音（演示开关）</label><button class="lib-btn secondary" id="reset-preferences">${icon('settings')} 重置设置</button></div></div><div class="demo-card"><h3>确认操作</h3><p>破坏性动作需要二次确认，避免误触。</p><div class="demo-row"><button class="lib-btn danger" id="clear-flow-tasks">${icon('trash-2')} 清空演示任务</button><button class="lib-btn outline" id="restore-flow-tasks">${icon('check')} 恢复示例任务</button><button class="lib-btn secondary" id="undo-flow-tasks" disabled>撤销上次替换</button></div><p class="lib-note">清空或恢复后，下一次修改任务前可在当前页面撤销。</p></div></div>`)
].join('')}
const colors=[['Primary','#0075DE'],['Pressed','#005BAB'],['Tint','#E6F3FE'],['Ink','#000000'],['Warm','#F6F5F4'],['Graphite','#615D59'],['Muted','#A39E98'],['Hairline','#DFDCD9'],['Amber','#FFB110'],['Lavender','#EADBFA'],['Coral','#F64932'],['Success','#1AAE39']];
const iconNames=['home','search','menu','settings','bell','calendar','clock','file-text','book-open','folder','layout-dashboard','users','user-round','check','check-circle','x','plus','more-horizontal','chevron-down','arrow-right','arrow-up-right','external-link','copy','download','upload','trash-2','info','alert-circle','heart','star','sparkles','sun','moon','monitor','smartphone','sliders-horizontal','palette','type','component','command','layers','filter','send'];
function tokens(){return [
block('color-tokens','色彩 Colors','点击色块复制 HEX 值。颜色使用与原始设计描述一致。','01 / COLOR',`<div class="lib-color-row">${colors.map(([name,hex])=>`<button class="lib-swatch" data-color="${hex}" title="复制 ${hex}"><div class="swatch-color" style="background:${hex}"></div><strong>${name}</strong><small>${hex}</small></button>`).join('')}</div>`),
block('type-tokens','文字 Typography','大标题使用紧凑字距；正文字阶保持易读。','02 / TYPE',surface(`<div class="lib-type-display" style="margin-bottom:30px">Make it happen.</div><div class="lib-type-row"><small>Display · 96</small><strong style="font-size:clamp(32px,5.5vw,60px);font-weight:600;letter-spacing:-.048em;line-height:1.05">Ideas start here.</strong><small>600 / 1.05 / -4.6px</small></div><div class="lib-type-row"><small>Heading · 54</small><strong style="font-size:clamp(27px,4vw,44px);font-weight:700;letter-spacing:-1.875px;line-height:1.05">组织每一个好想法。</strong><small>700 / 1.05 / -1.875px</small></div><div class="lib-type-row"><small>Title · 22</small><strong style="font-size:22px;letter-spacing:-.25px">清晰、简单、有序</strong><small>700 / 1.25 / -.25px</small></div><div class="lib-type-row"><small>Body · 16</small><span style="font-size:16px;line-height:1.5">好的设计让内容成为真正的主角。</span><small>400 / 1.5 / normal</small></div><div class="lib-type-row"><small>Caption · 12</small><span style="font-size:12px;font-weight:500;letter-spacing:.125px">SECTION LABEL · 辅助说明</span><small>500 / 1.35 / +.125px</small></div>`)),
block('shape-tokens','圆角与阴影 Geometry','4px、8px、12px 与全圆角，搭配轻量多层阴影。','03 / SHAPE',`<div class="demo-grid cols3"><div class="demo-card"><div style="height:76px;background:#f6f5f4;border:1px solid #e7e4e0;border-radius:4px;margin-bottom:15px"></div><h3>4px · XS</h3><p>轻量控件与悬浮菜单项</p></div><div class="demo-card"><div style="height:76px;background:#e6f3fe;border-radius:8px;margin-bottom:15px"></div><h3>8px · SM</h3><p>交互按钮、输入控件</p></div><div class="demo-card"><div style="height:76px;background:white;border:1px solid #eee;border-radius:12px;box-shadow:0 1px 2px #00000005,0 3px 8px #00000008,0 15px 38px #0000000a,0 36px 89px #0000000b;margin-bottom:15px"></div><h3>12px · MD</h3><p>容器与内容展示卡片</p></div></div>`),
block('icons','图标 Icons · Lucide','点击复制图标名称。全部为本地内置的 Lucide SVG 描边图标。','04 / ICONOGRAPHY',`<div class="lib-icon-grid">${iconNames.map(name=>`<button class="lib-icon-cell" data-icon-name="${name}" title="复制 ${name}">${icon(name)}<span>${name}</span></button>`).join('')}</div><p class="lib-note">Lucide 图标采用 24×24 viewBox、1.8px 描边、圆角端点。查看 <a href="https://lucide.dev/icons/" target="_blank" rel="noopener" style="color:#0075de">Lucide 图标目录 ${icon('external-link')}</a></p>`),
block('principles','设计原则 Principles','将规范中的主要视觉规律转为可复用的约束。','05 / RULES',`<div class="demo-grid"><div class="demo-card"><h3>${icon('type')} 通过字体建立层次</h3><p>采用明显的字阶、紧凑的标题字距，不依赖色彩或额外容器制造层次。</p></div><div class="demo-card"><h3>${icon('palette')} 克制的强调色</h3><p>黑、白与暖灰构成主要骨架，蓝色聚焦 CTA 与键盘焦点，其他色彩只修饰局部。</p></div><div class="demo-card"><h3>${icon('layers')} 轻量的空间感</h3><p>用细描边和弱阴影区分内容；轻量悬浮面板要避免厚重阴影。</p></div><div class="demo-card"><h3>${icon('mouse-pointer-2')} 可用的交互</h3><p>所有可点击元素都有清晰的焦点反馈，支持键盘和减少动画偏好。</p></div></div>`)
].join('')}
$('#library-content').innerHTML=page==='components'?components():page==='patterns'?patterns():tokens();
renderLucide($('#library-content'));
const mobileToggle=$('.mobile-toggle'),mobileNav=$('#mobile-nav');
mobileToggle?.addEventListener('click',()=>{const open=mobileNav.hidden;mobileNav.hidden=!open;mobileToggle.setAttribute('aria-expanded',String(open))});
function closeMenu(){const m=$('#demo-menu');if(m)m.hidden=true;const t=$('#menu-trigger');if(t)t.setAttribute('aria-expanded','false')}
// Native dialogs remain keyboard accessible inside the workbench sandbox.
const dialog=document.createElement('dialog');
dialog.className='lib-dialog';
dialog.id='library-dialog';
dialog.setAttribute('aria-labelledby','dialog-heading');
dialog.setAttribute('aria-describedby','dialog-description');
dialog.innerHTML=`<div class="lib-dialog-panel">
  <div class="dialog-top"><h2 id="dialog-heading"></h2><button type="button" id="close-dialog" aria-label="关闭">${icon('x')}</button></div>
  <p id="dialog-description"></p>
  <div class="lib-field">
    <label for="project-title"></label>
    <input class="lib-input" id="project-title" maxlength="80" autocomplete="off" aria-describedby="dialog-error" required>
    <p id="dialog-error" role="alert"></p>
  </div>
  <div class="dialog-actions">
    <button class="lib-btn outline" type="button" id="cancel-dialog">取消</button>
    <button class="lib-btn primary" type="button" id="confirm-dialog"></button>
  </div>
</div>`;
document.body.append(dialog);
renderLucide(dialog);
const field=$('#project-title'), feedback=$('#dialog-error');
let opener=null, accept=null;
function closeDialog(){
  dialog.close();
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=accept=null;
}
function clearError(){
  field.removeAttribute('aria-invalid');
  feedback.textContent='';
}
function ask(trigger,{title,detail,label,placeholder,action},submit){
  opener=trigger;accept=submit;
  $('#dialog-heading').textContent=title;
  $('#dialog-description').textContent=detail;
  $('#confirm-dialog').textContent=action;
  $('#confirm-dialog').className='lib-btn '+(label?'primary':'danger');
  field.closest('.lib-field').hidden=!label;
  field.disabled=!label;field.value='';field.placeholder=placeholder||'';
  field.labels[0].textContent=label||'';
  clearError();dialog.showModal();
  (label?field:$('#cancel-dialog')).focus();
}
function openDialog(event){
  ask(event.currentTarget,{title:'创建新项目',detail:'为你的下一个想法创建一个空间。',label:'项目名称',placeholder:'例如：网站重设计',action:'创建项目'},
    name=>notify('已创建演示项目：'+name));
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog()});
$('#close-dialog').onclick=$('#cancel-dialog').onclick=closeDialog;
field.oninput=clearError;
field.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('#confirm-dialog').click()}
};
$('#confirm-dialog').onclick=()=>{
  const name=field.value.trim();
  if(!field.disabled&&!name){
    feedback.textContent='请输入'+field.labels[0].textContent;
    field.setAttribute('aria-invalid','true');field.focus();return;
  }
  const submit=accept;
  closeDialog();submit?.(name);
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if($('#demo-menu')&&!$('#demo-menu').hidden){closeMenu();$('#menu-trigger').focus()}
  if(!mobileNav.hidden){mobileNav.hidden=true;mobileToggle.setAttribute('aria-expanded','false');mobileToggle.focus()}
});
if(page==='components'){
$$('[data-demo]').forEach(b=>b.addEventListener('click',()=>notify(`已触发：${b.dataset.demo}`)));
$('#loading-button').addEventListener('click',e=>{const b=e.currentTarget;b.disabled=true;b.innerHTML=`${icon('loader-circle')} 正在加载...`;renderLucide(b);$('.lucide',b).classList.add('spin-icon');setTimeout(()=>{b.disabled=false;b.innerHTML=`${icon('check')} 加载完成`;renderLucide(b);notify('模拟操作已完成')},1100)});
$('#demo-email').addEventListener('input',e=>{const value=e.target.value;const invalid=value.length>0&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);e.target.setAttribute('aria-invalid',String(invalid));$('#email-hint').textContent=invalid?'请输入有效的邮箱地址':'输入有效邮箱地址';$('#email-hint').classList.toggle('hint-error',invalid)});
$('#save-demo').addEventListener('click',()=>{if($('#demo-email').getAttribute('aria-invalid')==='true')notify('邮箱格式不正确');else notify('设置已保存（演示）')});
$$('.lib-switch').forEach(sw=>sw.addEventListener('click',()=>sw.setAttribute('aria-checked',String(sw.getAttribute('aria-checked')!=='true'))));
const tabs=$$('[data-tab]');
function activateTab(tab){
  for(const item of tabs){
    item.setAttribute('aria-selected',String(item===tab));
    item.tabIndex=item===tab?0:-1;
  }
  $('#tab-result').setAttribute('aria-labelledby',tab.id);
  $('#tab-result').textContent={overview:'这是项目概览视图。',activity:'这里展示最近的项目动态。',members:'这里展示团队成员列表。'}[tab.dataset.tab];
}
function navigate(event,items,forward,back){
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const i=items.indexOf(event.target);
  const next=({Home:0,End:items.length-1,[forward]:(i+1)%items.length,[back]:(i+items.length-1)%items.length})[event.key];
  if(!Number.isInteger(next))return;
  event.preventDefault();items[next].focus();return items[next];
}
for(const tab of tabs){
  tab.id='demo-tab-'+tab.dataset.tab;
  tab.setAttribute('aria-controls','tab-result');
  tab.onclick=()=>activateTab(tab);
  tab.onkeydown=e=>{const next=navigate(e,tabs,'ArrowRight','ArrowLeft');if(next)activateTab(next)};
}
activateTab(tabs[0]);
const trigger=$('#menu-trigger'), menu=$('#demo-menu'), actions=$$('[data-menu-action]');
function openMenu(index){menu.hidden=false;trigger.setAttribute('aria-expanded','true');actions[index].focus()}
trigger.onclick=()=>menu.hidden?openMenu(0):closeMenu();
trigger.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openMenu(e.key==='ArrowDown'?0:actions.length-1)}
};
for(const button of actions){
  button.setAttribute('role','menuitem');button.tabIndex=-1;
  button.onclick=()=>{closeMenu();trigger.focus();notify('已选择：'+button.dataset.menuAction)};
}
menu.onkeydown=e=>{
  if(e.key==='Tab'){closeMenu();trigger.focus();return}
  navigate(e,actions,'ArrowDown','ArrowUp');
};
document.addEventListener('click',e=>{if(!e.target.closest('.lib-menu-wrap'))closeMenu()});
$('#open-dialog').addEventListener('click',openDialog);$('#empty-create').addEventListener('click',openDialog);$('#show-toast').addEventListener('click',()=>notify('这是一条交互式 Toast 消息'));
}
if(page==='tokens'){
 let request=0;
 for(const el of $$('[data-color],[data-icon-name]')){
   el.onclick=async()=>{
     const current=++request;
     const value=el.dataset.color||el.dataset.iconName;
     try{
       await navigator.clipboard.writeText(value);
       if(current===request)notify('已复制 '+value);
     }catch{
       if(current!==request)return;
       const selection=getSelection();
       selection.removeAllRanges();
       selection.selectAllChildren(el.querySelector('small,span'));
       notify('已选中 '+value+'，请手动复制');
     }
   };
 }
}
if(page==='patterns'){
const originalTasks=[{name:'审查主页视觉细节',done:true,tag:'设计'},{name:'检查移动端响应式布局',done:false,tag:'开发'},{name:'完成组件演示页面',done:false,tag:'设计'},{name:'准备设计系统说明',done:false,tag:'文档'}];
function readTasks(){try{const v=JSON.parse(storeRead('nd-tasks'));return Array.isArray(v)&&v.every(t=>t&&typeof t.name==='string'&&typeof t.done==='boolean'&&typeof t.tag==='string')?v:structuredClone(originalTasks)}catch{return structuredClone(originalTasks)}}
let tasks=readTasks(),taskFilter='all',previousTasks=null;
const undoTasks=$('#undo-flow-tasks');
function keepPrevious(snapshot){
 previousTasks=snapshot;
 undoTasks.disabled=!snapshot;
}
undoTasks.onclick=()=>{
 if(!previousTasks)return;
 tasks=previousTasks;
 keepPrevious(null);
 const saved=persist();
 $('[data-filter="all"]').click();
 $('#restore-flow-tasks').focus();
 notify(saved?'已撤销任务替换':'已撤销任务替换（仅当前会话）');
};
function persist(){return storeWrite('nd-tasks',JSON.stringify(tasks))}
function renderTasks(){const items=tasks.map((task,i)=>({...task,i})).filter(t=>taskFilter==='all'||(taskFilter==='done'?t.done:!t.done));$('#task-count').textContent=`${tasks.filter(t=>t.done).length} / ${tasks.length} 已完成`;$('#pattern-tasks').innerHTML=items.length?items.map(t=>`<label class="pattern-task ${t.done?'done':''}"><input type="checkbox" data-task-index="${t.i}" ${t.done?'checked':''}><span class="task-name"></span><span class="lib-tag tag-muted"></span><small>${t.done?'已完成':'待处理'}</small></label>`).join(''):`<div class="lib-empty">${icon('folder')}<h3>没有符合条件的任务</h3><p>试试切换筛选条件。</p></div>`;$$('.pattern-task').forEach(el=>{const t=tasks[Number(el.querySelector('input').dataset.taskIndex)];$('.task-name',el).textContent=t.name;$('.lib-tag',el).textContent=t.tag});renderLucide($('#pattern-tasks'));$$('[data-task-index]').forEach(el=>el.addEventListener('change',()=>{const index=Number(el.dataset.taskIndex);
 const slot=$$('[data-task-index]').indexOf(el);
 keepPrevious(null);tasks[index].done=el.checked;persist();renderTasks();
 const rest=$$('[data-task-index]');
 (rest[Math.min(slot,rest.length-1)]||$('[data-filter][aria-pressed=true]')).focus()}))}
renderTasks();$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{taskFilter=btn.dataset.filter;$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));renderTasks()}));
$('#add-flow-task').onclick=event=>{
 ask(event.currentTarget,{title:'新增任务',detail:'新任务会加入待处理列表。',label:'任务名称',placeholder:'例如：核对图标尺寸',action:'添加任务'},name=>{
   keepPrevious(null);tasks.push({name:name.slice(0,80),done:false,tag:'新建'});
   const saved=persist();
   if(taskFilter==='done')$('[data-filter="all"]').click();else renderTasks();
   $$('[data-task-index]').at(-1).focus();
   notify(saved?'任务已添加':'任务已添加（仅当前会话）');
 });
};
function replaceTasks(event,restore){
 const title=restore?'恢复示例任务':'清空任务';
 const detail=restore?'当前列表将被四条示例任务替换。':'将移除当前全部 '+tasks.length+' 条演示任务，包括已筛选掉的项目。';
 ask(event.currentTarget,{title,detail,action:restore?'确认恢复':'确认清空'},()=>{
   keepPrevious(tasks);
   tasks=restore?structuredClone(originalTasks):[];
   const saved=persist();
   $('[data-filter="all"]').click();
   notify((restore?'示例任务已恢复':'任务已清空')+(saved?'':'（仅当前会话）'));
 });
}
$('#clear-flow-tasks').onclick=e=>replaceTasks(e,false);
$('#restore-flow-tasks').onclick=e=>replaceTasks(e,true);
const sampleProjects=[['品牌视觉规范','设计'],['Notion 风格组件库','开发'],['网站首页改版','设计'],['交互检查清单','质量'],['新成员入职指南','文档'],['设计令牌手册','文档']];
function renderSearch(){const q=$('#library-filter').value.toLowerCase().trim();const items=sampleProjects.filter(([name,tag])=>(name+' '+tag).toLowerCase().includes(q));$('#search-results').innerHTML=items.length?items.map(([name,tag])=>`<div class="demo-card"><h3>${name}</h3><span class="lib-tag tag-muted">${tag}</span></div>`).join(''):`<div class="lib-empty" style="grid-column:1/-1">${icon('search')}<h3>没有搜索结果</h3><p>请尝试更换关键词。</p></div>`;renderLucide($('#search-results'))}
$('#library-filter').addEventListener('input',renderSearch);renderSearch();
const cmd=document.createElement('dialog');cmd.className='cmd-overlay';cmd.id='command-overlay';cmd.setAttribute('aria-label','命令面板');cmd.innerHTML=`<div class="cmd-panel"><div class="input-with-icon">${icon('search')}<input class="lib-input" id="command-input" aria-label="搜索页面或命令" placeholder="搜索页面或命令..."><button type="button" id="close-command" aria-label="关闭命令面板">×</button></div><div id="command-results"></div><div class="cmd-hint">Esc 关闭 · Enter 打开首个结果</div></div>`;document.body.append(cmd);renderLucide(cmd);
const commands=[['基础组件','components.html','component'],['交互模式','patterns.html','layers'],['设计令牌','tokens.html','palette'],['演示首页','index.html','home'],['任务列表','#task-flow','check-circle'],['实时搜索','#search-state','search']];
function renderCommands(){const q=$('#command-input').value.trim().toLowerCase();const matches=commands.filter(([name,url])=>(name+' '+url).toLowerCase().includes(q));$('#command-results').innerHTML=matches.length?matches.map(([name,url,ico])=>`<button class="cmd-item" data-command-url="${url}">${icon(ico)} ${name} ${icon('arrow-right')}</button>`).join(''):'<div class="lib-empty">没有匹配的命令</div>';renderLucide($('#command-results'));$$('[data-command-url]').forEach(b=>b.addEventListener('click',()=>{dismissCommand();location.href=b.dataset.commandUrl}))}
let commandOpener;
function openCommand(event){
 if(dialog.open)return;
 commandOpener=event?.currentTarget||document.activeElement;
 $('#command-input').value='';renderCommands();cmd.showModal();$('#command-input').focus();
}
function dismissCommand(){
 cmd.close();
 commandOpener?.focus({preventScroll:true});
}
$('#open-command').onclick=openCommand;
$('#close-command').onclick=dismissCommand;
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.isComposing&&e.key.toLowerCase()==='k'&&!dialog.open){
   e.preventDefault();cmd.open?dismissCommand():openCommand();
 }
});
cmd.onkeydown=e=>{
 if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
 const items=[$('#command-input'),...$$('[data-command-url]')];
 if(e.key==='Enter'&&e.target===items[0]){e.preventDefault();items[1]?.click();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   const index=(items.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;
   items[index].focus();
 }
};
cmd.oncancel=e=>{e.preventDefault();dismissCommand()};
cmd.onclick=e=>{if(e.target===cmd)dismissCommand()};
$('#command-input').addEventListener('input',renderCommands);
$('#storage-note').textContent=storageAvailable()?' 支持本地保存。':' 当前预览仅保留会话内容。';
$$('[data-preference]').forEach(sw=>{let value=sw.dataset.preference==='hints';const stored=storeRead('nd-pref-'+sw.dataset.preference);if(stored!==null)value=stored==='true';sw.setAttribute('aria-checked',String(value));sw.addEventListener('click',()=>{const next=sw.getAttribute('aria-checked')!=='true';sw.setAttribute('aria-checked',String(next));const saved=storeWrite('nd-pref-'+sw.dataset.preference,String(next));notify(saved?'偏好已保存':'偏好已更新（仅当前会话）')})});$('#reset-preferences').addEventListener('click',()=>{$$('[data-preference]').forEach(sw=>{const value=sw.dataset.preference==='hints';sw.setAttribute('aria-checked',String(value));storeRemove('nd-pref-'+sw.dataset.preference)});notify('设置已恢复默认值')});
}

/* UI-Vault select-menu start */
;(()=>{var L='select:not([multiple],[hidden],[aria-hidden="true"],[data-native-picker]):is(:not([size]),[size="1"],[size="0"])',oe=o=>`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="#778290" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'+(o?' transform="rotate(180 12 12)"':"")+"/></svg>")}")`,ce=`
${L}{
  -webkit-appearance:none!important;appearance:none!important;box-sizing:border-box;
  background-image:${oe(!1)}!important;background-size:16px 16px!important;
  background-repeat:no-repeat!important;background-position:right 10px center!important;
  padding-inline-end:34px!important;text-overflow:ellipsis;min-width:0;max-width:100%;touch-action:manipulation
}
${L}:enabled{cursor:pointer}
${L}:dir(rtl){background-position:left 10px center!important}
${L}[data-uv-open]{background-image:${oe(!0)}!important;border-color:var(--accent,#497392)}
${L}[data-uv-open]:focus-visible{outline:2px solid var(--focus,var(--accent,#497392));outline-offset:2px}
[data-uv-menu]{
  all:initial;display:block;position:fixed;inset:auto;box-sizing:border-box;z-index:2147483647;
  padding:5px;margin:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;
  background:var(--uv-paper);color:var(--uv-ink);border:1px solid var(--uv-line);
  border-radius:10px;box-shadow:0 12px 36px #0f172a20,0 2px 7px #0f172a12;
  font:400 14px/1.45 system-ui,sans-serif;text-align:start;user-select:none;
  --uv-paper:#fff;--uv-ink:#242b34;--uv-line:#d9dee5;--uv-hover:#eef1f5;--uv-picked:#e1ebfa;
}
[data-uv-menu][data-dark]{
  color-scheme:dark;--uv-paper:#22262d;--uv-ink:#f3f5f8;--uv-line:#474e57;--uv-hover:#353b45;--uv-picked:#354a65;
}
[data-uv-menu] [role=option],[data-uv-menu] [data-uv-label]{
  all:unset;box-sizing:border-box;display:flex;align-items:center;min-height:36px;
  border-radius:6px;padding:7px 10px;gap:10px;overflow-wrap:anywhere;cursor:pointer
}
[data-uv-menu] [data-uv-label]{cursor:default;font-weight:600;font-size:12px;min-height:28px;opacity:.75;padding-block:6px}
[data-uv-menu] [aria-selected=true]{font-weight:600;background:var(--uv-picked)}
[data-uv-menu] [aria-selected=true]::after{content:"";flex:none;margin-inline-start:auto;width:9px;height:5px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}
[data-uv-menu] [aria-disabled=true]{opacity:.55;cursor:not-allowed}
[data-uv-menu] [data-current]{background:var(--uv-hover)}
[data-uv-menu][data-keyboard] [data-current]{outline:2px solid var(--uv-accent,currentColor);outline-offset:-2px}
@supports (color:color-mix(in srgb,red,blue)){
  [data-uv-menu] [aria-selected=true]{background:color-mix(in srgb,var(--uv-accent,#5181c4) 16%,var(--uv-paper))}
}
@media(any-pointer:coarse){[data-uv-menu] [role=option]{min-height:44px}}
@media(forced-colors:active){
  [data-uv-menu]{border-color:CanvasText}
  [data-uv-menu] [data-current]{background:Highlight;color:HighlightText;forced-color-adjust:none}
  [data-uv-menu] [aria-disabled=true]{color:GrayText;opacity:1}
}
`;function ae(o,G={}){if(!o.defaultView||!o.head||o.querySelector("style[data-uv-select]"))return()=>{};let i=o.defaultView,T=o.createElement("style");T.dataset.uvSelect="",T.textContent=ce,o.head.append(T);let k=new i.AbortController,w={capture:!0,signal:k.signal},s=null,l=null,M=-1,ie=0,A="",X=0,u=[],O,F=new Map,h=e=>e instanceof i.HTMLSelectElement&&e.matches(L)&&!e.matches(":disabled");function a(){O?.(),O=void 0,l?.remove(),s?.removeAttribute("data-uv-open");for(let[e,t]of F)t===null?s?.removeAttribute(e):s?.setAttribute(e,t);F.clear(),s=null,l=null,u=[],M=-1,A=""}function H(e,t=!0){let n=u[e];if(!n||!l||!s||n.item.matches(":disabled"))return;u[M]?.row.removeAttribute("data-current"),M=e;let c=n.row;if(c.dataset.current="",s.setAttribute("aria-activedescendant",c.id),!t)return;let d=c.offsetTop+c.offsetHeight;c.offsetTop<l.scrollTop?l.scrollTop=c.offsetTop:d>l.scrollTop+l.clientHeight&&(l.scrollTop=d-l.clientHeight)}function j(e){let t=s,n=u[e]?.item;!h(t)||!n||n.closest("select")!==t||n.matches(":disabled")||(a(),t.focus({preventScroll:!0}),!n.selected&&(t.selectedIndex=n.index,t.dispatchEvent(new i.Event("input",{bubbles:!0})),t.dispatchEvent(new i.Event("change",{bubbles:!0}))))}function N(e){if(a(),G.beforeOpen?.(),e.focus({preventScroll:!0}),!e.isConnected||!h(e))return;let t=o.createElement("div");t.dataset.uvMenu="",t.id="uv-choices-"+ ++ie,t.setAttribute("role","listbox");let n=e.getAttribute("aria-label")||e.labels?.[0]?.innerText.trim()||e.title||"可选项",c=e.getAttribute("aria-labelledby");c?t.setAttribute("aria-labelledby",c):t.setAttribute("aria-label",n);let d=i.getComputedStyle(e),p=d.getPropertyValue("--accent").trim();p&&i.CSS?.supports("color",p)&&t.style.setProperty("--uv-accent",p),t.style.direction=d.direction,t.style.fontFamily=d.fontFamily,t.style.fontSize=Math.min(16,Math.max(13,parseFloat(d.fontSize)||14))+"px";let[S=0,_=0,$=0]=d.color.match(/[\d.]+/g)?.map(Number)??[];t.toggleAttribute("data-dark",.2126*S+.7152*_+.0722*$>156);let g=null;for(let r of e.options){let m=r.closest("optgroup");if(m?.hidden||r.hidden||r.disabled&&!r.value&&r.selected)continue;if(m&&m!==g){let W=o.createElement("div");W.dataset.uvLabel="",W.textContent=m.label,t.append(W)}g=m;let b=o.createElement("div");b.id=t.id+"-"+r.index,b.textContent=r.label||"—",b.setAttribute("role","option"),b.setAttribute("aria-selected",String(r.selected)),m&&b.setAttribute("aria-label",m.label+"，"+b.textContent),r.matches(":disabled")&&b.setAttribute("aria-disabled","true"),b.dataset.index=String(u.length),t.append(b),u.push({item:r,row:b})}let x=u.findIndex(r=>!r.item.matches(":disabled"));if(x<0){u=[];return}s=e,l=t;for(let r of["aria-expanded","aria-controls","aria-activedescendant"])F.set(r,e.getAttribute(r));let y=typeof t.showPopover=="function";if(y&&t.setAttribute("popover","manual"),(e.closest(y?'dialog[open],[role="dialog"],[role="alertdialog"]':"dialog[open]")||o.body).append(t),y)try{t.showPopover()}catch{t.removeAttribute("popover")}e.dataset.uvOpen="",e.setAttribute("aria-expanded","true"),e.setAttribute("aria-controls",t.id);let v=e.getBoundingClientRect(),E=i.visualViewport,D=8,z=5,P=(E?.offsetTop??0)+D,R=(E?.offsetLeft??0)+D,J=R+(E?.width||i.innerWidth)-D*2,V=P+(E?.height||i.innerHeight)-D*2,Y=Math.min(Math.max(v.width,200),Math.max(1,J-R));t.style.width=Y+"px";let B=V-v.bottom-z,Q=v.top-P-z,I=B<Math.min(t.scrollHeight+2,324)&&Q>B,Z=I?Q:B;t.style.maxHeight=Math.max(1,Math.min(324,Z<56?V-P:Z))+"px";let se=d.direction==="rtl"?v.right-Y:v.left;t.style.left=Math.max(R,Math.min(J-Y,se))+"px";let le=I?v.top-z-t.offsetHeight:v.bottom+z;t.style.top=Math.max(P,Math.min(V-t.offsetHeight,le))+"px";let ee=u.findIndex(r=>r.item.selected&&!r.item.matches(":disabled"));H(ee<0?x:ee);let de=G.register?.({close:a}),K=new i.MutationObserver(()=>{e===s&&(!e.isConnected||!h(e)||!e.getClientRects().length||!t.isConnected)&&a()});K.observe(o.body,{childList:!0,subtree:!0}),K.observe(e,{attributes:!0,attributeFilter:["disabled","hidden","aria-hidden"]});let te=new i.MutationObserver(a);te.observe(e,{childList:!0,subtree:!0,attributes:!0,characterData:!0,attributeFilter:["label","value","hidden","disabled","selected"]});let ne=new i.AbortController,f=ne.signal;O=()=>{ne.abort(),K.disconnect(),te.disconnect(),de?.()};let re=r=>r.target instanceof i.Element?Number(r.target.closest("[role=option]")?.dataset.index):-1;t.addEventListener("mousedown",r=>r.preventDefault(),{signal:f}),t.addEventListener("pointermove",r=>{r.pointerType!=="mouse"||!r.movementX&&!r.movementY||(t.removeAttribute("data-keyboard"),H(re(r),!1))},{signal:f}),t.addEventListener("click",r=>{r.stopPropagation(),j(re(r))},{signal:f});let ue=r=>{if(r.target===t)return;let m=e.getBoundingClientRect();(Math.abs(m.top-v.top)>1||Math.abs(m.left-v.left)>1||!m.height)&&a()};o.addEventListener("scroll",ue,{capture:!0,passive:!0,signal:f}),E?.addEventListener("resize",a,{signal:f}),E?.addEventListener("scroll",a,{signal:f}),e.addEventListener("blur",a,{signal:f}),e.addEventListener("change",a,{signal:f}),e.form?.addEventListener("reset",a,{signal:f}),e.closest("dialog")?.addEventListener("close",a,{signal:f}),!i.matchMedia?.("(prefers-reduced-motion:reduce)").matches&&!o.documentElement.matches("[data-motion=reduce]")&&t.animate?.([{opacity:0,transform:"translateY("+(I?3:-3)+"px)"},{opacity:1,transform:"none"}],{duration:130,easing:"ease-out"})}function q(e){s===e?a():N(e)}let C;return o.addEventListener("touchstart",e=>{let t=e.touches[0];C=e.touches.length===1&&t&&h(e.target)?{target:e.target,x:t.clientX,y:t.clientY}:void 0},{...w,passive:!0}),o.addEventListener("touchcancel",()=>{C=void 0},w),o.addEventListener("touchend",e=>{let t=C,n=e.changedTouches[0];C=void 0,!(!t||!n||!e.cancelable||e.target!==t.target||!h(t.target))&&(Math.hypot(t.x-n.clientX,t.y-n.clientY)>8||(e.preventDefault(),q(t.target)))},{...w,passive:!1}),o.addEventListener("pointerdown",e=>{l&&!e.composedPath().includes(l)&&e.target!==s&&a(),e.pointerType!=="touch"&&h(e.target)&&e.button===0&&e.preventDefault()},w),o.addEventListener("mousedown",e=>{h(e.target)&&e.button===0&&e.preventDefault()},w),o.addEventListener("click",e=>{h(e.target)&&(e.preventDefault(),q(e.target))},w),o.addEventListener("keydown",e=>{if(!h(e.target)||e.isComposing||e.ctrlKey||e.metaKey)return;let t=e.target,n=e.key;if(n==="Tab"){a();return}if(n==="Escape"&&s!==t)return;let c=n.length===1&&n!==" "&&!e.altKey;if(!c&&!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End","PageUp","PageDown","Enter"," ","Escape","F4"].includes(n))return;if(e.preventDefault(),e.stopPropagation(),n==="Escape"||s&&(n==="F4"||e.altKey&&n==="ArrowUp")){a();return}let d=s===t;if(d||N(t),!s)return;if(l?.setAttribute("data-keyboard",""),n==="Enter"||n===" "||n==="F4"){d&&!e.repeat&&j(M);return}if(!d&&(n.startsWith("Arrow")||n.startsWith("Page")))return;let p=u.map((g,x)=>x).filter(g=>!u[g].item.matches(":disabled")),S=p.indexOf(M);if(c){let g=Date.now(),x=n.toLocaleLowerCase();A=g-X>650||A===x?x:A+x,X=g;for(let y=1;y<=p.length;y++){let U=p[(S+y)%p.length];if(u[U].item.label.trim().toLocaleLowerCase().startsWith(A)){H(U);break}}return}let $=n==="Home"?0:n==="End"?p.length-1:Math.max(0,Math.min(S+(n==="PageDown"?6:n==="PageUp"?-6:n==="ArrowUp"||n==="ArrowLeft"?-1:1),p.length-1));H(p[$])},w),i.addEventListener("resize",a,{signal:k.signal}),i.addEventListener("blur",a,{signal:k.signal}),i.addEventListener("pagehide",a,{signal:k.signal}),()=>{a(),k.abort(),T.remove()}}typeof document<"u"&&document.defaultView?.AbortController&&ae(document);})();
/* UI-Vault select-menu end */
