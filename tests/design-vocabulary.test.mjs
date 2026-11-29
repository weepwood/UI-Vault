import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
const html=await readFile(new URL('../demos/experiments/design-vocabulary/index.html',import.meta.url),'utf8');
const data=JSON.parse(html.match(/<script id="vocabulary-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
test('85 个独立词汇、七类知识及来源明确',async()=>{
 assert.equal(data.terms.length,85);assert.equal(data.categories.length,7);
 assert.equal(new Set(data.terms.map(t=>t.id)).size,85);
 assert.equal(data.terms.filter(t=>t.source==='topinspo-index').length,80);
 assert.equal(data.terms.filter(t=>t.source==='ui-vault-extension').length,5);
 const md=await readFile(new URL('../docs/DESIGN-VOCABULARY.md',import.meta.url),'utf8');
 for(const t of data.terms){assert.ok(data.categories.some(c=>c.id===t.category));assert.ok(t.name&&t.zh&&t.definition&&t.practice&&t.implementation);assert.ok(md.includes(`| ${t.name} | ${t.zh} | ${t.definition} |`));}
});
test('真实页面脚本支持搜索、分类、来源、空态及截断示例',async()=>{
 const w=new Window({url:'https://example.test/UI-Vault/'});
 try{
 w.document.write(html.replace(/<script>\s*'use strict';[\s\S]*?<\/script>/,'').replace(/<\/body>/,'</body>'));
 const script=html.match(/<script>\s*('use strict';[\s\S]*?)<\/script>/)[1];
 w.eval(script);
 const $=id=>w.document.getElementById(id);const change=(id,value,event='change')=>{$(id).value=value;$(id).dispatchEvent(new w.Event(event));};
 assert.equal($('count').textContent,'85 / 85 个词汇');assert.equal($('term-name').textContent,'Line Clamp');
 change('demo-range','4','input');assert.equal(w.document.querySelector('.sample.clamp').style.getPropertyValue('--lines'),'4');
 change('search','同心圆角','input');assert.equal($('term-name').textContent,'Concentric Radius');assert.equal($('count').textContent,'1 / 85 个词汇');
 change('search','不存在的词汇','input');assert.ok($('content').hidden);assert.equal($('count').textContent,'0 / 85 个词汇');
 change('search','','input');change('source','ui-vault-extension');assert.equal($('count').textContent,'5 / 85 个词汇');
 change('category','ai');assert.equal($('count').textContent,'0 / 85 个词汇');
 change('source','');assert.equal($('count').textContent,'12 / 85 个词汇');
 $('theme').click();assert.ok(w.document.documentElement.dataset.theme);
 }finally{await w.happyDOM.close();}
});
