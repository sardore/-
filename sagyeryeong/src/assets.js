import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import nature from '../out/nature.glb';import chars from '../out/chars.glb';import a1 from '../out/ual1.glb';import a2 from '../out/ual2.glb';
import * as T from 'three';
export async function loadAll(step){const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),out={};let n=0;
  for(const [k,b] of [['nature',nature],['chars',chars],['a1',a1],['a2',a2]]){out[k]=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');step(++n/4);await new Promise(r=>setTimeout(r))}
  // 자연물: 압축된 좌표를 미터로 풀어 둔다
  out.nature.scene.updateMatrixWorld(true);out.nature.scene.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.index?m.geometry.clone():m.geometry.clone();for(const k in g.attributes){const a=g.attributes[k],f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)f[i*a.itemSize+c]=a.getComponent(i,c);g.setAttribute(k,new T.BufferAttribute(f,a.itemSize))}g.applyMatrix4(m.matrixWorld);m.geometry=g;m.userData.src=m.parent.isGroup&&m.parent!==out.nature.scene?m.parent.name:m.name});
  return out}
