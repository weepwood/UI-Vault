// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { RegistrySnapshot, RegistryIndex } from './registry-contract.mjs';
export declare const REGISTRY_FORMAT = "ui-vault-foundation-registry";
export declare const REGISTRY_ROOT = "subprojects/ui-foundation-kit";
export declare function buildRegistry(root: string): Promise<RegistrySnapshot>;
export declare function writeRegistry(root: string, out: string): Promise<RegistryIndex>;
export declare function prepareRegistryOutput(directory: string, files: readonly string[]): Promise<void>;
export declare function writeRegistrySnapshot({ index, items }: RegistrySnapshot, out: string): Promise<void>;
