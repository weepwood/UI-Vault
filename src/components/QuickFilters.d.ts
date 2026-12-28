// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { WorkbenchSession } from '../workbench-reducer.js';
export interface QuickFiltersProps {
    favoriteCount?: number;
    state: WorkbenchSession;
    onFilter: (key: string, value?: string) => void;
    onProject: (id: string) => void;
}
export declare function QuickFilters({ state, onFilter, onProject, favoriteCount }: QuickFiltersProps): import("react").JSX.Element;
