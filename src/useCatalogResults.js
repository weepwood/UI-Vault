// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useMemo } from 'react';
import { compactThemeBrowse, consolidatedThemeOf } from '../assets/core/catalog-consolidation.js';
import { filterAssets, catalogFacetOptions, createCatalogFacetMatcher, facetSelection } from '../assets/core/catalog.js';
// assets/core 尚未类型化，JS 推断的签名遗漏了多选分面与 activeId 等实际入参。
const filterSession = filterAssets;
const facetOptions = catalogFacetOptions;
const compactBrowse = compactThemeBrowse;
// 基础范围只评分排序一次；分面切换直接从有序结果提取子集。
export function useCatalogResults(state) {
    const { assets, favorites, labels, category, tag, reuse, query, sort, style, technology, source, projectId, favoritesOnly, importedOnly, curatedOnly } = state;
    const filters = useMemo(() => ({ labels, category, reuse, query, sort, favoritesOnly, importedOnly, curatedOnly }), [labels, category, reuse, query, sort, favoritesOnly, importedOnly, curatedOnly]);
    const tagAssets = useMemo(() => filterSession(assets, filters, favorites), [assets, filters, favorites]);
    const selectedFacets = useMemo(() => ({ tag, style, technology, source, projectId }), [tag, style, technology, source, projectId]);
    const matches = useMemo(() => Object.values(selectedFacets).some(value => facetSelection(value).length)
        ? tagAssets.filter(createCatalogFacetMatcher(selectedFacets)) : tagAssets, [tagAssets, selectedFacets]);
    // Only compact an unqualified browse, never search, favorites or explicit facets.
    const compact = !query?.trim() && !favoritesOnly && !importedOnly && !curatedOnly && !reuse &&
        (category === 'all' || category === 'style') && (!state.groupBy || state.groupBy === 'none') && sort !== 'project' && !Object.values(selectedFacets).some(value => facetSelection(value).length);
    const theme = consolidatedThemeOf(state.active);
    const activeId = theme && state.active && theme.alternates.includes(state.active.id) ? state.active.id : null;
    const filtered = useMemo(() => compact ? compactBrowse(matches, { activeId, favorites }) : matches, [matches, compact, activeId, favorites]);
    const facets = useMemo(() => facetOptions(tagAssets, selectedFacets), [tagAssets, selectedFacets]);
    const tags = useMemo(() => facets.tag.map(item => item.value), [facets.tag]);
    return { filtered, tags, facets };
}
