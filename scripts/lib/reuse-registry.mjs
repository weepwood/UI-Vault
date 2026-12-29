// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { readFile, lstat, realpath, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { componentAssets } from '../lib/component-assets.mjs';
import { registryFingerprint } from './registry-install.mjs';
const entries = [
    { id: 'foundation-tokens', title: 'UI Foundation Design Tokens', kind: 'tokens', dependencies: [], files: ['tokens/foundation.json', 'tokens/themes.json', 'dist/theme.css', 'dist/tokens.json', 'dist/tokens.ts', 'dist/tokens.rs', 'LICENSE'] },
    { id: 'foundation-base', title: 'UI Foundation 基础 CSS', kind: 'css', dependencies: ['foundation-tokens'], files: ['styles/base.css'] },
    { id: 'foundation-components', title: 'UI Foundation 组件 CSS recipes', kind: 'css-recipes', dependencies: ['foundation-base'], files: ['styles/components.css', 'INTEGRATION.md'] },
    { id: 'foundation-react-button', title: 'React Button 源码适配器', kind: 'framework-source', framework: 'react', runtime: { react: '>=19 <20' }, dependencies: ['foundation-components'], files: ['adapters/react/UiButton.jsx', 'adapters/react/UiButton.d.ts', 'adapters/shared/primitive-contract.d.ts', 'adapters/react/README.md'] },
    { id: 'foundation-vue-button', title: 'Vue Button 源码适配器', kind: 'framework-source', framework: 'vue', runtime: { vue: '>=3.5 <4' }, dependencies: ['foundation-components'], files: ['adapters/vue/src/components/UiButton.vue', 'adapters/vue/README.md'] },
    { id: 'foundation-react-input', title: 'React Input 源码适配器', kind: 'framework-source', framework: 'react', runtime: { react: '>=19 <20' }, dependencies: ['foundation-components'], files: ['adapters/react/UiInput.jsx', 'adapters/react/UiInput.d.ts'] },
    { id: 'foundation-react-switch', title: 'React Switch 源码适配器', kind: 'framework-source', framework: 'react', runtime: { react: '>=19 <20' }, dependencies: ['foundation-components'], files: ['adapters/react/UiSwitch.jsx', 'adapters/react/UiSwitch.d.ts'] },
    { id: 'foundation-vue-input', title: 'Vue Input 源码适配器', kind: 'framework-source', framework: 'vue', runtime: { vue: '>=3.5 <4' }, dependencies: ['foundation-components'], files: ['adapters/vue/src/components/UiInput.vue'] },
    { id: 'foundation-vue-switch', title: 'Vue Switch 源码适配器', kind: 'framework-source', framework: 'vue', runtime: { vue: '>=3.5 <4' }, dependencies: ['foundation-components'], files: ['adapters/vue/src/components/UiSwitch.vue'] },
    { id: 'foundation-react-primitives', title: 'React Tabs / Dialog / Select / Popover', kind: 'framework-source', framework: 'react', runtime: { react: '>=19 <20', 'radix-ui': '1.4.3' }, dependencies: ['foundation-components'], files: ['adapters/react/UiPrimitives.jsx', 'adapters/react/UiPrimitives.d.ts', 'adapters/shared/primitive-contract.d.ts', 'adapters/react/PRIMITIVES.md'] },
    { id: 'foundation-vue-primitives', title: 'Vue Tabs / Dialog / Select / Popover', kind: 'framework-source', framework: 'vue', runtime: { vue: '>=3.5 <4', 'reka-ui': '2.10.1' }, dependencies: ['foundation-components'], files: ['adapters/vue/src/components/UiPrimitives.js', 'adapters/vue/src/components/UiPrimitives.d.ts', 'adapters/shared/primitive-contract.d.ts', 'adapters/vue/PRIMITIVES.md'] },
    ...componentAssets.map(({ id, title, dependencies, files, publicFiles, runtime }) => ({ id, title, kind: 'framework-source', framework: 'react', dependencies, files, publicFiles, runtime }))
];
export const REGISTRY_FORMAT = 'ui-vault-foundation-registry';
export const REGISTRY_ROOT = 'subprojects/ui-foundation-kit';
const hash = (content) => createHash('sha256').update(content).digest('hex');
export async function buildRegistry(root) {
    const base = await realpath(root);
    async function read(path, sourceRoot = base, destination = path) {
        const file = resolve(sourceRoot, path);
        if (!file.startsWith(sourceRoot + sep) || !(await lstat(file)).isFile() || (await realpath(file)) !== file)
            throw Error('不安全的 Registry 文件：' + path);
        const content = await readFile(file, 'utf8');
        return { path: destination, sha256: hash(content), content };
    }
    // Only explicit public source paths above are eligible; never enumerate private data.
    const publicRoot = await realpath(resolve(base, '../..'));
    if (resolve(publicRoot, REGISTRY_ROOT) !== base)
        throw Error('Registry 必须使用完整 UI-Vault 源码树');
    const version = JSON.parse((await read('package.json')).content).version;
    if (typeof version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version))
        throw Error('Foundation 版本无效');
    const items = [];
    for (const entry of entries) {
        const files = await Promise.all([...entry.files.map(path => read(path)), ...(entry.publicFiles || []).map(path => read(path, publicRoot, path === 'LICENSE' ? 'materials/LICENSE' : path))]);
        items.push({ format: REGISTRY_FORMAT, protocolVersion: 1, id: entry.id, title: entry.title, kind: entry.kind, version, license: 'MIT',
            dependencies: [...entry.dependencies], files, delivery: 'vendored-snapshot',
            ...(entry.framework ? { framework: entry.framework, runtime: entry.runtime } : {}),
            notice: entry.framework ? '控件源码适配器，不包含框架及原语运行时；请按 runtime 安装依赖；复制后按目标工程构建并保留 LICENSE。' : 'CSS recipes 不提供框架交互原语；复制后在自己的项目中维护，须同时安装依赖项与保留 LICENSE。' });
    }
    const index = { format: REGISTRY_FORMAT, protocolVersion: 1, version, items: items.map(({ id, title, kind, dependencies, files, framework, runtime }) => ({ id, title, kind, dependencies, ...(framework ? { framework, runtime } : {}), path: 'items/' + id + '.json', fileCount: files.length, files: files.map(({ path, sha256 }) => ({ path, sha256 })) })) };
    return { index, items };
}
export async function writeRegistry(root, out) {
    const snapshot = await buildRegistry(root);
    await writeRegistrySnapshot(snapshot, out);
    return snapshot.index;
}
// 用于可重复导出的静态目录，拒绝经符号链接或硬链接改写其他文件。
export async function prepareRegistryOutput(directory, files) {
    await mkdir(directory, { recursive: true });
    if (!(await lstat(directory)).isDirectory())
        throw Error('Registry 输出目录不安全：' + directory);
    for (const file of files) {
        const target = resolve(directory, file);
        if (dirname(target) !== resolve(directory))
            throw Error('Registry 输出路径不安全：' + file);
        const stat = await lstat(target).catch(error => {
            if (error.code !== 'ENOENT')
                throw error;
            return null;
        });
        if (stat && (!stat.isFile() || stat.nlink !== 1))
            throw Error('Registry 输出文件不安全：' + target);
    }
}
export async function writeRegistrySnapshot({ index, items }, out) {
    // 先核对完整快照，再以已验证的模块 ID 生成输出路径。调用方后续修改不影响本次导出。
    const snapshot = structuredClone({ index, items });
    registryFingerprint(snapshot);
    const directory = resolve(out, 'items');
    await prepareRegistryOutput(resolve(out), ['index.json']);
    await prepareRegistryOutput(directory, snapshot.items.map(item => item.id + '.json'));
    for (const item of snapshot.items)
        await writeFile(resolve(directory, item.id + '.json'), JSON.stringify(item, null, 2) + '\n', 'utf8');
    await writeFile(resolve(out, 'index.json'), JSON.stringify(snapshot.index, null, 2) + '\n', 'utf8');
}
