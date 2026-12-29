// 带有 data-uv-sample 的原模板按钮没有业务目标。只展示所在页面的实际样式，不接受注册或付款。
(()=>{
  const samples=document.querySelectorAll('a[data-uv-sample],button[data-uv-sample]');
  if(!samples.length)return;
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'closed'});
  const panel=document.createElement('aside');
  panel.lang='zh-CN';
  panel.id='template-sample';
  panel.setAttribute('aria-labelledby','sample-title');
  panel.hidden=true;
  root.innerHTML=`<style>
    :host { all:initial }
    aside { position:fixed;z-index:2147483647;inset:auto 12px 12px auto;box-sizing:border-box;max-width:calc(100vw - 24px);
      width:328px;max-height:calc(100vh - 24px);overflow:auto;padding:16px 18px;margin:0;color:#212b33;background:#fff;
      font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 42px #10182829;border:1px solid #ced5dd;border-radius:12px }
    aside[hidden]{display:none}
    header {display:flex;align-items:center;justify-content:space-between;gap:10px}
    h2 {margin:0;font-size:16px;overflow-wrap:anywhere}
    button {min-height:44px;min-width:44px;background:none;border:none;border-radius:5px;color:#1d577c;
      cursor:pointer;font-weight:600;flex:none}
    button:hover{background:#e9eff4}
    button:focus-visible{outline:2px solid currentColor}
    p {margin:4px 0 12px;color:#586574;font-size:13px}
    dl {display:grid;grid-template-columns:max-content minmax(0,1fr);margin:0;gap:9px 12px}
    dt {color:#586574}
    dd {margin:0;overflow-wrap:anywhere;font-size:13px;font-variant-numeric:tabular-nums;user-select:text}
    i {display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid #10182840;vertical-align:-2px;margin-right:6px}
  </style>`;
  panel.innerHTML=`<header><h2 id="sample-title"></h2><button type="button">关闭</button></header>
    <p>这是模板中的样式示例。以下是当前浏览器的计算值，未发起业务操作。</p><dl></dl>`;
  root.append(panel);
  document.body.append(host);
  let current;
  const dismiss=(restore=true)=>{
    if(!current)return;
    current.setAttribute('aria-expanded','false');
    panel.hidden=true;
    if(restore)current.focus({preventScroll:true});
    current=null;
  };
  const close=panel.querySelector('button');
  close.addEventListener('click',()=>dismiss());
  document.addEventListener('pointerdown',e=>{
    if(current&&!e.composedPath().includes(host)&&!current.contains(e.target))dismiss(false);
  });
  document.addEventListener('focusin',e=>{
    if(current&&e.target!==current&&e.target!==host)dismiss(false);
  });
  document.addEventListener('keydown',e=>{
    if(current&&e.key==='Escape'){e.preventDefault();dismiss();}
  });
  function explain(item,name){
    if(current===item){dismiss();return;}
    dismiss(false);
    current=item;
    item.setAttribute('aria-expanded','true');
    const style=getComputedStyle(item);
    root.querySelector('h2').textContent=name;
    const values=root.querySelector('dl');
    values.replaceChildren();
    const row=(name,value,swatch)=>{
      const term=document.createElement('dt'),desc=document.createElement('dd');
      term.textContent=name;
      if(swatch){
        const color=document.createElement('i');
        color.style.background=swatch;
        desc.append(color);
      }
      desc.append(value);values.append(term,desc);
    };
    row('文字',style.color,style.color);
    row('背景',style.backgroundImage!=='none'?'使用背景图层':style.backgroundColor,style.backgroundColor);
    row('字体',style.fontFamily);
    row('字号',style.fontSize);
    row('字重',style.fontWeight);
    row('内边距',style.padding);
    row('圆角',style.borderRadius);
    panel.hidden=false;
    close.focus({preventScroll:true});
  }
  for(const item of samples){
    const name=item.getAttribute('aria-label')||item.textContent.trim()||'按钮';
    item.setAttribute('aria-label',name+' · 查看样式示例');
    item.setAttribute('aria-expanded','false');
    item.style.cursor='pointer';
    item.addEventListener('click',e=>{e.preventDefault();explain(item,name);});
    if(item.tagName==='BUTTON')continue;
    item.setAttribute('role','button');
    item.tabIndex=0;
    item.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)explain(item,name);}
    });
  }
})();
