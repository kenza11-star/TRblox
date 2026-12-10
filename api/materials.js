import {searchMaterials,materialManifest,validAsset,safeURL,searchAssets,hdriManifest,modelManifest} from '../server/polyhaven.js';
const MAX=3_500_000,roles=new Set(['color','normal','roughness','metalness','ao','height']);
function json(res,status,value){res.status(status).setHeader('Content-Type','application/json');res.end(JSON.stringify(value));}
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return json(res,405,{error:'Method not allowed'});}
 const {action='search',id,resolution='1k',role,q='',offset='0',type='all'}=req.query;
 if(typeof action!=='string'||!['search','manifest','texture','catalog','hdri','model'].includes(action))return json(res,400,{error:'Invalid action'});
 try{
 if(action==='catalog'){if(typeof q!=='string'||q.length>120||typeof offset!=='string'||!/^\d{1,5}$/.test(offset)||Number(offset)>10000||!['all','textures','models','hdris'].includes(type))return json(res,400,{error:'Invalid catalog query'});const data=await searchAssets(type,q,Number(offset),24);res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600');return json(res,200,data);}
 if(action==='search'){if(typeof q!=='string'||q.length>120||typeof offset!=='string'||!/^\d{1,5}$/.test(offset)||Number(offset)>10000)return json(res,400,{error:'Invalid search'});const data=await searchMaterials(q,Number(offset),24);res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600');return json(res,200,data);}
 if(!validAsset(id)||!['1k','2k'].includes(resolution))return json(res,400,{error:'Invalid asset or resolution'});
 if(action==='hdri'||action==='model'){const m=action==='hdri'?await hdriManifest(id,resolution):await modelManifest(id,resolution);res.setHeader('Cache-Control','public, s-maxage=900');return json(res,200,m);}
 if(action==='texture'&&!roles.has(role))return json(res,400,{error:'Invalid map'});
 const m=await materialManifest(id,resolution);
 if(action==='manifest'){res.setHeader('Cache-Control','public, s-maxage=900');return json(res,200,{id,res:resolution,provider:m.provider,license:m.license,maps:Object.fromEntries(Object.entries(m.maps).map(([k,v])=>[k,{size:v.size,url:'/api/materials?'+new URLSearchParams({action:'texture',id,resolution,role:k})}]))});}
 const entry=m.maps[role];if(!entry||!safeURL(entry.url))return json(res,404,{error:'Map unavailable'});
 const upstream=await fetch(entry.url,{headers:{'User-Agent':'TRblox-Studio/0.7'},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!upstream.ok)return json(res,502,{error:'Texture download failed'});
 const declared=Number(upstream.headers.get('content-length'));if(declared>MAX){await upstream.body?.cancel();return json(res,413,{error:'Map too large'});}
 const reader=upstream.body?.getReader();if(!reader)return json(res,502,{error:'Empty texture'});
 let bytes=0;const chunks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX){await reader.cancel();return json(res,413,{error:'Map too large'});}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 const body=Buffer.concat(chunks);const png=body.length>=8&&body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));const jpg=body.length>=3&&body[0]===255&&body[1]===216&&body[2]===255;if(!png&&!jpg)return json(res,502,{error:'Unsupported image response'});
 res.setHeader('Content-Type',png?'image/png':'image/jpeg');res.setHeader('Cache-Control','public, max-age=86400, s-maxage=604800');res.setHeader('Content-Length',body.length);res.status(200).end(body);
 }catch{return json(res,502,{error:'Poly Haven unavailable or asset has no supported maps'});}
}
