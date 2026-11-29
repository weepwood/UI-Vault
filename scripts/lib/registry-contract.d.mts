// Generated from canonical TypeScript by npm run types:sync; do not edit.
export type RegistryKind = 'tokens' | 'css' | 'css-recipes' | 'framework-source';
export type RegistryFramework = 'react' | 'vue';
export type RuntimeDependencies = Record<string, string>;
export interface RegistryFileDigest {
    path: string;
    sha256: string;
}
export interface RegistryFile extends RegistryFileDigest {
    content: string;
}
export interface RegistryModule {
    format: 'ui-vault-foundation-registry';
    protocolVersion: 1;
    id: string;
    title?: string;
    kind?: RegistryKind;
    version: string;
    license: 'MIT';
    dependencies: string[];
    files: RegistryFile[];
    framework?: RegistryFramework;
    runtime?: RuntimeDependencies;
    delivery?: 'vendored-snapshot';
    notice?: string;
}
export interface RegistryIndexItem {
    id: string;
    title: string;
    kind: RegistryKind;
    dependencies: string[];
    framework?: RegistryFramework;
    runtime?: RuntimeDependencies;
    path: string;
    fileCount: number;
    files?: RegistryFileDigest[];
}
export interface RegistryIndex {
    format: 'ui-vault-foundation-registry';
    protocolVersion: 1;
    version: string;
    items: RegistryIndexItem[];
}
export interface RegistrySnapshot {
    index: RegistryIndex;
    items: RegistryModule[];
}
export interface ModuleVersion {
    id: string;
    version: string;
}
export interface InstallPlan {
    registryVersion: string;
    modules: ModuleVersion[];
    runtime: RuntimeDependencies;
    files: RegistryFile[];
}
export interface RegistryLock {
    format: 'ui-vault-registry-lock';
    version: 1;
    registryVersion: string;
    requested: string[];
    modules: ModuleVersion[];
    runtime: RuntimeDependencies;
    files: RegistryFileDigest[];
}
export interface InstallResult {
    target: string;
    modules: ModuleVersion[];
    runtime: RuntimeDependencies;
    files: RegistryFileDigest[];
}
export type VerificationReason = 'missing' | 'unreadable' | 'unsafe' | 'modified' | 'lock-mismatch';
export interface VerificationIssue {
    path: string;
    reason: VerificationReason;
}
export interface VerificationResult {
    target: string;
    registryVersion: string;
    verified: boolean;
    checked: number;
    total: number;
    issues: VerificationIssue[];
}
export interface FileChange {
    path: string;
    before: string | null;
    after: string | null;
    status: 'unchanged' | 'added' | 'removed' | 'changed';
}
export interface RuntimeChange {
    package: string;
    before: string | null;
    after: string | null;
}
export interface UpdatePlan {
    from: string;
    to: string;
    changes: FileChange[];
    runtimeChanges: RuntimeChange[];
    issues: VerificationIssue[];
    unexpected: string[];
    readyForReview: boolean;
    writePerformed: false;
}
export interface UpdateResult {
    plan: UpdatePlan;
    candidate: InstallResult;
    verified: true;
    sourcePreserved: true;
    notice: string;
}
