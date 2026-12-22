import * as T from 'three';import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {height,normalAt,pathX,pathMask,halfW,seasonAt,arena,baseY,noise,fbm,hash,LEN,TOTAL,END,LAKE,FALL,clamp,lerp,sstep} from './terrain.js';
import {U,patch,WIND,fog} from './env.js';
import {gate,pavilion,lantern,cairn,fenceWall} from './props.js';
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const SEASON=`vec3 seas(float v,vec3 a,vec3 b,vec3 c,vec3 d){return v<1.?mix(a,b,v):v<2.?mix(b,c,v-1.):mix(c,d,clamp(v-2.,0.,1.));}
float seasonAt(float s){float v=0.;for(int k=1;k<4;k++)v+=smoothstep(float(k)*${LEN}.-15.,float(k)*${LEN}.+15.,s);return v;}`;
const GRASS_ROOT=`seas(sv,vec3(.115,.185,.045),vec3(.045,.135,.03),vec3(.27,.165,.055),vec3(.55,.63,.78))`,GRASS_TIP=`seas(sv,vec3(.40,.56,.15),vec3(.20,.44,.09),vec3(.80,.54,.20),vec3(.86,.91,1.))`;
/* ---------- 지형 ---------- */
export const FX={x0:-60,w:120,z0:70,len:TOTAL+190,res:.5};
let cutData,cutTex,fieldTex;const CW=FX.w/FX.res,CH=Math.ceil(FX.len/FX.res);
function fieldTextures(){
  const w=FX.w,h=FX.len,a=new Float32Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=FX.x0+i+.5,z=FX.z0-j-.5,s=-z,d=Math.abs(x-pathX(s)),k=(j*w+i)*4;const y=height(x,z),n=normalAt(x,z);
    let g=(1-pathMask(x,z))*sstep(.74,.86,n[1]);const v=seasonAt(s);if(v<1.2)g*=sstep(LAKE+.15,LAKE+.8,y);
    g*=.55+.6*sstep(-.5,.5,noise(x*.09,z*.09));g*=1-arena(s)*.55*(1-sstep(9,17,d));a[k]=y;a[k+1]=clamp(g);a[k+2]=n[0];a[k+3]=n[2]}
  fieldTex=new T.DataTexture(a,w,h,T.RGBAFormat,T.FloatType);fieldTex.minFilter=fieldTex.magFilter=T.LinearFilter;fieldTex.needsUpdate=true;
  cutData=new Uint8Array(CW*CH);cutTex=new T.DataTexture(cutData,CW,CH,T.RedFormat,T.UnsignedByteType);cutTex.minFilter=cutTex.magFilter=T.LinearFilter;cutTex.unpackAlignment=1;cutTex.needsUpdate=true;
}
// 칼이 지나간 자리의 풀을 벤다. 벤 양을 돌려준다.
export function cutGrass(x,z,r){let c=0;const i0=Math.floor((x-r-FX.x0)/FX.res),i1=Math.ceil((x+r-FX.x0)/FX.res),j0=Math.floor((FX.z0-z-r)/FX.res),j1=Math.ceil((FX.z0-z+r)/FX.res);
  for(let j=Math.max(0,j0);j<=Math.min(CH-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(CW-1,i1);i++){const px=FX.x0+(i+.5)*FX.res-x,pz=FX.z0-(j+.5)*FX.res-z,d=Math.hypot(px,pz);if(d<r){const q=j*CW+i,n=Math.max(cutData[q],Math.min(215,(1-sstep(r*.6,r,d))*225));if(n>cutData[q]+20){c++;cutData[q]=n}}}
  if(c)cutTex.needsUpdate=true;return c}
const fieldU=()=>({uField:{value:fieldTex},uCut:{value:cutTex}});
const FIELD=`uniform sampler2D uField,uCut;vec2 fuv(vec2 p){return vec2((p.x-(${FX.x0}.))/${FX.w}.,(${FX.z0}.-p.y)/${FX.len}.);}`;
function terrain(){
  const g=new T.Group(),xs=[];for(let x=-190;x<-66;x+=8)xs.push(x);for(let x=-66;x<66;x+=1.5)xs.push(x);for(let x=66;x<=190;x+=8)xs.push(x);
  const m=patch(new T.MeshLambertMaterial({color:0xffffff}),{key:'terrain',uniforms:fieldU(),vHead:'varying vec3 vW,vN;',v:[['#include <begin_vertex>','#include <begin_vertex>\nvW=position;vN=normal;']],
   fHead:`varying vec3 vW,vN;${FIELD}${SEASON}float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`,
   f:[['#include <color_fragment>',`{float sv=seasonAt(-vW.z);vec3 N=normalize(vN);float a=vn(vW.xz*.35),b=vn(vW.xz*2.3),c=vn(vW.xz*9.);vec3 gr=mix(${GRASS_ROOT},${GRASS_TIP},.28+.35*a*b);gr*=.8+.35*b;
     vec2 uv=fuv(vW.xz);float path=0.;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec4 F=texture2D(uField,uv);path=(1.-smoothstep(.0,.42,F.g+(b-.5)*.3))*smoothstep(.8,.9,N.y);}
     vec3 dirt=seas(sv,vec3(.42,.33,.215),vec3(.27,.215,.14),vec3(.46,.30,.17),vec3(.50,.56,.70))*(.72+.4*b+.22*c);
     float st=smoothstep(.66,.72,vn(vW.xz*1.35+7.));dirt=mix(dirt,dirt*1.35+.03,st*.6);
     vec3 col=mix(gr,dirt,path);
     float strata=vn(vec2(vW.y*1.3+a*2.,dot(vW.xz,vec2(.09))));vec3 rock=seas(sv,vec3(.36,.34,.31),vec3(.25,.27,.24),vec3(.40,.30,.24),vec3(.27,.31,.42))*(.55+.5*strata+.35*vn(vec2(vW.x+vW.z,vW.y*2.)*.9));
     float steep=1.-smoothstep(.62,.78,N.y+(a-.5)*.16);col=mix(col,rock,steep);
     float snow=smoothstep(2.45,2.95,sv+(b-.5)*.5)*smoothstep(.5,.72,N.y+(b-.5)*.2);col=mix(col,vec3(.80,.87,1.)*(.9+.1*c),snow*(1.-path*.45));
     float wet=(1.-smoothstep(${LAKE},${LAKE}+.7,vW.y))*(1.-smoothstep(.9,1.1,sv));col*=1.-wet*.5;
     diffuseColor.rgb=col;}`]]});
  const CHK=40;for(let z1=90;z1>-(TOTAL+280);z1-=CHK){
    const n=Math.round(CHK/1.6),pos=[],nor=[],idx=[];
    for(let j=0;j<=n;j++)for(const x0 of xs){const z=z1-j*CHK/n,x=x0+pathX(-z)*0,y=height(x,z),q=normalAt(x,z);pos.push(x,y,z);nor.push(...q)}
    const W=xs.length;for(let j=0;j<n;j++)for(let i=0;i<W-1;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;idx.push(a,b,c,b,d,c)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('normal',new T.Float32BufferAttribute(nor,3));q.setIndex(idx);
    const k=new T.Mesh(q,m);k.receiveShadow=true;g.add(k)}
  return g}
/* ---------- 풀과 억새 ---------- */
export const grassU={uPav:{value:Array.from({length:5},()=>new T.Vector4(0,1e4,0,0))},uC:{value:new T.Vector2()},uP:{value:56}};
function blades(n){const g=new T.BufferGeometry(),pos=[],idx=[],seg=3;for(let b=0;b<n;b++){const a=hash(b,3)*6.28,ox=(hash(b,1)-.5)*.42,oz=(hash(b,2)-.5)*.42,w=.026+.018*hash(b,4),hh=.7+.5*hash(b,5),k=pos.length/3;
  for(let i=0;i<=seg;i++){const t=i/seg,ww=w*(1-t*t*.92),bend=t*t*.22;for(const s of [-1,1])pos.push(ox+Math.cos(a)*ww*s+Math.sin(a)*bend,t*hh,oz+Math.sin(a)*ww*s-Math.cos(a)*bend)}
  for(let i=0;i<seg;i++){const q=k+i*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));g.setIndex(idx);return g}
function field(geo,count,mat){const g=new T.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const a=new Float32Array(count*4);for(let i=0;i<count;i++){a[i*4]=rnd();a[i*4+1]=rnd();a[i*4+2]=rnd();a[i*4+3]=rnd()}g.setAttribute('aR',new T.InstancedBufferAttribute(a,4));g.instanceCount=count;const m=new T.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;return m}
const PLACE=`vec2 c0=(fract(aR.xy-uC/uP)-.5)*uP;vec2 wp=uC+c0;vec2 fu=fuv(wp);vec4 F=(fu.x<0.||fu.x>1.||fu.y<0.||fu.y>1.)?vec4(0.):texture2D(uField,fu);float cut=texture2D(uCut,fu).r;float sv=seasonAt(-wp.y);for(int i=0;i<5;i++){vec2 q=wp-uPav[i].xy;float c=cos(uPav[i].w),n=sin(uPav[i].w);q=abs(vec2(q.x*c-q.y*n,q.x*n+q.y*c));if(max(q.x,q.y)<uPav[i].z)F.g=0.;}
  float edge=1.-smoothstep(uP*.34,uP*.5,length(c0));float ro=aR.z*6.2831;mat2 R=mat2(cos(ro),sin(ro),-sin(ro),cos(ro));`;
const BENDS=`for(int i=0;i<8;i++){vec2 q=wp-uBend[i].xz;float l=length(q);float f=(1.-smoothstep(0.,uBend[i].w,l))*step(.01,uBend[i].w);push+=q/max(l,.05)*f;}`;
function grass(count){
  const m=patch(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),{key:'grass',uniforms:{...grassU,...fieldU()},
   vHead:`uniform vec4 uPav[5];attribute vec4 aR;uniform vec2 uC;uniform float uP;varying vec3 vC;varying float vT;${FIELD}${SEASON}${WIND}`,
   v:[['#include <begin_vertex>',`${PLACE}
     float tall=sv<1.?mix(.5,.86,sv):sv<2.?mix(.86,.72,sv-1.):mix(.72,.3,clamp(sv-2.,0.,1.));
     float hh=F.g*edge*tall*(.65+.7*aR.w)*(1.-cut*.93);hh*=step(.12,F.g+aR.w*.1);if(sv>2.5)hh*=step(.70,aR.w);
     vec3 transformed=vec3(0.);vec2 pp=R*position.xz*(.8+.5*aR.w);float t=position.y;vec2 push=vec2(0.);${BENDS}
     vec2 wd=windAt(wp);float k=t*t;transformed=vec3(wp.x+pp.x,F.r-.04+t*hh,wp.y+pp.y);transformed.xz+=(wd*.62*hh+push*.75*hh)*k;transformed.y-=(dot(wd,wd)*.16+length(push)*.45)*hh*k;if(hh<.03)transformed.y-=1.;
     vT=t;float br=vn(wp*.13);vec3 rt=${GRASS_ROOT}*.8,tp=${GRASS_TIP};tp=mix(tp,tp*vec3(1.25,1.02,.75),br*.65);tp*=.82+.4*aR.w;vC=mix(rt,tp,t*t*.75+t*.25)*(1.+max(wd.x,0.)*.3*t);`],
     ['#include <beginnormal_vertex>',`vec3 objectNormal=vec3(0.,1.,0.);`]],
   fHead:'varying vec3 vC;varying float vT;uniform vec3 uSunCol;',
   f:[['#include <color_fragment>','diffuseColor.rgb=vC;'],['#include <opaque_fragment>',`{vec3 vd=normalize(vFogW-cameraPosition);float tr=pow(max(dot(vd,uSun),0.),3.)*vT*vT;outgoingLight+=vC*uSunCol*tr*1.15;}\n#include <opaque_fragment>`]]});
  m.defines={};return field(blades(4),count,m)}
function plumeTexture(){const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');for(let i=0;i<420;i++){const t=Math.random(),y=250-t*236,w=(Math.sin(Math.min(1,t*1.15)*Math.PI)**.7)*24+2,s=Math.random()<.5?-1:1;x.strokeStyle=`rgba(255,255,255,${.25+Math.random()*.5})`;x.lineWidth=.8+Math.random()*1.1;x.beginPath();x.moveTo(32,y);x.quadraticCurveTo(32+s*w*.6,y-10,32+s*w*(.7+Math.random()*.4),y-6-Math.random()*22+t*12);x.stroke()}
  const t=new T.CanvasTexture(c);t.generateMipmaps=true;return t}
function reeds(count){
  const pos=[],uv=[],nor=[],idx=[],col=[];const strip=(x0,w0,w1,y0,y1,seg,plume,ang,lean)=>{const k=pos.length/3;for(let i=0;i<=seg;i++){const t=i/seg,y=lerp(y0,y1,t),w=lerp(w0,w1,t),b=lean*y*y;for(const s of [-1,1]){pos.push(x0+Math.cos(ang)*w*s+b,y,Math.sin(ang)*w*s+b*.3);uv.push(s*.5+.5,t);nor.push(0,1,0);col.push(plume)}}for(let i=0;i<seg;i++){const q=k+i*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}};
  for(let j=0;j<4;j++){const x=(j-1.5)*.15,a=j*2.1,h=.98+(j*.37%1)*.34;strip(x,.008,.005,0,h,2,0,a,.1);strip(x,.040,.030,h-.06,h+.34,2,1,a+.4,.1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('aPl',new T.Float32BufferAttribute(col,1));g.setIndex(idx);
  const m=patch(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,alphaTest:.3}),{key:'reed',uniforms:{...grassU,...fieldU(),uPl:{value:plumeTexture()}},
   vHead:`uniform vec4 uPav[5];attribute vec4 aR;attribute float aPl;uniform vec2 uC;uniform float uP;varying vec2 vU;varying float vPl,vS;${FIELD}${SEASON}${WIND}`,
   v:[['#include <begin_vertex>',`${PLACE}
     float zone=smoothstep(1.35,1.9,sv)*(1.-smoothstep(2.1,2.5,sv));float patchy=smoothstep(.34,.58,vn(wp*.075+3.));float hh=zone*patchy*edge*step(.32,F.g)*(.85+.45*aR.w)*(1.-cut*.8);
     vec2 pp=R*position.xz;float y=position.y;vec2 push=vec2(0.);${BENDS}vec2 wd=windAt(wp);float k=y*y*.32;vec3 transformed=vec3(wp.x+pp.x,F.r+y*hh,wp.y+pp.y);transformed.xz+=(wd*.75+push*.9)*k*hh;transformed.y-=(dot(wd,wd)*.14+length(push)*.4)*k*hh;if(hh<.05||(cut>.4&&aPl>.5)||length(wp-cameraPosition.xz)<2.4)transformed.y-=9.;vU=uv;vPl=aPl;vS=aR.w;`],
     ['#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);']],
   fHead:'varying vec2 vU;varying float vPl,vS;uniform sampler2D uPl;uniform vec3 uSunCol;',
   f:[['#include <color_fragment>','diffuseColor=vPl>.5?vec4(mix(vec3(.90,.76,.60),vec3(1.,.93,.84),vS),texture2D(uPl,vU).a):vec4(.55,.42,.2,1.);'],['#include <opaque_fragment>',`{vec3 vd=normalize(vFogW-cameraPosition);float tr=pow(max(dot(vd,uSun),0.),4.)*vPl;outgoingLight+=diffuseColor.rgb*uSunCol*tr*1.5;}\n#include <opaque_fragment>`]]});
  return field(g,count,m)}
/* ---------- 나무 ---------- */
// 잎은 카드 묶음이다. 멀리 선 나무는 카드를 덜어내고 남은 것을 키운다.
function thin(geo,keep){const p=geo.attributes.position,ix=geo.index.array,n=p.count,par=new Int32Array(n).map((_,i)=>i),find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};
  for(let i=0;i<ix.length;i+=3){const a=find(ix[i]);par[find(ix[i+1])]=a;par[find(ix[i+2])]=a}
  const cen=new Map();for(let i=0;i<n;i++){const r=find(i),c=cen.get(r)||[0,0,0,0];c[0]+=p.getX(i);c[1]+=p.getY(i);c[2]+=p.getZ(i);c[3]++;cen.set(r,c)}
  const ok=new Set([...cen.keys()].filter(r=>hash(r,keep*10)<keep)),out=[];for(let i=0;i<ix.length;i+=3)if(ok.has(find(ix[i])))out.push(ix[i],ix[i+1],ix[i+2]);
  const g=geo.clone(),q=g.attributes.position,s=Math.min(1.9,1/Math.sqrt(keep));for(let i=0;i<n;i++){const c=cen.get(find(i));q.setXYZ(i,c[0]/c[3]+(p.getX(i)-c[0]/c[3])*s,c[1]/c[3]+(p.getY(i)-c[1]/c[3])*s,c[2]/c[3]+(p.getZ(i)-c[2]/c[3])*s)}g.setIndex(out);return g}
function leafMat(map,o){return patch(new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide}),{key:'leaf',uniforms:{uA:{value:new T.Color(o.a)},uB:{value:new T.Color(o.b)},uSnow:{value:o.snow||0},uFl:{value:o.flutter??1}},
  vHead:`uniform float uFl;varying vec3 vL;varying float vR;${WIND}`,
  v:[['#include <begin_vertex>',`vec3 transformed=position;vec3 iw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vec2 wd=windAt(iw.xz*.6);float fl=sin(uTime*3.1+iw.x*1.7+iw.y*2.3+iw.z)*.045;transformed.x+=(wd.x*.05*position.y*.35+fl*(.5+wd.x))*uFl;transformed.z+=(wd.y*.05*position.y*.35+fl*.7)*uFl;vL=iw;vR=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);`],
    ['#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(position.x,max(position.y*.25,.2)+.6,position.z)+normal*1.2);']],
  fHead:`varying vec3 vL;varying float vR;uniform vec3 uA,uB,uSunCol;uniform float uSnow;`,
  f:[['#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);float lum=dot(tx.rgb,vec3(.3,.59,.11));float nz=fract(sin(dot(floor(vL.xz*.8+vL.y*.7),vec2(12.9,78.2)))*43758.5);vec3 base=mix(uA,uB,clamp(vR*.55+nz*.45,0.,1.));diffuseColor=vec4(base*(.42+lum*1.15),tx.a);
     if(uSnow>0.){float up=smoothstep(.1,.8,normalize(vNormal).y*.5+.35+nz*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.89,1.),uSnow*up);}`],
    ['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],
    ['#include <opaque_fragment>',`{vec3 vd=normalize(vFogW-cameraPosition);float tr=pow(max(dot(vd,uSun),0.),2.5);outgoingLight+=diffuseColor.rgb*uSunCol*(tr*.55+.05);}\n#include <opaque_fragment>`]]})}
const barkMat=(map,c,snow)=>patch(new T.MeshLambertMaterial({map,color:c}),{key:'bark'+(snow?1:0),fHead:'',f:snow?[['#include <map_fragment>',`#include <map_fragment>\n{vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.89,1.),smoothstep(.25,.7,wn.y));}`]]:[]});
// 단단한 모형은 모서리를 합쳐 줄인다
function slim(geo,tris,err=.08){const n=geo.index.count;if(n<=tris*3)return geo;const pos=geo.attributes.position,P=pos.isInterleavedBufferAttribute||!(pos.array instanceof Float32Array)||pos.normalized?Float32Array.from({length:pos.count*3},(_,i)=>pos.getComponent(i/3|0,i%3)):pos.array;const g=geo.clone(),src=new Uint32Array(geo.index.array);let [ix]=S.simplify(src,P,3,tris*3,err);if(ix.length>tris*4.5)[ix]=S.simplifySloppy(src,P,3,null,tris*3,err*2);g.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));return g}
const lods=[];export function updateLod(c){for(const l of lods){const d=Math.hypot(l.x-c.x,l.z-c.z),L=d<30?0:d<78?1:2;l.m.visible=d<330;if(l.L!==L){l.L=L;l.m.geometry=l.g[L];l.m.castShadow=L<2}}}
export const blockers=[];// 부딪히는 것들 {x,z,r}
function scatter(root,nat){
  const parts=n=>{const o=[];nat.traverse(m=>{if(m.isMesh&&(m.userData.src===n))o.push(m)});return o},cache={};
  const M={cherry:leafMat(null,{a:'#ffb9d0',b:'#ffe3ea'}),green:leafMat(null,{a:'#5f9e2e',b:'#a5c84a'}),deep:leafMat(null,{a:'#2f7a2c',b:'#6fae35'}),maple:leafMat(null,{a:'#d8321a',b:'#ff8a2a'}),gold:leafMat(null,{a:'#f0a31e',b:'#ffd84e'}),pine:leafMat(null,{a:'#2c5a34',b:'#4b7c40'}),snowpine:leafMat(null,{a:'#23424a',b:'#35606a',snow:.85})};
  const kinds={};const def=(k,src,leaf,opt={})=>{const ps=parts(src);if(!ps.length)throw Error(src);const L=[];for(const p of ps){const bark=/Bark/.test(p.material.name),fl=/Flowers/.test(p.material.name);let mat;if(bark)mat=barkMat(p.material.map,opt.bark||'#ffffff',opt.snow);else if(fl)mat=cache[p.material.name]||(cache[p.material.name]=patch(new T.MeshLambertMaterial({map:p.material.map,alphaTest:.4,side:T.DoubleSide}),{key:'flower'}));else{const ck=leaf+p.material.name;mat=cache[ck];if(!mat){mat=cache[ck]=leafMat(p.material.map,{a:'#'+M[leaf].userData.a,b:'#'+M[leaf].userData.b,snow:M[leaf].userData.snow,flutter:opt.flutter})}}
      const g0=p.geometry,leafy=opt.keep!==1;const g=bark?[slim(g0,1500),slim(g0,420,.2),slim(g0,130,.5)]:leafy?[thin(g0,(opt.keep||.6)*.8),thin(g0,.3),thin(g0,.12)]:[slim(g0,900),thin(g0,.4),thin(g0,.2)];L.push({mat,g,bark})}kinds[k]=L};
  const LC={cherry:['ff9dbd','ffdbe6'],green:['5f9e2e','a9cc4c'],deep:['2f7d2a','79b53a'],maple:['cf2412','ff7f22'],gold:['f0a01a','ffd94a'],pine:['2a5a34','4d8042'],snowpine:['1f3c48','35606a']};for(const k in LC)M[k].userData={a:LC[k][0],b:LC[k][1],snow:k==='snowpine'?.9:0};
  for(const [i,n] of [1,3,4].entries())def('ch'+i,'CherryBlossom_'+n,'cherry',{keep:.8,bark:'#a58a86'});
  for(const [i,n] of [1,3,4].entries()){def('gr'+i,'CommonTree_'+n,'green');def('dp'+i,'CommonTree_'+n,'deep',{keep:.8});def('mp'+i,'CommonTree_'+n,'maple',{keep:.85,bark:'#8d7468'})}
  for(const [i,n] of [1,3].entries()){def('bi'+i,'Birch_'+n,'green');def('go'+i,'Birch_'+n,'gold',{keep:.9})}
  for(const [i,n] of [1,4].entries()){def('pi'+i,'GiantPine_'+n,'pine',{keep:.9});def('sp'+i,'GiantPine_'+n,'snowpine',{keep:.9,snow:1})}
  def('dead','DeadTree_2','pine',{snow:1});def('bush','Bush_Common','green',{keep:1});def('bushf','Bush_Common_Flowers','green',{keep:1});def('bushm','Bush_Common','maple',{keep:1});def('bushs','Bush_Large','snowpine',{keep:1});def('bushd','Bush_Large','deep',{keep:1});def('fern','Fern_1','deep',{keep:1});def('fl0','Flower_3_Group','green',{keep:1});def('fl1','Flower_4_Group','green',{keep:1});def('fl2','Flower_1_Group','green',{keep:1});
  const bins={};const put=(k,x,z,sc,o={})=>{const y=height(x,z)-(o.sink??.12)*sc;const key=k+'|'+Math.floor(-z/30)+'|'+Math.floor((x-pathX(-z)+200)/40);(bins[key]=bins[key]||[]).push([x,y,z,sc,rnd()*6.283,o.lean||0]);if(o.r)blockers.push({x,z,r:o.r*sc})};
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const TREE=[['ch0','ch1','ch2','ch0','ch1','gr0','bi0'],['dp0','dp1','dp2','bi0','pi0','dp1'],['mp0','mp1','mp2','go0','go1','mp0','mp1'],['sp0','sp1','sp0','sp1','dead']],SC={ch:[.72,1.05],gr:[1,1.6],dp:[1.3,2.3],mp:[1.05,1.7],bi:[.8,1.2],go:[.75,1.1],pi:[.8,1.25],sp:[.6,1.1],de:[.6,.9]};
  const pavAt=(x,z)=>blockers.some(b=>b.pav&&(b.x-x)**2+(b.z-z)**2<13);
  const season=s=>clamp(Math.round(seasonAt(s)+(rnd()-.5)*.5),0,3);
  const free=(x,z)=>{for(const b of blockers)if((b.x-x)**2+(b.z-z)**2<(b.r+1.6)**2)return false;return true};
  // 길가: 드문드문, 계곡 벽: 숲
  for(let s=-50;s<END+130;s+=1.15){for(const sd of [-1,1]){const v=season(s),w=halfW(s),open=v===2?.32:v===3?.45:1;
    const f=x=>{const z=-s+(rnd()-.5)*2,X=pathX(s)+sd*x,y=height(X,z);if(v===0&&y<LAKE+.35)return;const n=normalAt(X,z);if(n[1]<.6)return;if(s>TOTAL-14&&Math.abs(x)<(s>TOTAL+20?60:20))return;for(const p of [58,LEN+66,LEN*2+72,LEN*3+70])if(Math.abs(s-p)<7&&Math.abs(x)<17&&(sd<0)===(p===58||p===LEN*2+72))return;if(sd<0&&s>34&&s<118&&x>4.5&&rnd()<.88)return;if(sd>0&&s>FALL.s-34&&s<FALL.s+14&&x>4&&rnd()<.9)return;const k=pick(TREE[v]),[a,b]=SC[k.slice(0,2)];if(free(X,z))put(k,X,z,lerp(a,b,rnd()),{r:.34})};
    if(rnd()<.17*open*(1-arena(s)))f(5.5+rnd()*(w-6));if(rnd()<.55*open)f(w+1+rnd()*9);for(let i=0;i<2;i++)if(rnd()<.62*open)f(w+9+rnd()*62)}}
  for(let s=-40;s<END+20;s+=.8)for(const sd of [-1,1]){const v=season(s),d=3.6+rnd()*(halfW(s)+8),X=pathX(s)+sd*d,z=-s;if(height(X,z)<LAKE+.4&&v===0)continue;if(pavAt(X,z))continue;const r=rnd();
    if(v===0&&r<.42)put(pick(['fl0','fl1','fl2','fl0']),X,z,.28+rnd()*.26,{sink:.02});else if(v===0&&r<.5&&d>9)put('bushf',X,z,.8+rnd()*.7);
    else if(v===1&&r<.34)put('fern',X,z,.22+rnd()*.24,{sink:.05});else if(v===1&&r<.46&&d>8)put('bushd',X,z,.45+rnd()*.5);else if(v===1&&r<.55)put('fl1',X,z,.4+rnd()*.3,{sink:.02});
    else if(v===2&&r<.13&&d>8)put('bushm',X,z,.7+rnd()*.7);else if(v===3&&r<.13&&d>9)put('bushs',X,z,.4+rnd()*.5)}
  const d=new T.Object3D();for(const key in bins){const [k]=key.split('|'),L=bins[key];for(const p of kinds[k]){const im=new T.InstancedMesh(p.g[0],p.mat,L.length);L.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.scale.setScalar(q[3]);d.rotation.set(0,q[4],0);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.computeBoundingSphere();im.castShadow=true;im.receiveShadow=p.bark;lods.push({m:im,g:p.g,x:im.boundingSphere.center.x,z:im.boundingSphere.center.z,L:0});root.add(im)}}
}
/* ---------- 바위 ---------- */
function rocks(root){
  const mk=q=>{let g=new T.IcosahedronGeometry(1,4);const p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let r=1+.32*fbm(v.x*1.3+q*7,v.y*1.3+v.z*1.7,3);for(let c=0;c<9;c++){const a=hash(c,q)*6.28,b=hash(c,q+9)*1.8-.7,n=new T.Vector3(Math.cos(a),b,Math.sin(a)).normalize(),h=.62+.25*hash(c,q+4),dd=v.dot(n)*r;if(dd>h)r*=lerp(1,h/dd,.86)}v.multiplyScalar(r);p.setXYZ(i,v.x*1.15,v.y*.8,v.z)}g.computeVertexNormals();return g};
  const m=patch(new T.MeshLambertMaterial({color:0xffffff}),{key:'rock',vHead:'varying vec3 vW,vWN;',v:[['#include <fog_vertex>',`#include <fog_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);`]],
    fHead:`varying vec3 vW,vWN;${SEASON}float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`,
    f:[['#include <color_fragment>',`{float sv=seasonAt(-vW.z);vec3 N=normalize(vWN);float a=vn(vW.xz*1.1+vW.y),b=vn(vec2(vW.x+vW.z,vW.y*1.7)*3.1),c=vn(vW.xz*11.+vW.y*9.);vec3 col=mix(vec3(.24,.235,.225),vec3(.47,.45,.42),a*.6+b*.4)*(.8+.35*c);vec3 moss=seas(sv,vec3(.24,.32,.10),vec3(.13,.27,.07),vec3(.40,.27,.12),vec3(.84,.9,1.));float up=smoothstep(.35,.85,N.y+(b-.5)*.5);col=mix(col,moss,up*(sv>2.5?.96:.62));diffuseColor.rgb=col;}`]]});
  const G=[1,2,3,4].map(mk),d=new T.Object3D(),L=[[],[],[],[]];
  const add=(x,z,sc,sy=1)=>{if(sc>.3&&[58,LEN+66,LEN*2+72,LEN*3+70].some((s,i)=>(x-pathX(s)-(i%2?9.6:-10))**2+(z+s)**2<30))return;const i=Math.floor(rnd()*4);L[i].push([x,height(x,z)-sc*.22,z,sc,sy,rnd()*6.28]);if(sc>.55&&Math.abs(x-pathX(-z))<30)blockers.push({x,z,r:sc*1.02})};
  for(let s=-30;s<END+60;s+=2.1){const sd=rnd()<.5?-1:1,dd=5+rnd()*(halfW(s)+14);if(arena(s)>.3&&dd<18)continue;const x=pathX(s)+sd*dd;if(rnd()<.34)add(x,-s,rnd()<.25?1.1+rnd()*1.8:.25+rnd()*.5);if(rnd()<.3)add(pathX(s)+sd*(2.6+rnd()),-s,.12+rnd()*.16)}
  for(let i=0;i<26;i++){const s=FALL.s+(rnd()-.5)*20;add(FALL.x-3+rnd()*9,-s,.5+rnd()*1.6)}
  for(let i=0;i<30;i++){const s=rnd()*150,x=pathX(s)-24-rnd()*16;add(x,-s,.5+rnd()*1.5)}
  G.forEach((g,i)=>{const im=new T.InstancedMesh(g,m,L[i].length);L[i].forEach((q,j)=>{d.position.set(q[0],q[1],q[2]);d.rotation.set(0,q[5],0);d.scale.set(q[3],q[3]*q[4],q[3]);d.updateMatrix();im.setMatrixAt(j,d.matrix)});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;root.add(im)});
}
/* ---------- 물 ---------- */
const WATER_F=`uniform float uTime;uniform vec3 uSun,uSunCol,uZen,uHor,uGlow,fogColor;uniform float fogDensity,uLow;varying vec3 w;varying float dep;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float wv(vec2 p){return vn(p*.7+uTime*vec2(.35,.2))*.5+vn(p*1.9-uTime*vec2(.3,.45))*.28+vn(p*4.7+uTime*vec2(.6,-.3))*.12;}`;
function lake(){
  const g=new T.PlaneGeometry(230,330,80,110);g.rotateX(-Math.PI/2);g.translate(-118,LAKE,-85);const dp=new Float32Array(g.attributes.position.count);for(let i=0;i<dp.length;i++)dp[i]=LAKE-height(g.attributes.position.getX(i),g.attributes.position.getZ(i));g.setAttribute('aD',new T.BufferAttribute(dp,1));
  const m=new T.ShaderMaterial({transparent:true,uniforms:{...U,fogColor:{value:fog.color},fogDensity:{value:.006}},vertexShader:`attribute float aD;varying vec3 w;varying float dep;void main(){w=position;dep=aD;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:WATER_F+`void main(){vec3 V=normalize(w-cameraPosition);float dist=length(w-cameraPosition),e=.12;float a=wv(w.xz),b=wv(w.xz+vec2(e,0)),c=wv(w.xz+vec2(0,e));float amp=.10/(1.+dist*.018);vec3 N=normalize(vec3((a-b)/e*amp,1.,(a-c)/e*amp));
    vec3 R=reflect(V,N);R.y=abs(R.y);vec3 sky=mix(uHor,uZen,pow(smoothstep(0.,.75,R.y),.6));float gl=max(dot(R,uSun),0.);sky=mix(sky,uGlow,pow(gl,6.)*.6);
    float ridge=smoothstep(.0,.12,.17+.07*vn(vec2(atan(R.x,R.z)*9.,1.))-R.y);sky=mix(sky,mix(fogColor,vec3(.33,.45,.42),.45),ridge*.75);
    float F=.04+.96*pow(1.-max(dot(-V,N),0.),4.);vec3 deep=mix(vec3(.16,.42,.40),vec3(.03,.16,.22),smoothstep(0.,4.,dep));vec3 col=mix(deep,sky,clamp(F*1.1+.12,0.,1.));
    col+=uSunCol*(pow(gl,700.)*6.+pow(gl,90.)*.35);float foam=(1.-smoothstep(.0,.32,dep+(vn(w.xz*2.+uTime*.4)-.5)*.3));col=mix(col,vec3(.95,.97,1.),foam*.55);
    float pt=smoothstep(.93,.95,h21(floor(w.xz*3.2+vec2(uTime*.05,0.))))*smoothstep(.45,.62,vn(w.xz*.12+uTime*.01));vec2 q=fract(w.xz*3.2+vec2(uTime*.05,0.))-.5;pt*=1.-smoothstep(.16,.24,length(q*vec2(1.,1.6)));col=mix(col,vec3(1.,.80,.87),pt*(1.-smoothstep(25.,60.,dist)));
    float g=max(dot(V,uSun),0.);float f=1.-exp(-dist*fogDensity*1.0);col=mix(col,mix(fogColor,uGlow,clamp(pow(g,5.)*.62,0.,1.)),f);gl_FragColor=vec4(col,smoothstep(-.02,.22,dep)*.97);}`});
  const k=new T.Mesh(g,m);k.renderOrder=2;return k}
function waterfall(root){
  const s=FALL.s,x0=pathX(s)+halfW(s)+5;FALL.x=x0-2;const W=5.2,pos=[],uv=[],idx=[],n=34,mm=8,top=26;
  for(let j=0;j<=n;j++)for(let i=0;i<=mm;i++){const t=j/n,z=-s+(i/mm-.5)*W*(1+t*.25),e=lerp(top,0,t),x=x0+e;let y=height(x,z)+.75+.35*Math.sin(i/mm*Math.PI);const p=[x-Math.sin(t*Math.PI)*2.2,y,z];if(j===n)p[1]=height(x0-1,-s)+.1;pos.push(...p);uv.push(i/mm,t)}
  for(let j=0;j<n;j++)for(let i=0;i<mm;i++){const a=j*(mm+1)+i;idx.push(a,a+mm+1,a+1,a+1,a+mm+1,a+mm+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{...U,fogColor:{value:fog.color}},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uTime;uniform vec3 fogColor,uSunCol;varying vec2 u;varying vec3 w;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
   void main(){float a=vn(vec2(u.x*16.,u.y*7.-uTime*2.3)),b=vn(vec2(u.x*38.,u.y*15.-uTime*3.6));float f=a*.65+b*.45;float ed=smoothstep(0.,.2,u.x+(a-.5)*.2)*smoothstep(1.,.8,u.x-(a-.5)*.2);vec3 c=mix(vec3(.45,.68,.74),vec3(1.),smoothstep(.35,.75,f));float d=length(w-cameraPosition);c=mix(c,fogColor,1.-exp(-d*.006));gl_FragColor=vec4(c,ed*(.55+.45*f)*smoothstep(0.,.05,u.y));}`});
  root.add(new T.Mesh(g,m));
  // 아래 물안개
  const n2=46,a=new Float32Array(n2*3),r=new Float32Array(n2);for(let i=0;i<n2;i++){a[i*3]=x0-1.5+(rnd()-.6)*4;a[i*3+1]=height(x0-1,-s)+rnd()*.5;a[i*3+2]=-s+(rnd()-.5)*7;r[i]=rnd()}const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(a,3));pg.setAttribute('r',new T.BufferAttribute(r,1));
  const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,fogColor:{value:fog.color}},vertexShader:'attribute float r;uniform float uTime;varying float a;void main(){float t=fract(uTime*.22+r);vec3 p=position+vec3(-t*2.4,t*2.6,0.);a=sin(t*3.14)*.2;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=(900.+t*900.)/-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;uniform vec3 fogColor;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.),fogColor,.3),a*smoothstep(.5,0.,d));}'});
  const p=new T.Points(pg,pm);p.frustumCulled=false;root.add(p);
}
/* ---------- 바람에 실려 오는 것: 꽃잎, 낙엽, 눈, 반딧불 ---------- */
export function drift(count){
  const g=new T.InstancedBufferGeometry();const q=new T.PlaneGeometry(1,1,2,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const a=new Float32Array(count*4);for(let i=0;i<a.length;i++)a[i]=rnd();g.setAttribute('aR',new T.InstancedBufferAttribute(a,4));g.instanceCount=count;
  const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{...U,uCam:{value:new T.Vector3()},fogColor:{value:fog.color}},
  vertexShader:`attribute vec4 aR;uniform float uTime,uSeason,uWind;uniform vec3 uCam;varying vec2 u;varying vec3 c;varying float al,kind;${SEASON}
   void main(){float v=uSeason;float snow=smoothstep(2.4,2.9,v)*(1.-smoothstep(3.3,4.,v)*.6),leaf=smoothstep(1.5,1.9,v)*(1.-smoothstep(2.3,2.7,v)),fly=smoothstep(.6,1.,v)*(1.-smoothstep(1.3,1.7,v)),pet=1.-smoothstep(.5,.9,v);
    vec3 B=vec3(44.,18.,44.);float sp=mix(.75,1.35,aR.w);vec3 vel=vec3(1.5,-.8,.5)*sp;if(snow>.5)vel=vec3(1.1,-1.35,.3)*sp;if(fly>.5)vel=vec3(.25,.03,.1);vel.xz*=uWind;
    vec3 p=aR.xyz*B+vel*uTime;p+=vec3(sin(uTime*1.1+aR.x*40.),sin(uTime*1.6+aR.y*30.)*.4,cos(uTime*.9+aR.z*50.))*.7;p=uCam+mod(p-uCam,B)-B*.5+vec3(0.,3.,0.);
    float on=pet*step(aR.w,.75)+leaf*step(aR.w,.42)+snow+fly*step(aR.w,.16);float a1=uTime*(1.5+aR.x*3.)+aR.y*6.3,a2=uTime*(1.+aR.z*2.)+aR.x*6.3;
    float sz=pet*.085+leaf*.15+snow*.045+fly*.06;kind=snow>.5?2.:fly>.5?3.:0.;vec3 o=position*sz*(.7+.7*aR.y);vec4 mv;
    if(kind>1.5){mv=viewMatrix*vec4(p,1.);mv.xy+=o.xy;}else{o.z+=abs(position.x)*sz*.5;float c1=cos(a1),s1=sin(a1),c2=cos(a2),s2=sin(a2);o.yz=mat2(c1,s1,-s1,c1)*o.yz;o.xz=mat2(c2,s2,-s2,c2)*o.xz;mv=viewMatrix*vec4(p+o,1.);}
    if(on<.5)mv.z=1.;c=pet>.5?mix(vec3(1.,.74,.83),vec3(1.,.92,.95),aR.x):leaf>.5?mix(vec3(.86,.17,.06),vec3(1.,.66,.14),aR.x):kind>2.5?vec3(1.6,1.5,.7):vec3(.95,.97,1.05);u=uv;float d=-mv.z;al=smoothstep(22.,14.,d)*smoothstep(.5,1.6,d);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 u;varying vec3 c;varying float al,kind;uniform vec3 uSunCol;void main(){vec2 p=u-.5;float a;if(kind>1.5)a=smoothstep(.5,.1,length(p));else a=smoothstep(.5,.44,length(vec2(p.x*1.05,p.y*1.75+p.x*p.x*.6)));if(a*al<.02)discard;gl_FragColor=vec4(c*(kind>2.5?vec3(1.6):mix(vec3(1.),uSunCol,.35)*1.05),a*al);}`});
  const k=new T.Mesh(g,m);k.frustumCulled=false;k.renderOrder=5;return k}
function birds(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.45, 0,0,-.4, .9,.0,.05, 0,0,.45, -.9,0,.05, 0,0,-.4, .9,0,.05, .35,0,-.22, 1.5,0,-.25, -.9,0,.05, -1.5,0,-.25, -.35,0,-.22, 0,0,.45, .05,0,.95, -.05,0,.95],3));
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,fogColor:{value:fog.color}},vertexShader:'uniform float uTime;varying float d;void main(){float id=float(gl_InstanceID);vec3 p=position;float f=sin(uTime*(4.2+fract(id*.37))+id*2.);p.y+=abs(p.x)*f*.42*(1.+abs(p.x)*.3);vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);w.y+=sin(uTime*.7+id)*.5;d=length(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 fogColor;varying float d;void main(){gl_FragColor=vec4(mix(vec3(.93,.94,.97),fogColor,1.-exp(-d*.0045)),1.);}'});
  const k=new T.InstancedMesh(g,m,9),o=new T.Object3D();for(let i=0;i<9;i++){const r=Math.ceil(i/2),sd=i%2?1:-1;o.position.set(sd*r*2.3+rnd(),rnd()*1.2,-r*2.1+rnd());o.updateMatrix();k.setMatrixAt(i,o.matrix)}k.frustumCulled=false;return k}
export function buildWorld(scene,nat,Q){
  fieldTextures();const root=new T.Group();scene.add(root);
  const gates=[];for(let k=1;k<=4;k++){const s=k*LEN,g=gate(k);g.group.position.set(pathX(s),height(pathX(s),-s)-.05,-s);const dx=pathX(s+1)-pathX(s-1);g.group.rotation.y=-Math.atan2(dx,2);root.add(g.group);gates.push({...g,s});
    for(let i=-3;i<=3;i++)blockers.push(...[]);root.add(fenceWall(s,g.group.rotation.y));for(const sd of [-1,1])blockers.push({x:pathX(s)+sd*2.9,z:-s,r:.6})}
  const spots=[{s:58,d:-9.5,r:.9},{s:LEN+66,d:9.5,r:.95},{s:LEN*2+72,d:-10,r:.7},{s:LEN*3+70,d:9.5,r:.9},{s:TOTAL+26,d:0,r:0,big:1}],pavs=[];
  for(const p of spots){const x=pathX(p.s)+p.d,z=-p.s,g=pavilion(p.big);const y=Math.max(height(x-2,z),height(x+2,z),height(x,z-2),height(x,z+2),height(x,z))-.02;g.position.set(x,y,z);g.rotation.y=p.r;root.add(g);blockers.push({x,z,r:p.big?0:2.75,pav:1});grassU.uPav.value[pavs.length].set(x,z,(p.big?3.1:2)+.72,p.r);pavs.push({x,y,z,s:p.s,ry:p.r,big:p.big})}
  const lamps=[];for(let s=LEN*3+8;s<TOTAL+20;s+=15)for(const sd of [-1,1]){if((s/15|0)%2===(sd>0?1:0)&&s<TOTAL-10)continue;const x=pathX(s)+sd*3.9,z=-s,g=lantern();g.position.set(x,height(x,z)-.05,z);root.add(g);lamps.push(new T.Vector3(x,g.position.y+1.25,z));blockers.push({x,z,r:.35})}
  for(const [s,d] of [[24,5.2],[118,-7],[LEN+30,-5],[LEN*2+30,6],[LEN*2+112,-6.5],[LEN*3+36,-6]]){const x=pathX(s)+d,g=cairn(s);g.position.set(x,height(x,-s)-.08,-s);root.add(g);blockers.push({x,z:-s,r:.6})}
  waterfall(root);scatter(root,nat);rocks(root);root.add(terrain(),lake());
  const gr=grass(Q.grass),re=reeds(Q.reeds),dr=drift(Q.drift);scene.add(gr,re,dr);grassU.uP.value=Q.patch;
  const bd=birds();scene.add(bd);return {root,gates,pavs,lamps,birds:bd,grass:gr,reeds:re,drift:dr}}
