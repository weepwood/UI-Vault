// prismjs 未附带类型声明；这里只声明源码高亮 Worker 实际用到的表面。
declare module 'prismjs' {
 const Prism:{languages:Record<string,unknown>;tokenize(text:string,grammar:unknown):unknown};
 export default Prism;
}
