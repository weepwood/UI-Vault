// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ProjectHealthSnapshot } from '../typed/core/project-health.js';
import type { PreviewHealthSnapshot } from '../typed/core/project-operations.js';
import type { CatalogAsset, CatalogProject } from '../typed/core/catalog-types.js';
export interface ProjectOperationsPanelProps {
    projects?: readonly CatalogProject[];
    assets?: readonly CatalogAsset[];
    health?: ProjectHealthSnapshot | null;
    preview?: PreviewHealthSnapshot | null;
    onMenuToggle?: (() => void) | undefined;
    menuOpen?: boolean | undefined;
}
export declare function ProjectOperationsPanel({ projects, assets, health, preview, onMenuToggle, menuOpen }: ProjectOperationsPanelProps): import("react").JSX.Element;
