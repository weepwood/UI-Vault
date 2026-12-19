const MESSAGE_TYPE='ui-vault:external-link-blocked';
export interface ExternalLinkNotice {hostname:string;href:string}

// Sandbox iframe origins are opaque, so trust the exact frame window and validate the URL.
export function getExternalLinkNotice(event:MessageEvent<unknown>|null|undefined,frame:HTMLIFrameElement|null|undefined,siteUrl:string):ExternalLinkNotice|null{
 if(!frame?.contentWindow||event?.source!==frame.contentWindow)return null;
 const data=event.data;
 if(typeof data!=='object'||data===null||!('type' in data)||data.type!==MESSAGE_TYPE||!('href' in data)||typeof data.href!=='string')return null;
 try{
  const base=new URL(siteUrl);
  const target=new URL(data.href,base);
  if(!['http:','https:'].includes(target.protocol)||target.origin===base.origin)return null;
  return {hostname:target.hostname,href:target.href};
 }catch{return null;}
}
