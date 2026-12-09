import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {deformMesh,DEFORMS} from './clay-studio.js';
import {subdivide} from './mesh-studio.js';
const copy=g=>({Vertices:[...g.Vertices],Indices:[...g.Indices]});
const localBrushes=['push','pull','grab','relax'];
export function openSculpt(ctx,part,geom){
 const {el,btn,modal,handle,mutate,project,getProject,refresh}=ctx;
 let working=copy(geom.properties),history=[],renderer,orbit,observer,disposed=false,drawing=false,last=null;
 const host=el('div',{class:'sculpt-viewport'}),info=el('p',{class:'notice'}),mode=el('select',{},DEFORMS.map(value=>el('option',{value,text:value}))),axis=el('select',{},['X','Y','Z'].map((text,i)=>el('option',{value:String(i),text}))),radius=el('input',{type:'range',min:'.03',max:'.7',step:'.01',value:'.22'}),amount=el('input',{type:'range',min:'-.4',max:'.4',step:'.01',value:'.08'}),sym=el('input',{type:'checkbox'}),wire=el('input',{type:'checkbox'}),orbitMode=el('input',{type:'checkbox'});axis.value='1';mode.value='push';
 const field=(text,input)=>el('label',{text},[input]);
 const scene=new T.Scene();scene.background=new T.Color(0x282b30);
 const camera=new T.PerspectiveCamera(40,1,.01,30);camera.position.set(1.7,1.25,2);
 const light=new T.HemisphereLight(0xffffff,0x777782,2.1),key=new T.DirectionalLight(0xffffff,2.3);key.position.set(3,4,5);scene.add(light,key);
 const material=new T.MeshStandardMaterial({color:0xb8a99a,roughness:.78,side:T.DoubleSide});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);scene.add(mesh);const ray=new T.Raycaster();
 const size=part.properties.Size||[1,1,1],max=Math.max(...size);mesh.scale.set(...size.map(x=>x/max));
 const dialog=document.getElementById('dialog');
 const paint=()=>{if(!disposed&&renderer)renderer.render(scene,camera);};
 const geometry=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(working.Vertices,3));g.setIndex(working.Indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();mesh.geometry.dispose();mesh.geometry=g;info.textContent=working.Vertices.length/3+' vertices · '+working.Indices.length/3+' triangles · '+(orbitMode.checked?'Orbit enabled':'Brush enabled');paint();};
 const remember=()=>{history.push(copy(working));if(history.length>12)history.shift();};
 const action=fn=>()=>{try{fn();}catch(e){handle(e);}};
 const args=()=>({operation:mode.value,axis:Number(axis.value),amount:Number(amount.value),radius:Number(radius.value),symmetry:sym.checked});
 const cleanup=()=>{if(disposed)return;disposed=true;observer?.disconnect();orbit?.dispose();mesh.geometry.dispose();material.dispose();renderer?.dispose();renderer?.domElement.remove();dialog.removeEventListener('close',cleanup);};
 const save=btn('Apply to scene',async()=>{if(disposed)return;const p=getProject(),n=p?.scene.instances.find(x=>x.id===geom.id);if(p?.id!==project.id||!n||JSON.stringify(n.properties.Vertices)!==JSON.stringify(geom.properties.Vertices)||JSON.stringify(n.properties.Indices)!==JSON.stringify(geom.properties.Indices)){handle(Error('Mesh changed remotely. Close and reopen sculpt preview.'));return;}save.disabled=true;try{if(await mutate([{type:'update',id:geom.id,properties:working}],{pick:false})){dialog.close();cleanup();refresh();}}catch(e){handle(e);}finally{save.disabled=false;}},'primary');
 modal('Sculpt · '+part.name,[host,el('div',{class:'sculpt-controls'},[field('Brush / deform',mode),field('Axis',axis),field('Radius',radius),field('Strength',amount),field('X symmetry',sym),field('Wireframe',wire),field('Orbit camera',orbitMode),btn('Apply global deform',action(()=>{if(localBrushes.includes(mode.value))throw Error('Choose bend, twist, taper, bulge or flatten for global deformation');const next=deformMesh(working,args());remember();working=next;geometry();})),btn('Subdivide',action(()=>{const next=subdivide(working);remember();working=next;geometry();})),btn('Undo stroke',action(()=>{if(history.length){working=history.pop();geometry();}})),btn('Reset',action(()=>{remember();working=copy(geom.properties);geometry();}))]),info,el('p',{class:'notice',text:'Drag on the surface for local brushes. Turn on Orbit camera to rotate and zoom. Edits are bounded to the existing normalized mesh box; increase parent size separately. Apply saves geometry, Close discards unsaved edits.'})],[save]);
 dialog.addEventListener('close',cleanup,{once:true});
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);orbit=new OrbitControls(camera,renderer.domElement);orbit.enabled=false;orbit.addEventListener('change',paint);orbit.update();observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();paint();});observer.observe(host);geometry();}catch(e){cleanup();dialog.close();handle(e);return;}
 orbitMode.onchange=()=>{drawing=false;orbit.enabled=orbitMode.checked;geometry();};wire.onchange=()=>{material.wireframe=wire.checked;paint();};
 const canvas=renderer.domElement;
 const stroke=e=>{if(!drawing||orbitMode.checked||!localBrushes.includes(mode.value))return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObject(mesh,false)[0];if(!hit||!hit.face)return;const pos=mesh.worldToLocal(hit.point.clone());if(last&&last.distanceTo(pos)<.025)return;const center=pos.toArray().map(x=>Math.max(-.5,Math.min(.5,x)));let direction=hit.face.normal.clone();if(mode.value==='grab'&&last){const delta=pos.clone().sub(last);if(delta.lengthSq()>1e-6)direction=delta.normalize();}last=pos;working=deformMesh(working,{...args(),center,direction:direction.toArray()});geometry();};
 canvas.addEventListener('pointerdown',e=>{if(orbitMode.checked||!localBrushes.includes(mode.value)||drawing)return;e.preventDefault();drawing=true;last=null;remember();try{canvas.setPointerCapture(e.pointerId);stroke(e);}catch(err){drawing=false;handle(err);}});
 canvas.addEventListener('pointermove',e=>{if(drawing){try{stroke(e);}catch(err){drawing=false;handle(err);}}});for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,()=>{drawing=false;last=null;});
}
