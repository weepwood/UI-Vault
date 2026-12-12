import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {render,fire} from './helpers/react-harness.mjs';
import {CompactSearchPanel} from '../src/components/CompactSearchPanel.jsx';
import {searchCommandAssets} from '../assets/core/global-search.js';

const labels={component:'界面组件'};
const sample={id:'test-widget',title:'侧栏选择器',subtitle:'Sidebar',type:'component',
  projectId:'ui-vault',tags:[],technologies:['HTML'],source:'local',created:'2026-01-01'};
const query=labels.component;
const items=searchCommandAssets([sample],query,labels);
const panel=props=>createElement(CompactSearchPanel,{
  labels,value:query,items,loading:false,onChoose(){},onClose(){},onChange(){},...props
});

test('全局搜索按中文分类匹配时，次行解释使用同一分类映射，而不是名称',()=>{
  const inputRef={current:null};
  const {container,rerender,unmount}=render(panel({inputRef}));
  try{
    assert.equal(items.length,1);
    const reason=()=>container.querySelector('.asset-delivery-context').textContent;
    assert.equal(reason(),'分类 · 界面组件');
    rerender(panel({inputRef,labels:{component:'其他分类'}}));
    assert.doesNotMatch(reason(),/分类 · 界面组件/);
  }finally{unmount();}
});

test('目录失败不误报空结果或接受旧选项；重试保留查询、焦点，成功后恢复选择',()=>{
  const inputRef={current:null};
  let attempts=0,chosen='';
  const onRetry=()=>attempts++;
  const onChoose=id=>{chosen=id;};
  const view=extra=>panel({inputRef,onRetry,onChoose,...extra});
  const {container,rerender,unmount}=render(view({error:'项目目录加载超时，请重试。'}));
  const find=selector=>container.querySelector(selector);
  const unavailable=()=>{
    assert.doesNotMatch(container.textContent,/没有找到|匹配 0 项|清空并查看推荐|显示更多/);
    assert.equal(find('[role=option]'),null);
    assert.equal(inputRef.current.getAttribute('aria-activedescendant'),null);
    fire(inputRef.current,'keydown',{key:'Enter'});
    assert.equal(chosen,'');
  };
  try{
    assert.match(container.textContent,/项目目录加载超时/);
    unavailable();
    const retry=find('.command-palette-retry');
    retry.focus();fire(retry,'click');
    assert.equal(attempts,1);
    rerender(view({loading:true}));
    assert.equal(find('.command-palette-retry'),null);
    assert.match(container.textContent,/正在加载/);
    unavailable();
    rerender(view({}));
    assert.equal(inputRef.current,container.ownerDocument.activeElement);
    assert.equal(inputRef.current.value,query);
    assert.equal(inputRef.current.getAttribute('aria-activedescendant'),'command-result-0');
    fire(inputRef.current,'keydown',{key:'Enter'});
    assert.equal(chosen,sample.id);
  }finally{unmount();}
});

test('失败时空目录不显示推荐入口；只有成功查询无匹配时可清空并查看推荐',()=>{
  const inputRef={current:null};
  const view=error=>panel({inputRef,items:[],error});
  const {container,rerender,unmount}=render(view('无法载入目录'));
  try{
    assert.doesNotMatch(container.textContent,/没有找到|清空并查看推荐|匹配 0 项/);
    rerender(view(null));
    assert.match(container.textContent,/没有找到匹配的项目/);
    assert.ok(container.querySelector('.command-palette-reset'));
  }finally{unmount();}
});
