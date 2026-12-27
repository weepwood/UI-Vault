/** 收藏备份格式：带版本号的 JSON，导出/导入共用的纯函数。 */
export const FAVORITES_BACKUP_VERSION=1 as const;
export const MAX_FAVORITES_BACKUP_BYTES=256*1024;
export const MAX_FAVORITES_BACKUP_ITEMS=5000;

export interface FavoritesBackup {
 version:typeof FAVORITES_BACKUP_VERSION;
 favorites:string[];
}
export interface ParsedFavoritesBackup {
 favorites:string[];
 /** 非字符串、空值、超长或不在当前目录中的条目数。 */
 skipped:number;
 total:number;
}

/** 导出的收藏按首次加入顺序去重；未知版本或缺失字段的文件在解析时被拒绝。 */
export function serializeFavoritesBackup(favorites:Iterable<string>):string{
 const unique=new Set<string>();
 for(const item of favorites){
  if(typeof item!=='string')continue;
  const id=item.trim();
  if(id&&id.length<=200)unique.add(id);
 }
 const payload:FavoritesBackup={version:FAVORITES_BACKUP_VERSION,favorites:[...unique]};
 if(unique.size>MAX_FAVORITES_BACKUP_ITEMS)throw new RangeError('收藏备份条目过多');
 const text=JSON.stringify(payload,null,2)+'\n';
 if(new TextEncoder().encode(text).length>MAX_FAVORITES_BACKUP_BYTES)throw new RangeError('收藏备份不得超过 256 KB');
 return text;
}

export function parseFavoritesBackup(input:unknown,knownIds?:ReadonlySet<string>|null):ParsedFavoritesBackup{
 if(typeof input!=='string')throw new RangeError('收藏备份必须是 JSON 文本');
 if(new TextEncoder().encode(input).length>MAX_FAVORITES_BACKUP_BYTES)throw new RangeError('收藏备份不得超过 256 KB');
 let data:unknown;
 try{data=JSON.parse(input);}catch{throw new SyntaxError('收藏备份不是有效的 JSON');}
 if(!data||typeof data!=='object'||Array.isArray(data))throw new RangeError('收藏备份格式无效');
 const record=data as Record<string,unknown>;
 if(record.version!==FAVORITES_BACKUP_VERSION)throw new RangeError('不支持的收藏备份版本');
 // 标准收藏文件没有 format。旧个人备份只读取收藏，不接收偏好或研究数据。
 if(record.format!==undefined&&record.format!=='ui-vault-personal-backup')throw new RangeError('不支持的收藏备份格式');
 const list=record.favorites;
 if(!Array.isArray(list))throw new RangeError('收藏备份缺少 favorites 列表');
 if(list.length>MAX_FAVORITES_BACKUP_ITEMS)throw new RangeError('收藏备份条目过多');
 const favorites:string[]=[],seen=new Set<string>();
 let skipped=0;
 for(const entry of list){
  if(typeof entry!=='string'){skipped++;continue;}
  const id=entry.trim();
  if(!id||id.length>200){skipped++;continue;}
  if(seen.has(id))continue;
  if(knownIds&&!knownIds.has(id)){skipped++;continue;}
  seen.add(id);
  favorites.push(id);
 }
 return {favorites,skipped,total:list.length};
}

/** 导入只追加不覆盖；返回合并后的集合与真实新增数量。 */
export function mergeFavorites(current:Iterable<string>,incoming:Iterable<string>):{favorites:Set<string>;added:number}{
 const favorites=new Set<string>();
 for(const item of current)if(typeof item==='string'&&item)favorites.add(item);
 let added=0;
 for(const item of incoming){
  if(typeof item!=='string'||!item||favorites.has(item))continue;
  favorites.add(item);
  added++;
 }
 return {favorites,added};
}
