/**
 * 目录数据的领域类型。字段与 catalog/asset.schema.json、catalog/project.schema.json 对应，
 * 运行时附加的字段单独列出；协议允许扩展，因此保留 unknown 索引签名，未声明的字段按 unknown 处理。
 */
export type AssetSource='local'|'external';
export type AssetCover='warm'|'glass'|'aurora'|'editor'|'style'|'mosaic'|'motion'|'native';
export type CurationStage='draft'|'refining'|'stable';
export type PreviewCapability='downloads'|'popups'|'fullscreen'|'webgpu';

export interface SourceFileEntry {path:string;label?:string}
export interface AssetVersion {
 id:string;label:string;preview:string;code:string;designGuidePath:string;description:string;
 originRepo:string;sourceUrl:string;license:string;projectId:string;
 [key:string]:unknown;
}
/** 本地私有档案的隔离运行视图；仅在本地服务可见，公开构建不包含。 */
export interface PrivateView {id:string;preview:string;label?:string;[key:string]:unknown}

export interface CatalogAsset {
 id:string;title:string;type:string;source:AssetSource;
 /** 索引尚未补齐分片时无正文。独立资产与完整清单仍要求非空简介。 */
 description?:string;
 tags:string[];technologies:string[];license:string;featured:boolean;created:string;
 subtitle?:string;
 /** 预览页路径（demos/…/index.html） */
 preview?:string;
 /** 源码页路径；单文件 Demo 与 preview 相同 */
 code?:string;
 url?:string;
 cover?:AssetCover;
 coverImage?:string;
 copyable?:boolean;
 publish?:string[];
 originRepo?:string;originName?:string;originDemoUrl?:string;sourceUrl?:string;siteUrl?:string;
 reuseNotes?:string[];
 curated?:boolean;curationStage?:CurationStage;tuningGuide?:string;tuningPoints?:string[];
 sourceFiles?:SourceFileEntry[];
 previewCapabilities?:PreviewCapability[];
 externalLinkBridge?:boolean;
 bundleFiles?:string[];
 projectId?:string;
 designGuidePath?:string;
 versions?:AssetVersion[];
 // 以下为运行时附加字段，不出现在 schema 中
 privateSnapshot?:boolean;privateLive?:boolean;privateViews?:PrivateView[];relatedAssets?:{id:string;relationship:string;title:string}[];
 privateProfile?:{project:string;composition:{asset:string;snapshot:string;revision:string;slot:unknown}[]};
 [key:string]:unknown;
}

export type ProjectKind=string;
export interface CatalogProject {
 id:string;name:string;kind:ProjectKind;repository:string;
 privateSnapshot?:boolean;defaultBranch?:string;homepage?:string;
 [key:string]:unknown;
}
export interface CatalogCategory {id:string;label:string;symbol?:string;[key:string]:unknown}
/** 目录文案表（搜索、排序与分组标签），随 content/assets.json 下发。 */
export type CatalogLabels=Record<string,string>;
