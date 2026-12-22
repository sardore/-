import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {mergeDocuments,prune,dedup,weld,simplify,textureCompress,meshopt,unpartition,resample} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const A='../ast/',N=A+'tilakverse-assets/quaternius/stylized-nature-megakit/glTF/',B=A+'naf/Universal Base Characters[Standard]/Universal Base Characters[Standard]/',C=B+'Base Characters/Godot - UE/',H=B+'Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/';
const one=d=>{const b=d.getRoot().listBuffers();b.slice(1).forEach(x=>x.dispose())};
async function nature(){
 const names=['CherryBlossom_1','CherryBlossom_3','CherryBlossom_4','CommonTree_1','CommonTree_3','CommonTree_4','TallThick_1','TallThick_3','Pine_1','Pine_3','Pine_4','GiantPine_1','GiantPine_4','Birch_1','Birch_3','TwistedTree_1','TwistedTree_3','DeadTree_2','Bush_Common','Bush_Common_Flowers','Bush_Large','Fern_1','Flower_3_Group','Flower_4_Group','Flower_1_Group','Rock_Medium_1','Rock_Medium_2','Rock_Medium_3','RockPath_Round_Wide','Pebble_Round_3','Plant_7_Big','Mushroom_Common'];
 for(let i=names.length;i--;)if(!fs.existsSync(N+names[i]+'.gltf')){console.log('missing',names[i]);names.splice(i,1)}
 const doc=await io.read(N+names[0]+'.gltf');doc.getRoot().listMeshes()[0].setName(names[0]);
 for(const n of names.slice(1)){const d=await io.read(N+n+'.gltf');d.getRoot().listMeshes().forEach((m,i)=>m.setName(n));mergeDocuments(doc,d)}
 const r=doc.getRoot(),s0=r.listScenes()[0];for(const s of r.listScenes().slice(1)){for(const c of s.listChildren())s0.addChild(c);s.dispose()}
 for(const m of r.listMaterials()){m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null)}
 for(const m of r.listMeshes())for(const p of m.listPrimitives())for(const s of p.listSemantics())if(!['POSITION','NORMAL','TEXCOORD_0'].includes(s))p.setAttribute(s,null);
 await doc.transform(prune({keepAttributes:true}),dedup(),unpartition());
 // only bark is safe to simplify, leaves are cards
 for(const m of r.listMeshes())for(const p of m.listPrimitives())console.log(m.getName(),p.getMaterial().getName(),p.getIndices().getCount()/3);
 await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:82}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
 for(const t of r.listTextures())console.log(t.getName()||t.getURI(),t.getSize(),t.getImage().length);
 await io.write('out/nature.glb',doc);
}
async function chars(){
 const doc=await io.read(C+'Superhero_Male_FullBody.gltf');const r=doc.getRoot();r.listScenes()[0].listChildren()[0].setName('MALE');
 for(const [n,f] of [['FEMALE',C+'Superhero_Female_FullBody.gltf'],['H_LONG',H+'Hair_Long.gltf'],['H_BUNS',H+'Hair_Buns.gltf'],['H_BEARD',H+'Hair_Beard.gltf'],['H_PARTED',H+'Hair_SimpleParted.gltf'],['H_BUZZ',H+'Hair_Buzzed.gltf']]){const d=await io.read(f);d.getRoot().listScenes()[0].listChildren()[0].setName(n);mergeDocuments(doc,d)}
 const s0=r.listScenes()[0];for(const s of r.listScenes().slice(1)){for(const c of s.listChildren())s0.addChild(c);s.dispose()}
 for(const m of r.listMaterials())m.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setNormalTexture(null);
 for(const m of r.listMeshes())for(const p of m.listPrimitives())for(const s of p.listSemantics())if(!['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'].includes(s))p.setAttribute(s,null);
 for(const t of r.listTextures()){if(/Male_Dark/.test(t.getURI()+t.getName()))t.setImage(fs.readFileSync(A+'light_m.png'));if(/Female_Dark/.test(t.getURI()+t.getName()))t.setImage(fs.readFileSync(A+'light_f.png'))}
 await doc.transform(prune({keepAttributes:true}),dedup(),unpartition(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[768,768],quality:82}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.55,error:.002}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
 for(const t of r.listTextures())console.log(t.getName()||t.getURI(),t.getSize(),t.getImage().length);
 await io.write('out/chars.glb',doc);
}
async function anims(){
 const keep={1:['Death01','Hit_Chest','Hit_Head','Idle_Loop','Jog_Fwd_Loop','Roll','Sprint_Loop','Sword_Attack','Sword_Idle','Walk_Loop','Walk_Formal_Loop','Jump_Land','Sitting_Idle_Loop','Punch_Cross'],2:['Consume','Hit_Knockback','Idle_No_Loop','Idle_FoldArms_Loop','Idle_Shield_Break','LayToIdle','NinjaJump_Start','NinjaJump_Idle_Loop','NinjaJump_Land','OverhandThrow','Shield_Dash','Slide_Start','Slide_Loop','Slide_Exit','Sword_Block','Sword_Dash','Sword_Heavy_Combo','Sword_Regular_A','Sword_Regular_A_Rec','Sword_Regular_B','Sword_Regular_B_Rec','Sword_Regular_C','Sword_Regular_Combo','TreeChopping_Loop','Idle_Shield_Loop','Yes']};
 for(const i of [1,2]){const doc=await io.read(A+`agentic-animation-playground/assets/animations/ual${i}.glb`);
  for(const a of doc.getRoot().listAnimations()){if(!keep[i].includes(a.getName())){a.dispose();continue}for(const c of a.listChannels())if(c.getTargetPath()==='scale'||(c.getTargetPath()==='translation'&&!/pelvis|root/.test(c.getTargetNode().getName()))||/_leaf_/.test(c.getTargetNode().getName()))c.dispose()}
  await doc.transform(resample({tolerance:2e-4}),prune({keepLeaves:true}),unpartition(),meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(`out/ual${i}.glb`,doc)}
}
const w=process.argv[2];await {nature,chars,anims}[w]();
