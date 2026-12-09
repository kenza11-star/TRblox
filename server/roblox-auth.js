import {createHmac,createHash,randomBytes,timingSafeEqual,createPublicKey,verify} from 'node:crypto';
const b64=x=>Buffer.from(x).toString('base64url');
export const random=()=>randomBytes(32).toString('base64url');
export const challenge=x=>createHash('sha256').update(x).digest('base64url');
export const BASE='https://apis.roblox.com/oauth/v1';
export function seal(value,key){const p=b64(JSON.stringify(value));return p+'.'+createHmac('sha256',key).update(p).digest('base64url');}
export function unseal(value,key,type,now=Date.now()){
 try{const [p,s,...extra]=String(value||'').split('.');if(extra.length||!p||!s||p.length>8000)return null;
 const a=Buffer.from(s,'base64url'),b=createHmac('sha256',key).update(p).digest();if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 const v=JSON.parse(Buffer.from(p,'base64url').toString());return v.type===type&&Number.isFinite(v.exp)&&v.exp>now?v:null;}catch{return null;}
}
export function config(env=process.env){
 const id=env.ROBLOX_CLIENT_ID?.trim(),secret=env.ROBLOX_CLIENT_SECRET?.trim(),key=env.ROBLOX_SESSION_SECRET?.trim(),origin=env.ROBLOX_APP_ORIGIN?.trim()||'https://t-rblox.vercel.app';
 if(!id||!secret||!key||key.length<32)return null;
 const u=new URL(origin);if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password)throw Error('Invalid application origin');
 return {id,secret,key,origin,redirect:origin+'/api/roblox?action=callback'};
}
export function profileFrom(p){
 if(typeof p.sub!=='string'||!/^\d{1,20}$/.test(p.sub)||typeof p.preferred_username!=='string'||!p.preferred_username)throw Error('Roblox profile is incomplete');
 const picture=cdnUrl(p.picture)?p.picture:null;
 const profile=typeof p.profile==='string'&&/^https:\/\/www\.roblox\.com\/users\/\d+\/profile$/.test(p.profile)?p.profile:null;
 return {id:p.sub,username:p.preferred_username.slice(0,100),displayName:String(p.name||p.nickname||p.preferred_username).slice(0,100),picture,profile};
}
export function cdnUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^(?:[a-z0-9-]+\.)?rbxcdn\.com$/.test(u.hostname)?u.href:null;}catch{return null;}}
export function assetUrl(s){
 const direct=cdnUrl(s);if(direct)return direct;
 if(typeof s!=='string'||!/^(?:[A-Za-z0-9]+-){0,2}[a-fA-F0-9]{32}(?:-[A-Za-z0-9]+)?$/.test(s))return null;
 const match=s.match(/[a-fA-F0-9]{32}/);let bucket=31;for(const c of s.slice(0,match.index+32))bucket^=c.charCodeAt(0);
 return 'https://t'+(bucket%8)+'.rbxcdn.com/'+s;
}
export async function readJson(url,opts={},fetcher=fetch){
 const r=await fetcher(url,{...opts,redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Roblox service returned '+r.status);
 return r.json();
}
export async function verifyIdentity(token,nonce,c,fetcher=fetch){
 const chunks=String(token||'').split('.');if(chunks.length!==3)throw Error('Missing identity token');
 const [h,p,s]=chunks,header=JSON.parse(Buffer.from(h,'base64url').toString()),claims=JSON.parse(Buffer.from(p,'base64url').toString());
 if(header.alg!=='ES256'||typeof header.kid!=='string')throw Error('Unexpected identity signature');
 const jwks=await readJson(BASE+'/certs',{},fetcher),jwk=jwks.keys?.find(k=>k.kid===header.kid&&k.kty==='EC'&&k.crv==='P-256');
 if(!jwk||!verify('sha256',Buffer.from(h+'.'+p),{key:createPublicKey({key:jwk,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url')))throw Error('Invalid identity signature');
 const now=Math.floor(Date.now()/1000),aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(claims.iss!=='https://apis.roblox.com/oauth/'||!aud.includes(c.id)||(aud.length>1&&claims.azp!==c.id)||claims.nonce!==nonce||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||typeof claims.sub!=='string')throw Error('Invalid identity claims');
 return claims;
}
export async function exchange(code,flow,c,fetcher=fetch){
 const tokens=await readJson(BASE+'/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.id,client_secret:c.secret,grant_type:'authorization_code',code,code_verifier:flow.verifier,redirect_uri:c.redirect})},fetcher);
 if(typeof tokens.access_token!=='string')throw Error('Missing access token');
 const identity=await verifyIdentity(tokens.id_token,flow.nonce,c,fetcher);
 const info=await readJson(BASE+'/userinfo',{headers:{Authorization:'Bearer '+tokens.access_token}},fetcher);
 if(info.sub!==identity.sub)throw Error('Identity subject mismatch');
 // Only retain the minimal verified profile. Never store access/refresh tokens.
 return profileFrom(info);
}
