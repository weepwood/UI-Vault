import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement,useState} from 'react';
import {render,fire} from './helpers/react-harness.mjs';
import {CategoryNavigation} from '../src/components/CategoryNavigation.jsx';

const categories=['style','component','effect'].map(id=>({id,label:id}));
function Harness(){
 const [current,onChange]=useState('style');
 return createElement('nav',{id:'category-nav'},
  createElement(CategoryNavigation,{categories,current,onChange}));
}
const box=(top,height=34)=>({top,left:12,width:168,height,bottom:top+height});
function setup(t){
 const view=render(createElement(Harness));
 t.after(()=>view.unmount());
 const list=view.container.firstElementChild;
 const marker=list.querySelector('.category-indicator');
 const buttons=[...list.querySelectorAll('button')];
 const animations=[];
 assert.ok(marker);
 list.getBoundingClientRect=()=>box(10,108);
 buttons.forEach((button,index)=>{button.getBoundingClientRect=()=>box(10+37*index);});
 marker.getBoundingClientRect=()=>({...box(27,39),left:18,width:156});
 marker.animate=(frames,options)=>{
  const animation={frames,options,cancel:t.mock.fn()};
  animations.push(animation);
  return animation;
 };
 list.style.setProperty('--category-glide','1');
 return {list,marker,buttons,animations};
}

test('分类只移动共享底板；悬停、重复按下不换项，不影响真实按钮',t=>{
 const {list,marker,buttons,animations}=setup(t);
 fire(buttons[1],'mouseover');
 assert.equal(animations.length,0);
 assert.equal(buttons[0].getAttribute('aria-pressed'),'true');
 fire(buttons[1],'click',{detail:1});
 assert.equal(animations.length,1);
 assert.equal(list.querySelectorAll('[aria-pressed=true]').length,1);
 assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
 assert.equal(marker.hidden,false);
 assert.equal(marker.getAttribute('aria-hidden'),'true');
 assert.ok(animations[0].frames.every(frame=>Object.keys(frame).every(name=>name==='transform')));
 fire(buttons[1],'click',{detail:1});
 assert.equal(animations.length,1);
 animations[0].onfinish();
 assert.equal(marker.hidden,true);
 assert.equal(list.hasAttribute('data-category-motion'),false);
});

test('键盘反向从当前帧接管，旧动画回调不能清除新选中态，尺寸变化立即落位',t=>{
 const {list,marker,buttons,animations}=setup(t);
 fire(buttons[2],'click',{detail:1});
 const first=animations[0],late=first.onfinish;
 fire(buttons[0],'click',{detail:0});
 assert.equal(first.cancel.mock.callCount(),1);
 assert.equal(animations.length,2);
 assert.ok(animations[1].options.duration<first.options.duration);
 // 首帧中心 Y = 目标中心 27 + 19.5，宽高等于被打断时的 156 × 39。
 assert.equal(animations[1].frames[0].transform,'translateY(19.5px) scale('+(156/168)+','+(39/34)+')');
 late();
 assert.equal(marker.hidden,false);
 const win=list.ownerDocument.defaultView;
 win.dispatchEvent(new win.Event('resize'));
 assert.equal(marker.hidden,true);
 assert.equal(buttons[0].getAttribute('aria-pressed'),'true');
});

test('组件展厅或样式未载入时仍使用静态选中态',t=>{
 const {list,marker,buttons,animations}=setup(t);
 list.style.removeProperty('--category-glide');
 fire(buttons[1],'click',{detail:1});
 assert.equal(animations.length,0);
 assert.equal(marker.hidden,true);
 assert.equal(buttons[1].getAttribute('aria-pressed'),'true');
});
