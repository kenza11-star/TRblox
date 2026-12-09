import * as T from 'three';
import * as C from 'cannon-es';
import {loadAvatar,disposeAvatar} from './account.js';
const UP=new T.Vector3(0,1,0);
export function movement(x,z,yaw){const n=Math.max(1,Math.hypot(x,z));return [(x*Math.cos(yaw)+z*Math.sin(yaw))/n,(-x*Math.sin(yaw)+z*Math.cos(yaw))/n];}
export function grounded(contacts,body){return contacts.some(c=>c.enabled!==false&&((c.bi===body&&c.ni.y<-.55)||(c.bj===body&&c.ni.y>.55)));}
function guest(){
 const root=new T.Group(),limbs=[];const box=new T.BoxGeometry(1,1,1);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.8});
 const skin=mat(0xe5b583),shirt=mat(0x365e8c),pants=mat(0x303744);
 function mesh(parent,size,pos,m){const o=new T.Mesh(box,m);o.scale.set(...size);o.position.set(...pos);o.castShadow=true;parent.add(o);return o;}
 mesh(root,[1.25,1.25,1.12],[0,4.1,0],skin);mesh(root,[1.8,1.75,.9],[0,2.65,0],shirt);
 for(const sign of [-1,1]){const arm=new T.Group(),leg=new T.Group();arm.position.set(sign*1.23,3.45,0);leg.position.set(sign*.47,1.8,0);mesh(arm,[.65,1.65,.72],[0,-.75,0],skin);mesh(leg,[.8,1.8,.8],[0,-.9,0],pants);root.add(arm,leg);limbs.push({arm,leg,sign});}
 return {root,limbs};
}
export class Player{
 constructor(viewport,ui,profile,status){
 this.v=viewport;this.ui=ui;this.status=status;this.keys=new Set();this.joy=[0,0];this.yaw=0;this.pitch=.3;this.distance=12;this.first=false;this.phase=0;this.jump=false;this.live=true;this.abort=new AbortController();this.grounded=false;this.clock=0;
 this.oldCamera=viewport.camera.position.clone();this.oldTarget=viewport.orbit.target.clone();this.oldGrid=viewport.grid.visible;this.oldGuide=viewport.guide.visible;this.oldAxes=viewport.axes.visible;viewport.orbit.enabled=false;viewport.grid.visible=false;viewport.guide.visible=false;viewport.axes.visible=false;
 const bounds=new T.Box3(),spawns=[...viewport.meshes.entries()].filter(([id])=>viewport.nodes.get(id)?.className==='SpawnLocation');
 if(spawns.length){bounds.setFromObject(spawns[0][1]);const c=bounds.getCenter(new T.Vector3());this.spawn=new C.Vec3(c.x,bounds.max.y+2.55,c.z);}else{let y=0;for(const [id,m] of viewport.meshes){if(viewport.nodes.get(id)?.properties.CanCollide===false)continue;bounds.setFromObject(m);if(bounds.min.x<=0&&bounds.max.x>=0&&bounds.min.z<=0&&bounds.max.z>=0)y=Math.max(y,bounds.max.y);}this.spawn=new C.Vec3(0,y+2.55,0);}
 this.body=new C.Body({mass:4,position:this.spawn.clone(),fixedRotation:true,linearDamping:.05,angularDamping:1,allowSleep:false});
 // Three overlapping spheres approximate an upright capsule and avoid sharp wall corners.
 for(const y of [-1.65,0,1.65])this.body.addShape(new C.Sphere(.82),new C.Vec3(0,y,0));
 this.body.updateMassProperties();viewport.world.addBody(this.body);
 const g=guest();this.character=new T.Group();this.character.add(g.root);this.guest=g;viewport.scene.add(this.character);
 this.controls();this.status(profile?'Loading Roblox avatar…':'Guest avatar · local playtest');
 if(profile)void loadAvatar().then(model=>{if(!this.live){disposeAvatar(model);return;}this.model=model;g.root.visible=false;this.character.add(model);this.status('Roblox avatar · static mesh preview');}).catch(e=>{if(this.live)this.status('Guest fallback · '+e.message);});
 this.updateCamera(1);
 }
 on(el,event,fn,opts={}){el.addEventListener(event,fn,{...opts,signal:this.abort.signal});}
 controls(){
 const {stick,nub,jump,view,respawn,look}=this.ui;
 const keys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift'];
 this.on(window,'keydown',e=>{const k=e.key.toLowerCase();if(keys.includes(k)){e.preventDefault();this.keys.add(k);if(k===' '&&!e.repeat)this.jump=true;}if(k==='v'&&!e.repeat)this.toggleView();});
 this.on(window,'keyup',e=>this.keys.delete(e.key.toLowerCase()));
 this.on(window,'blur',()=>{this.keys.clear();this.joy=[0,0];nub.style.transform='';});
 let jp=null;const move=e=>{const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.34),dy=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.max(1,Math.hypot(dx,dy));this.joy=[dx/n,dy/n];nub.style.transform='translate('+this.joy[0]*r.width*.29+'px,'+this.joy[1]*r.height*.29+'px)';};
 this.on(stick,'pointerdown',e=>{if(jp!==null)return;e.preventDefault();jp=e.pointerId;stick.setPointerCapture(jp);move(e);});
 this.on(stick,'pointermove',e=>{if(e.pointerId===jp)move(e);});
 const end=e=>{if(e.pointerId!==jp)return;jp=null;this.joy=[0,0];nub.style.transform='';};for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.on(stick,ev,end);
 this.on(jump,'pointerdown',e=>{e.preventDefault();this.jump=true;});this.on(view,'click',()=>this.toggleView());this.on(respawn,'click',()=>this.reset());
 let lp=null,last=null;this.on(look,'pointerdown',e=>{if(lp!==null)return;lp=e.pointerId;last=[e.clientX,e.clientY];look.setPointerCapture(lp);});
 this.on(look,'pointermove',e=>{if(lp!==e.pointerId||!last)return;this.yaw-=(e.clientX-last[0])*.006;this.pitch=T.MathUtils.clamp(this.pitch+(e.clientY-last[1])*.005,-.45,1.1);last=[e.clientX,e.clientY];});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.on(look,ev,e=>{if(e.pointerId===lp){lp=null;last=null;}});
 this.on(look,'wheel',e=>{e.preventDefault();this.distance=T.MathUtils.clamp(this.distance+e.deltaY*.01,4,30);},{passive:false});
 }
 toggleView(){this.first=!this.first;this.character.visible=!this.first;this.ui.view.textContent=this.first?'3rd person':'1st person';}
 reset(){this.body.position.copy(this.spawn);this.body.previousPosition.copy(this.spawn);this.body.interpolatedPosition.copy(this.spawn);this.body.velocity.setZero();this.body.angularVelocity.setZero();this.body.aabbNeedsUpdate=true;this.body.wakeUp();this.grounded=false;}
 before(dt){
 const k=this.keys;let x=this.joy[0]+Number(k.has('d')||k.has('arrowright'))-Number(k.has('a')||k.has('arrowleft')),z=this.joy[1]+Number(k.has('s')||k.has('arrowdown'))-Number(k.has('w')||k.has('arrowup'));
 const [vx,vz]=movement(x,z,this.yaw),speed=k.has('shift')?23:16,alpha=1-Math.exp(-dt*18);
 this.body.velocity.x+=(vx*speed-this.body.velocity.x)*alpha;this.body.velocity.z+=(vz*speed-this.body.velocity.z)*alpha;
 if(this.jump&&this.grounded){this.body.velocity.y=Math.sqrt(2*Math.max(1,-this.v.world.gravity.y)*5);this.grounded=false;}this.jump=false;
 if(this.body.position.y<Math.min(-100,this.spawn.y-100))this.reset();
 }
 after(dt){
 this.grounded=grounded(this.v.world.contacts,this.body);
 const b=this.body,p=b.position;this.character.position.set(p.x,p.y-2.47,p.z);
 const speed=Math.hypot(b.velocity.x,b.velocity.z);
 if(speed>.5){const angle=Math.atan2(b.velocity.x,b.velocity.z);this.character.rotation.y+=Math.atan2(Math.sin(angle-this.character.rotation.y),Math.cos(angle-this.character.rotation.y))*(1-Math.exp(-dt*14));}
 this.phase+=dt*Math.min(11,speed*.7);const swing=this.grounded?Math.sin(this.phase)*Math.min(.8,speed/18):.28;
 for(const l of this.guest.limbs){l.arm.rotation.x=swing*l.sign;l.leg.rotation.x=-swing*l.sign;}
 if(this.model)this.model.position.y=this.grounded?Math.abs(Math.sin(this.phase))*Math.min(.09,speed*.006):0;
 this.updateCamera(dt);
 }
 updateCamera(dt){
 const p=this.body.position,target=new T.Vector3(p.x,p.y+1.25,p.z),direction=new T.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch));
 const cam=this.v.camera;
 if(this.first){cam.position.copy(target);cam.lookAt(target.clone().sub(direction));return;}
 let distance=this.distance;const ray=new T.Raycaster(target,direction,.15,distance);
 const hits=ray.intersectObjects([...this.v.meshes.values()].filter(m=>this.v.nodes.get(m.userData.id)?.properties.CanCollide!==false),false);if(hits.length)distance=Math.max(.5,hits[0].distance-.35);
 const desired=target.clone().addScaledVector(direction,distance);cam.position.lerp(desired,1-Math.exp(-dt*16));cam.lookAt(target);
 }
 dispose(){this.live=false;this.abort.abort();this.v.world?.removeBody(this.body);this.v.scene.remove(this.character);disposeAvatar(this.character);this.v.grid.visible=this.oldGrid;this.v.guide.visible=this.oldGuide;this.v.axes.visible=this.oldAxes;this.v.camera.position.copy(this.oldCamera);this.v.orbit.target.copy(this.oldTarget);this.v.orbit.enabled=true;this.v.orbit.update();}
}
