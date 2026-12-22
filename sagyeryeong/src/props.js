import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {patch} from './env.js';
import {height,pathX,halfW,hash,noise,lerp,clamp} from './terrain.js';
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
const grain=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
// 나무와 돌에 결을 입힌다. 겨울 구간에서는 윗면에 눈이 앉는다.
const built=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),{key:'built',vHead:'varying vec3 vO,vW,vWN;',v:[['#include <fog_vertex>','#include <fog_vertex>\nvO=position;vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);']],
 fHead:'varying vec3 vO,vW,vWN;'+grain,f:[['#include <color_fragment>',`#include <color_fragment>\n{float g=vn(vec2((vO.x+vO.z)*9.,vO.y*1.6))*.6+vn(vO.xz*7.+vO.y*3.)*.4;diffuseColor.rgb*=.72+.5*g;float sv=smoothstep(520.,535.,-vW.z)*(1.-smoothstep(9999.,99999.,-vW.z));float up=smoothstep(.35,.8,vWN.y*(gl_FrontFacing?1.:-1.)+(g-.5)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.89,1.),up*sv);}`]]});
const glow=(c,i=1)=>{const m=patch(new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}),{key:'glow'});return m};
class Kit{constructor(){this.g=[]}
 add(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){geo=geo.index?geo.toNonIndexed():geo;for(const k of Object.keys(geo.attributes))if(!['position','normal'].includes(k))geo.deleteAttribute(k);const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));geo.applyMatrix4(m);const n=geo.attributes.position.count,a=new Float32Array(n*3),q=new T.Color(c);for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);geo.setAttribute('color',new T.BufferAttribute(a,3));this.g.push(geo);return this}
 box(w,h,d,c,...p){return this.add(new T.BoxGeometry(w,h,d),c,...p)}
 cyl(a,b,h,c,x,y,z,rx,ry,rz,n=12){return this.add(new T.CylinderGeometry(a,b,h,n),c,x,y,z,rx,ry,rz)}
 mesh(mat=built){const m=new T.Mesh(mergeGeometries(this.g),mat);m.castShadow=m.receiveShadow=true;return m}}
const TILE='#3d444d',TILE2='#565f69',RED='#7d2a1c',GREEN='#2f6b57',WOOD='#7a5436',STONE='#8b8880';
function surf(fn,nu,nv,flip){const pos=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...fn(i/nu*2-1,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const rib=x=>Math.pow(Math.abs(Math.cos(x*Math.PI/.27)),1.6)*.075;
// 네모지붕(모임지붕). 추녀 끝이 들린다.
function hipRoof(k,R,H,y0){
  const f=o=>(u,t)=>{const tt=.02+t*.98,c=Math.abs(u)**3.2,x=u*tt*R*(1+.07*c*t),z=tt*R*(1+.07*c*t);return [x,y0+H*Math.pow(1-tt,1.55)+.42*c*t*t*t+(o?-.16:rib(x)),z]};
  for(let s=0;s<4;s++){k.add(surf(f(0),104,14),TILE,0,0,0,0,s*Math.PI/2);k.add(surf(f(1),20,8,true),'#6a3b28',0,0,0,0,s*Math.PI/2);
    const e=f(0),b=f(1);for(let x=-R*.985;x<=R*.985;x+=.27){const p=e(clamp(x/R/1.03,-1,1),1),g=new T.CylinderGeometry(.075,.075,.09,8);k.add(g.rotateX(Math.PI/2).translate(p[0],p[1]-.02,p[2]+.02),TILE2,0,0,0,0,s*Math.PI/2)}
    for(let i=-6;i<=6;i++){const u=i/6.4,p=b(u,1),q=b(u,.42),a=new T.Vector3(...p),c=new T.Vector3(...q),l=a.distanceTo(c),g=new T.CylinderGeometry(.055,.06,l,7);g.translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.clone().sub(c).normalize()));g.translate(c.x,c.y-.03,c.z);k.add(g,GREEN,0,0,0,0,s*Math.PI/2);k.add(new T.SphereGeometry(.066,8,6).translate(a.x,a.y-.03,a.z),'#e3b04b',0,0,0,0,s*Math.PI/2)}
    // 추녀마루
    const pts=[];for(let i=0;i<=12;i++){const p=e(1,i/12);pts.push(new T.Vector3(p[0],p[1]+.05,p[2]))}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.1,6),TILE2,0,0,0,0,s*Math.PI/2)}
  k.cyl(.05,.3,.35,STONE,0,y0+H+.12,0);k.add(new T.SphereGeometry(.2,14,10),STONE,0,y0+H+.42,0);k.add(new T.ConeGeometry(.09,.3,10),STONE,0,y0+H+.7,0);
}
// 맞배지붕
function gableRoof(k,L,D,H,y0){
  const f=o=>(u,t)=>{const x=u*L,c=Math.abs(u)**4,z=t*D;return [x,y0+H*Math.pow(1-t,1.5)+c*.38*(.4+.6*t)+(o?-.17:rib(x)),z+c*.12*t]};
  for(const s of [0,Math.PI]){k.add(surf(f(0),Math.round(L*2/.27*4),12),TILE,0,0,0,0,s);k.add(surf(f(1),24,6,true),'#6a3b28',0,0,0,0,s);
    for(let x=-L*.98;x<=L*.98;x+=.27){const p=f(0)(x/L,1);k.add(new T.CylinderGeometry(.075,.075,.09,8).rotateX(Math.PI/2).translate(p[0],p[1]-.02,p[2]+.02),TILE2,0,0,0,0,s)}
    for(let i=-9;i<=9;i++){const p=f(1)(i/9.6,1),q=f(1)(i/9.6,.35),a=new T.Vector3(...p),c=new T.Vector3(...q),l=a.distanceTo(c),g=new T.CylinderGeometry(.06,.065,l,7);g.translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.clone().sub(c).normalize()));g.translate(c.x,c.y-.03,c.z);k.add(g,GREEN,0,0,0,0,s);k.add(new T.SphereGeometry(.07,8,6).translate(a.x,a.y-.03,a.z),'#e3b04b',0,0,0,0,s)}}
  const pts=[];for(let i=0;i<=16;i++){const u=i/8-1,p=f(0)(u,0);pts.push(new T.Vector3(p[0],p[1]+.1,0))}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.17,7),TILE2);
  for(const s of [-1,1])for(const z of [-1,1]){const a=[];for(let i=0;i<=8;i++){const p=f(0)(s,i/8);a.push(new T.Vector3(p[0],p[1]+.03,p[2]*z))}k.add(new T.TubeGeometry(new T.CatmullRomCurve3(a),12,.1,6),TILE2)}
}
const dan=canvas(512,64,(x,w,h)=>{x.fillStyle='#2f7a62';x.fillRect(0,0,w,h);const C=['#b8371f','#f0ead8','#2b5fa0','#e2a637'];for(let i=0;i<4;i++){const cx=64+i*128;for(let r=4;r>=0;r--){x.fillStyle=C[(r+i)%4];x.beginPath();x.ellipse(cx,32,11+r*8,7+r*5,0,0,7);x.fill()}x.strokeStyle='#f0ead8';x.lineWidth=2;for(const s of [-1,1])for(let j=0;j<3;j++){x.beginPath();x.moveTo(cx+s*(48+j*5),4);x.quadraticCurveTo(cx+s*(58+j*5),32,cx+s*(48+j*5),60);x.stroke()}}x.fillStyle='#1b2f2a';x.fillRect(0,0,w,3);x.fillRect(0,h-3,w,3)});
const danMat=patch(new T.MeshLambertMaterial({map:dan}),{key:'dan'});
function beam(g,L,h,d,x,y,z,ry=0){const b=new T.BoxGeometry(L,h,d),u=b.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*Math.max(1,Math.round(L/2)));const m=new T.Mesh(b,danMat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;g.add(m)}
export function pavilion(big){
  const g=new T.Group(),k=new Kit(),a=big?3.1:2,h=big?3.5:2.75,F=.55;
  k.box(a*2+.9,1.6,a*2+.9,STONE,0,-.72,0);k.box(a*2+.5,.16,a*2+.5,WOOD,0,F-.08,0);for(let i=0;i<9;i++)k.box((a*2+.5)/9-.02,.04,a*2+.5,i%2?'#8a6240':'#7d5838',-a-.25+(i+.5)*(a*2+.5)/9,F+.01,0);
  for(const x of [-1,1])for(const z of [-1,1]){k.cyl(.24,.3,.3,STONE,x*a,.2,z*a);k.cyl(.135,.155,h,RED,x*a,F+h/2,z*a,0,0,0,16);k.box(.5,.13,.5,GREEN,x*a,F+h+.32,z*a);k.box(.34,.12,.34,'#b8371f',x*a,F+h+.2,z*a)}
  for(let s=0;s<4;s++){const r=s*Math.PI/2,c=Math.cos(r),n=Math.sin(r);beam(g,a*2,.24,.16,n*a,F+h-.02,c*a,r);beam(g,a*2+.3,.16,.14,n*a,F+h+.46,c*a,r);
    if(s!==2){for(let i=-6;i<=6;i++)k.box(.045,.34,.045,'#6a3b28',n*(a+.05)+c*i*a/6.6,F+.2,c*(a+.05)-n*i*a/6.6);k.box(a*2,.07,.09,RED,n*(a+.07),F+.41,c*(a+.07),0,r);k.box(a*2,.05,.05,RED,n*(a+.05),F+.1,c*(a+.05),0,r)}}
  k.box(1.3,.26,.5,STONE,0,.12,-a-.65);hipRoof(k,a+1.25,big?2.1:1.55,F+h+.42);g.add(k.mesh());return g}
const plate=t=>canvas(256,128,(x,w,h)=>{x.fillStyle='#14110e';x.fillRect(0,0,w,h);x.strokeStyle='#a9822f';x.lineWidth=8;x.strokeRect(7,7,w-14,h-14);x.fillStyle='#e8cf8d';x.font='bold 88px "Noto Serif CJK KR","Batang",serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+4)});
export function gate(n){
  const g=new T.Group(),k=new Kit(),w=2.9,h=4.1;
  for(const x of [-1,1]){k.cyl(.52,.62,.7,STONE,x*w,.2,0,0,0,0,10);k.cyl(.27,.32,h,RED,x*w,h/2+.3,0,0,0,0,18);for(const z of [-1,1])k.add(new T.CylinderGeometry(.07,.1,2.3,8),RED,x*w,1.3,z*.62,z*-.32,0,0);
    k.box(.24,.26,2.2,GREEN,x*w,h+.15,0);k.box(.6,.2,.7,'#b8371f',x*w,h+.52,0)}
  beam(g,w*2+1.7,.36,.26,0,h-.1,0);beam(g,w*2+2.2,.24,.24,0,h+.72,0);for(let i=-3;i<=3;i++){k.box(.34,.14,.62,i%2?GREEN:'#b8371f',i*.85,h+.25,0);k.box(.5,.12,.9,i%2?'#e2a637':GREEN,i*.85,h+.42,0);k.box(.2,.3,.3,'#2b5fa0',i*.85,h+.1,0)}
  gableRoof(k,w+1.9,1.95,1.25,h+.78);g.add(k.mesh());
  const sign=new T.Mesh(new T.BoxGeometry(1.5,.75,.08),[0,0,0,0,1,0].map(q=>q?patch(new T.MeshLambertMaterial({map:plate(['夏門','秋門','冬門','頂門'][n-1])}),{key:'dan'}):patch(new T.MeshLambertMaterial({color:'#1d1712'}),{key:'plain'})));sign.position.set(0,h+.5,.62);sign.rotation.x=.16;g.add(sign);
  const doors=[];for(const x of [-1,1]){const p=new T.Group(),d=new Kit();for(let i=0;i<6;i++)d.box(.42,3.1,.1,i%2?'#6b3322':'#74392a',-x*(.24+i*.435),1.75,0);for(const y of [.6,1.75,2.9]){d.box(2.62,.13,.15,'#2a2622',-x*1.32,y,0);for(let i=0;i<6;i++)d.add(new T.SphereGeometry(.05,8,6),'#b08a3c',-x*(.24+i*.435),y,.085)}d.add(new T.TorusGeometry(.13,.025,8,18),'#b08a3c',-x*2.35,1.62,.12);p.add(d.mesh());p.position.set(x*(w-.24),0,0);g.add(p);doors.push(p)}
  return {group:g,doors,open:0}}
export function fenceWall(s,ry){
  const k=new Kit(),cx=pathX(s),y0=height(cx,-s)-.05,W=halfW(s)+13,c=Math.cos(ry),n=Math.sin(ry),g=new T.Group();
  for(const sd of [-1,1])for(let d=3.5;d<W;d+=1.5){const mx=d+.75,wx=cx+sd*mx*c,wz=-s-sd*mx*n,y=height(wx,wz)-y0,h=2;
    k.box(1.56,h+1.4,.52,'#8d8578',sd*mx,y+h/2-.7,0);for(let r=0;r<4;r++)for(let i=0;i<3;i++){const q=hash(d*7+i,r+sd*3);k.box(.44,.36,.58,['#9a9385','#7f7a70','#a39a88','#75726b'][Math.floor(q*4)],sd*(d+.27+i*.5+(r%2)*.12-.05),y+.28+r*.46,0,0,0,(q-.5)*.06)}
    for(const z of [0,Math.PI])k.add(surf((u,t)=>{const x=u*.8;return [x,y+h+.42*Math.pow(1-t,1.3)+rib(x+mx)*.8,t*.62]},24,4),TILE,sd*mx,0,0,0,z);k.add(new T.CylinderGeometry(.1,.1,1.58,7).rotateZ(Math.PI/2),TILE2,sd*mx,y+h+.46,0)}
  const m=k.mesh();m.position.set(cx,y0,-s);m.rotation.y=ry;return m}
export function lantern(){
  const g=new T.Group(),k=new Kit();k.cyl(.34,.4,.22,STONE,0,.1,0,0,0,0,8);k.cyl(.13,.17,.75,STONE,0,.55,0,0,0,0,8);k.cyl(.34,.2,.18,STONE,0,1.0,0,0,0,0,8);for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;k.box(.09,.42,.09,STONE,Math.cos(a)*.24,1.28,Math.sin(a)*.24,0,-a)}
  k.add(surf((u,t)=>{const c=Math.abs(u)**3;return [u*t*.52,1.5+.28*Math.pow(1-t,1.4)+c*t*.1,t*.52]},8,5),STONE);for(let s=1;s<4;s++)k.add(surf((u,t)=>{const c=Math.abs(u)**3;return [u*t*.52,1.5+.28*Math.pow(1-t,1.4)+c*t*.1,t*.52]},8,5),STONE,0,0,0,0,s*Math.PI/2);k.add(new T.SphereGeometry(.09,10,8),STONE,0,1.85,0);
  g.add(k.mesh());const l=new T.Mesh(new T.BoxGeometry(.3,.36,.3),glow('#ffb45e',2.6));l.position.y=1.28;g.add(l);
  const s=new T.Sprite(new T.SpriteMaterial({map:halo(),color:new T.Color('#ff9a45').multiplyScalar(.75),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));s.scale.setScalar(3.6);s.position.y=1.28;g.add(s);return g}
let _h;export const halo=()=>_h||(_h=canvas(128,128,(x)=>{const q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(.25,'rgba(255,255,255,.26)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128)}));
export function cairn(q){
  const k=new Kit();let y=0,r=.52;for(let i=0;i<8;i++){const h=.2+.1*hash(i,q),g=new T.SphereGeometry(1,11,7),p=g.attributes.position;for(let j=0;j<p.count;j++){const n=1+.16*noise(p.getX(j)*2+i*9,p.getZ(j)*2+p.getY(j)+q);p.setXYZ(j,p.getX(j)*n*r,p.getY(j)*h*.62,p.getZ(j)*n*r*.9)}g.computeVertexNormals();k.add(g,['#8f8a80','#7b776f','#a19a8c'][i%3],(hash(i,q+2)-.5)*.12,y+h*.45,(hash(i,q+3)-.5)*.12,0,hash(i,q+5)*6);y+=h*.93;r*=.84}
  return k.mesh()}
