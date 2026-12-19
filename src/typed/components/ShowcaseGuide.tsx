import type {MouseEvent} from 'react';
import {componentFamilyOf} from '../core/component-families.js';
import type {ComponentFamily} from '../core/component-families.js';
import {getAssetDeliveryLabel} from '../core/project-delivery.js';
import type {CatalogAsset} from '../core/catalog-types.js';

// Only the walkthroughs are editorial. Membership, names and delivery come from the live catalog.
const walkthroughs:Record<string,string>={
  'tabs-lab':'同页切换内容：每项提供标签和面板。选择手动激活，用方向键移焦，再按 Enter；禁用项应被跳过。',
  'endfield-nav-tab':'只研究竖排标签的选中态。字体和插画等素材许可待核实，不可据此再分发。',
  'search-suggest-lab':'输入关键词获取建议。用上下键浏览、Enter 确认；按 Esc 收起后保留输入。',
  'combobox-search':'从固定清单选值：提供城市名和三字码。输入不存在的代码检查空态，改输有效值后按 Enter 选定。',
  'sortable-drag-list':'单列调整顺序：每行需要稳定标识。用上移、下移代替拖拽，核对边界按钮和位置播报。',
  'kanban-drag-lab':'跨列搬运：提供卡片、所属列与容量。空格拿起，方向键选落点，Esc 取消；满列应拒绝放入。'
};

export interface ShowcaseGuideProps {asset:CatalogAsset|null|undefined;assets?:readonly CatalogAsset[];onSelect?:(id:string)=>void}
export function ShowcaseGuide({asset,assets=[],onSelect}:ShowcaseGuideProps){
  if(asset?.privateSnapshot||!['workbench-components','interaction-examples'].includes(asset?.id??''))return null;
  const groups=new Map<ComponentFamily,CatalogAsset[]>();
  for(const id of Object.keys(walkthroughs)){
    const item=assets.find(x=>x.id===id&&x.source==='local'&&!x.privateSnapshot&&!x.unlisted);
    const family=componentFamilyOf(item);
    if(!family||!item)continue;
    if(!groups.has(family))groups.set(family,[]);
    groups.get(family)?.push(item);
  }
  if(!groups.size)return null;
  function follow(event:MouseEvent<HTMLAnchorElement>,id:string){
    if(!onSelect||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    onSelect(id);
  }
  return <section className="project-info" aria-label="按场景选组件">
    <h3>按场景选组件</h3>
    <p>当前展厅：{getAssetDeliveryLabel(asset)}。选择下方示例可打开真实预览。交付标签只说明文件形式，不代表授权或安装验证。</p>
    {[...groups].map(([family,items])=><div key={family.name} className="project-links related-implementations">
      <strong>{family.name}</strong>
      {items.map(item=><div key={item.id} className="related-implementation">
        <a href={'?asset='+item.id} aria-describedby={'guide-'+item.id} onClick={event=>follow(event,item.id)}>{item.title}</a>
        <span id={'guide-'+item.id}>{getAssetDeliveryLabel(item)} · {walkthroughs[item.id]}</span>
      </div>)}
    </div>)}
  </section>;
}
