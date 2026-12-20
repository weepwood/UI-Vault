// 工作台源码按职责拆成多个模块；行为合同类测试统一读取这组文件的拼接文本。
// 已类型化的模块读规范 TypeScript 源文件，而不是 tsc 生成的兼容 JS。
import {readFileSync} from 'node:fs';

const WORKBENCH_SOURCES=Object.freeze([
  'src/typed/react-workbench.tsx',
  'src/typed/components/QuickFilters.tsx',
  'src/typed/components/ListControls.tsx',
  'src/typed/useDirectoryDisclosure.ts',
  'src/typed/useCommandPalette.ts'
]);

export function readWorkbenchSource(){
  return WORKBENCH_SOURCES.map(path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8')).join('\n');
}
