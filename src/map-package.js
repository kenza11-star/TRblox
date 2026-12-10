import {inspectGLB,MAX_GLB} from './asset-contract.js';
import {builtinAsset} from './builtin-assets.js';
export const MAP_MAX_BYTES=64*1024*1024, MAP_JSON_LIMIT=2_500_000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0;});
export function mapCRC(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^table[(c^b)&255];return(c^0xffffffff)>>>0;}
const assert=(v,m)=>{if(!v)throw Error(m);};
function allowedPath(name){return name==='map.json'||/^assets\/[0-9a-f-]{36}\.glb$/.test(name)&&UUID.test(name.slice(7,-4));}
async function zipEntries(buffer){
 const bytes=new Uint8Array(buffer),v=new DataView(buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);let e=-1;
 assert(bytes.length>=22&&bytes.length<=MAP_MAX_BYTES,'ZIP size limit');
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){e=p;break;}
 assert(e>=0,'Missing ZIP directory');const count=u16(e+10),start=u32(e+16),size=u32(e+12);
 assert(u16(e+4)===0&&u16(e+6)===0&&u16(e+8)===count&&count>0&&count<=129&&start+size===e,'Unsupported ZIP directory');
 const entries=new Map(),ranges=[];let p=start,total=0;
 for(let i=0;i<count;i++){
  assert(p+46<=e&&u32(p)===0x02014b50,'Invalid ZIP entry');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),length=u32(p+24),nl=u16(p+28),extra=u16(p+30),comment=u16(p+32),offset=u32(p+42),next=p+46+nl+extra+comment;
  assert(next<=e&&u16(p+34)===0,'Invalid ZIP entry length');
  const name=decoder.decode(bytes.subarray(p+46,p+46+nl));p=next;
  if(name==='assets/'&&length===0&&compressed===0)continue;
  assert(allowedPath(name)&&!entries.has(name),'Unsupported or duplicate ZIP entry: '+name.slice(0,120));
  total+=length;assert(length>0&&length<=(name==='map.json'?MAP_JSON_LIMIT:MAX_GLB)&&total<=MAP_MAX_BYTES&&compressed>0&&!(flags&1)&&[0,8].includes(method),'ZIP expanded size or compression invalid');
  assert(offset+30<=start&&u32(offset)===0x04034b50&&u16(offset+8)===method&&!(u16(offset+6)&1),'Invalid ZIP local header');
  const lnl=u16(offset+26),from=offset+30+lnl+u16(offset+28);assert(from+compressed<=start&&decoder.decode(bytes.subarray(offset+30,offset+30+lnl))===name,'ZIP entry mismatch');
  assert(!ranges.some(([a,b])=>offset<b&&from+compressed>a),'Overlapping ZIP entries');ranges.push([offset,from+compressed]);
  entries.set(name,{from,compressed,length,method,crc});
 }
 assert(p===e&&entries.has('map.json'),'Missing map.json');
 const out=new Map();
 for(const [name,x] of entries){const payload=bytes.subarray(x.from,x.from+x.compressed);let value;
 if(x.method===0){assert(payload.length===x.length,'ZIP length mismatch');value=payload.slice();}
 else{assert(typeof DecompressionStream==='function','Browser cannot decompress ZIP; use stored ZIP');value=new Uint8Array(x.length);const reader=new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let at=0;try{while(true){const {done,value:chunk}=await reader.read();if(done)break;if(at+chunk.length>x.length){await reader.cancel();throw Error('ZIP expansion exceeds declared size');}value.set(chunk,at);at+=chunk.length;}assert(at===x.length,'ZIP length mismatch');}finally{reader.releaseLock();}}
 assert(mapCRC(value)===x.crc,'ZIP CRC mismatch: '+name);out.set(name,value);
 }return out;
}
export function mapDocument(raw){
 assert(raw&&typeof raw==='object'&&!Array.isArray(raw),'Invalid map JSON');
 const doc=raw.format===undefined?{format:'trblox-map',version:1,name:raw.name,scene:raw.scene}:raw;
 assert(doc.format==='trblox-map'&&doc.version===1&&typeof doc.name==='string'&&doc.name.trim()&&doc.name.length<=100,'Invalid map format/name');
 assert(Array.isArray(doc.scene?.instances)&&doc.scene.instances.length<=3000,'Invalid scene instance count');
 const clean={format:'trblox-map',version:1,name:doc.name.trim(),scene:{instances:structuredClone(doc.scene.instances)}};
 assert(encoder.encode(JSON.stringify(clean)).length<=MAP_JSON_LIMIT,'Scene exceeds 2.5 MB');
 return clean;
}
function localRefs(doc){const refs=[];for(const n of doc.scene.instances){const p=n?.properties;if(!p)continue;if(n.className==='StudioAsset'&&UUID.test(p.AssetKey||'')&&!builtinAsset(p.AssetKey))refs.push([p,'AssetKey']);if(n.className==='StudioActor'&&UUID.test(p.AvatarProfile?.assetKey||'')&&!builtinAsset(p.AvatarProfile.assetKey))refs.push([p.AvatarProfile,'assetKey']);}return refs;}
export async function readMapPackage(buffer,filename){
 assert(buffer instanceof ArrayBuffer&&buffer.byteLength<=MAP_MAX_BYTES,'File exceeds 64 MiB');
 const zip=/\.zip$/i.test(filename);assert(zip||/\.json$/i.test(filename),'Choose .zip or .json');
 const entries=zip?await zipEntries(buffer):new Map([['map.json',new Uint8Array(buffer)]]);
 const data=entries.get('map.json');assert(data.length<=MAP_JSON_LIMIT,'Map JSON too large');const doc=mapDocument(JSON.parse(decoder.decode(data)));
 const assets=new Map();for(const [path,bytes] of entries){if(path==='map.json')continue;inspectGLB(bytes.buffer);assets.set(path.slice(7,-4),bytes.buffer);}
 const refs=localRefs(doc);for(const id of assets.keys())assert(refs.some(([p,k])=>p[k]===id),'Unused asset in package: '+id);
 return {doc,assets,missing:[...new Set(refs.map(([p,k])=>p[k]).filter(id=>!assets.has(id)))]};
}
export async function stageMapAssets(parsed,{getAsset,saveAsset,uid=()=>crypto.randomUUID()}){
 const doc=structuredClone(parsed.doc),refs=localRefs(doc),ids=new Map();
 for(const [p,k] of refs){const old=p[k];if(ids.has(old)){p[k]=ids.get(old);continue;}
 if(parsed.assets.has(old)){const id=uid();await saveAsset(old+'.glb',parsed.assets.get(old),id);ids.set(old,id);p[k]=id;}
 else {const record=await getAsset(old);assert(record,'Missing local GLB '+old+'; include it in ZIP');ids.set(old,old);}
 }return doc;
}
export function makeStoredZip(entries){
 assert(entries.length>0&&entries.length<=129,'Invalid ZIP entry count');let pos=0,total=0;const chunks=[],central=[],seen=new Set();
 for(const [name,raw] of entries){assert(allowedPath(name)&&!seen.has(name),'Invalid ZIP path');seen.add(name);const bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw),n=encoder.encode(name),crc=mapCRC(bytes);total+=bytes.length;assert(bytes.length>0&&bytes.length<=(name==='map.json'?MAP_JSON_LIMIT:MAX_GLB)&&total<=MAP_MAX_BYTES,'Package exceeds size limit');
 const local=new Uint8Array(30+n.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,n.length,true);local.set(n,30);
 const c=new Uint8Array(46+n.length),cv=new DataView(c.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint32(16,crc,true);cv.setUint32(20,bytes.length,true);cv.setUint32(24,bytes.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,pos,true);c.set(n,46);central.push(c);chunks.push(local,bytes);pos+=local.length+bytes.length;
 }const size=central.reduce((sum,c)=>sum+c.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,size,true);ev.setUint32(16,pos,true);assert(pos+size+22<=MAP_MAX_BYTES,'ZIP exceeds 64 MiB');return new Blob([...chunks,...central,end],{type:'application/zip'});
}
export async function exportMapPackage(project,getAsset){
 const doc=mapDocument(project),entries=[['map.json',encoder.encode(JSON.stringify(doc))]],ids=[...new Set(localRefs(doc).map(([p,k])=>p[k]))];assert(ids.length<=128,'Too many local assets');let total=entries[0][1].length;
 for(const id of ids){const asset=await getAsset(id);assert(asset?.bytes,'Missing local GLB '+id);inspectGLB(asset.bytes);total+=asset.bytes.byteLength;assert(total<=MAP_MAX_BYTES,'Package exceeds 64 MiB');entries.push(['assets/'+id+'.glb',asset.bytes]);}return makeStoredZip(entries);
}
