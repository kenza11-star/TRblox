import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {projectUV} from './studio-pro.js';
import {saveAsset} from './asset-library.js';
import {inspectGLB} from './asset-contract.js';
import {uvPixel,strokeSamples} from './texture-paint-math.js';
export function openTexturePainter({part,original,el,btn,modal,handle,download,log}){
 const res=512,map=el('canvas',{width:res,height:res,class:'texture-map','aria-label':'Texture painting canvas'}),ctx=map.getContext('2d');
 if(!ctx)throw Error('Canvas 2D unavailable');
 const host=el('div',{class:'sculpt-viewport'}),color=el('input',{type:'color',value:'#bf664a'}),radius=el('input',{type:'range',min:2,max:64,step:1,value:14}),opacity=el('input',{type:'range',min:.05,max:1,step:.05,value:1}),orbitMode=el('input',{type:'checkbox'}),projection=el('select',{},['XY','XZ','YZ','Cylindrical','Spherical','Auto'].map(value=>el('option',{value,text:value}))),status=el('p',{class:'notice'}),field=(text,input)=>el('label',{text},[input]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(original.Vertices,3));g.setIndex(original.Indices);g.computeVertexNormals();
 const base=new T.Color().setRGB(...(part.properties.Color??[.64,.64,.64]),T.SRGBColorSpace),baseHex='#'+base.getHexString(T.SRGBColorSpace);
 ctx.fillStyle=baseHex;ctx.fillRect(0,0,res,res);const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map:texture,roughness:part.properties.PBRRoughness??.65,metalness:part.properties.PBRMetalness??0,side:T.DoubleSide});
 const mesh=new T.Mesh(g,mat);mesh.name=part.name;const scene=new T.Scene();scene.background=new T.Color(0x25292e);scene.add(mesh,new T.HemisphereLight(0xffffff,0x777782,2));const sun=new T.DirectionalLight(0xffffff,2.3);sun.position.set(3,4,5);scene.add(sun);
 const size=part.properties.Size??[1,1,1],max=Math.max(...size);mesh.scale.set(...size.map(v=>v/max));
 const camera=new T.PerspectiveCamera(40,1,.01,40);camera.position.set(1.7,1.3,2);const ray=new T.Raycaster(),dialog=document.getElementById('dialog');
 let renderer,controls,observer,closed=false,active=null,last=null,history=[];
 const guard=fn=>async()=>{try{await fn();}catch(e){handle(e);}};
 function render(){if(!closed&&renderer)renderer.render(scene,camera);}
 function update(){texture.needsUpdate=true;status.textContent='512 × 512 base color · '+history.length+' undo states';render();}
 function remember(){history.push(ctx.getImageData(0,0,res,res));if(history.length>8)history.shift();}
 function setUV(){const uv=projectUV(original.Vertices,Array.from(g.attributes.normal.array),{UVMode:projection.value,UVScale:[1,1],UVOffset:[0,0]});g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));render();}
 function stamp(p){ctx.globalAlpha=Number(opacity.value);ctx.fillStyle=color.value;ctx.beginPath();ctx.arc(p[0],p[1],Number(radius.value),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 function paint(e,source){const r=e.currentTarget.getBoundingClientRect();if(!r.width||!r.height)return;let p;
 if(source==='map')p=[Math.max(0,Math.min(res-1,(e.clientX-r.left)/r.width*res)),Math.max(0,Math.min(res-1,(e.clientY-r.top)/r.height*res))];
 else{ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObject(mesh,false)[0];if(!hit?.uv){last=null;return;}p=uvPixel(hit.uv.x,hit.uv.y,res);}
 if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<res*.35){for(const s of strokeSamples(last,p,Number(radius.value)))stamp(s);}else stamp(p);
 last=p;update();}
 function bind(canvas,source){canvas.style.touchAction='none';canvas.addEventListener('pointerdown',e=>{if(active||source==='model'&&orbitMode.checked)return;e.preventDefault();active={source,id:e.pointerId};last=null;remember();canvas.setPointerCapture(e.pointerId);paint(e,source);});canvas.addEventListener('pointermove',e=>{if(active?.source===source&&active.id===e.pointerId)paint(e,source);});for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>{if(active?.id===e.pointerId){active=null;last=null;}});}
 const cleanup=()=>{if(closed)return;closed=true;observer?.disconnect();controls?.dispose();renderer?.dispose();g.dispose();mat.dispose();texture.dispose();history=[];dialog.removeEventListener('close',cleanup);};
 const png=btn('Download texture PNG',guard(async()=>{const blob=await new Promise((resolve,reject)=>map.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));download(part.name+'-paint.png',await blob.arrayBuffer(),'image/png');}));
 const save=btn('Save painted GLB',guard(async()=>{if(closed)return;save.disabled=true;const frozen=document.createElement('canvas');frozen.width=frozen.height=res;frozen.getContext('2d').drawImage(map,0,0);const tex=new T.CanvasTexture(frozen);tex.colorSpace=T.SRGBColorSpace;const exportMat=mat.clone();exportMat.map=tex;const copy=new T.Mesh(g.clone(),exportMat);copy.name=part.name;copy.scale.set(...size);try{const bytes=await new GLTFExporter().parseAsync(copy,{binary:true,maxTextureSize:512});inspectGLB(bytes);const record=await saveAsset(part.name+'-painted.glb',bytes);download(part.name+'-painted.glb',bytes,'model/gltf-binary');log('Painted GLB saved locally: '+record.id);status.textContent='Saved as separate GLB in asset library. Original scene unchanged.';}finally{copy.geometry.dispose();exportMat.dispose();tex.dispose();save.disabled=false;}}),'primary');
 modal('Texture paint · '+part.name,[host,el('div',{class:'texture-paint-layout'},[map,el('div',{class:'sculpt-controls'},[field('Projection',projection),field('Brush color',color),field('Radius',radius),field('Opacity',opacity),field('Orbit camera',orbitMode),btn('Undo',()=>{if(history.length){ctx.putImageData(history.pop(),0,0);update();}}),btn('Clear',()=>{remember();ctx.fillStyle=baseHex;ctx.fillRect(0,0,res,res);update();})])]),status,el('p',{class:'notice',text:'Paint directly on the model or its UV canvas. Projection UVs may overlap or show seams. Base-color paint is exported in a new static GLB; original PBR textures, rig and animation are not copied. No native Roblox texture upload.'})],[png,save]);
 dialog.addEventListener('close',cleanup,{once:true});
 try{renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);controls=new OrbitControls(camera,renderer.domElement);controls.enabled=false;controls.addEventListener('change',render);controls.update();observer=new ResizeObserver(()=>{if(host.clientWidth&&host.clientHeight){renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();render();}});observer.observe(host);setUV();bind(renderer.domElement,'model');bind(map,'map');orbitMode.onchange=()=>{active=null;last=null;controls.enabled=orbitMode.checked;};projection.onchange=()=>{active=null;last=null;setUV();};update();}catch(e){cleanup();dialog.close();throw e;}
}
