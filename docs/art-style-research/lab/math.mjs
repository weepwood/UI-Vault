// 原创教学模型；不是完整色域映射、BRDF 或 CFD。
const clamp=(x)=>Math.max(0,Math.min(1,x));
export function linearRGB(L,C,h){
 const a=C*Math.cos(h*Math.PI/180),b=C*Math.sin(h*Math.PI/180);
 const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
}
export function palette(L,C,h){
 if(![L,C,h].every(Number.isFinite)||L<0||L>1||C<0||C>.5)throw new RangeError('参数');
 const valid=c=>linearRGB(L,c,h).every(v=>v>=-1e-7&&v<=1+1e-7);
 let lo=0,hi=C;
 if(valid(C))lo=C;else for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(valid(mid))lo=mid;else hi=mid;}
 const rgb=linearRGB(L,lo,h).map(v=>Math.round(255*(v<=.0031308?12.92*clamp(v):1.055*clamp(v)**(1/2.4)-.055)));
 return {rgb,chroma:lo,hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')};
}
export function luminance(rgb){return rgb.reduce((s,v,i)=>{const c=v/255;return s+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)},0)}
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function fresnel(c,n=1.5){const f=((1-n)/(1+n))**2;return f+(1-f)*(1-clamp(c))**5}
export function ggx(c,roughness){const a=Math.max(.01,roughness)**2,a2=a*a;return a2/(Math.PI*(clamp(c)**2*(a2-1)+1)**2)}
export function escape(x,y,max=80){let a=0,b=0;for(let i=1;i<=max;i++){[a,b]=[a*a-b*b+x,2*a*b+y];if(a*a+b*b>4)return i;}return 0}
export function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}}
export function nearest(x,y,points){let k=-1,best=Infinity;for(let i=0;i<points.length;i++){const d=(x-points[i][0])**2+(y-points[i][1])**2;if(d<best){best=d;k=i}}return k}
export function grayScott(u,v,n,feed=.0367,kill=.0649){
 const a=new Float64Array(u.length),b=new Float64Array(v.length);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,idx=[y*n+(x+n-1)%n,y*n+(x+1)%n,((y+n-1)%n)*n+x,((y+1)%n)*n+x];
 const lap=q=>idx.reduce((s,k)=>s+q[k],-4*q[i]);const r=u[i]*v[i]*v[i];
 a[i]=u[i]+.16*lap(u)-r+feed*(1-u[i]);b[i]=v[i]+.08*lap(v)+r-(feed+kill)*v[i];
 }return [a,b];
}
export function reaction(n=96,steps=300,seed=7){
 const random=rng(seed);let u=new Float64Array(n*n).fill(1),v=new Float64Array(n*n);
 for(let y=Math.floor(n*.4);y<Math.floor(n*.6);y++)for(let x=Math.floor(n*.4);x<Math.floor(n*.6);x++){const i=y*n+x;u[i]=.5;v[i]=.23+.04*random()}
 for(let s=0;s<steps;s++)[u,v]=grayScott(u,v,n);return [u,v];
}
export function valueNoise(x,y,grid,n){const i=Math.floor(x),j=Math.floor(y),f=t=>t*t*(3-2*t),a=f(x-i),b=f(y-j),at=(x,y)=>grid[((y%n+n)%n)*n+(x%n+n)%n];return (1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1))}
export function rotatePoint(x,y,dt){return [x*Math.cos(dt)-y*Math.sin(dt),x*Math.sin(dt)+y*Math.cos(dt)]}
