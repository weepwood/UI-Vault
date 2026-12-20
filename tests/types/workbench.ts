import type {useWorkbench} from '../../src/typed/useWorkbench.js';
import type {WorkbenchAction} from '../../src/typed/workbench-reducer.js';
import type {PreviewFrame} from '../../src/typed/components/PreviewFrame.jsx';
import type {ComponentProps} from 'react';

declare const app:ReturnType<typeof useWorkbench>;
app.changeFacet('projectId',['example']);
app.changeGroup('technology');
app.dispatch({type:'sort',value:'newest'} satisfies WorkbenchAction);
// @ts-expect-error 未登记的分面不能写入工作台状态
app.changeFacet('project','example');
// @ts-expect-error 不能把分组值当作排序模式
app.changeSort('technology');
// @ts-expect-error 预览尺寸不接受任意字符串
const invalid:ComponentProps<typeof PreviewFrame>={asset:null,mode:'fullscreen'};
void invalid;
