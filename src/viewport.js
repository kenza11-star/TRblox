import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import * as C from 'cannon-es';
import {isPart} from './model.js';
import {StudioVisuals} from './visuals.js';
import {TimelinePreview} from './timeline-preview.js';
import {AdvancedPreview} from './advanced-preview.js';
import {AssetScene} from './asset-library.js';
import {MeshOverlay} from './mesh-overlay.js';
import {terrainCollider} from './terrain-physics.js';
const rad=Math.PI/180,deg=180/Math.PI;
const rounded=x=>Math.round(x*10000)/10000;
export class Viewport{
 constructor(host,callbacks){
  this.host=host;this.cb=callbacks;this.meshes=new Map();this.nodes=new Map();this.mode='select';this.playing=false;this.dragging=false;this.snap=true;this.step=1;
  this.scene=new T.Scene();this.scene.background=new T.Color(0xc3cbd6);this.scene.fog=new T.FogExp2(0xc3cbd6,0);
  this.camera=new T.PerspectiveCamera(50,1,.1,5000);this.camera.position.set(26,15,30);
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
  host.appendChild(this.renderer.domElement);this.canvas=this.renderer.domElement;
  this.orbit=new OrbitControls(this.camera,this.canvas);this.orbit.target.set(0,2,0);this.orbit.enableDamping=true;this.orbit.dampingFactor=.12;this.orbit.maxDistance=1800;this.orbit.update();
  this.grid=new T.GridHelper(512,128,0x969ba3,0x969ba3);this.grid.position.y=-.025;this.scene.add(this.grid);
  const check=document.createElement('canvas');check.width=check.height=64;const ctx=check.getContext('2d');ctx.fillStyle='#9da2ab';ctx.fillRect(0,0,64,64);ctx.fillStyle='#aeb3bb';ctx.fillRect(0,0,32,32);ctx.fillRect(32,32,32,32);this.checker=new T.CanvasTexture(check);this.checker.colorSpace=T.SRGBColorSpace;this.checker.wrapS=this.checker.wrapT=T.RepeatWrapping;this.checker.repeat.set(128,128);this.checker.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());this.guide=new T.Mesh(new T.PlaneGeometry(1024,1024),new T.MeshBasicMaterial({map:this.checker}));this.guide.rotation.x=-Math.PI/2;this.guide.position.y=-.065;this.scene.add(this.guide);
  this.axes=new T.AxesHelper(3);this.axes.visible=false;this.scene.add(this.axes);
  this.hemi=new T.HemisphereLight(0xe7f2ff,0x888078,1.85);this.scene.add(this.hemi);const sun=this.sun=new T.DirectionalLight(0xfff4e6,2.0);sun.position.set(32,55,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;sun.shadow.camera.far=170;sun.shadow.camera.near=.5;sun.shadow.bias=-.0002;this.scene.add(sun);
  const spawn=document.createElement('canvas');spawn.width=spawn.height=128;const sc=spawn.getContext('2d');sc.strokeStyle='#30343b';sc.lineWidth=5;sc.beginPath();sc.arc(64,64,24,0,Math.PI*2);sc.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;sc.beginPath();sc.moveTo(64+Math.cos(a)*24,64+Math.sin(a)*24);sc.lineTo(64+Math.cos(a+.17)*49,64+Math.sin(a+.17)*49);sc.lineTo(64+Math.cos(a+.35)*25,64+Math.sin(a+.35)*25);sc.stroke();}this.spawnTexture=new T.CanvasTexture(spawn);this.spawnTexture.colorSpace=T.SRGBColorSpace;this.spawnGeometry=new T.PlaneGeometry(.8,.8);this.spawnMaterial=new T.MeshBasicMaterial({map:this.spawnTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  this.gizmo=new TransformControls(this.camera,this.canvas);this.gizmo.setSize(.78);this.scene.add(this.gizmo.getHelper());
  this.gizmo.addEventListener('dragging-changed',e=>{this.dragging=e.value;this.orbit.enabled=!e.value;this.cb.drag?.(e.value);});
  this.gizmo.addEventListener('mouseUp',()=>{const m=this.gizmo.object;if(!m||this.playing||this.timeline?.active)return;const n=this.nodes.get(m.userData.id);if(!n)return;const e=new T.Euler().setFromQuaternion(m.quaternion,'YXZ');const props={Position:m.position.toArray().map(rounded),Orientation:[e.x,e.y,e.z].map(x=>rounded(x*deg)),Size:m.scale.toArray().map(x=>rounded(Math.max(.05,Math.min(2048,x))))};this.cb.transform(n.id,props);});
  this.ray=new T.Raycaster();let start;
  this.canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId,blocked:this.dragging||!!this.gizmo.axis};});
  this.canvas.addEventListener('pointercancel',()=>{start=null;});
  this.canvas.addEventListener('pointerup',e=>{if(!start||start.id!==e.pointerId||start.blocked||this.dragging||this.gizmo.axis||Math.hypot(e.clientX-start.x,e.clientY-start.y)>7||this.playing||this.timeline.active)return;const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const hits=this.ray.intersectObjects([...this.meshes.values()],false);this.cb.select(hits[0]?.object.userData.id||null);});
  this.geometries={Block:new T.BoxGeometry(1,1,1),Ball:new T.SphereGeometry(.5,40,28),Cylinder:new T.CylinderGeometry(.5,.5,1,40).rotateZ(Math.PI/2),Wedge:this.wedge()};
  this.visuals=new StudioVisuals(this);this.timeline=new TimelinePreview(this);this.advanced=new AdvancedPreview(this);this.assets=new AssetScene(this);this.meshOverlay=new MeshOverlay(this);
  this.resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.visuals.resize(w,h);});this.resize.observe(host);
  this.last=performance.now();this.frames=0;this.fpsAt=this.last;this.renderer.setAnimationLoop(t=>this.frame(t));
  this.setSnap(true,1);
 }
 wedge(){const g=new T.BufferGeometry(),v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5]];g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.setIndex([0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,1,5,2,0,4,5,0,5,1]);const out=g.toNonIndexed();out.computeVertexNormals();const pos=out.getAttribute('position'),normal=out.getAttribute('normal'),uv=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));if(nx>=ny&&nx>=nz)uv.push(z+.5,y+.5);else if(ny>=nz)uv.push(x+.5,z+.5);else uv.push(x+.5,y+.5);}out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.dispose();return out;}
 sync(project){
  if(this.playing||this.dragging)return;
  const restore=this.currentProject===project||this.timeline.active;this.currentProject=project;this.nodes=new Map((project?.scene.instances||[]).map(n=>[n.id,n]));
  const visible=n=>{let cur=n;const seen=new Set();while(cur&&!seen.has(cur.id)){if(cur.service)return cur.className==='Workspace';seen.add(cur.id);cur=this.nodes.get(cur.parentId);}return false;};
  const nodes=[...this.nodes.values()].filter(n=>isPart(n)&&visible(n));const keep=new Set(nodes.map(n=>n.id));
  for(const [id,m] of this.meshes)if(!keep.has(id)){if(this.gizmo.object===m)this.gizmo.detach();this.scene.remove(m);m.userData.baseTexture?.dispose();this.visuals.pbr.release(m.material);m.material.dispose();this.meshes.delete(id);}
  for(const n of nodes){
   const p=n.properties,k=n.className==='WedgePart'?'Wedge':p.Shape||'Block';let m=this.meshes.get(n.id);
   if(!m){m=new T.Mesh(this.geometries[k]||this.geometries.Block,new T.MeshPhysicalMaterial());m.userData.id=n.id;this.meshes.set(n.id,m);this.scene.add(m);if(n.className==='SpawnLocation'){const mark=new T.Mesh(this.spawnGeometry,this.spawnMaterial);mark.rotation.x=-Math.PI/2;mark.position.y=.505;m.add(mark);}}
   m.geometry=this.geometries[k]||this.geometries.Block;m.position.fromArray(p.Position||[0,0,0]);m.rotation.set(...(p.Orientation||[0,0,0]).map(x=>x*rad),'YXZ');m.scale.fromArray(p.Size||[4,1,2]);
   const materialSignature=JSON.stringify([n.name==='Baseplate',n.className,p.Material,p.Color,p.Transparency,p.Reflectance,p.CastShadow,p.Size,...Object.keys(p).filter(k=>k.startsWith('PBR')).sort().map(k=>[k,p[k]])]);
   if(restore||m.userData.materialSignature!==materialSignature){m.userData.materialSignature=materialSignature;
   if(n.name==='Baseplate'&&n.className==='Part'&&p.PBREnabled!==true){if(!m.userData.baseTexture){m.userData.baseTexture=this.checker.clone();m.userData.baseTexture.needsUpdate=true;}m.userData.baseTexture.repeat.set(Math.max(1,m.scale.x/8),Math.max(1,m.scale.z/8));m.material.map=m.userData.baseTexture;m.material.color.set(0xffffff);}else{if(m.userData.baseTexture){m.userData.baseTexture.dispose();delete m.userData.baseTexture;}m.material.map=null;m.material.color.setRGB(...(p.Color||[.64,.64,.64]),T.SRGBColorSpace);}m.material.needsUpdate=true;m.material.opacity=1-(p.Transparency||0);m.material.transparent=m.material.opacity<1;m.material.depthWrite=!m.material.transparent;this.visuals.material(m.material,p);m.material.wireframe=this.wireframe||false;m.castShadow=p.CastShadow!==false;m.receiveShadow=true;}
  }
  this.guide.visible=this.grid.visible&&!nodes.some(n=>n.name==='Baseplate');this.visuals.syncScene(this.nodes);this.advanced.sync(this.nodes);this.assets.sync(this.nodes);this.timeline.sync(this.nodes);this.select(this.selected);
 }
 setGrid(on){this.grid.visible=on;this.guide.visible=on&&![...this.nodes.values()].some(n=>n.name==='Baseplate'&&isPart(n));}
 select(id){this.selected=id;this.gizmo.detach();if(this.outline){this.scene.remove(this.outline);this.outline.geometry.dispose();this.outline.material.dispose();this.outline=null;}const n=this.nodes.get(id);const m=this.meshes.get(['StudioGeometry','StudioAsset'].includes(n?.className)?n.parentId:id);if(!m||this.playing||this.timeline.active)return;this.outline=new T.BoxHelper(m,0x67b5ff);this.scene.add(this.outline);if(this.mode!=='select')this.gizmo.attach(m);}
 setMode(m){this.mode=m;if(m!=='select')this.gizmo.setMode(m);this.select(this.selected);}
 setSnap(on,step=1){this.snap=on;this.step=step;this.gizmo.setTranslationSnap(on?step:null);this.gizmo.setRotationSnap(on?15*rad:null);this.gizmo.setScaleSnap(on?.25:null);}
 setView(view){const p=this.orbit.target.clone(),d=Math.max(15,this.camera.position.distanceTo(p));const vec={top:[0,1,.0001],front:[0,0,1],right:[1,0,0],perspective:[.7,.55,.7]}[view]||[.7,.55,.7];this.camera.position.copy(p).add(new T.Vector3(...vec).normalize().multiplyScalar(d));this.orbit.update();}
 selectedMeshes(id=this.selected){const node=this.nodes.get(id),target=['StudioGeometry','StudioAsset'].includes(node?.className)?node.parentId:id;if(this.meshes.has(target))return [this.meshes.get(target)];if(!target)return [];const found=[];for(const [key,mesh] of this.meshes){let n=this.nodes.get(key);const seen=new Set();while(n&&!seen.has(n.id)){if(n.id===target){found.push(mesh);break;}seen.add(n.id);n=this.nodes.get(n.parentId);}}return found;}
 placementOrigin(){const t=this.orbit.target,ray=new T.Raycaster(new T.Vector3(t.x,t.y+.08,t.z),new T.Vector3(0,-1,0),0,10000),hits=ray.intersectObjects([...this.meshes.values()].filter(m=>m.visible&&m.material.visible&&this.nodes.get(m.userData.id)?.properties.CanCollide!==false),false);return [t.x,hits[0]?.point.y??0,t.z];}
 focus(){const selected=this.selectedMeshes(),b=new T.Box3();for(const v of selected.length?selected:this.meshes.values())b.expandByObject(v);if(b.isEmpty())return;const c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()).length();this.orbit.target.copy(c);this.camera.position.copy(c).add(new T.Vector3(1,.8,1).normalize().multiplyScalar(Math.max(5,s*1.3)));this.orbit.update();}
 setWire(v){this.wireframe=v;for(const m of this.meshes.values())m.material.wireframe=v;}
 restoreTimelineScene(){if(this.currentProject&&!this.playing)this.sync(this.currentProject);}
 startPhysics(gravity=196.2){
  this.timeline.stop();
  if(this.playing)return;
  this.world=new C.World({gravity:new C.Vec3(0,-gravity,0)});this.world.broadphase=new C.SAPBroadphase(this.world);this.world.allowSleep=true;this.world.defaultContactMaterial.friction=.5;this.world.defaultContactMaterial.restitution=.12;this.world.solver.iterations=10;
  const terrainByPart=new Map([...this.nodes.values()].filter(n=>n.className==='StudioGeometry'&&n.properties.SourceFormat==='terrain-grid').map(n=>[n.parentId,n.properties]));
  this.bodies=[];for(const [id,m] of this.meshes){const n=this.nodes.get(id),p=n.properties;if(p.CanCollide===false&&p.Anchored!==false)continue;const [x,y,z]=m.scale.toArray();let shape=new C.Box(new C.Vec3(x/2,y/2,z/2));if(p.Shape==='Ball'&&Math.abs(x-y)<.001&&Math.abs(x-z)<.001)shape=new C.Sphere(x/2);const terrain=terrainByPart.get(id);if(terrain&&p.Anchored!==false)shape=terrainCollider(terrain,[x,y,z]);
   const body=new C.Body({mass:p.Anchored===false?Math.max(.01,x*y*z):0,shape,position:new C.Vec3(...m.position.toArray()),quaternion:new C.Quaternion(...m.quaternion.toArray()),collisionResponse:p.CanCollide!==false,linearDamping:.02,angularDamping:.06});this.world.addBody(body);this.bodies.push({body,m});}
  this.physicsAccumulator=0;this.playing=true;this.gizmo.detach();if(this.outline)this.outline.visible=false;
 }
 stopPhysics(project){this.playing=false;this.bodies=[];this.world=null;this.sync(project);}
 frame(t){if(this.suspended||document.hidden){this.last=t;this.fpsAt=t;this.frames=0;this.visuals.resolution.resetSamples();return;}const dt=Math.min(.05,Math.max(0,(t-this.last)/1000));this.last=t;
  if(this.playing&&this.world){this.physicsAccumulator=Math.min(5/60,(this.physicsAccumulator||0)+dt);while(this.physicsAccumulator>=1/60-1e-9){this.player?.before(1/60);this.world.step(1/60);this.player?.updateGrounded();this.physicsAccumulator=Math.max(0,this.physicsAccumulator-1/60);}for(const {body,m} of this.bodies){m.position.set(body.position.x,body.position.y,body.position.z);m.quaternion.set(body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w);}}
  if(this.player)this.player.after(dt);else if(!this.timeline.active)this.orbit.update();this.timeline.frame(dt);this.advanced.frame(dt);this.assets.frame(dt);this.meshOverlay.frame(t);if(this.outline?.visible)this.outline.update();this.visuals.render(dt);this.frames++;if(t-this.fpsAt>1000){const fps=Math.round(this.frames*1000/(t-this.fpsAt));this.visuals.sampleFrameRate(fps);this.cb.stats?.(fps,this.meshes.size);this.frames=0;this.fpsAt=t;}
 }
}
