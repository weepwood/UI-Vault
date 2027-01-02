import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';

const html=await readFile(new URL('../demos/curated/mention-completion-lab/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/);

function openLab(t){
  const window=new Window({width:390,height:844});
  const {document}=window;
  const errors=[];
  window.addEventListener('error',event=>errors.push(event.message));
  t.after(async()=>{
    await window.happyDOM.close();
    assert.deepEqual(errors,[]);
  });
  document.write(html.replace(script[0],''));
  document.close();
  window.eval(script[1]);
  const get=selector=>document.querySelector(selector);
  const send=markup=>{
    get('#editor').innerHTML=markup;
    get('#sendBtn').click();
    return get('#sent').textContent;
  };
  return {document,get,send};
}

test('mention-completion-lab 序列化块级段落、BR 与空行，忽略末尾占位换行',t=>{
  const {send}=openLab(t);
  assert.equal(send('甲<div>乙</div>'),'模拟发送成功（未真正发出）\n正文：甲\n乙\n提及成员 ID：无');
  assert.equal(send('甲<br>乙'),'模拟发送成功（未真正发出）\n正文：甲\n乙\n提及成员 ID：无');
  assert.equal(send('<div>甲</div><div><br></div><div>乙</div>'),
    '模拟发送成功（未真正发出）\n正文：甲\n\n乙\n提及成员 ID：无');
  assert.equal(send('<div>甲</div><div><br></div>'),
    '模拟发送成功（未真正发出）\n正文：甲\n提及成员 ID：无');
});

test('mention-completion-lab 发送保留芯片文字并按成员 ID 去重',t=>{
  const {get,send}=openLab(t);
  const chip=(id,name)=>`<span class="chip" contenteditable="false" data-mention-id="${id}">@${name}</span>`;
  const result=send(`甲<div>${chip('lin-xiaoman','林小满')}\u00a0乙 ${chip('lin-xiaoman','林小满')} ${chip('su-qing','苏晴')}</div>`);
  assert.equal(result,'模拟发送成功（未真正发出）\n正文：甲\n@林小满 乙 @林小满 @苏晴\n提及成员 ID：lin-xiaoman、su-qing');
  assert.equal(get('#editor').querySelectorAll('.chip').length,3);
});

test('mention-completion-lab 未聚焦边线加强，聚焦描边仍为 2px 蓝线',t=>{
  const {get}=openLab(t);
  assert.match(html,/--line:#81929d/);
  assert.match(html,/\.editor:focus\{outline:2px solid var\(--accent\)/);
  assert.equal(get('#editor').getAttribute('aria-multiline'),'true');
});
