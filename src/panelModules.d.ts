// Generated from canonical TypeScript by npm run types:sync; do not edit.
export declare const loadSearchPanel: () => Promise<typeof import("./components/CompactSearchPanel.jsx")>;
export declare const loadSettingsPanel: () => Promise<typeof import("./components/SettingsPanel.jsx")>;
export declare const loadParameterDock: () => Promise<typeof import("./components/ParameterDock.jsx")>;
export declare const loadAIContext: () => Promise<typeof import("./components/AIContext.jsx")>;
export declare const loadSourcePanel: () => Promise<typeof import("./components/ProjectDialog.jsx")>;
export declare const loadProjectDialog: () => Promise<{
    ProjectDialog: typeof import("./components/ProjectDialog.jsx").ProjectDialog;
    AIContextPanel: typeof import("./components/AIContext.jsx").AIContextPanel;
}>;
export declare function preloadPanel(load: () => Promise<unknown>): void;
