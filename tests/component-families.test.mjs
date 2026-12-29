import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COMPONENT_FAMILIES,componentFamilyOf,relatedComponentAssets,relatedNavigationAssets} from '../assets/core/component-families.js';
import {decodeAssetIndex,decodeAssetManifest} from '../assets/core/catalog-manifest.js';
import {categoryCounts,filterAssets,searchMatchDetail} from '../assets/core/catalog.js';

const assets=decodeAssetManifest(JSON.parse(readFileSync(new URL('../content/assets.json',import.meta.url),'utf8')));
const byId=new Map(assets.map(a=>[a.id,a]));
test('组件家族仅关联真实存在的资产，成员不重复且关系对称',()=>{
  const ids=COMPONENT_FAMILIES.flatMap(family=>family.ids);
  assert.equal(new Set(ids).size,ids.length);
  for(const id of ids){
    const asset=byId.get(id);
    assert.ok(asset,id);
    const family=componentFamilyOf(asset);
    const related=relatedComponentAssets(asset,assets);
    assert.deepEqual(related.map(item=>item.id),family.ids.filter(other=>other!==id));
    assert.ok(related.every(item=>relatedComponentAssets(item,assets).some(other=>other.id===id)));
  }
});
test('家族检索支持中英文和真实同义词，不跨越现有过滤边界',()=>{
  for(const query of ['pagination','分页器']){
    const result=filterAssets(assets,{query,category:'component'});
    assert.ok(result.some(a=>a.id==='pagination-lab'));
    assert.ok(result.some(a=>a.id==='animated-pagination'));
  }
  assert.equal(searchMatchDetail(byId.get('pagination-lab'),'分页器').label,'组件家族');
  assert.ok(!filterAssets(assets,{query:'分页器',category:'design-style'}).some(a=>a.id==='pagination-lab'));
});
test('家族关系不显示缺失资产、私有档案或当前自身',()=>{
  const a=byId.get('pagination-lab'), b=byId.get('animated-pagination');
  assert.deepEqual(relatedComponentAssets(a,[a]),[]);
  assert.deepEqual(relatedComponentAssets(a,[a,{...b,privateSnapshot:true}]),[]);
  assert.deepEqual(relatedComponentAssets({...a,privateSnapshot:true},assets),[]);
});

test('相关导航优先按家族登记顺序跨分类推荐，之后同分类循环补足，排除自身和重复 ID',()=>{
  const current={id:'dropdown-menu',type:'component'};
  const before={id:'before',type:'component'},after={id:'after',type:'component'};
  const menu={id:'menu-button-lab',type:'effect'},context={id:'context-menu',type:'component'};
  const items=Object.freeze([before,context,current,after,{...after},menu,{...current},{id:'other',type:'effect'}]);
  assert.deepEqual(relatedNavigationAssets(current,items),[menu,context,after,before]);
  assert.deepEqual(relatedComponentAssets(current,items),[menu,context],'弹窗仍只展示同家族实现');
  assert.deepEqual(relatedNavigationAssets(before,items),[context,current,after]);
});

test('配套案例在预览中双向直达，不改变家族归属或带出私有版本',()=>{
  for(const [left,right] of [
    ['file-selection-queue','job-recovery-panel'],
    ['compare-slider-lab','screenshot-beautify-lab'],
    ['design-vocabulary','design-resource-library']
  ]){
    for(const [id,other] of [[left,right],[right,left]]){
      const current=byId.get(id),target=byId.get(other);
      assert.equal(relatedNavigationAssets(current,assets)[0]?.id,other);
      assert.ok(!relatedComponentAssets(current,assets).includes(target));
      for(const flag of ['privateSnapshot','privateLive']){
        assert.deepEqual(relatedNavigationAssets(current,[current,{...target,[flag]:true}]),[]);
        assert.deepEqual(relatedNavigationAssets({...current,[flag]:true},assets),[]);
      }
    }
  }
});

test('相关导航最多八项，未登记家族也可使用，候选不足时不混入私有资产或其他分类',()=>{
  const current={id:'pagination-lab',type:'component'};
  const family={id:'animated-pagination',type:'effect'};
  const same=Array.from({length:12},(_,i)=>({id:'item-'+i,type:'component'}));
  assert.deepEqual(relatedNavigationAssets(current,[current,...same,family]),[family,...same.slice(0,7)]);
  assert.deepEqual(relatedNavigationAssets(same[9],same),[...same.slice(10),...same.slice(0,6)]);
  for(const flag of ['privateSnapshot','privateLive']){
    const items=[current,{...family,[flag]:true},{...same[0],[flag]:true},{id:'other',type:'layout'}];
    assert.deepEqual(relatedNavigationAssets(current,items),[]);
    assert.deepEqual(relatedNavigationAssets({...current,[flag]:true},[family,...same]),[]);
  }
  assert.deepEqual(relatedNavigationAssets(null,same),[]);
  assert.deepEqual(relatedNavigationAssets(current,[]),[]);
});

test('索引足以生成全库分类总数与稳定的相关导航，加载正文不改变结果',()=>{
  const index=decodeAssetIndex(JSON.parse(readFileSync(new URL('../content/assets.index.json',import.meta.url),'utf8')));
  const categories=JSON.parse(readFileSync(new URL('../content/categories.json',import.meta.url),'utf8'));
  const counts=categoryCounts(index);
  assert.equal([...counts.values()].reduce((sum,n)=>sum+n,0),assets.length);
  for(const {id} of categories){
    assert.equal(counts.get(id)??0,filterAssets(assets,{category:id}).length);
  }
  for(const asset of index){
    const related=relatedNavigationAssets(asset,index);
    const ids=related.map(item=>item.id);
    assert.equal(new Set([asset.id,...ids]).size,ids.length+1);
    assert.ok(ids.length<=8);
    assert.deepEqual(ids,relatedNavigationAssets(byId.get(asset.id),assets).map(item=>item.id));
  }
});

test('业务家族跨技术来源，仍保留精确分类和资产边界',()=>{
  for(const [query,ids] of [
    ['data grid',['data-table-sortable','sortable-table-lab','frozen-panes-lab']],
    ['层级导航',['file-tree','cascade-tree-lab','treegrid-lab']],
    ['file upload',['file-selection-queue','drop-upload-lab']],
    ['wizard',['multi-step-form-lab','adaptive-stepper']],
    ['command launcher',['command-palette','nexadesk-command-ui']]
  ]){
    const result=filterAssets(assets,{query});
    for(const id of ids)assert.ok(result.some(a=>a.id===id),query+' / '+id);
  }
  assert.equal(componentFamilyOf(byId.get('stepper-lab')),undefined,'数值步进器不属于分步流程');
});

test('同一用途可跨分类发现，精确分类和收藏仍然生效',()=>{
  for(const [query,ids] of [
    ['网格特效',['dither-background','interactive-grid-lab']],
    ['滚动编排',['sticky-card-stack-lab','pinned-horizontal-scroll-lab']],
    ['图标坞',['dock-magnifier','dock-magnify-lab']],
    ['验证码输入',['otp-input','otp-input-lab']]
  ]){
    const hits=filterAssets(assets,{query});
    for(const id of ids)assert.ok(hits.some(row=>row.id===id),id);
    assert.deepEqual(filterAssets(assets,{query,favoritesOnly:true},new Set([ids[0]])).map(row=>row.id),[ids[0]]);
  }
  assert.ok(!filterAssets(assets,{query:'网格特效',category:'effect'}).some(row=>row.id==='dither-background'));
});
