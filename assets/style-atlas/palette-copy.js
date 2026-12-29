// 只接管显式标出的十六进制色值。工作台沙箱通常不开放剪贴板，失败时直接选中文本。
(()=>{
  const note=document.createElement('div');
  note.lang='zh-CN';
  note.setAttribute('role','status');
  note.style.cssText='position:fixed;z-index:2147483647;bottom:16px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 32px);padding:9px 14px;border-radius:6px;background:#192632;color:white;box-shadow:0 4px 18px #0002;pointer-events:none;font:14px/1.5 system-ui,sans-serif';
  note.hidden=true;
  document.body.append(note);
  let revision=0,timeout;
  function announce(message){
    clearTimeout(timeout);
    note.textContent=message;
    note.hidden=false;
    timeout=setTimeout(()=>{note.hidden=true;},3600);
  }
  for(const label of document.querySelectorAll('[data-uv-hex]')){
    const hex=label.textContent.trim();
    if(!/^#[a-f0-9]{6}$/i.test(hex))continue;
    const button=document.createElement('button');
    button.type='button';
    button.textContent=hex;
    button.title='复制色值 '+hex;
    button.setAttribute('aria-label',button.title);
    label.replaceChildren(button);
    button.addEventListener('click',async()=>{
      const current=++revision;
      try{
        await navigator.clipboard.writeText(hex);
        if(current===revision)announce('已复制 '+hex);
      }catch{
        if(current!==revision||!button.isConnected)return;
        const selection=window.getSelection();
        if(selection){
          const range=document.createRange();
          range.selectNodeContents(button);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        announce('请手动复制色值 '+hex);
      }
    });
  }
})();
