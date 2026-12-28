// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Project, Labels, Choose, GroupMode } from '../typed/workbench-types.js';
interface RowProps {
    onRemoveFavorite?: Choose | undefined;
    group?: import('../typed/core/catalog-consolidation.js').DirectoryHeading<Asset> | undefined;
    child?: boolean;
    expanded?: boolean;
    onToggle?: (id: string) => void;
    labels: Labels;
    onSelect: Choose;
    query?: string | undefined;
}
interface ListProps extends RowProps {
    browse?: import('../useCatalogResults.js').Browse | null;
    items: Asset[];
    selectedId: string | undefined;
    loading?: boolean;
    projects?: Project[];
    groupByProject?: boolean;
    groupBy?: GroupMode;
    scrollRoot?: HTMLElement | undefined;
    virtualize?: boolean;
    density?: string;
    /** 从命令面板「在目录中定位」跳转时的一次性滚动/聚焦目标。 */
    reveal?: {
        id: string;
    } | null | undefined;
}
import React from 'react';
export declare function ProjectRow({ asset, labels, selected, onSelect, onRemoveFavorite, query, position, setSize, group, expanded, child, onToggle }: RowProps & {
    asset: Asset;
    selected: boolean;
    position?: number;
    setSize?: number;
}): React.JSX.Element;
export declare function ProjectList({ items, browse, labels, selectedId, onSelect, onRemoveFavorite, query, loading, projects, groupByProject, groupBy, scrollRoot, virtualize, density, reveal }: ListProps): React.JSX.Element;
export {};
