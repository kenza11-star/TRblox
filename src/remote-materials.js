import * as T from 'three';
export const MAP_FIELDS={color:'map',normal:'normalMap',roughness:'roughnessMap',metalness:'metalnessMap',ao:'aoMap',height:'bumpMap'};
export function textureKey(q){return [q.PBRAsset,q.PBRResolution,q.PBRScale].join(':');}
export async function providerRequest(params,signal){const r=await fetch('/api/materials?'+new URLSearchParams(params),{signal});const data=await r.json();if(!r.ok)throw Error(data.error||'Material request failed');return data;}
export function clearRemoteMaps(m){for(const k of Object.values(MAP_FIELDS))m[k]=null;}
export const TEXTURE_BUDGET=8;
export const textureWeight=q=>q.PBRResolution==='2k'?4:1;
function status(m,value){m.userData.pbrStatus=value;if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('trblox-material-status',{detail:{material:m,status:value}}));}
export class RemoteMaterials{
 constructor(){this.entries=new Map();this.bindings=new Map();this.queue=[];this.running=0;this.limit=2;}
 release(m){const old=this.bindings.get(m);if(old){old.entry.users.delete(m);this.bindings.delete(m);}this.prune();}
 prune(){for(const [key,e] of this.entries){if(!e.users.size&&(e.state==='error'||e.state==='ready'||e.state==='budget')){if(e.maps)for(const t of Object.values(e.maps))t.dispose();this.entries.delete(key);}}}
 request(q,m){const key=textureKey(q);let bound=this.bindings.get(m);if(bound?.key!==key){this.release(m);let entry=this.entries.get(key);if(!entry){entry={key,state:'queued',users:new Set(),q:{...q}};this.entries.set(key,entry);this.queue.push(entry);}entry.users.add(m);bound={key,entry};this.bindings.set(m,bound);}const entry=bound.entry;bound.q={...q};status(m,entry.state);
 if(entry.state==='ready')this.attach(m,bound);else if(entry.state==='error')status(m,'error');this.pump();
 }
 pump(){while(this.running<this.limit&&this.queue.length){const entry=this.queue.shift();if(!entry.users.size){this.entries.delete(entry.key);continue;}const used=[...this.entries.values()].filter(e=>e.state==='ready'||e.state==='loading').reduce((sum,e)=>sum+textureWeight(e.q),0);if(used+textureWeight(entry.q)>TEXTURE_BUDGET){entry.state='budget';for(const m of entry.users)status(m,'budget · use 1K or remove unused material, then retry');continue;}this.running++;entry.state='loading';for(const m of entry.users)status(m,'loading');this.load(entry).finally(()=>{this.running--;this.prune();this.pump();});}}
 async load(e){const maps={};try{const manifest=await providerRequest({action:'manifest',id:e.q.PBRAsset,resolution:e.q.PBRResolution},AbortSignal.timeout(20000));const loader=new T.TextureLoader();for(const [role,file] of Object.entries(manifest.maps||{})){if(!Object.hasOwn(MAP_FIELDS,role)||typeof file.url!=='string'||!file.url.startsWith('/api/materials?'))continue;if(!e.users.size)break;try{const t=await loader.loadAsync(file.url);t.colorSpace=role==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(e.q.PBRScale,e.q.PBRScale);t.anisotropy=2;maps[role]=t;}catch(err){if(role==='color')throw err;}}
 if(!maps.color)throw Error('Diffuse map unavailable');e.maps=maps;e.state='ready';for(const m of e.users){const b=this.bindings.get(m);if(b?.entry===e)this.attach(m,b);}
 }catch{for(const t of Object.values(maps))t.dispose();e.state='error';for(const m of e.users)status(m,'error · retry texture');}}
 attach(m,b){const q=b.q,maps=b.entry.maps;clearRemoteMaps(m);for(const [role,t] of Object.entries(maps))m[MAP_FIELDS[role]]=t;m.normalScale.set(q.PBRNormal,q.PBRNormal);m.aoMapIntensity=q.PBRAO;m.bumpScale=q.PBRBump;m.roughness=q.PBRRoughness;m.metalness=q.PBRMetalness;status(m,'ready');m.needsUpdate=true;}
 retry(m){const b=this.bindings.get(m);if(!b||!['error','budget'].includes(b.entry.state))return;const e=b.entry;e.state='queued';this.queue.push(e);for(const x of e.users)status(x,'queued');this.pump();}
}
