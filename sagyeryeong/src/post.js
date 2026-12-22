import * as T from 'three';
import {U,env} from './env.js';
// 장면 -> 번짐, 빛줄기, 색 보정. three의 후처리 묶음 대신 필요한 만큼만 쓴다.
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r,q){this.r=r;this.q=q;this.scene=new T.Scene();this.cam=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);
    const M=(f,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;'+f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=M(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.)*px;vec3 s=min(texture2D(t,u+o).rgb,vec3(14.));float k=first>.5?1./(1.+dot(s,vec3(.33))):1.;c+=s*k;w+=k;}c/=w;if(first>.5){float l=max(max(c.r,c.g),c.b);c*=smoothstep(.82,1.7,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new T.Vector2()},first:{value:0}});
    this.up=M(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.85+texture2D(b,u).rgb,1.);}`,{t:{value:null},b:{value:null},px:{value:new T.Vector2()}});
    this.rays=M(`uniform sampler2D t;uniform vec2 s;uniform float k;void main(){vec2 d=(s-u)*.75/22.;vec3 c=vec3(0.);float w=1.;vec2 p=u+d*fract(sin(dot(u,vec2(12.98,78.23)))*43758.5);for(int i=0;i<22;i++){c+=min(texture2D(t,clamp(p,0.,1.)).rgb,vec3(3.))*w;w*=.94;p+=d;}gl_FragColor=vec4(c*k/12.,1.);}`,{t:{value:null},s:{value:new T.Vector2()},k:{value:0}});
    this.out=M(`uniform sampler2D t,b,g;uniform vec3 tint;uniform float ex,sat,vig,hurt,desat,tm;uniform vec2 px;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(b,u).rgb*.19+texture2D(g,u).rgb;c*=ex*tint*.80;c=aces(c);float l=dot(c,vec3(.27,.6,.13));c=mix(vec3(l),c,sat*(1.-desat));c=mix(c,c*c*(3.-2.*c),.22);
      vec2 q=u-.5;float v=dot(q,q);c*=1.-v*vig;c=mix(c,vec3(.45,.03,.02),smoothstep(.1,.55,v)*hurt);c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(u+tm,vec2(12.98,78.23)))*43758.5)-.5)/170.;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},g:{value:null},tint:{value:new T.Vector3(1,1,1)},ex:{value:1},sat:{value:1},vig:{value:.55},hurt:{value:0},desat:{value:0},tm:{value:0},px:{value:new T.Vector2()}});
    this.rt=null}
  size(w,h){for(const t of [this.rt,this.ray,...(this.m||[]),...(this.n||[])])t?.dispose();const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
    this.rt=new T.WebGLRenderTarget(w,h,{...o,depthBuffer:true,samples:this.q.msaa});this.m=[];this.n=[];for(let i=0;i<5;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);this.m.push(new T.WebGLRenderTarget(w,h,o));this.n.push(new T.WebGLRenderTarget(w,h,o))}this.ray=new T.WebGLRenderTarget(this.m[1].width,this.m[1].height,o)}
  pass(m,to){this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.scene,this.cam)}
  render(scene,cam,fx){const r=this.r;r.setRenderTarget(this.rt);r.render(scene,cam);
    let src=this.rt;this.m.forEach((t,i)=>{this.down.uniforms.t.value=src.texture;this.down.uniforms.first.value=i?0:1;this.down.uniforms.px.value.set(.5/src.width,.5/src.height);this.pass(this.down,t);src=t});
    let up=this.m[4];for(let i=3;i>=0;i--){this.up.uniforms.t.value=up.texture;this.up.uniforms.b.value=this.m[i].texture;this.up.uniforms.px.value.set(1/up.width,1/up.height);this.pass(this.up,this.n[i]);up=this.n[i]}
    const s=U.uSun.value.clone().multiplyScalar(500).add(cam.position).project(cam),f=cam.getWorldDirection(new T.Vector3()).dot(U.uSun.value),k=Math.max(0,(f-.35)/.65)*(1-U.uStar.value*.75)*.42;this.rays.uniforms.s.value.set(s.x*.5+.5,s.y*.5+.5);this.rays.uniforms.k.value=this.q.rays?k:0;this.rays.uniforms.t.value=this.m[1].texture;this.pass(this.rays,this.ray);
    const u=this.out.uniforms;u.t.value=this.rt.texture;u.b.value=up.texture;u.g.value=this.ray.texture;u.ex.value=env.exp*(fx.flash?1+fx.flash:1);u.sat.value=env.sat;u.tint.value.set(env.tint.r,env.tint.g,env.tint.b);u.hurt.value=fx.hurt||0;u.desat.value=fx.desat||0;u.tm.value=(U.uTime.value*7)%1;this.pass(this.out,null)}
}
