// 为 esbuild 提供可直接复用的 ESM 绑定，避免每个组件重复转换 CommonJS
// 命名空间和每次 JSX 调用都读取属性。所有函数均为官方运行时原引用。
import React from 'react';
import runtime from 'react/jsx-runtime';
// createRoot 已是首屏依赖。将客户端入口一起归入共享块，只转换一次。
import 'react-dom/client';

export default React;
// 高频 Hook 使用直接绑定，其余 API 继续透传，新增组件无需逐项登记。
export * from 'react';
export const {jsx,jsxs,Fragment}=runtime;
export const {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState}=React;
