// Generated from canonical TypeScript by npm run types:sync; do not edit.
import type { RegistrySnapshot, RegistryFile, InstallPlan, VerificationResult, InstallResult, UpdatePlan, UpdateResult } from './registry-contract.mjs';
export declare function planRegistryInstall(registry: RegistrySnapshot, requested: readonly string[]): InstallPlan;
export declare function resolveRegistryFiles(registry: RegistrySnapshot, requested: readonly string[]): RegistryFile[];
export declare function verifyRegistrySnapshot(registry: RegistrySnapshot, requested: readonly string[], parent: string, name?: string): Promise<VerificationResult>;
export declare function installRegistrySnapshot(registry: RegistrySnapshot, requested: readonly string[], parent: string, name?: string): Promise<InstallResult>;
export declare function preflightRegistryUpdate(previous: RegistrySnapshot, next: RegistrySnapshot, requested: readonly string[], parent: string): Promise<UpdatePlan>;
export declare function prepareRegistryUpdate(previous: RegistrySnapshot, next: RegistrySnapshot, requested: readonly string[], parent: string, name: string): Promise<UpdateResult>;
/** SHA-256 of the validated snapshot's deterministic JSON representation. Not a signature. */
export declare function registryFingerprint(registry: RegistrySnapshot): {
    registryVersion: string;
    modules: number;
    files: number;
    sha256: string;
};
