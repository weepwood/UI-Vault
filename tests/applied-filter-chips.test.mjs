import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';

const html=readFileSync(new URL('../demos/components/applied-filter-chips/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script,'筛选 Demo 必须保留内嵌脚本');

function openDemo(t,width=390){
  const window=new Window({width,url:'https://example.test/UI-Vault/demos/components/applied-filter-chips/'});
  t.after(()=>window.happyDOM.close());
  const {document}=window;
  document.write(html.replace(script[0],''));
  document.close();
  window.eval(script[1]);
  const find=selector=>document.querySelector(selector);
  const choose=(id,value)=>{
    const field=find('#'+id);
    field.value=value;
    field.dispatchEvent(new window.Event('change',{bubbles:true}));
  };
  return {window,document,find,choose};
}

test('应用筛选只提交已应用值，放弃草稿不改变结果',t=>{
  const {find,choose}=openDemo(t);
  assert.equal(find('#scope').textContent,'设计交付清单示例');
  assert.equal(find('#count').textContent,'3 项匹配资产，0 项条件已应用。');
  choose('status','已通过');
  choose('kind','页面');
  assert.equal(find('#rows').querySelectorAll('li').length,3);
  assert.equal(find('#count').textContent,'3 项匹配资产，0 项条件已应用。');
  assert.equal(find('#draft').textContent,'有未应用的更改，列表仍按已应用条件显示。');
  assert.equal(find('#apply').getAttribute('aria-disabled'),'false');
  find('#discard').click();
  assert.equal(find('#status').value,'');
  assert.equal(find('#kind').value,'');
  assert.equal(find('#count').textContent,'3 项匹配资产，0 项条件已应用。');
  assert.equal(find('#draft').textContent,'筛选条件与列表一致。');
});

test('应用无结果后移除单项回焦并保留另一项，清空回到全量',t=>{
  const {document,find,choose}=openDemo(t);
  choose('status','已通过');
  choose('kind','页面');
  find('#apply').click();
  assert.equal(find('#count').textContent,'0 项匹配资产，2 项条件已应用。');
  assert.equal(find('#rows').hidden,true);
  assert.equal(find('#none').hidden,false);
  assert.equal(find('#active').hidden,false);
  assert.equal(find('#chips').querySelectorAll('button').length,2);
  find('#chips button[data-key="kind"]').click();
  assert.equal(find('#count').textContent,'1 项匹配资产，1 项条件已应用。');
  assert.equal(find('#kind').value,'');
  assert.equal(document.activeElement,find('#kind'));
  assert.equal(find('#chips').querySelectorAll('button').length,1);
  find('#clear').click();
  assert.equal(find('#count').textContent,'3 项匹配资产，0 项条件已应用。');
  assert.equal(find('#active').hidden,true);
  assert.equal(find('#all').hidden,false);
  assert.equal(document.activeElement,find('#status'));
});

test('保留原生选择框箭头并把可移除芯片提升到触屏命中区',()=>{
  const style=html.match(/<style>([\s\S]*?)<\/style>/)?.[1]||'';
  assert.match(style,/--edge:light-dark\(#6c7d94,#788498\)/);
  assert.match(style,/#chips button\{[^}]*min-height:44px/);
  assert.match(style,/select\{[^}]*padding-right:8px/);
  assert.match(style,/\.selection\{[^}]*min-height:64px/);
});
