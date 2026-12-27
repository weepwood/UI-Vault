// 使用方式：node --test --import ./tests/helpers/jsx-register.mjs tests/*.test.mjs
// 新版 Node 的 register() 会在测试已挂接 console.error 后输出 DEP0205。
// 旧版保留加载线程。Node 22.16 的同步钩子会破坏 React DOM 的 CommonJS 循环依赖。
import * as modules from 'node:module';

if (Number.parseInt(process.versions.node, 10) >= 26) {
  const { load } = await import('./jsx-loader.mjs');
  modules.registerHooks({ load });
} else {
  modules.register(new URL('./jsx-loader.mjs', import.meta.url), import.meta.url);
}
