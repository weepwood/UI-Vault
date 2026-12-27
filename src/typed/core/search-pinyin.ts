// 拼音首字母 / 全拼离线索引（构建期由 scripts/lib/search-pinyin.mjs 生成）。
// 运行时只读已生成的紧凑表，不依赖任何拼音库；缺失或格式错误时整体退回普通搜索。
export const PINYIN_INDEX_VERSION=1;
/** [首字母串, 全拼串]，均为小写字母与数字，不含空格。 */
export type PinyinEntry=readonly [initials:string,full:string];
/** assetId → 拼音条目；只包含标题/标签/副标题中可检索的字符。 */
export type PinyinIndex=ReadonlyMap<string,PinyinEntry>;

const PINYIN_TERM=/^[a-z0-9]{2,32}$/;

/** 解析发布目录中的 search-pinyin.json；任何脏数据都整体拒绝而不是部分生效。 */
export function decodePinyinIndex(parsed:unknown):PinyinIndex|null{
  if(typeof parsed!=='object'||parsed===null)return null;
  const input=parsed as {version?:unknown;entries?:unknown};
  if(input.version!==PINYIN_INDEX_VERSION||!Array.isArray(input.entries))return null;
  const index=new Map<string,PinyinEntry>();
  for(const row of input.entries){
    if(!Array.isArray(row)||row.length!==3)return null;
    const [id,initials,full]=row as [unknown,unknown,unknown];
    if(typeof id!=='string'||!id||index.has(id)||typeof initials!=='string'||typeof full!=='string')return null;
    if(!/^[a-z0-9]+$/.test(initials)||!/^[a-z0-9]+$/.test(full))return null;
    index.set(id,[initials,full]);
  }
  return index.size?index:null;
}

// 只有纯字母数字的查询词才尝试拼音匹配，中文或符号词保持原逻辑。
export function isPinyinTerm(term:string):boolean{
  return PINYIN_TERM.test(term);
}

/**
 * 拼音匹配质量：首字母精确/前缀高于包含，全拼同理；未命中返回 0。
 * 结果只作为元数据字段都未命中时的补充分数，不覆盖标题/标签的直接命中。
 */
export function pinyinMatch(entry:PinyinEntry|undefined,term:string):number{
  if(!entry||!isPinyinTerm(term))return 0;
  const [initials,full]=entry;
  if(initials===term)return 1.2;
  if(initials.startsWith(term))return 1.05;
  if(initials.includes(term))return .82;
  if(full===term)return 1.1;
  if(full.startsWith(term))return .92;
  if(full.includes(term))return .7;
  return 0;
}
