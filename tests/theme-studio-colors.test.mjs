import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {auditDemo,createWindow} from './helpers/selected-contrast.mjs';
import {prepare} from './helpers/selected-fixtures.mjs';

const url=new URL('../demos/components/theme-studio-page/index.html',import.meta.url);
const source=readFileSync(url,'utf8');
const start=source.indexOf('const GRAYS=');
const end=source.indexOf('function apply()',start);
assert.ok(start>0&&end>start);
const studio=runInNewContext(source.slice(start,end)+';({GRAYS,PRESETS,state,tokens,MAP})',{
  matchMedia:()=>({matches:false}),
},{timeout:2000});

// Recompute contrast independently of the example's lightness adjustment.
function luminance(hex){
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  const bytes=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  return bytes.reduce((sum,v,i)=>{
    const c=v/255,linear=c<=0.04045?c/12.92:((c+.055)/1.055)**2.4;
    return sum+linear*[.2126,.7152,.0722][i];
  },0);
}

test('主题定制台的所有色相、灰阶和明暗组合都能读清按钮和徽标',()=>{
  for(const mode of ['light','dark'])for(const {id:gray} of studio.GRAYS){
    for(let hue=0;hue<=360;hue++){
      Object.assign(studio.state,{mode,gray,hue});
      const colors=studio.tokens();
      for(const [text,fill] of [
        ['--on-primary','--primary'],['--on-primary','--primary-strong'],
        ['--primary-strong','--primary-soft'],
      ]){
        const a=luminance(colors[text]),b=luminance(colors[fill]);
        const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        assert.ok(ratio>=4.5,[mode,gray,hue,text,fill,ratio].join(' / '));
      }
    }
  }
});

test('主题预设输出圆角、留白和数字字体，并保留固定语义色',()=>{
  const initial=studio.tokens();
  for(const preset of studio.PRESETS){
    Object.assign(studio.state,{hue:55,preset:preset.id});
    const tokens=studio.tokens();
    assert.equal(tokens['--radius'],preset.radius+'px');
    assert.equal(tokens['--gap'],preset.gap+'px');
    assert.equal(tokens['--pad'],preset.pad+'px');
    assert.equal(tokens['--numeric-font'].includes('monospace'),preset.mono);
    for(const key of ['--up','--down','--warn'])assert.equal(tokens[key],initial[key]);
  }
});

test('主题定制台的选中标签、预设说明和页签使用生成的明暗变量与实际灰阶',t=>{
  // 主色与按钮文字的全部色相组合由上面的独立计算覆盖，这里检查 CSS 层叠与次级文字。
  for(const mode of ['light','dark']){
    const window=createWindow(mode);
    t.after(()=>window.happyDOM.close());
    for(const {id:gray} of studio.GRAYS){
      Object.assign(studio.state,{mode,gray,hue:262,preset:'classic'});
      const tokens=studio.tokens();
      const rows=auditDemo(window,source,mode,(doc,targets,html)=>{
        for(const [key,value] of Object.entries(tokens))doc.documentElement.style.setProperty(studio.MAP[key]||key,value);
        prepare('theme-studio-page',doc,targets,html);
      });
      for(const selector of ['.chip input:checked + i','.preset input:checked + i b','.preset input:checked + i small',
        '.seg button[aria-checked="true"]','button.tab[aria-selected="true"]']){
        const row=rows.find(r=>r.selector===selector);
        assert.ok(row?.ratio>=4.5,[mode,gray,selector,JSON.stringify(row)].join(' / '));
        if(selector.startsWith('.chip')||selector.startsWith('.seg')){
          assert.equal(row.bg,tokens['--primary'].toLowerCase());
          assert.equal(row.fg,tokens['--on-primary'].toLowerCase());
        }
      }
    }
  }
});
