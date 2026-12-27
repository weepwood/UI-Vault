// A small runtime boundary for broken or mixed static catalog responses.
// Full schema and license/path rules remain build-time responsibilities.
export function validateRuntimeCatalog(assets:unknown,categories:unknown,projects:unknown,{index=false}={}):void{
 const text=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
 const strings=(value:unknown):value is string[]=>Array.isArray(value)&&value.every(v=>typeof v==='string');
 const records=(rows:unknown,valid:(row:Record<string,unknown>)=>boolean):boolean=>{
   if(!Array.isArray(rows))return false;
   const ids=new Set<unknown>();
   return rows.every(item=>{
     // 外部数据已校验为非 null 对象；按索引签名读取以便逐字段验证。
     const row:Record<string,unknown>|null=typeof item==='object'&&item!==null?item as Record<string,unknown>:null;
     if(!row||!text(row.id)||ids.has(row.id)||!valid(row))return false;
     ids.add(row.id);return true;
   });
 };
 if(!records(categories,row=>text(row.label))||!records(projects,row=>text(row.name))||
    !records(assets,row=>text(row.title)&&
      (index?['description','reuseNotes','tuningPoints'].every(key=>!Object.hasOwn(row,key)):text(row.description))&&text(row.type)&&strings(row.tags)&&strings(row.technologies)&&
      (row.source==='local'?text(row.preview)&&text(row.code):row.source==='external'&&text(row.url))&&
      ['reuseNotes','tuningPoints'].every(key=>row[key]===undefined||strings(row[key]))&&
      ['versions','sourceFiles','privateViews','relatedAssets'].every(key=>row[key]===undefined||Array.isArray(row[key]))))
   throw Error('资源清单格式不正确');
}
