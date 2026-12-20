// Shared read-only search used by the browser and offline CLI.
export interface KnowledgeFile {path:string;sha256:string;bytes:number;[key:string]:unknown}
export interface KnowledgeRecord {
 key:string;id:string;version:string;title:string;description:string;type:string;projectId:string;
 provenance:{kind:string;license:string;[key:string]:unknown};
 style:{tags:string[];scope:string;review:string;evidence:string|null};
 guide:KnowledgeFile|null;preview:KnowledgeFile|null;
 delivery:{title:string;mode:string;technologies?:string[];sourceFiles:(KnowledgeFile & {name:string})[];[key:string]:unknown};
 archiveReview?:{observation:string;[key:string]:unknown};
 [key:string]:unknown;
}
export interface DesignRecipe {
 id:string;title:string;principle:string;mechanism:string;useWhen:string;avoidWhen:string;agentInstruction:string;
 references:string[];checks:string[];implementation?:{assetId:string;experimentId:string;version:string};
}
export interface KnowledgeIndex {
 format:string;version:number;catalogSha256:string;records:KnowledgeRecord[];recipes:DesignRecipe[];
}
export interface SearchKnowledgeOptions {query?:string;tag?:string;type?:string;version?:string;delivery?:string;recipe?:string;limit?:number}
export interface KnowledgeSearchResult {
 format:string;version:number;catalogSha256:string;total:number;limit:number;
 results:{score:number;record:KnowledgeRecord;recipes:DesignRecipe[]}[];notice:string;
}
export function searchKnowledge(index:unknown,{query='',tag='',type='',version='',delivery='',recipe='',limit=20}:SearchKnowledgeOptions={}):KnowledgeSearchResult{
 // 外部 JSON 的信任边界：下一行在运行时校验协议版本与 records/recipes 数组，记录结构由构建脚本 knowledge-index.mjs 保证。
 const knowledge=index as KnowledgeIndex|null|undefined;
 if(knowledge?.format!=='ui-vault-knowledge-index'||knowledge.version!==1||!Array.isArray(knowledge.records)||knowledge.records.length>10000||!Array.isArray(knowledge.recipes))throw Error('知识索引协议不兼容');
 if(typeof query!=='string'||query.length>256)throw Error('query 必须为最多256字符的文本');
 if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('limit 必须为 1–100');
 const words=query.trim().toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
 const hits:KnowledgeSearchResult['results']=[];
 for(const row of knowledge.records){
  if(tag&&!row.style.tags.includes(tag)||type&&row.type!==type||version&&row.version!==version||delivery&&row.delivery.mode!==delivery)continue;
  const title=[row.key,row.title].join(' ').toLocaleLowerCase('en');
  const body=[row.description,...row.style.tags,row.style.evidence,row.archiveReview?.observation,row.type,row.delivery.mode,...row.delivery.sourceFiles.map(file=>file.path)].filter(Boolean).join(' ').toLocaleLowerCase('en');
  const recipes=knowledge.recipes.filter(item=>item.references.includes(row.id)||(row.version==='original'&&item.implementation?.assetId===row.id));
  if(recipe&&!recipes.some(item=>item.id===recipe))continue;
  const related=recipes.map(recipe=>[recipe.id,recipe.title,recipe.principle,recipe.mechanism,recipe.useWhen].join(' ')).join(' ').toLocaleLowerCase('en');
  if(!words.every(word=>title.includes(word)||body.includes(word)||related.includes(word)))continue;
  const score=words.reduce((n,word)=>n+(title.includes(word)?8:body.includes(word)?4:1),0);
  hits.push({score,record:row,recipes});
 }
 hits.sort((a,b)=>b.score-a.score||a.record.key.localeCompare(b.record.key,'en'));
 return {format:'ui-vault-knowledge-search',version:1,catalogSha256:knowledge.catalogSha256,total:hits.length,limit,results:hits.slice(0,limit),notice:'仅登记元数据与派生配方；许可非法律审查，源码非运行认证。'};
}
