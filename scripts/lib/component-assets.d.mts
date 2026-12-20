/** Registry 的生成器自身也要在首次 types:sync 前读取这份清单。 */
export interface ComponentAsset {
 id:string; title:string; kind:'framework-source'; framework:'react';
 runtime:Record<string,string>; dependencies:string[];
 sources:{name:string;extension:'js'|'jsx'}[];
 files:string[]; publicFiles:string[];
}
export const componentAssets:ComponentAsset[];
export function componentGeneratedEntries():[string,string][];
export function componentPublicFiles():string[];
