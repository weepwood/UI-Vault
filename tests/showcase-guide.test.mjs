import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ShowcaseGuide} from '../src/components/ShowcaseGuide.jsx';
import {componentFamilyOf} from '../assets/core/component-families.js';
import {getAssetDeliveryLabel} from '../assets/core/project-delivery.js';

const load=id=>JSON.parse(readFileSync(new URL('../catalog/assets/'+id+'.json',import.meta.url)));
const hosts=['workbench-components','interaction-examples'].map(load);
const examples=['tabs-lab','endfield-nav-tab','search-suggest-lab','combobox-search','sortable-drag-list','kanban-drag-lab'].map(load);
const render=(asset,assets)=>renderToStaticMarkup(createElement(ShowcaseGuide,{asset,assets}));

test('两处展厅复用现有三族六个目录链接，交付口径与各项目保持一致',()=>{
  for(const host of hosts){
    const html=render(host,examples);
    assert.equal((html.match(/href=/g)||[]).length,examples.length);
    assert.ok(html.includes(getAssetDeliveryLabel(host)));
    for(const item of examples){
      assert.ok(html.includes(componentFamilyOf(item).name));
      assert.ok(html.includes('href="?asset='+item.id+'"'));
      assert.ok(html.includes(item.title));
      assert.ok(html.includes('id="guide-'+item.id+'">'+getAssetDeliveryLabel(item)));
    }
    assert.ok(html.includes('素材许可待核实'));
    assert.ok(!html.includes('iframe'));
  }
});

test('目录缺项、私有档案和外部条目不生成跳转；非展厅不显示选型区',()=>{
  assert.equal(render(examples[0],examples),'');
  assert.equal(render({...hosts[0],privateSnapshot:true},examples),'');
  assert.equal(render(hosts[0],[]),'');
  const html=render(hosts[0],[{...examples[0],privateSnapshot:true},{...examples[1],source:'external'},
    {...examples[2],unlisted:true},examples[3],load('expandable-search')]);
  assert.equal((html.match(/href=/g)||[]).length,1);
  assert.ok(html.includes('?asset=combobox-search'));
  assert.ok(!html.includes('标签页 · Tabs'));
});
