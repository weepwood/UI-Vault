// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { ProjectHealthSnapshot } from '../typed/core/project-health.js';
import type { CatalogProject } from '../typed/core/catalog-types.js';
export interface ProjectHealthPanelProps {
    project: CatalogProject | null | undefined;
    snapshot: ProjectHealthSnapshot | null | undefined;
}
export declare function ProjectHealthPanel({ project, snapshot }: ProjectHealthPanelProps): import("react").JSX.Element | null;
