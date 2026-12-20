// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Project, Labels, Choose, GroupMode } from '../typed/workbench-types.js';
interface RowProps {
    labels: Labels;
    onSelect: Choose;
    query?: string | undefined;
}
interface ListProps extends RowProps {
    items: Asset[];
    selectedId: string | undefined;
    loading?: boolean;
    projects?: Project[];
    groupByProject?: boolean;
    groupBy?: GroupMode;
    scrollRoot?: HTMLElement | undefined;
    virtualize?: boolean;
    density?: string;
}
import React from 'react';
export declare function ProjectRow({ asset, labels, selected, onSelect, query, position, setSize }: RowProps & {
    asset: Asset;
    selected: boolean;
    position?: number;
    setSize?: number;
}): React.JSX.Element;
export declare function ProjectList({ items, labels, selectedId, onSelect, query, loading, projects, groupByProject, groupBy, scrollRoot, virtualize, density }: ListProps): React.JSX.Element;
export {};
