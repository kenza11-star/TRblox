import {BASE,random,challenge,seal,unseal,config,exchange,readJson,cdnUrl,assetUrl} from '../server/roblox-auth.js';
import {lookupPublicProfile} from '../server/public-profile.js';
import {avatarConfig,publicAvatarManifest,publicAssetTicket} from '../server/public-avatar.js';
const FLOW='__Host-trblox-flow',SESSION='__Host-trblox-profile';
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x.length===2));}
const cookie=(name,value,age)=>name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
function json(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data));}
function done(res,ok){res.statusCode=200;res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>TRblox account</title><body style="font:16px system-ui;background:#202123;color:#eee;padding:24px"><h2>'+(ok?'Roblox account connected':'Roblox login was not completed')+'</h2><p>Return to your original TRblox tab. Your editor remains unchanged.</p><button onclick="window.close()">Close this tab</button> <a style="color:#9bc7ff" href="/">Open TRblox</a></body>');}
function redirect(res,to){res.statusCode=302;res.setHeader('Location',to);res.end();}
async function bounded(res,max){const declared=Number(res.headers.get('content-length'));if(declared>max)throw Error('Avatar asset too large');const reader=res.body.getReader();let n=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('Avatar asset too large');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}return Buffer.concat(chunks);}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
 let action='';
 try{
 const url=new URL(req.url,'https://t-rblox.vercel.app');action=url.searchParams.get('action')||'session';
 // The built-in Classic R6 player requires no external avatar assets or key.
 if(['public-avatar','public-avatar-asset','avatar','asset'].includes(action))return json(res,410,{error:'External avatar loader disabled; use the built-in classic character'});
 if(action==='public-profile'&&req.method==='GET'){
  // Public profile lookup never issues an authentication session.
  try{const profile=await lookupPublicProfile(url.searchParams.get('username'));return json(res,200,{profile:{...profile,avatar3dEnabled:false}});}catch(e){return json(res,e.status===400||e.status===404?e.status:502,{error:e.status===400||e.status===404?e.message:'Roblox public profile service unavailable'});}
 }
 if(action==='public-avatar'&&req.method==='GET'){
 try{return json(res,200,await publicAvatarManifest(url.searchParams.get('userId'),avatarConfig()));}catch(e){return json(res,e.status||502,{error:e.status?e.message:'Roblox 3D avatar service unavailable'});}
 }
 if(action==='public-avatar-asset'&&req.method==='GET'){
 const a=publicAssetTicket(url.searchParams.get('ticket'),avatarConfig());if(!a)return json(res,403,{error:'Invalid or expired avatar asset ticket'});
 const r=await fetch(a.url,{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)return json(res,502,{error:'Avatar CDN HTTP '+r.status});
 const body=await bounded(r,4_000_000);let mime='text/plain; charset=utf-8';
 if(a.kind==='texture'){if(body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';else if(body[0]===255&&body[1]===216)mime='image/jpeg';else if(body.toString('ascii',0,4)==='RIFF'&&body.toString('ascii',8,12)==='WEBP')mime='image/webp';else return json(res,502,{error:'Unsupported avatar texture format'});}
 res.setHeader('Content-Type',mime);res.statusCode=200;return res.end(body);
 }
 const c=config(),cs=cookies(req);
 if(action==='session'&&req.method==='GET'){const session=c?unseal(cs[SESSION],c.key,'profile'):null;return json(res,200,{configured:!!c,profile:session?.profile||null,avatarConfigured:!!process.env.ROBLOX_AVATAR_API_KEY});}
 if(!c)return json(res,503,{error:'Roblox OAuth is not configured on this deployment'});
 if(action==='login'&&req.method==='GET'){
 const state=random(),verifier=random(),nonce=random();res.setHeader('Set-Cookie',cookie(FLOW,seal({type:'flow',state,verifier,nonce,exp:Date.now()+600000},c.key),600));
 return redirect(res,BASE+'/authorize?'+new URLSearchParams({client_id:c.id,redirect_uri:c.redirect,scope:'openid profile',response_type:'code',state,nonce,code_challenge:challenge(verifier),code_challenge_method:'S256'}));
 }
 if(action==='callback'&&req.method==='GET'){
 res.setHeader('Set-Cookie',cookie(FLOW,'',0));const flow=unseal(cs[FLOW],c.key,'flow'),code=url.searchParams.get('code');
 if(!flow||flow.state!==url.searchParams.get('state')||!code||url.searchParams.has('error'))return done(res,false);
 const profile=await exchange(code,flow,c);
 res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,seal({type:'profile',profile,exp:Date.now()+3600000},c.key),3600)]);return done(res,true);
 }
 if(action==='logout'&&req.method==='POST'){
 if(req.headers.origin!==c.origin)return json(res,403,{error:'Origin rejected'});
 res.setHeader('Set-Cookie',[cookie(SESSION,'',0),cookie(FLOW,'',0)]);return json(res,200,{ok:true});
 }
 const session=unseal(cs[SESSION],c.key,'profile');if(!session)return json(res,401,{error:'Roblox sign-in required'});
 if(action==='avatar'&&req.method==='GET'){
 const key=process.env.ROBLOX_AVATAR_API_KEY;if(!key)return json(res,503,{error:'3D avatar API key not configured'});
 const p=session.profile;let id=p.id;
 // Use verified profile URL when supplied; do not accept arbitrary user IDs from the client.
 if(p.profile)id=p.profile.match(/users\/(\d+)\/profile$/)[1];
 const v=await readJson('https://thumbnails.roblox.com/v1/users/avatar-3d?'+new URLSearchParams({userId:id}),{headers:{'x-api-key':key}});
 if(v.state!=='Completed'||!cdnUrl(v.imageUrl))return json(res,409,{error:'Roblox avatar not ready or unavailable: '+String(v.state||'Unknown')});
 const manifest=await readJson(cdnUrl(v.imageUrl));
 if(!assetUrl(manifest.obj)||!assetUrl(manifest.mtl)||!Array.isArray(manifest.textures)||manifest.textures.length>24||manifest.textures.some(x=>!assetUrl(x)))return json(res,502,{error:'Unsupported avatar manifest'});
 const items=[manifest.obj,manifest.mtl,...manifest.textures];const exp=Date.now()+300000;
 const asset=(name,type)=>'/api/roblox?action=asset&ticket='+encodeURIComponent(seal({type:'asset',kind:type,url:assetUrl(name),user:p.id,exp},c.key));
 return json(res,200,{obj:asset(manifest.obj,'obj'),mtl:asset(manifest.mtl,'mtl'),textures:manifest.textures.map(name=>({name:name.split('/').at(-1),url:asset(name,'texture')}))});
 }
 if(action==='asset'&&req.method==='GET'){
 const a=unseal(url.searchParams.get('ticket'),c.key,'asset');if(!a||a.user!==session.profile.id||!cdnUrl(a.url))return json(res,403,{error:'Invalid avatar asset ticket'});
 const r=await fetch(a.url,{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Avatar asset unavailable');
 const body=await bounded(r,3_500_000);let mime='text/plain; charset=utf-8';
 if(a.kind==='texture'){if(body.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))mime='image/png';else if(body[0]===255&&body[1]===216)mime='image/jpeg';else return json(res,502,{error:'Unsupported texture format'});}
 res.statusCode=200;res.setHeader('Content-Type',mime);return res.end(body);
 }
 return json(res,404,{error:'Unknown account action'});
 }catch(e){if(action==='callback')return done(res,false);return json(res,502,{error:'Roblox service unavailable or configuration invalid'});}
}
