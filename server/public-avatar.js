import {createHmac} from 'node:crypto';
import {seal,unseal,cdnUrl,assetUrl,readJson} from './roblox-auth.js';
const error=(status,message)=>Object.assign(Error(message),{status});
export function avatarConfig(env=process.env){
 const key=env.ROBLOX_AVATAR_API_KEY?.trim(),id=env.ROBLOX_AVATAR_USER_ID?.trim();
 if(!key||!id||!/^\d{1,20}$/.test(id))return null;
 return {key,id,signingKey:createHmac('sha256',key).update('trblox-public-avatar-ticket-v1').digest()};
}
let cached=null,inflight=null;
export async function publicAvatarManifest(id,c,fetcher=fetch,now=Date.now()){
 if(!c)throw error(503,'Configure ROBLOX_AVATAR_API_KEY and ROBLOX_AVATAR_USER_ID in TRblox');
 if(id!==c.id)throw error(403,'3D avatar is limited to the configured public user ID');
 const identity=createHmac('sha256',c.signingKey).update(id).digest('hex');
 if(cached?.identity===identity&&cached.exp>now)return cached.result;
 if(inflight?.identity===identity)return inflight.promise;
 const promise=(async()=>{
 const r=await fetcher('https://thumbnails.roblox.com/v1/users/avatar-3d?'+new URLSearchParams({userId:id}),{headers:{'x-api-key':c.key},redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw error(r.status===401||r.status===403?403:r.status===429?429:502,'Roblox 3D thumbnail API returned HTTP '+r.status);
 const v=await r.json();
 if(v.state!=='Completed')throw error(409,'Roblox avatar state: '+String(v.state||'Unknown').slice(0,40));
 const url=cdnUrl(v.imageUrl);if(!url)throw error(502,'Invalid Roblox avatar manifest URL');
 const m=await readJson(url,{},fetcher);
 if(!assetUrl(m.obj)||!assetUrl(m.mtl)||!Array.isArray(m.textures)||m.textures.length>24||m.textures.some(x=>!assetUrl(x)))throw error(502,'Unsupported Roblox avatar manifest');
 const exp=now+10*60*1000;
 const asset=(name,kind)=>'/api/roblox?action=public-avatar-asset&ticket='+encodeURIComponent(seal({type:'public-avatar-asset',user:id,kind,url:assetUrl(name),exp},c.signingKey));
 const result={obj:asset(m.obj,'obj'),mtl:asset(m.mtl,'mtl'),textures:m.textures.map(name=>({name:new URL(assetUrl(name)).pathname.split('/').at(-1),url:asset(name,'texture')})),userId:id,rigged:false};
 cached={identity,exp:now+5*60*1000,result};return result;
 })();
 inflight={identity,promise};try{return await promise;}finally{if(inflight?.promise===promise)inflight=null;}
}
export function publicAssetTicket(ticket,c){
 if(!c)return null;
 const a=unseal(ticket,c.signingKey,'public-avatar-asset');
 return a&&a.user===c.id&&['obj','mtl','texture'].includes(a.kind)&&cdnUrl(a.url)?a:null;
}
