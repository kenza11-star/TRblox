import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import * as C from 'cannon-es';
import {isPart} from './model.js';
const rad=Math.PI/180,deg=180/Math.PI;
const rounded=x=>Math.round(x*10000)/10000;
export class Viewport{
 constructor(host,callbacks){
  this.host=host;this.cb=callbacks;this.meshes=new Map();this.nodes=new Map();this.mode='select';this.playing=false;this.dragging=false;this.snap=true;this.step=1;
  this.scene=new T.Scene();this.scene.background=new T.Color(0x282e37);
  this.camera=new T.PerspectiveCamera(50,1,.1,5000);this.camera.position.set(22,19,24);
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.outputColorSpace=T.SRGBColorSpace;
  host.appendChild(this.renderer.domElement);this.canvas=this.renderer.domElement;
  this.orbit=new OrbitControls(this.camera,this.canvas);this.orbit.target.set(0,2,0);this.orbit.enableDamping=true;this.orbit.dampingFactor=.12;this.orbit.maxDistance=1800;this.orbit.update();
  this.grid=new T.GridHelper(200,100,0x65717e,0x3c4652);this.scene.add(this.grid);
  this.axes=new T.AxesHelper(4);this.scene.add(this.axes);
  this.scene.add(new T.HemisphereLight(0xdcecff,0x62604f,2.0));const sun=new T.DirectionalLight(0xfff0dd,2.1);sun.position.set(22,35,17);this.scene.add(sun);
  this.gizmo=new TransformControls(this.camera,this.canvas);this.gizmo.setSize(.78);this.scene.add(this.gizmo.getHelper());
  this.gizmo.addEventListener('dragging-changed',e=>{this.dragging=e.value;this.orbit.enabled=!e.value;this.cb.drag?.(e.value);});
  this.gizmo.addEventListener('mouseUp',()=>{const m=this.gizmo.object;if(!m||this.playing)return;const n=this.nodes.get(m.userData.id);if(!n)return;const e=new T.Euler().setFromQuaternion(m.quaternion,'YXZ');const props={Position:m.position.toArray().map(rounded),Orientation:[e.x,e.y,e.z].map(x=>rounded(x*deg)),Size:m.scale.toArray().map(x=>rounded(Math.max(.05,Math.min(2048,x))))};this.cb.transform(n.id,props);});
  this.ray=new T.Raycaster();let start;
  this.canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId,blocked:this.dragging||!!this.gizmo.axis};});
  this.canvas.addEventListener('pointerup',e=>{if(!start||start.id!==e.pointerId||start.blocked||this.dragging||this.gizmo.axis||Math.hypot(e.clientX-start.x,e.clientY-start.y)>7||this.playing)return;const r=this.canvas.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const hits=this.ray.intersectObjects([...this.meshes.values()],false);this.cb.select(hits[0]?.object.userData.id||null);});
  this.geometries={Block:new T.BoxGeometry(1,1,1),Ball:new T.SphereGeometry(.5,24,16),Cylinder:new T.CylinderGeometry(.5,.5,1,24).rotateZ(Math.PI/2),Wedge:this.wedge()};
  this.resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();});this.resize.observe(host);
  this.last=performance.now();this.frames=0;this.fpsAt=this.last;this.renderer.setAnimationLoop(t=>this.frame(t));
  this.setSnap(true,1);
 }
 wedge(){const g=new T.BufferGeometry(),v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5]];g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.setIndex([0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,1,5,2,0,4,5,0,5,1]);const out=g.toNonIndexed();out.computeVertexNormals();g.dispose();return out;}
 sync(project){
  if(this.playing||this.dragging)return;
  this.nodes=new Map((project?.scene.instances||[]).map(n=>[n.id,n]));
  const visible=n=>{let cur=n;const seen=new Set();while(cur&&!seen.has(cur.id)){if(cur.service)return cur.className==='Workspace';seen.add(cur.id);cur=this.nodes.get(cur.parentId);}return false;};
  const nodes=[...this.nodes.values()].filter(n=>isPart(n)&&visible(n));const keep=new Set(nodes.map(n=>n.id));
  for(const [id,m] of this.meshes)if(!keep.has(id)){if(this.gizmo.object===m)this.gizmo.detach();this.scene.remove(m);m.material.dispose();this.meshes.delete(id);}
  for(const n of nodes){
   const p=n.properties,k=n.className==='WedgePart'?'Wedge':p.Shape||'Block';let m=this.meshes.get(n.id);
   if(!m){m=new T.Mesh(this.geometries[k]||this.geometries.Block,new T.MeshStandardMaterial());m.userData.id=n.id;this.meshes.set(n.id,m);this.scene.add(m);}
   m.geometry=this.geometries[k]||this.geometries.Block;m.position.fromArray(p.Position||[0,0,0]);m.rotation.set(...(p.Orientation||[0,0,0]).map(x=>x*rad),'YXZ');m.scale.fromArray(p.Size||[4,1,2]);
   m.material.color.setRGB(...(p.Color||[.64,.64,.64]),T.SRGBColorSpace);m.material.opacity=1-(p.Transparency||0);m.material.transparent=m.material.opacity<1;m.material.depthWrite=!m.material.transparent;m.material.metalness=p.Material==='Metal'?.75:Math.min(.8,p.Reflectance||0);m.material.roughness=p.Material==='Glass'?.15:p.Material==='SmoothPlastic'?.3:.75;m.material.emissive.copy(m.material.color);m.material.emissiveIntensity=p.Material==='Neon'?.8:0;m.material.wireframe=this.wireframe||false;
  }
  this.select(this.selected);
 }
 select(id){this.selected=id;this.gizmo.detach();if(this.outline){this.scene.remove(this.outline);this.outline.geometry.dispose();this.outline.material.dispose();this.outline=null;}const m=this.meshes.get(id);if(!m||this.playing)return;this.outline=new T.BoxHelper(m,0x67b5ff);this.scene.add(this.outline);if(this.mode!=='select')this.gizmo.attach(m);}
 setMode(m){this.mode=m;if(m!=='select')this.gizmo.setMode(m);this.select(this.selected);}
 setSnap(on,step=1){this.snap=on;this.step=step;this.gizmo.setTranslationSnap(on?step:null);this.gizmo.setRotationSnap(on?15*rad:null);this.gizmo.setScaleSnap(on?.25:null);}
 setView(view){const p=this.orbit.target.clone(),d=Math.max(15,this.camera.position.distanceTo(p));const vec={top:[0,1,.0001],front:[0,0,1],right:[1,0,0],perspective:[.7,.55,.7]}[view]||[.7,.55,.7];this.camera.position.copy(p).add(new T.Vector3(...vec).normalize().multiplyScalar(d));this.orbit.update();}
 focus(){const m=this.meshes.get(this.selected),b=new T.Box3();if(m)b.setFromObject(m);else for(const v of this.meshes.values())b.expandByObject(v);if(b.isEmpty())return;const c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()).length();this.orbit.target.copy(c);this.camera.position.copy(c).add(new T.Vector3(1,.8,1).normalize().multiplyScalar(Math.max(5,s*1.3)));this.orbit.update();}
 setWire(v){this.wireframe=v;for(const m of this.meshes.values())m.material.wireframe=v;}
 startPhysics(gravity=196.2){
  if(this.playing)return;
  this.world=new C.World({gravity:new C.Vec3(0,-gravity,0)});this.world.broadphase=new C.SAPBroadphase(this.world);this.world.allowSleep=true;this.world.defaultContactMaterial.friction=.5;this.world.defaultContactMaterial.restitution=.12;this.world.solver.iterations=10;
  this.bodies=[];for(const [id,m] of this.meshes){const n=this.nodes.get(id),p=n.properties;if(p.CanCollide===false&&p.Anchored!==false)continue;const [x,y,z]=m.scale.toArray();let shape=new C.Box(new C.Vec3(x/2,y/2,z/2));if(p.Shape==='Ball'&&Math.abs(x-y)<.001&&Math.abs(x-z)<.001)shape=new C.Sphere(x/2);
   const body=new C.Body({mass:p.Anchored===false?Math.max(.01,x*y*z):0,shape,position:new C.Vec3(...m.position.toArray()),quaternion:new C.Quaternion(...m.quaternion.toArray()),collisionResponse:p.CanCollide!==false,linearDamping:.02,angularDamping:.06});this.world.addBody(body);this.bodies.push({body,m});}
  this.playing=true;this.gizmo.detach();if(this.outline)this.outline.visible=false;
 }
 stopPhysics(project){this.playing=false;this.bodies=[];this.world=null;this.sync(project);}
 frame(t){const dt=Math.min(.05,Math.max(0,(t-this.last)/1000));this.last=t;
  if(this.playing&&this.world){this.world.step(1/60,dt,4);for(const {body,m} of this.bodies){m.position.set(body.position.x,body.position.y,body.position.z);m.quaternion.set(body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w);}}
  this.orbit.update();if(this.outline?.visible)this.outline.update();this.renderer.render(this.scene,this.camera);this.frames++;if(t-this.fpsAt>1000){this.cb.stats?.(Math.round(this.frames*1000/(t-this.fpsAt)),this.meshes.size);this.frames=0;this.fpsAt=t;}
 }
}
