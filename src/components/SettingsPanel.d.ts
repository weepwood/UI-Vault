// Generated from canonical TypeScript by npm run types:sync; do not edit.
import React from 'react';
import type { Settings } from '../typed/core/settings.js';
type SettingField = keyof Settings;
export interface SettingsPanelProps {
    settings: Settings;
    onChange: (field: SettingField, value: string) => void;
    onReset: () => void;
    onMenuToggle: () => void;
    menuOpen: boolean | undefined;
    visible: boolean;
    favorites: ReadonlySet<string>;
    knownAssetIds: ReadonlySet<string>;
    onImportFavorites: (ids: readonly string[]) => Promise<{
        added: number;
        total: number;
        persisted: boolean;
    }>;
    onClearFavorites: () => Promise<{
        cleared: number;
        persisted: boolean;
    }>;
}
export declare function SettingsPanel({ settings, onChange, onReset, onMenuToggle, menuOpen, visible, favorites, knownAssetIds, onImportFavorites, onClearFavorites }: SettingsPanelProps): React.JSX.Element;
export {};
