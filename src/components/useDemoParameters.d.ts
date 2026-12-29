// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { CatalogAsset } from '../typed/core/catalog-types.js';
import type { ParameterSchema, ParameterValues } from '../typed/core/demo-parameters.js';
/** 一次参数请求：apply 携带完整快照，read 省略 snapshot（键仍存在、值为 undefined）。 */
export interface ParameterJob {
    action: string;
    snapshot?: ParameterValues | undefined;
    revision: number;
}
/** 发送后用于匹配响应的凭据：请求 ID 与目标 iframe。 */
export interface ParameterRequestToken {
    id: string;
    frame: HTMLIFrameElement;
}
export interface ParameterJobResult {
    values?: ParameterValues | undefined;
    error?: string;
}
export declare function useDemoParameters(asset: CatalogAsset, liveEditing?: boolean): {
    fields: ParameterSchema | null;
    motion: boolean | undefined;
    waitingForPreview: boolean;
    values: ParameterValues | null | undefined;
    setValues: import("react").Dispatch<import("react").SetStateAction<ParameterValues | null | undefined>>;
    status: string;
    setStatus: import("react").Dispatch<import("react").SetStateAction<string>>;
    busy: boolean;
    blocking: boolean;
    drafts: Record<string, string>;
    setDrafts: import("react").Dispatch<import("react").SetStateAction<Record<string, string>>>;
    markEdited: () => void;
    readImport: <T>(file: File, maxBytes: number, parse: (raw: string) => T, apply: (value: T) => void, errorMessage: string) => Promise<void>;
    autoApply: boolean | undefined;
    setAutoApply: import("react").Dispatch<import("react").SetStateAction<boolean | undefined>>;
    request: (action: string, snapshot?: ParameterValues | null | undefined) => void;
    scheduleLive: (next: unknown, needsConfirmation?: boolean) => void;
    cancelQueued: () => void | undefined;
    confirmationRequired: boolean;
    setConfirmationRequired: import("react").Dispatch<import("react").SetStateAction<boolean>>;
};
