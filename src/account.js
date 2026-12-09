import * as T from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js';
const route='/api/roblox?action=';
async function request(action,opts={}){const r=await fetch(route+action,{...opts,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000)});const d=await r.json();if(!r.ok)throw Error(d.error||'Roblox account unavailable');return d;}
export const getAccount=()=>request('session');
export const logoutAccount=()=>request('logout',{method:'POST'});
export function loginAccount(){window.open(route+'login','_blank','noopener,noreferrer');}
export function disposeAvatar(root){const textures=new Set(),materials=new Set(),geometries=new Set();root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
export async function loadAvatar(userId){
 let info;for(let i=0;i<3;i++){try{info=await request('public-avatar&userId='+encodeURIComponent(userId));break;}catch(e){if(i===2||!e.message.includes('state: Pending'))throw e;await new Promise(resolve=>setTimeout(resolve,1500));}}
 const read=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Avatar asset failed');return r.text();};
 const [obj,mtl]=await Promise.all([read(info.obj),read(info.mtl)]);
 const manager=new T.LoadingManager();const textureMap=new Map(info.textures.map(t=>[t.name,t.url]));
 const loadedTextures=new Map();
 // Resolve only manifest-signed texture URLs, never external URLs embedded in MTL.
 const mapNames=[...mtl.matchAll(/^\s*map_Kd\s+(.+)$/gmi)].map(m=>m[1].trim().split(/\s+/).at(-1).split('/').at(-1));
 const names=[...new Set(mapNames)];
 if(names.some(n=>!textureMap.has(n)))throw Error('Avatar material references an unavailable texture');
 try{await Promise.all(names.map(async name=>{const tex=await new T.TextureLoader().loadAsync(textureMap.get(name));tex.colorSpace=T.SRGBColorSpace;loadedTextures.set(name,tex);}));}catch(e){for(const t of loadedTextures.values())t.dispose();throw Error('Avatar texture download failed');}
 // Parse material definitions but strip texture directives; attach only downloaded diffuse textures.
 const safeMtl=mtl.replace(/^\s*(?:map_\w+|bump|norm|disp|decal|refl)\s+.*$/gmi,'');
 const materials=new MTLLoader(manager).parse(safeMtl,'');
 const materialTextures=new Map();let current='';for(const line of mtl.split(/\r?\n/)){const trimmed=line.trim();if(/^newmtl\s+/i.test(trimmed))current=trimmed.replace(/^newmtl\s+/i,'');else if(/^map_Kd\s+/i.test(trimmed))materialTextures.set(current,trimmed.split(/\s+/).at(-1).split('/').at(-1));}
 const model=new OBJLoader(manager).setMaterials(materials).parse(obj);model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){const tex=loadedTextures.get(materialTextures.get(m.name));if(tex){m.map=tex;m.color.set(0xffffff);m.needsUpdate=true;}}});
 const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0||!Number.isFinite(size.x)||!Number.isFinite(size.z)){disposeAvatar(model);for(const t of loadedTextures.values())t.dispose();throw Error('Invalid avatar geometry');}
 const scale=4.8/size.y;model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const group=new T.Group();group.add(model);return group;
}
