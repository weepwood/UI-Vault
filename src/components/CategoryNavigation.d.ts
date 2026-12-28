// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogCategory } from '../typed/core/catalog-types.js';
export interface CategoryNavigationProps {
    categories: readonly CatalogCategory[];
    current: string;
    settingsActive?: boolean;
    onChange: (id: string) => void;
    counts?: ReadonlyMap<string, number>;
}
export declare function CategoryNavigation({ categories, current, settingsActive, onChange, counts }: CategoryNavigationProps): import("react").JSX.Element;
