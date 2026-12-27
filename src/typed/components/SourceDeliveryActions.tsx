import type {ReactNode} from 'react';
import type {Asset,CopyText,Notify} from '../workbench-types.js';
import {resolveAsset} from '../core/render.js';
import {downloadSourceText,type SourceFile} from '../core/source-files.js';
import {getRepositoryArchiveUrl,getStandaloneBundlePath} from '../core/project-delivery.js';
import {Icon} from './WorkbenchSelect.jsx';

function sourceLink(asset:Asset|null|undefined,file?:{path:string}){
  if(!asset)return 'https://github.com/weepwood/UI-Vault';
  if(asset.source==='local'&&(file?.path||asset.code)){
    return 'https://github.com/weepwood/UI-Vault/blob/main/'+(file?.path||asset.code)!.split('/').map(encodeURIComponent).join('/');
  }
  return asset.sourceUrl||asset.url||asset.originRepo||'https://github.com/weepwood/UI-Vault';
}

// 交付操作与对应说明共用同一份 ZIP 判定。读取状态和重试入口由弹窗传入。
export function SourceDeliveryActions({asset,selectedFile,source,isCurrent,onCopyText,notify,children}:{
  asset:Asset|null|undefined;selectedFile:SourceFile|undefined;
  source:{text:string;ready:boolean};isCurrent:boolean;
  onCopyText:CopyText;notify:Notify;children:ReactNode;
}){
  // 独立交付文件通过静态白名单生成；外部仓库由 GitHub 提供整仓快照。
  const standaloneBundle=getStandaloneBundlePath(asset);
  const repositoryArchive=getRepositoryArchiveUrl(asset);
  function downloadCurrent(){
    if(!isCurrent||!source.ready||!selectedFile)return;
    try{const name=downloadSourceText(source.text,selectedFile.name);notify('已下载 '+name);}
    catch{notify('下载失败，请通过 GitHub 查看并保存文件');}
  }
  return (
    <>
      <div className="source-actions">
        {children}
        <div className="source-buttons" role="group" aria-label="源码操作">
          <button type="button" id="source-copy" disabled={!isCurrent||!source.ready}
            onClick={()=>onCopyText(source.text,'项目源码已复制')}>
            <Icon name="copy"/><span>复制源码</span>
          </button>
          <button type="button" id="source-download" disabled={!isCurrent||!source.ready}
            onClick={downloadCurrent}>
            <Icon name="download"/><span>下载文件</span>
          </button>
          {standaloneBundle&&<a id="source-bundle" href={resolveAsset(standaloneBundle)}
            download={asset!.id+'.zip'} className="source-standalone-action" title="仅包含该 Demo 已审核的独立文件">
            <Icon name="download"/><span>下载独立演示 ZIP</span>
          </a>}
          {repositoryArchive&&<a id="source-repo-archive" href={repositoryArchive}
            target="_blank" rel="noopener noreferrer"
            title="GitHub 仓库快照；若当前资源属于仓库子目录，压缩包将包含完整仓库">
            <Icon name="download"/><span>下载完整仓库 ZIP</span>
          </a>}
          <a id="source-repo" hidden={asset?.privateSnapshot} className="source-upstream-action" href={sourceLink(asset,selectedFile)} target="_blank" rel="noopener noreferrer">
            <Icon name="external-link"/><span>GitHub 源码</span>
          </a>
        </div>
      </div>
      <p className="source-delivery-note" role="note">
        {asset?.privateSnapshot?'历史源码、版本哈希及变更证据位于主预览区。没有独立交付包。':asset?.source==='external'
          ?'仓库 ZIP 包含完整项目；复用前请核对许可证与依赖。'
          :standaloneBundle
            ?'独立演示 ZIP 只包含该页面需要的已登记静态文件，可脱离 UI-Vault 工作台使用。'
            :asset?.copyable===true
              ?'该 Demo 是可独立保存的单文件页面；如需复用，请保留源码中的来源与许可证说明。'
              :'源码供参考；依赖与构建方式请查看原项目。'}
      </p>
    </>
  );
}
