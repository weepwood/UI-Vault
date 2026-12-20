export interface RegistryProfile {id:string;title:string;requested:string[];purpose:string}
export const REGISTRY_PROFILES:readonly RegistryProfile[]=[
 {id:'css',title:'框架无关 CSS 与 Token',requested:['foundation-components'],purpose:'静态 HTML、已有组件库的视觉层'},
 {id:'react',title:'React 完整适配器',requested:['foundation-react-button','foundation-react-input','foundation-react-switch','foundation-react-primitives'],purpose:'React 工程；复杂原语复用 Radix'},
 {id:'vue',title:'Vue 完整适配器',requested:['foundation-vue-button','foundation-vue-input','foundation-vue-switch','foundation-vue-primitives'],purpose:'Vue 工程；复杂原语复用 Reka UI'}
];
