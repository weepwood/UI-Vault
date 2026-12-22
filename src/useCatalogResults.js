// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { useMemo, useState } from 'react';
import { directoryGroups, directoryRows } from '../assets/core/catalog-consolidation.js';
import { filterAssets, catalogFacetOptions, createCatalogFacetMatcher, facetSelection } from '../assets/core/catalog.js';
// 基础范围只评分排序一次；分面切换直接从有序结果提取子集。
export function useCatalogResults(state) {
    const { assets, favorites, labels, category, tag, reuse, query, sort, style, technology, source, projectId, favoritesOnly, importedOnly, curatedOnly } = state;
    const filters = useMemo(() => ({ labels, category, reuse, query, sort, favoritesOnly, importedOnly, curatedOnly }), [labels, category, reuse, query, sort, favoritesOnly, importedOnly, curatedOnly]);
    const tagAssets = useMemo(() => filterAssets(assets, filters, favorites), [assets, filters, favorites]);
    const selectedFacets = useMemo(() => ({ tag, style, technology, source, projectId }), [tag, style, technology, source, projectId]);
    const matches = useMemo(() => Object.values(selectedFacets).some(value => facetSelection(value).length)
        ? tagAssets.filter(createCatalogFacetMatcher(selectedFacets)) : tagAssets, [tagAssets, selectedFacets]);
    // 明确的搜索、收藏、分面和分组都保留完整命中，只有浏览时才归并。
    const compact = !query?.trim() && !favoritesOnly && !importedOnly && !curatedOnly && !reuse &&
        (!state.groupBy || state.groupBy === 'none') && sort === 'featured' &&
        !Object.values(selectedFacets).some(value => facetSelection(value).length);
    const index = useMemo(() => directoryGroups(compact ? matches : []), [compact, matches]);
    const [expanded, setExpanded] = useState(() => new Set());
    const [jump, setJump] = useState(null);
    const activeId = state.active && index.parents.has(state.active.id) ? state.active.id : null;
    const filtered = useMemo(() => directoryRows(matches, index, { activeId, favorites, expanded }), [matches, index, activeId, favorites, expanded]);
    const browse = useMemo(() => {
        if (!index.heads.size)
            return null;
        const groups = [...index.heads.values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
        const sections = new Map();
        for (const group of groups) {
            if (!sections.has(group.section))
                sections.set(group.section, []);
            sections.get(group.section).push(group);
        }
        const allOpen = groups.every(group => expanded.has(group.id));
        function toggle(id, open) {
            setExpanded(previous => {
                const next = new Set(previous);
                if (open ?? !next.has(id))
                    next.add(id);
                else
                    next.delete(id);
                return next;
            });
        }
        return { ...index, groups, sections, expanded, allOpen, toggle, jump: jump?.index === index ? jump : null,
            locate(id) { toggle(id, true); setJump({ id, index }); },
            toggleAll() { setExpanded(allOpen ? new Set() : new Set(index.heads.keys())); } };
    }, [index, expanded, jump]);
    const facets = useMemo(() => catalogFacetOptions(tagAssets, selectedFacets), [tagAssets, selectedFacets]);
    const tags = useMemo(() => facets.tag.map(item => item.value), [facets.tag]);
    return { filtered, tags, facets, browse };
}
