import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {characterRecipe} from './character-recipe.js';
export function buildCharacter(raw){
 const r=characterRecipe(raw),root=new T.Group();root.name='CharacterRoot';
 const body=new T.Group();body.name='BodyMotion';root.add(body);
 const block=r.style==='block',robot=r.style==='robot',mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,roughness:robot?.4:.76,metalness});
 const skin=mat(r.skin,robot?.6:0),hair=mat(r.hair),shirt=mat(r.shirt,robot?.5:0),pants=mat(r.pants,robot?.5:0),boots=mat(r.boots,robot?.5:0),accent=mat(r.accent,robot?.5:0),eye=mat('#22252a'),white=mat('#f6f3ee');
 function group(parent,name,x,y,z=0){const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;}
 function piece(parent,name,x,y,z,w,h,d,m,shape='round'){
  let g;if(block||shape==='box')g=new T.BoxGeometry(w,h,d);else if(shape==='limb'){const radius=Math.min(w,d)/2;g=new T.CapsuleGeometry(radius,Math.max(.001,h-2*radius),5,12);g.scale(w/(2*radius),1,d/(2*radius));}else{g=new T.SphereGeometry(.5,20,12);g.scale(w,h,d);}
  const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;
 }
 const hips=group(body,'Hips',0,1.02);
 piece(hips,'Pelvis',0,.05,0,.52,.28,.3,pants);
 const torso=group(hips,'Torso',0,.14);piece(torso,'ClothedTorso',0,.31,0,.66,.67,.36,shirt);
 piece(torso,'Belt',0,.015,0,.51,.11,.32,accent,'box');
 const head=group(torso,'Head',0,.68);
 piece(head,'Neck',0,.025,0,.18,.17,.16,skin,'limb');
 piece(head,'Face',0,.3,0,.43,.51,.39,skin);
 if(r.helmet){piece(head,'Helmet',0,.35,0,.47,.5,.44,shirt);piece(head,'Visor',0,.31,.2,.36,.12,.06,accent);}
 else{
  for(const side of [-1,1]){piece(head,'EyeWhite'+side,side*.085,.32,.173,.073,.043,.028,white);piece(head,'Eye'+side,side*.085,.32,.188,.034,.034,.017,eye);piece(head,'Ear'+side,side*.21,.29,0,.08,.12,.08,skin);}
  piece(head,'Nose',0,.255,.19,.062,.09,.075,skin);piece(head,'Mouth',0,.18,.169,.105,.02,.024,eye);
  if(r.hairStyle!=='none'){piece(head,'Hair',0,.445,-.015,.45,.27,.42,hair);piece(head,'Fringe',-.095,.39,.156,.235,.12,.12,hair);if(r.hairStyle==='long')piece(head,'BackHair',0,.13,-.15,.43,.58,.16,hair);}
 }
 const limbs={};
 for(const [side,suffix] of [[-1,'L'],[1,'R']]){
  const arm=group(torso,'Shoulder'+suffix,side*.34,.54);arm.rotation.z=side*.16;
  piece(arm,'UpperSleeve'+suffix,0,-.135,0,.21,.36,.22,shirt,'limb');
  const elbow=group(arm,'Elbow'+suffix,0,-.31);piece(elbow,'Forearm'+suffix,0,-.145,0,.16,.32,.18,robot?shirt:skin,'limb');piece(elbow,'Hand'+suffix,0,-.33,0,.17,.17,.13,robot?accent:skin);
  const leg=group(hips,'Hip'+suffix,side*.145,0);piece(leg,'Thigh'+suffix,0,-.24,0,.255,.53,.27,pants,'limb');const knee=group(leg,'Knee'+suffix,0,-.46);piece(knee,'Shin'+suffix,0,-.19,0,.2,.44,.23,pants,'limb');piece(knee,'Boot'+suffix,0,-.45,.065,.23,.2,.35,boots,'box');
  limbs[suffix]={arm,elbow,leg,knee};
 }
 if(r.cape){const cape=group(torso,'Cape',0,.57,-.17);cape.rotation.x=.1;const geo=new T.PlaneGeometry(.72,.86,10,12);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1.1-y*.35),y-.43,Math.cos(x*21)*.024-.06*(.43-y));}geo.computeVertexNormals();const cloth=accent.clone();cloth.side=T.DoubleSide;const mesh=new T.Mesh(geo,cloth);mesh.name='CapeCloth';cape.add(mesh);}
 const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray();
 function track(node,times,angles,axis='x'){return new T.QuaternionKeyframeTrack(node.name+'.quaternion',times,angles.flatMap(v=>axis==='z'?q(0,0,v):q(v,0,node.name.startsWith('Shoulder')?node.rotation.z:0)));}
 function cycle(name,duration,stride){const times=[0,duration/4,duration/2,duration*3/4,duration],tracks=[];for(const [s,sign] of [['L',1],['R',-1]]){const l=limbs[s];tracks.push(track(l.leg,times,[0,stride*sign,0,-stride*sign,0]),track(l.arm,times,[0,-stride*sign*.75,0,stride*sign*.75,0]),track(l.knee,times,[0,Math.max(0,-sign)*.65,0,Math.max(0,sign)*.65,0]));}return new T.AnimationClip(name,duration,tracks);}
 const idle=new T.AnimationClip('Idle',2,[track(head,[0,1,2],[0,.045,0]),track(torso,[0,1,2],[0,.025,0])]);
 const jump=new T.AnimationClip('Jump',1.15,[new T.VectorKeyframeTrack('BodyMotion.position',[0,.25,.58,.95,1.15],[0,0,0,0,.06,0,0,.55,0,0,.04,0,0,0,0]),...Object.values(limbs).flatMap(l=>[track(l.knee,[0,.25,.58,.95,1.15],[0,.5,.15,.5,0]),track(l.arm,[0,.25,.58,.95,1.15],[0,.28,-.55,.18,0])])]);
 return {root,clips:[idle,cycle('Walk',1.15,.42),cycle('Run',.65,.77),jump],recipe:r};
}
export function disposeCharacter(root){const materials=new Set(),geometries=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
export async function exportCharacter(recipe){const {root,clips}=buildCharacter(recipe);try{const bytes=await new GLTFExporter().parseAsync(root,{binary:true,animations:clips,onlyVisible:true});if(!(bytes instanceof ArrayBuffer))throw Error('GLB export failed');return bytes;}finally{disposeCharacter(root);}}
