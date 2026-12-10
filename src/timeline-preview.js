import * as T from 'three';
import {sampleTrack,targetAllowed} from './timeline.js';
import {actorSignature,createActorPreview,resetActorPreview,disposeActorPreview} from './actor-preview.js';
const rad=Math.PI/180;
export class TimelinePreview{
 constructor(v){this.v=v;this.actors=new Map();this.seq=null;this.time=0;this.running=false;this.active=false;this.cameraBackup=null;this.onTime=null;}
 sync(nodes){const ids=new Set([...nodes.values()].filter(n=>n.className==='StudioActor').map(n=>n.id));for(const [id,a] of this.actors)if(!ids.has(id)){this.v.scene.remove(a.root);disposeActorPreview(a);this.actors.delete(id);}for(const id of ids){const n=nodes.get(id);let a=this.actors.get(id);if(a&&a.signature!==actorSignature(n)){this.v.scene.remove(a.root);disposeActorPreview(a);this.actors.delete(id);a=null;}if(!a){a=createActorPreview(n);this.actors.set(id,a);this.v.scene.add(a.root);}a.root.position.fromArray(n.properties.Position||[0,0,0]);a.root.rotation.set(...(n.properties.Orientation||[0,0,0]).map(x=>x*rad),'YXZ');resetActorPreview(a);}
 if(this.seq){const next=nodes.get(this.seq.id);if(!next){this.seq=null;this.stop();}else{this.seq=next;this.time=Math.min(this.time,next.properties.Duration);if(this.active)this.apply();}}}
 select(n){if(this.seq?.id===n?.id)return;this.seq=null;this.stop();this.seq=n||null;this.time=0;this.onTime?.(0,false);}
 start(){if(!this.seq||this.v.playing||this.v.dragging)return;if(!this.active)this.begin();if(this.time>=this.seq.properties.Duration)this.time=0;this.running=true;this.apply();}
 begin(){const v=this.v;this.active=true;this.cameraBackup={position:v.camera.position.clone(),target:v.orbit.target.clone(),fov:v.camera.fov};v.gizmo.detach();v.orbit.enabled=false;if(v.outline)v.outline.visible=false;}
 seek(t){if(!this.seq||this.v.playing||this.v.dragging)return;if(!this.active)this.begin();this.time=Math.max(0,Math.min(t,this.seq.properties.Duration));this.apply();this.onTime?.(this.time,this.running);}
 pause(){this.running=false;this.onTime?.(this.time,false);}
 stop(){this.running=false;this.time=0;if(this.active){this.active=false;const v=this.v,b=this.cameraBackup;if(b){v.camera.position.copy(b.position);v.orbit.target.copy(b.target);v.camera.fov=b.fov;v.camera.updateProjectionMatrix();v.camera.lookAt(b.target);}v.orbit.enabled=true;this.cameraBackup=null;v.restoreTimelineScene?.();}this.onTime?.(0,false);}
 frame(dt){if(!this.active||!this.seq||this.v.playing)return;if(this.running){const duration=this.seq.properties.Duration;this.time+=dt;if(this.time>=duration){if(this.seq.properties.Loop)this.time%=duration;else{this.time=duration;this.running=false;}}this.onTime?.(this.time,this.running);}this.apply();}
 apply(){const v=this.v;let camChanged=false;for(const t of this.seq?.properties.Tracks||[]){const n=v.nodes.get(t.target);if(!targetAllowed(t,n))continue;const x=sampleTrack(t,this.time),c=t.channel;
 if(t.target==='camera'){if(c==='CameraPosition')v.camera.position.fromArray(x);if(c==='CameraTarget')v.orbit.target.fromArray(x);if(c==='CameraFOV'){v.camera.fov=x;v.camera.updateProjectionMatrix();}camChanged=true;continue;}
 const actor=this.actors.get(t.target);if(actor){const joints={Head:actor.head,Torso:actor.torso,LeftArm:actor.limbs[0].arm,RightArm:actor.limbs[1].arm,LeftLeg:actor.limbs[0].leg,RightLeg:actor.limbs[1].leg};if(c==='Position')actor.root.position.fromArray(x);else if(c==='Orientation')actor.root.rotation.set(...x.map(y=>y*rad),'YXZ');else if(joints[c])joints[c].rotation.set(...x.map(y=>y*rad),'XYZ');continue;}
 const m=v.meshes.get(t.target);if(m){if(c==='Position')m.position.fromArray(x);else if(c==='Orientation')m.rotation.set(...x.map(y=>y*rad),'YXZ');else if(c==='Size')m.scale.fromArray(x);else if(c==='Color')m.material.color.setRGB(...x,T.SRGBColorSpace);else if(c==='Transparency'){const tr=x>0;if(m.material.transparent!==tr)m.material.needsUpdate=true;m.material.opacity=1-x;m.material.transparent=tr;m.material.depthWrite=!tr;}continue;}
 const light=v.visuals.lights.get(t.target)?.light;if(light){if(c==='Brightness')light.intensity=x*15;else if(c==='Color')light.color.setRGB(...x,T.SRGBColorSpace);continue;}
 const emitter=v.visuals.emitters.items.get(t.target);if(emitter){if(c==='ParticleOpacity')emitter.points.material.opacity=x;else if(c==='ParticleSize')emitter.points.material.size=x;else if(c==='ParticleSpeed')emitter.p.Speed=x;}
 }if(camChanged)v.camera.lookAt(v.orbit.target);}
}
