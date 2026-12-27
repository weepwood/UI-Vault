// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { Asset, Labels, Action, Choose } from '../typed/workbench-types.js';
import React from 'react';
import type { SearchQueryToken } from '../typed/core/search-query.js';
import type { PanelMotionInput } from '../typed/core/panel-motion.js';
interface CompactSearchPanelProps {
    inputRef: React.RefObject<HTMLInputElement | null>;
    value: string;
    onChange: Choose;
    items: readonly Asset[];
    labels: Labels;
    loading: boolean;
    error: string | null;
    onRetry: Action;
    recentIds?: readonly string[];
    onChoose: Choose;
    onClose: (restore?: boolean) => void;
    open?: boolean;
    motionInput: React.RefObject<PanelMotionInput>;
    onExitComplete: Action;
    /** 去掉语法 token 后的字面查询词，用于高亮、匹配详情与「是否有关键词」判断；缺省按整段查询处理。 */
    queryText?: string | undefined;
    searchingDetails?: boolean | undefined;
    retrySearch?: Action | undefined;
    /** 已识别的筛选语法 token，渲染为可移除的芯片。 */
    tokens?: readonly SearchQueryToken[];
    /** 零结果时确定可搜到内容的改写建议。 */
    suggestions?: readonly string[];
    /** 最近执行过的搜索（最多 5 条），空查询时展示。 */
    recentSearches?: readonly string[];
    favorites?: ReadonlySet<string>;
    onToggleFavorite?: (id: string) => void;
    onLocate?: (id: string) => void;
    onApplySearch?: (query: string) => void;
}
export declare function CompactSearchPanel({ inputRef, value, onChange, items, labels, loading, error, onRetry, recentIds, onChoose, onClose, open, motionInput, onExitComplete, queryText, searchingDetails, retrySearch, tokens, suggestions, recentSearches, favorites, onToggleFavorite, onLocate, onApplySearch }: CompactSearchPanelProps): React.JSX.Element;
export {};
