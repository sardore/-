import * as T from 'three';
import {seasonAt,lerp,clamp,LEN} from './terrain.js';
// 봄 아침, 여름 한낮, 가을 해질녘, 겨울 달밤, 그리고 동틀 녘
const P=[
 {az:-34,el:30,sun:'#ffe2b0',si:3.9,hs:'#cfe2ff',hg:'#b3a077',hi:1.75,zen:'#3f94e2',hor:'#fbe6e0',fog:'#eedde6',glow:'#ffe9c0',fd:.0056,low:.35,cloud:'#fff6f2',cov:.42,star:0,exp:1.04,sat:1.16,tint:'#fff6f4'},
 {az:26,el:52,sun:'#fff4d2',si:3.5,hs:'#a8dcf2',hg:'#5f7d45',hi:1.3,zen:'#1f74c8',hor:'#cfeaea',fog:'#bfe0dc',glow:'#fdfbd8',fd:.0075,low:.25,cloud:'#ffffff',cov:.5,star:0,exp:.98,sat:1.12,tint:'#f8fff6'},
 {az:-14,el:8.5,sun:'#ff9d4e',si:4.0,hs:'#a99ad0',hg:'#a5683c',hi:1.15,zen:'#4c5fa6',hor:'#ffb877',fog:'#eda878',glow:'#ffc468',fd:.0062,low:.85,cloud:'#ffc19a',cov:.55,star:.05,exp:1.02,sat:1.12,tint:'#fff3e6'},
 {az:12,el:15.5,sun:'#b4ceff',si:2.9,hs:'#6f8fd0',hg:'#51608f',hi:1.25,zen:'#0c1a42',hor:'#5b76b0',fog:'#4a6298',glow:'#a9c4f2',fd:.0085,low:.8,cloud:'#7d95c8',cov:.38,star:1,exp:1.12,sat:1.02,tint:'#f0f4ff'},
 {az:-6,el:7,sun:'#ffb98a',si:3.6,hs:'#a9b4e6',hg:'#c79a94',hi:1.3,zen:'#4a6cba',hor:'#ffcdb0',fog:'#f0bfae',glow:'#ffd79a',fd:.0058,low:1.0,cloud:'#ffd2c4',cov:.5,star:.15,exp:1.04,sat:1.1,tint:'#fff5f0'}
];
const C=['sun','hs','hg','zen','hor','fog','glow','cloud','tint'];for(const p of P)for(const c of C)p[c]=new T.Color(p[c]);
export const U={uTime:{value:0},uSun:{value:new T.Vector3(0,1,0)},uGlow:{value:new T.Color()},uLow:{value:.3},uWind:{value:1},uZen:{value:new T.Color()},uHor:{value:new T.Color()},uCloud:{value:new T.Color()},uCov:{value:.4},uStar:{value:0},uSunCol:{value:new T.Color()},uSeason:{value:0},uMistY:{value:0},uPlayer:{value:new T.Vector3()},uBend:{value:Array.from({length:8},()=>new T.Vector4(0,-99,0,0))}};
export const env={night:0,v:0,dawn:0,exp:1,sat:1,tint:new T.Color(1,1,1)};
export const fog=new T.FogExp2(0xffffff,.007);
// 안개는 해가 있는 쪽으로 물들고, 낮은 곳에 더 짙게 깔린다. 모든 재질이 같은 식을 쓴다.
T.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG
varying float vFogDepth;varying vec3 vFogW;
#endif`;
T.ShaderChunk.fog_vertex=`#ifdef USE_FOG
vFogDepth=length(mvPosition.xyz);vFogW=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;
#endif`;
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogW;uniform float fogDensity;uniform vec3 uSun,uGlow;uniform float uLow,uMistY;
vec3 airColor(vec3 dir){float g=max(dot(dir,uSun),0.);return mix(fogColor,uGlow,clamp(pow(g,5.)*.62+pow(g,40.)*.35,0.,1.));}
float airAmount(float d,float y){float h=exp(-max(y-uMistY,0.)*.075);return 1.-exp(-d*fogDensity*(.42+uLow*1.5*h));}
#endif`;
T.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{vec3 fd=normalize(vFogW-cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(fd),airAmount(vFogDepth,vFogW.y));}
#endif`;
export function patch(m,o={}){
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,o.uniforms||{});
    const head=`uniform float uTime,uWind;uniform vec3 uPlayer;uniform vec4 uBend[8];\n`;
    sh.vertexShader=head+(o.vHead||'')+'\n'+sh.vertexShader;sh.fragmentShader=(o.fHead||'')+'\n'+sh.fragmentShader;
    for(const [a,b] of o.v||[])sh.vertexShader=sh.vertexShader.replace(a,b);for(const [a,b] of o.f||[])sh.fragmentShader=sh.fragmentShader.replace(a,b)};
  m.customProgramCacheKey=()=>o.key||m.type;return m}
export const WIND=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 windAt(vec2 p){float g=vn(p*.045-vec2(uTime*.55,uTime*.18));float r=vn(p*.21-vec2(uTime*1.7,uTime*.6));return vec2(1.,.32)*(g*g*1.5+r*.35-.12)*uWind;}`;
export const sunLight=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x888888,1);
const col=(k,a,b,t,o)=>o.copy(P[a][k]).lerp(P[b][k],t);
let cur=null;
export function updateEnv(s,dt,time,snap){
  const target=Math.max(seasonAt(s),env.dawn>0?3+env.dawn:0);cur=cur===null||snap?target:cur+(target-cur)*(1-Math.exp(-dt*1.6));
  const v=cur,a=Math.min(4,Math.floor(v)),b=Math.min(4,a+1),t=v-a,n=k=>lerp(P[a][k],P[b][k],t);
  env.v=v;U.uSeason.value=v;U.uTime.value=time;
  const az=n('az')*Math.PI/180,el=n('el')*Math.PI/180;U.uSun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
  col('fog',a,b,t,fog.color);fog.density=n('fd');col('glow',a,b,t,U.uGlow.value);U.uLow.value=n('low');col('zen',a,b,t,U.uZen.value);col('hor',a,b,t,U.uHor.value);col('cloud',a,b,t,U.uCloud.value);U.uCov.value=n('cov');U.uStar.value=n('star');
  col('sun',a,b,t,sunLight.color);U.uSunCol.value.copy(sunLight.color);sunLight.intensity=n('si');col('hs',a,b,t,hemi.color);col('hg',a,b,t,hemi.groundColor);hemi.intensity=n('hi');
  env.exp=n('exp');env.sat=n('sat');col('tint',a,b,t,env.tint);env.night=clamp(1-Math.abs(v-3));
}
export function makeSky(){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{...U,fogColor:{value:fog.color}},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*400.,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 d;uniform vec3 uSun,uGlow,uZen,uHor,uCloud,uSunCol,fogColor;uniform float uTime,uCov,uStar;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  void main(){vec3 r=normalize(d);float y=max(r.y,0.),g=max(dot(r,uSun),0.);
   vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.75,y),.62));c=mix(c,uGlow,pow(g,6.)*.55*(1.-y*.6));
   if(uStar>.02){vec2 q=vec2(atan(r.x,r.z)*70.,asin(r.y)*70.);vec2 i=floor(q);float k=h(i);vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;c+=uStar*step(.86,k)*smoothstep(.09,.0,length(o))*(.55+.45*sin(uTime*2.+k*90.))*smoothstep(.05,.35,y)*vec3(.9,.95,1.15)*1.5;}
   float day=1.-smoothstep(.4,1.,uStar);
   c+=uSunCol*day*(smoothstep(.99945,.9997,g)*9.+pow(g,500.)*1.6);
   if(uStar>.3){float md=length(cross(r,uSun));float m=g>0.?smoothstep(.052,.0495,md):0.;vec3 mt=vec3(1.,.985,.93)*(1.05-.22*fb(r.xy*46.));c=mix(c,mt*1.75,m*uStar)+uStar*vec3(.55,.68,1.)*(pow(g,220.)*.5+pow(g,22.)*.13);}
   if(r.y>.015){vec2 p=r.xz/(r.y+.16)*.95+uTime*vec2(.006,.002);float f=fb(p*1.25+fb(p*2.1)*.55);float cl=smoothstep(1.-uCov-.1,1.-uCov+.3,f);float lit=clamp(fb(p*1.25+uSun.xz*.16)-f+.55,0.,1.);
     vec3 cc=mix(mix(uZen,uHor,.6)*.92,uCloud,lit)+uGlow*pow(g,5.)*.5;c=mix(c,cc,cl*.82*smoothstep(.015,.2,r.y));}
   vec3 air=mix(fogColor,uGlow,clamp(pow(g,5.)*.62+pow(g,40.)*.35,0.,1.));c=mix(air,c,smoothstep(-.02,.17,r.y));
   gl_FragColor=vec4(c,1.);}`});
  const k=new T.Mesh(new T.SphereGeometry(1,40,24),m);k.frustumCulled=false;k.renderOrder=-10;return k}
// 멀리 겹겹이 서는 산줄기. 가까울수록 짙고, 발치는 안개에 잠긴다.
export function makeRidges(){
  const g=new T.Group();
  [[330,58,2.2,.62],[430,92,1.5,.74],[560,138,1.05,.84],[740,196,.7,.92]].forEach(([r,h,f,mist],i)=>{
    const geo=new T.CylinderGeometry(r,r,1,220,10,true);geo.translate(0,.5,0);
    const m=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{...U,fogColor:{value:fog.color},uH:{value:h},uF:{value:f},uM:{value:mist},uI:{value:i}},
    vertexShader:`uniform float uH,uF,uI;varying vec3 w;varying float v,ed;float h(float p){return fract(sin(p*127.1+uI*31.7)*43758.5);}float n(float p){float i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
     float rg(float a){float s=0.,k=.55,p=a;for(int i=0;i<5;i++){float q=1.-abs(n(p)*2.-1.);s+=k*q;p=p*2.1+3.7;k*=.46;}return s;}
     void main(){float a=atan(position.x,position.z);a=(a+3.14159265)/6.2831853;float w0=rg(a*14.*uF),w1=rg((a-1.)*14.*uF);float t=mix(w0,w1,smoothstep(.9,1.,a));v=position.y;vec3 p=position;p.y=v*uH*(.25+t)-uH*.35;w=(modelMatrix*vec4(p,1.)).xyz;ed=t;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position.z=gl_Position.w*.9999;}`,
    fragmentShader:`uniform vec3 uSun,uGlow,fogColor,uZen,uHor;uniform float uM,uStar;varying vec3 w;varying float v,ed;void main(){vec3 d=normalize(w-cameraPosition);float g=max(dot(d,uSun),0.);vec3 air=mix(fogColor,uGlow,clamp(pow(g,5.)*.62+pow(g,40.)*.3,0.,1.));vec3 rock=mix(uZen*.42+vec3(.02,.05,.05),uHor*.5,.25);float m=mix(.985,uM,smoothstep(.05,.95,v));gl_FragColor=vec4(mix(rock,air,m),1.);}`});
    const k=new T.Mesh(geo,m);k.frustumCulled=false;k.renderOrder=-9+(3-i);g.add(k)});
  return g}
