import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../demos/curated/coupon-promo-lab/index.html',import.meta.url),'utf8');
const core=html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const {ITEMS,PROMOS,SHIPPING_CENTS,thresholdProgress,topUpSuggestion,evaluateSelection,findBestCombination}=
  runInNewContext(core+';({ITEMS,PROMOS,SHIPPING_CENTS,thresholdProgress,topUpSuggestion,evaluateSelection,findBestCombination})',{}, {timeout:2000});

function selections(list){
  return Array.from({length:2**list.length},(_,bits)=>list.filter((_,i)=>bits & (1<<i)));
}

test('优惠券的合法试算明细逐分对账，免邮只减一次，最优组合并列时少用券',()=>{
  // 独立按组过滤，避免复用示例本身的冲突检测来判断最优解。
  const valid=selections(PROMOS).filter(list=>{
    const groups=list.map(p=>p.group).filter(Boolean);
    return new Set(groups).size===groups.length &&
      !list.some(p=>p.exclusiveWithGroups?.some(group=>groups.includes(group)));
  }).map(list=>new Set(list.map(p=>p.id)));
  for(const basket of selections(ITEMS)){
    const rows=basket.map(item=>({...item,checked:true}));
    const subtotal=rows.reduce((sum,item)=>sum+item.priceCents*item.qty,0);
    for(const shipping of [false,true]){
      let minimum=Infinity,fewest=Infinity;
      for(const ids of valid){
        const bill=evaluateSelection(rows,ids,shipping);
        const postage=subtotal&&shipping&&!(ids.has('shipfree')&&subtotal>=9900)?SHIPPING_CENTS:0;
        assert.equal(bill.shipping,postage);
        assert.equal(bill.payable,bill.lines.reduce((sum,item)=>sum+item.cents,0));
        assert.ok(Number.isSafeInteger(bill.payable)&&bill.payable>=0&&bill.payable<=subtotal+postage);
        if(bill.payable<minimum||(bill.payable===minimum&&ids.size<fewest)){
          minimum=bill.payable;fewest=ids.size;
        }
      }
      const best=findBestCombination(rows,shipping);
      assert.equal(best.payable,minimum);
      assert.equal(best.ids.size,fewest);
      assert.ok(valid.some(ids=>ids.size===best.ids.size&&[...ids].every(id=>best.ids.has(id))));
    }
  }
});

test('凑单只选择适用品类，候选商品按勾选后的整行金额比较',()=>{
  for(const basket of selections(ITEMS)){
    const rows=ITEMS.map(item=>({...item,checked:basket.includes(item)}));
    for(const promo of PROMOS){
      const {gap}=thresholdProgress(rows,promo);
      const fit=topUpSuggestion(rows,gap,promo);
      const candidates=rows.filter(i=>gap>0&&!i.checked&&(!promo.cat||i.cat===promo.cat)&&i.qty*i.priceCents>=gap);
      if(!candidates.length){assert.equal(fit,null);continue;}
      assert.ok(candidates.includes(fit));
      assert.equal(fit.qty*fit.priceCents,Math.min(...candidates.map(i=>i.qty*i.priceCents)));
      const added=rows.map(item=>item===fit?{...item,checked:true}:item);
      assert.ok(thresholdProgress(added,promo).met);
    }
  }
});
