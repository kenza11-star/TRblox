import * as T from 'three';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js';
const route='/api/roblox?action=';
async function request(action,opts={}){const r=await fetch(route+action,{...opts,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000)});const d=await r.json();if(!r.ok)throw Error(d.error||'Roblox account unavailable');return d;}
export const getAccount=()=>request('session');
export const logoutAccount=()=>request('logout',{method:'POST'});
export function loginAccount(){window.open(route+'login','_blank','noopener,noreferrer');}
export function disposeAvatar(root){const textures=new Set(),materials=new Set();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}}});for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
export async function loadAvatar(){
 const info=await request('avatar');
 const read=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Avatar asset failed');return r.text();};
 const [obj,mtl]=await Promise.all([read(info.obj),read(info.mtl)]);
 const manager=new T.LoadingManager();const textureMap=new Map(info.textures.map(t=>[t.name,t.url]));
 const transparent='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQIHWP4DwQACfsD/QZK8AAAAABJRU5ErkJggg==';
 manager.setURLModifier(url=>textureMap.get(url.split('/').at(-1))||transparent);
 const materials=new MTLLoader(manager).parse(mtl,'');materials.preload();
 const model=new OBJLoader(manager).setMaterials(materials).parse(obj);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0){disposeAvatar(model);throw Error('Invalid avatar geometry');}
 const scale=4.8/size.y;model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const group=new T.Group();group.add(model);return group;
}
