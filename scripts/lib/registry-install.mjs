// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { mkdir, writeFile, rm, realpath, lstat, readFile, readdir } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { validRegistryRuntimeName, validRegistryFilePath, readRegistryIndex, assertRegistryModuleMatchesIndex, registryDirectoryConflicts } from '../../assets/core/registry-browser.js';
const hash = (value) => createHash('sha256').update(value).digest('hex');
const safePath = (value) => validRegistryFilePath(value);
export function planRegistryInstall(registry, requested) {
    if (registry?.index?.format !== 'ui-vault-foundation-registry' || registry.index.protocolVersion !== 1 || typeof registry.index.version !== 'string' || !registry.index.version.trim() || !Array.isArray(registry.items) || !Array.isArray(requested) || !requested.length || requested.some(id => typeof id !== 'string' || !/^[-a-z0-9]+$/.test(id)))
        throw Error('Registry 协议错误');
    const items = new Map(), files = new Map(), visiting = new Set(), visited = new Set(), modules = [], runtime = new Map();
    for (const item of registry.items) {
        if (!item || typeof item.id !== 'string' || !/^[-a-z0-9]+$/.test(item.id))
            throw Error('模块 ID 无效');
        if (items.has(item.id))
            throw Error('重复模块');
        items.set(item.id, item);
    }
    function visit(id) {
        if (visited.has(id))
            return;
        if (visiting.has(id))
            throw Error('Registry 循环依赖');
        const item = items.get(id);
        if (!item || item.version !== registry.index.version || item.format !== registry.index.format || item.protocolVersion !== 1 || item.license !== 'MIT' || !Array.isArray(item.dependencies) || !Array.isArray(item.files))
            throw Error('缺失或不兼容的模块：' + id);
        visiting.add(id);
        for (const dependency of item.dependencies)
            visit(dependency);
        for (const file of item.files) {
            // 固定已验过的值。异步写入和复验不能再引用调用方可修改的文件对象。
            if (!file)
                throw Error('文件路径或哈希不合法');
            const { path, content, sha256 } = file;
            if (!safePath(path) || path.split('/')[0]?.toLowerCase() === 'registry-lock.json' || typeof content !== 'string' || hash(content) !== sha256)
                throw Error('文件路径或哈希不合法');
            const key = path.toLowerCase(), previous = files.get(key);
            if (previous && (previous.path !== path || previous.sha256 !== sha256))
                throw Error('文件冲突：' + path);
            files.set(key, { path, sha256, content });
        }
        if (item.runtime !== undefined && (!item.runtime || typeof item.runtime !== 'object' || Array.isArray(item.runtime)))
            throw Error('运行时依赖无效：' + id);
        for (const [name, range] of Object.entries(item.runtime || {})) {
            if (typeof range !== 'string' || !range.trim() || !validRegistryRuntimeName(name))
                throw Error('运行时依赖无效：' + id);
            if (runtime.has(name) && runtime.get(name) !== range)
                throw Error('运行时版本冲突：' + name);
            runtime.set(name, range);
        }
        visiting.delete(id);
        visited.add(id);
        modules.push({ id, version: item.version });
    }
    for (const id of requested)
        visit(id);
    if (!files.has('license'))
        throw Error('缺少许可文件');
    const [conflict] = registryDirectoryConflicts(files.values());
    if (conflict)
        throw Error(conflict);
    return { registryVersion: registry.index.version, modules, runtime: Object.fromEntries(runtime), files: [...files.values()] };
}
export function resolveRegistryFiles(registry, requested) { return planRegistryInstall(registry, requested).files; }
function registryLock(plan, requested) {
    return { format: 'ui-vault-registry-lock', version: 1, registryVersion: plan.registryVersion, requested: [...new Set(requested)], modules: plan.modules, runtime: plan.runtime, files: plan.files.map(({ path, sha256 }) => ({ path, sha256 })) };
}
// Compare against the trusted source, not against hashes supplied by the installed lock.
// No writes, no dependency execution, no automatic repair. Never follow a symlink
// within the installed directory, including ancestor directories of a registered file.
export async function verifyRegistrySnapshot(registry, requested, parent, name = 'ui-foundation') {
    if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(name) || !safePath(name))
        throw Error('目标目录名不合法');
    const plan = planRegistryInstall(registry, requested), expected = registryLock(plan, requested);
    const root = await realpath(parent), target = resolve(root, name), issues = [];
    let checked = 0;
    async function inspect(path, maxBytes) {
        let current = target;
        for (const part of ['', ...path.split('/')]) {
            if (part)
                current = resolve(current, part);
            let stat;
            try {
                stat = await lstat(current);
            }
            catch (error) {
                return { reason: error.code === 'ENOENT' ? 'missing' : 'unreadable' };
            }
            if (stat.isSymbolicLink())
                return { reason: 'unsafe' };
            if (current === resolve(target, path)) {
                if (!stat.isFile())
                    return { reason: 'unsafe' };
                if (stat.size > maxBytes)
                    return { reason: 'modified' };
                try {
                    return { content: await readFile(current) };
                }
                catch {
                    return { reason: 'unreadable' };
                }
            }
            if (!stat.isDirectory())
                return { reason: 'unsafe' };
        }
        return { reason: 'unsafe' };
    }
    const expectedBytes = Buffer.byteLength(JSON.stringify(expected, null, 2) + '\n');
    const lock = await inspect('REGISTRY-LOCK.json', Math.max(1024 * 1024, expectedBytes));
    if (lock.reason)
        issues.push({ path: 'REGISTRY-LOCK.json', reason: lock.reason });
    else {
        try {
            if (!isDeepStrictEqual(JSON.parse(lock.content.toString('utf8')), expected))
                issues.push({ path: 'REGISTRY-LOCK.json', reason: 'lock-mismatch' });
        }
        catch {
            issues.push({ path: 'REGISTRY-LOCK.json', reason: 'lock-mismatch' });
        }
    }
    for (const file of plan.files) {
        const result = await inspect(file.path, Buffer.byteLength(file.content));
        if (result.reason)
            issues.push({ path: file.path, reason: result.reason });
        else if (hash(result.content) !== file.sha256)
            issues.push({ path: file.path, reason: 'modified' });
        else
            checked++;
    }
    return { target, registryVersion: plan.registryVersion, verified: issues.length === 0, checked, total: plan.files.length, issues };
}
export async function installRegistrySnapshot(registry, requested, parent, name = 'ui-foundation') {
    if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(name) || !safePath(name))
        throw Error('目标目录名不合法');
    const plan = planRegistryInstall(registry, requested), { files } = plan, lock = registryLock(plan, requested);
    const root = await realpath(parent), target = resolve(root, name);
    // 排他创建：不覆盖既有目录或符号链接；失败仅移除本次新建目录。
    if ((await readdir(root)).some(entry => entry !== name && entry.toLowerCase() === name.toLowerCase()))
        throw Error('目标目录大小写冲突');
    await mkdir(target);
    try {
        for (const file of files) {
            const path = resolve(target, file.path);
            if (!path.startsWith(target + sep))
                throw Error('越界');
            await mkdir(dirname(path), { recursive: true });
            await writeFile(path, file.content, { encoding: 'utf8', flag: 'wx' });
        }
        await writeFile(resolve(target, 'REGISTRY-LOCK.json'), JSON.stringify(lock, null, 2) + '\n', { flag: 'wx' });
    }
    catch (error) {
        await rm(target, { recursive: true, force: true });
        throw error;
    }
    return { target, modules: plan.modules, runtime: plan.runtime, files: files.map(({ path, sha256 }) => ({ path, sha256 })) };
}
// Public Registry migration deliberately uses two trusted snapshots, never the
// installed lock as a source of truth. An isolated candidate is not an in-place update.
export async function preflightRegistryUpdate(previous, next, requested, parent) {
    const before = planRegistryInstall(previous, requested), after = planRegistryInstall(next, requested);
    const verification = await verifyRegistrySnapshot(previous, requested, parent);
    const oldFiles = new Map(before.files.map(f => [f.path, f.sha256]));
    const newFiles = new Map(after.files.map(f => [f.path, f.sha256]));
    const changes = [...new Set([...oldFiles.keys(), ...newFiles.keys()])].sort().map(path => {
        const from = oldFiles.get(path) ?? null, to = newFiles.get(path) ?? null;
        return { path, before: from, after: to, status: from === to ? 'unchanged' : from === null ? 'added' : to === null ? 'removed' : 'changed' };
    });
    const runtimeValue = (runtime, name) => Object.hasOwn(runtime, name) ? runtime[name] ?? null : null;
    const runtimeChanges = [...new Set([...Object.keys(before.runtime), ...Object.keys(after.runtime)])].sort()
        .filter(name => runtimeValue(before.runtime, name) !== runtimeValue(after.runtime, name))
        .map(name => ({ package: name, before: runtimeValue(before.runtime, name), after: runtimeValue(after.runtime, name) }));
    const unexpected = [], issues = [...verification.issues];
    const allowed = new Set(['REGISTRY-LOCK.json', ...oldFiles.keys()]);
    const directories = new Set();
    for (const path of allowed) {
        const parts = path.split('/');
        for (let i = 1; i < parts.length; i++)
            directories.add(parts.slice(0, i).join('/'));
    }
    // Changed files and unexpected paths can coexist. Only descend real, known directories.
    const root = await lstat(verification.target).catch(error => {
        if (!verification.verified && ['ENOENT', 'EPERM', 'EACCES'].includes(error.code ?? ''))
            return null;
        throw error;
    });
    if (root?.isDirectory()) {
        async function walk(dir, prefix = '') {
            const entries = await readdir(dir, { withFileTypes: true }).catch(error => {
                if (!['EPERM', 'EACCES'].includes(error.code ?? ''))
                    throw error;
                issues.push({ path: prefix || '.', reason: 'unreadable' });
                return [];
            });
            for (const entry of entries) {
                const path = prefix + entry.name;
                if (directories.has(path) && entry.isDirectory() && !entry.isSymbolicLink())
                    await walk(resolve(dir, entry.name), path + '/');
                else if (!allowed.has(path))
                    unexpected.push(path);
            }
        }
        await walk(verification.target);
    }
    else if (verification.verified)
        issues.push({ path: '.', reason: 'unsafe' });
    unexpected.sort();
    return { from: before.registryVersion, to: after.registryVersion, changes, runtimeChanges, issues, unexpected, readyForReview: issues.length === 0 && unexpected.length === 0, writePerformed: false };
}
export async function prepareRegistryUpdate(previous, next, requested, parent, name) {
    if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(name) || !safePath(name) || name.toLowerCase() === 'ui-foundation')
        throw Error('候选目录名不合法');
    // 安装和两次复验须使用预检时的同一对快照和请求。
    previous = structuredClone(previous);
    next = structuredClone(next);
    requested = [...requested];
    const plan = await preflightRegistryUpdate(previous, next, requested, parent);
    if (!plan.readyForReview)
        throw Error('旧安装存在冲突，拒绝生成候选');
    const root = await realpath(parent);
    if ((await readdir(root)).some(entry => entry.toLowerCase() === name.toLowerCase()))
        throw Error('候选目录已存在或大小写冲突');
    const candidate = await installRegistrySnapshot(next, requested, parent, name);
    const verified = await verifyRegistrySnapshot(next, requested, parent, name);
    const preserved = await preflightRegistryUpdate(previous, next, requested, parent);
    if (!verified.verified || !preserved.readyForReview)
        throw Error('候选或原安装复验失败；保留候选供诊断，不切换宿主');
    return { plan, candidate, verified: true, sourcePreserved: true, notice: '独立候选；未切换宿主、未安装依赖。' };
}
/** SHA-256 of the validated snapshot's deterministic JSON representation. Not a signature. */
export function registryFingerprint(registry) {
    readRegistryIndex(registry.index);
    const requested = registry.index.items.map(item => item.id);
    if (requested.length !== registry.items.length || new Set(requested).size !== requested.length)
        throw Error('Registry 索引与模块数量不一致');
    const modulesById = new Map(registry.items.map(item => [item.id, item]));
    for (const row of registry.index.items)
        assertRegistryModuleMatchesIndex(registry.index, row, modulesById.get(row.id));
    const plan = planRegistryInstall(registry, requested);
    return { registryVersion: plan.registryVersion, modules: plan.modules.length, files: plan.files.length, sha256: hash(JSON.stringify(registry)) };
}
