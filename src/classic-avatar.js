import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CLASSIC_HEIGHT=4.94;
export const CLASSIC_COLORS=Object.freeze({yellow:0xf5cd30,blue:0x0d69ac,green:0xa4bd47});
export function createClassicAvatar(){
 const root=new T.Group();root.name='Classic R6-style';
 const rig=new T.Group();root.add(rig);
 const material=color=>new T.MeshStandardMaterial({color,roughness:.68,metalness:0});
 const yellow=material(CLASSIC_COLORS.yellow),blue=material(CLASSIC_COLORS.blue),green=material(CLASSIC_COLORS.green),ink=new T.MeshBasicMaterial({color:0x151515});
 const make=(name,parent,dimensions,position,mat,radius=.045)=>{
  const mesh=new T.Mesh(new RoundedBoxGeometry(...dimensions,3,radius),mat);
  mesh.name=name;mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const torso=new T.Group();torso.position.y=2;rig.add(torso);
 make('Torso',torso,[1.99,1.99,1],[0,1,0],blue,.045);
 const head=new T.Group();head.position.set(0,2,0);torso.add(head);
 make('Head',head,[1.16,1.04,1.04],[0,.52,0],yellow,.26);
 // Original procedural classic smile; face follows the head in every view.
 for(const x of [-.17,.17]){
  const eye=new T.Mesh(new T.SphereGeometry(1,16,12),ink);eye.scale.set(.045,.089,.012);eye.position.set(x,.65,.517);head.add(eye);
 }
 const smile=new T.CatmullRomCurve3([new T.Vector3(-.225,.39,.518),new T.Vector3(-.12,.27,.521),new T.Vector3(0,.225,.521),new T.Vector3(.12,.27,.521),new T.Vector3(.225,.39,.518)]);
 const mouth=new T.Mesh(new T.TubeGeometry(smile,24,.026,8,false),ink);head.add(mouth);
 const limbs=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.name=side<0?'Left shoulder':'Right shoulder';arm.position.set(side*1.5,1.9,0);torso.add(arm);
  make(side<0?'Left Arm':'Right Arm',arm,[.98,1.99,.98],[0,-.9,0],yellow,.048);
  const leg=new T.Group();leg.name=side<0?'Left hip':'Right hip';leg.position.set(side*.5,2,0);rig.add(leg);
  make(side<0?'Left Leg':'Right Leg',leg,[.98,1.99,.98],[0,-1,0],green,.036);
  limbs.push({side,arm,leg});
 }
 root.scale.setScalar(CLASSIC_HEIGHT/5.04);
 return {root,rig,torso,head,limbs};
}

// Pose angles are radians. Movement phase is driven by speed rather than frame count.
export function classicPose({speed=0,vertical=0,grounded=true,phase=0,time=0}={}){
 const v=Math.max(0,speed),moving=v>.35;
 let state='Idle',arm=0,leg=0,armSpread=.035,lean=0,headTilt=0,bob=0;
 if(!grounded){state=vertical>1?'Jump':'Fall';arm=state==='Jump'?-1.25:-.62;leg=state==='Jump'?.24:.06;armSpread=state==='Jump'?.14:.30;lean=state==='Jump'?-.055:.09;headTilt=-lean*.65;}
 else if(moving){
  const run=v>=11,amount=Math.min(1,v/(run?16:8));state=run?'Run':'Walk';
  arm=Math.sin(phase)*(run?1.02:.65)*amount;leg=-Math.sin(phase)*(run?1.10:.76)*amount;
  lean=(run?.13:.045)*amount;headTilt=-lean*.6;bob=Math.abs(Math.sin(phase))*(run?.055:.025)*amount;
 }else{arm=Math.sin(time*1.65)*.035;armSpread=.045+Math.sin(time*1.3)*.012;headTilt=Math.sin(time*.9)*.018;bob=Math.sin(time*1.65)*.012;}
 return {state,arm,leg,armSpread,lean,headTilt,bob,air:!grounded};
}
export function animateClassic(avatar,pose,dt,snap=false){
 const a=snap?1:1-Math.exp(-Math.max(0,dt)*19),mix=(x,y)=>T.MathUtils.lerp(x,y,a);
 avatar.rig.position.y=mix(avatar.rig.position.y,pose.bob);
 avatar.torso.rotation.x=mix(avatar.torso.rotation.x,pose.lean);
 avatar.head.rotation.x=mix(avatar.head.rotation.x,pose.headTilt);
 for(const l of avatar.limbs){
  l.arm.rotation.x=mix(l.arm.rotation.x,pose.air?pose.arm:pose.arm*l.side);
  l.arm.rotation.z=mix(l.arm.rotation.z,l.side*pose.armSpread);
  l.leg.rotation.x=mix(l.leg.rotation.x,pose.air?pose.leg*l.side:pose.leg*l.side);
 }
}
export function disposeClassic(avatar){
 const geometries=new Set(),materials=new Set();
 avatar.root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);}});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
}
