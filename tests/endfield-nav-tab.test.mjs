import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Window} from 'happy-dom';
import {contrastRatio} from '../scripts/lib/contrast.mjs';

test('终末地短屏保留行高和唯一选中项，键盘环绕时将目标滚入视野', async t=>{
 const window=new Window({width:667,height:300});
 t.after(()=>window.happyDOM.close());
 const {document}=window;
 const html=readFileSync(new URL('../demos/components/endfield-nav-tab/index.html',import.meta.url),'utf8');
 const [tag,script]=html.match(/<script>([\s\S]+?)<\/script>/);
 document.write(html.replace(tag,'').replace(/<style>[\s\S]*?<\/style>/,''));
 document.close();
 const rail=document.getElementById('rail');
 Object.defineProperties(rail,{offsetWidth:{value:468},offsetHeight:{value:712}});
 Object.defineProperty(rail.parentElement,'clientWidth',{get:()=>window.innerWidth});
 const scrolled=[];
 window.HTMLElement.prototype.scrollIntoView=function(options){
   scrolled.push([this.dataset.index,options.block]);
 };
 window.eval(script);
 const tabs=rail.querySelectorAll('[role=tab]');
 const style=document.documentElement.style;
 const scale=()=>Number(style.getPropertyValue('--stage-scale'));
 assert.equal(tabs.length,7);
 assert.ok(82*scale()>=44);
 assert.ok(712*scale()>window.innerHeight);
 assert.equal(parseFloat(style.getPropertyValue('--rail-height')),712*scale());
 tabs[0].focus();
 for(const [key,i] of [['ArrowUp',6],['ArrowDown',0],['End',6],['Home',0]]){
   document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true}));
   assert.equal(rail.querySelectorAll('[aria-selected=true]').length,1);
   assert.equal(rail.querySelectorAll('[tabindex="0"]').length,1);
   assert.ok(document.activeElement===tabs[i]);
   assert.ok(tabs[i].matches('.is-active [aria-selected=true][tabindex="0"]'));
   assert.deepEqual(scrolled.at(-1),[String(i),'nearest']);
 }
 await window.happyDOM.setInnerHeight(900);
 window.dispatchEvent(new window.Event('resize'));
 assert.equal(scale(),1);
 assert.equal(style.getPropertyValue('--rail-height'),'712px');
});
test('终末地学习演示内嵌原始插画，保留激活态和独立交付边界',()=>{
 const html=readFileSync(new URL('../demos/components/endfield-nav-tab/index.html',import.meta.url),'utf8');
 const asset=JSON.parse(readFileSync(new URL('../catalog/assets/endfield-nav-tab.json',import.meta.url),'utf8'));
 const match=html.match(/url\("data:image\/png;base64,([A-Za-z0-9+/=]+)"\),linear-gradient/);
 assert.ok(match);
 const png=Buffer.from(match[1],'base64');
 assert.equal(png.length,22512);
 assert.equal(createHash('sha256').update(png).digest('hex'),'e8726f44b66a1aea6de049773149b8152f3fa15602d60d61be124f8e2afad812');
 assert.match(html,/\.tab-wrap\.is-active \.tab-art\{opacity:1\}/);
 // 上述 383×120 原图按 cover 居中，四字标题回映到 x≈48–192、y≈33–76。
 // 逐像素复核扩大的 [42,194) × [30,80) 区域，全部不透明，最低亮度像素为 #e048b0。
 // 不依赖文字光晕。换图、调整字区或加长标签时，需要重新取样。
 assert.match(html,/width:16\.25rem;height:5\.125rem;padding:1\.42176rem 0 0 1\.99056rem/);
 assert.match(html,/background-position:50%;background-repeat:no-repeat;background-size:cover/);
 assert.match(html,/font-size:1\.56396rem;font-weight:400;letter-spacing:-\.03132rem/);
 const labels=html.match(/const TABS = \[([^\]]+)\]/)[1].match(/'[^']+'/g);
 assert.equal(labels.length,7);
 assert.ok(labels.every(label=>label.slice(1,-1).length<=4));
 const ink=html.match(/\.tab-wrap\.is-active \.tab-title\{color:(#[\da-f]{6});/i)[1];
 assert.ok(contrastRatio(ink,'#e048b0')>=4.5);
 assert.equal(asset.copyable,false);
 assert.equal(asset.bundleFiles,undefined);
 assert.match(asset.license,/许可待核实/);
});

test('历史字体内嵌保持原字节、原字体族与非组件分发边界',()=>{
 const html=readFileSync(new URL('../demos/components/endfield-nav-tab/index.html',import.meta.url),'utf8');
 const asset=JSON.parse(readFileSync(new URL('../catalog/assets/endfield-nav-tab.json',import.meta.url),'utf8'));
 const fonts=[...html.matchAll(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)"\)/g)].map(m=>Buffer.from(m[1],'base64'));
 assert.deepEqual(fonts.map(b=>[b.length,createHash('sha256').update(b).digest('hex')]),[
  [101624,'830697bc5aba3e488b59aa1416e2616b7432a58dbc19eae5b6c2ea4a95696df5'],
  [101540,'ca06e9c77ae112996d4498d8c74094352f35cbe11fe980b87d177c2d8d4ef1e9']
 ]);
 assert.match(html,/font-family:"HarmonyOS_Sans_SC",system-ui/);
 assert.equal(asset.copyable,false);
 assert.equal(asset.bundleFiles,undefined);
 assert.match(asset.license,/许可待核实/);
});
