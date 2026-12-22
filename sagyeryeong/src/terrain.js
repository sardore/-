// 산의 생김새. 길은 -z 방향으로 뻗고 s(=-z)가 나아간 거리다. 한 계절이 LEN 미터.
export const LEN=170,TOTAL=LEN*4,END=TOTAL+46;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const fr=v=>v-Math.floor(v);
export const hash=(x,y=0)=>fr(Math.sin(x*127.1+y*311.7)*43758.5453);
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)*2-1}
export const fbm=(x,y,o=4)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17;y=y*2.03+5;a*=.5}return s};
export const seasonAt=s=>{let v=0;for(let k=1;k<4;k++)v+=sstep(k*LEN-15,k*LEN+15,s);return v};
export const pathX=s=>s<0?0:(20*Math.sin(s*.0165)+7*Math.sin(s*.043+.6)-7*Math.sin(.6))*sstep(0,50,s);
const KEYS=[[-120,-1],[0,0],[90,1.2],[LEN,3],[235,9],[LEN*2,17],[430,22],[LEN*3,27],[590,42],[TOTAL,56],[TOTAL+36,59],[TOTAL+100,24],[TOTAL+230,8]];
export function baseY(s){if(s<=KEYS[0][0])return KEYS[0][1];for(let i=1;i<KEYS.length;i++)if(s<KEYS[i][0]){const [a,ya]=KEYS[i-1],[b,yb]=KEYS[i],t=(s-a)/(b-a);return lerp(ya,yb,lerp(t,t*t*(3-2*t),.75))}return 8}
export const arena=s=>{let a=0;for(let k=0;k<4;k++)a=Math.max(a,1-sstep(16,34,Math.abs(s-(k*LEN+LEN-34))));return a};
export const halfW=s=>15+8*arena(s);
const L=[-1,1,-.8,-1],R=[.62,1.15,-.55,1.5];
const mixS=(A,v)=>{const i=Math.min(3,Math.floor(v));return lerp(A[i],A[Math.min(3,i+1)],v-i)};
export const LAKE=-1.7,FALL={s:LEN*2-50,x:0};
export function height(x,z){
  const s=-z,d=x-pathX(s),ad=Math.abs(d),w=halfW(s)+3,e=Math.max(0,ad-w),v=seasonAt(s),flat=1-.75*arena(s);
  let y=baseY(s)+(noise(x*.045,z*.045)*1.1+noise(x*.13+9,z*.13)*.28)*sstep(2,11,ad)*flat+noise(x*.3,z*.3)*.05;
  if(e>0){
    const side=lerp(mixS(d<0?L:R,v),-1,sstep(TOTAL-6,TOTAL+30,s)),n=.75+.5*(noise(x*.022+3,z*.022)*.5+.5),n2=fbm(x*.03,z*.03,4);
    if(side>0)y+=side*(48*(1-Math.exp(-e/46))*n+n2*Math.min(9,e*.3));
    else y+=side*(30*(1-Math.exp(-e/26)))*n+n2*Math.min(5,e*.2);
    if(d<0&&v<1.2){const m=1-sstep(.55,1.2,v),lake=baseY(s)-Math.min(6.5,e*.34)+n2*.5+38*sstep(74,170,e)*n;y=lerp(y,lake,m)}
  }
  return y;
}
export function normalAt(x,z){const e=.6,a=height(x-e,z)-height(x+e,z),b=height(x,z-e)-height(x,z+e),l=Math.hypot(a,2*e,b);return [a/l,2*e/l,b/l]}
export const pathMask=(x,z)=>{const d=Math.abs(x-pathX(-z)+noise(x*.2,z*.2)*.9);return 1-sstep(1.3,3.1,d)};
