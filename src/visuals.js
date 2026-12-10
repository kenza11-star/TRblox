import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {HDRILibrary} from './hdri-library.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {visualSettings,materialValues} from './visual-settings.js';
import {ENV_EXT,extDefaults} from './visual-contract.js';
import {PBRLibrary} from './pbr.js';
import {AdaptiveResolution} from './adaptive-resolution.js';
import {SceneEmitters} from './scene-emitters.js';
const LIGHTS=new Set(['PointLight','SpotLight','SurfaceLight']);
export class StudioVisuals{
 constructor(v){this.v=v;this.lights=new Map();this.settings=visualSettings();this.size=new T.Vector2();this.clock=0;this.particles=null;this.resolution=new AdaptiveResolution();this.pbr=new PBRLibrary();this.hdri=new HDRILibrary(v.renderer,v.scene);this.emitters=new SceneEmitters(v);this.apply(this.settings);}
 material(m,p){const val=materialValues(p);m.metalness=val.metalness;m.roughness=val.roughness;m.emissive.copy(m.color);m.emissiveIntensity=val.emissiveIntensity;this.pbr.apply(m,p,m.map);}
 apply(input){
 this.localSettings=visualSettings(input);const env=this.sceneEnv;const hex=c=>'#'+c.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');const s=this.settings=visualSettings(env?{...this.localSettings,sky:hex(env.SkyColor),sun:env.SunIntensity,ambient:env.AmbientIntensity,exposure:env.Exposure,fog:env.FogDensity,shadows:env.Shadows,bloom:env.Bloom}:this.localSettings),v=this.v,r=v.renderer;
 if(!v.scene.background?.isColor)v.scene.background=new T.Color();v.scene.background.set(s.sky);v.scene.fog.color.set(s.sky);v.scene.fog.density=s.fog;
 v.sun.intensity=s.sun;v.hemi.intensity=s.ambient;v.sun.color.set(s.preset==='Sunset'?0xffbb83:s.preset==='Night'?0x98b8ff:0xfff4e6);
 if(env){v.sun.color.setRGB(...env.SunColor,T.SRGBColorSpace);const az=T.MathUtils.degToRad(env.SunAzimuth),el=T.MathUtils.degToRad(env.SunElevation);v.sun.position.set(Math.cos(el)*Math.sin(az)*65,Math.sin(el)*65,Math.cos(el)*Math.cos(az)*65);}else v.sun.position.set(32,55,24);v.sun.userData.directionOffset=v.sun.position.clone();v.scene.add(v.sun.target);
 r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=s.exposure;
 r.shadowMap.enabled=s.shadows&&s.quality!=='Low';v.sun.castShadow=r.shadowMap.enabled;v.sun.shadow.normalBias=.035;const shadowSize=s.quality==='High'?2048:1024;if(v.sun.shadow.mapSize.x!==shadowSize){v.sun.shadow.mapSize.set(shadowSize,shadowSize);v.sun.shadow.map?.dispose();v.sun.shadow.map=null;}
 const ratio=this.resolution.configure(s.quality,globalThis.devicePixelRatio||1);
 if(r.getPixelRatio()!==ratio){r.setPixelRatio(ratio);r.setSize(Math.max(1,v.host.clientWidth),Math.max(1,v.host.clientHeight),false);}
 // Optional environment reflections for materials. Generate once, not per frame.
 if((env?.Reflections!==false&&(this.hasPBR||env?.Reflections))||s.quality==='High'||s.preset==='Material preview'){
  if(!this.env){const pm=new T.PMREMGenerator(r),room=new RoomEnvironment();this.env=pm.fromScene(room,.04);room.dispose();pm.dispose();}
  v.scene.environment=this.env.texture;
 }else v.scene.environment=null;
 this.hdri.apply(env,v.scene.environment,s.sky);
 const useAO=env?.AmbientOcclusion===true&&s.quality!=='Low',useBloom=s.bloom&&s.quality!=='Low';this.postActive=useAO||useBloom;
 if(this.postActive){
  if(!this.composer){this.composer=new EffectComposer(r);this.composer.addPass(new RenderPass(v.scene,v.camera));this.bloom=new UnrealBloomPass(new T.Vector2(1,1),.65,.35,1);this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());}
  if(useAO&&!this.ssao){this.ssao=new SSAOPass(v.scene,v.camera,1,1,16);this.ssao.minDistance=.002;this.ssao.maxDistance=.12;this.composer.insertPass(this.ssao,1);}
  if(this.ssao){this.ssao.enabled=useAO;this.ssao.kernelRadius=env?.AORadius??6;}
  this.bloom.enabled=useBloom;this.bloom.strength=env?.BloomStrength??.65;this.bloom.threshold=env?.BloomThreshold??1;this.composer.setPixelRatio(Math.min(1,ratio));this.resize(Math.max(1,v.host.clientWidth),Math.max(1,v.host.clientHeight));
 }else if(this.composer){for(const pass of this.composer.passes)pass.dispose?.();this.composer.dispose();this.composer=this.bloom=this.ssao=null;}
 this.syncParticles();this.syncLights(v.nodes);this.emitters.sync(v.nodes,s.quality);
 }
 syncScene(nodes){const env=[...nodes.values()].find(n=>n.className==='StudioEnvironment');const next=env?{...extDefaults(ENV_EXT),...env.properties}:null;const has=[...nodes.values()].some(n=>n.properties?.PBREnabled===true);const signature=JSON.stringify([next,has]);if(signature!==this.sceneSignature){this.sceneSignature=signature;this.sceneEnv=next;this.hasPBR=has;this.apply(this.localSettings);}else{this.syncLights(nodes);this.emitters.sync(nodes,this.settings.quality);}}
 resize(w,h){if(this.composer)this.composer.setSize(w,h);}
 sampleFrameRate(fps){const ratio=this.resolution.sample(fps),r=this.v.renderer;if(Math.abs(r.getPixelRatio()-ratio)<.005)return;const w=Math.max(1,this.v.host.clientWidth),h=Math.max(1,this.v.host.clientHeight);r.setPixelRatio(ratio);r.setSize(w,h,false);if(this.composer){this.composer.setPixelRatio(Math.min(1,ratio));this.resize(w,h);}}
 lightParent(n,nodes){const parent=nodes.get(n.parentId);if(!parent)return null;if(parent.className==='Attachment'){const mesh=this.v.meshes.get(parent.parentId);return mesh?{mesh,attachment:parent}:null;}const mesh=this.v.meshes.get(parent.id);return mesh?{mesh}:null;}
 syncLights(nodes){
 const available=[...nodes.values()].filter(n=>LIGHTS.has(n.className)&&this.lightParent(n,nodes)).slice(0,12),keep=new Set(available.map(n=>n.id));
 for(const [id,item] of this.lights)if(!keep.has(id)){this.v.scene.remove(item.light);if(item.light.target)this.v.scene.remove(item.light.target);item.light.dispose();this.lights.delete(id);}
 let shadows=0;
 for(const n of available){
  const p=n.properties||{},parent=this.lightParent(n,nodes);let item=this.lights.get(n.id);
  if(!item){const light=n.className==='PointLight'?new T.PointLight():new T.SpotLight();this.v.scene.add(light);if(light.target)this.v.scene.add(light.target);item={light,parent};this.lights.set(n.id,item);}
  item.parent=parent;const l=item.light;l.color.setRGB(...(p.Color||[1,1,1]),T.SRGBColorSpace);l.intensity=Math.max(0,p.Brightness??1)*15;l.distance=p.Range??12;l.decay=2;l.visible=p.Enabled!==false;
  l.castShadow=!!(this.settings.shadows&&this.settings.quality==='High'&&p.Shadows&&l.isSpotLight&&shadows++<1);
  if(l.isSpotLight){l.angle=T.MathUtils.degToRad(Math.max(1,Math.min(179,p.Angle??45)))/2;l.penumbra=n.className==='SurfaceLight'?.8:.35;l.shadow.mapSize.set(512,512);}
 }
 this.updateLights();
 }
 updateLights(){for(const {light,parent} of this.lights.values()){
 const {mesh,attachment}=parent;mesh.updateMatrixWorld(true);light.position.copy(mesh.position);
 const q=mesh.quaternion.clone();if(attachment){const p=attachment.properties||{};light.position.add(new T.Vector3(...(p.Position||[0,0,0])).applyQuaternion(q));q.multiply(new T.Quaternion().setFromEuler(new T.Euler(...(p.Orientation||[0,0,0]).map(T.MathUtils.degToRad),'YXZ')));}
 if(light.target){light.target.position.copy(light.position).add(new T.Vector3(0,0,-1).applyQuaternion(q));light.target.updateMatrixWorld();}
 }}
 clearParticles(){if(!this.particles)return;this.v.scene.remove(this.particles.points);this.particles.points.geometry.dispose();this.particles.points.material.map?.dispose();this.particles.points.material.dispose();this.particles=null;}
 syncParticles(){
 const s=this.settings;if(s.particle==='None'||!s.particleTarget){this.clearParticles();return;}
 if(this.particles?.kind===s.particle&&this.particles?.target===s.particleTarget)return;
 this.clearParticles();const n=s.particle==='Mist'?100:120,positions=new Float32Array(n*3),seed=Array.from({length:n},(_,i)=>({a:i*2.39996323,r:((i*73)%127)/127,t:((i*47)%131)/131}));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
 const texture=new T.CanvasTexture(canvas),geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));const mist=s.particle==='Mist';
 const material=new T.PointsMaterial({map:texture,color:mist?0xcddbe3:s.particle==='Sparks'?0xffb34b:0xd5f992,size:mist?2.2:.28,transparent:true,opacity:mist?.20:.9,depthWrite:false,blending:mist?T.NormalBlending:T.AdditiveBlending});
 const points=new T.Points(geometry,material);points.frustumCulled=false;this.v.scene.add(points);this.particles={kind:s.particle,target:s.particleTarget,points,seed};
 }
 updateParticles(dt){const p=this.particles;if(!p)return;const mesh=this.v.meshes.get(p.target);p.points.visible=!!mesh;if(!mesh)return;this.clock+=dt;p.points.position.copy(mesh.position);
 const arr=p.points.geometry.attributes.position.array;
 for(let i=0;i<p.seed.length;i++){const {a,r,t}=p.seed[i],age=(t+this.clock*(p.kind==='Sparks'?.8:p.kind==='Mist'?.13:.22))%1,angle=a+this.clock*.35,spread=p.kind==='Mist'?4:2;const radius=spread*r*(.5+age);arr[i*3]=Math.cos(angle)*radius;arr[i*3+1]=mesh.scale.y*.5+(p.kind==='Sparks'?7*age*(1-age):p.kind==='Mist'?age*3:1+Math.sin(angle+t)*1.5);arr[i*3+2]=Math.sin(angle)*radius;}p.points.geometry.attributes.position.needsUpdate=true;
 }
 render(dt){const v=this.v,focus=v.player?.character?.position??v.orbit.target;if(v.sun.castShadow){const offset=v.sun.userData.directionOffset??=v.sun.position.clone();const x=Math.round(focus.x/4)*4,z=Math.round(focus.z/4)*4,y=Math.round(focus.y/4)*4;v.sun.target.position.set(x,y,z);v.sun.position.copy(v.sun.target.position).add(offset);v.sun.target.updateMatrixWorld();}this.updateLights();this.updateParticles(dt);this.emitters.frame(dt);if(this.postActive&&this.composer)this.composer.render(dt);else this.v.renderer.render(this.v.scene,this.v.camera);}
}
