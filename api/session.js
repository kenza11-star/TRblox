// Same-origin authentication bridge. Never expose Studio credentials to JavaScript storage.
const UPSTREAM='https://3ditorblox.vercel.app/api/studio',COOKIE='__Host-trblox-session',AGE=90*24*60*60;
export function validToken(s){return typeof s==='string'&&s.length>=32&&s.length<=512&&/^[\x21-\x7e]+$/.test(s);}
export function cookieToken(headers){const matches=String(headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(matches.length!==1)return '';try{const raw=matches[0].slice(COOKIE.length+1);if(!/^[a-zA-Z0-9_-]+$/.test(raw))return '';const token=Buffer.from(raw,'base64url').toString('utf8');return validToken(token)?token:'';}catch{return '';}}
export function sessionCookie(token=''){return COOKIE+'='+(token?Buffer.from(token).toString('base64url'):'')+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(token?AGE:0);}
export function sameOrigin(headers){const host=headers.host,origin=headers.origin;return typeof host==='string'&&typeof origin==='string'&&origin==='https://'+host&&(!headers['sec-fetch-site']||headers['sec-fetch-site']==='same-origin');}
function send(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store, private');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(data));}
const error=(res,status,message)=>send(res,status,{ok:false,error:{message}});
export default async function handler(req,res){
 if(req.method!=='POST')return error(res,405,'Method not allowed');
 if(!sameOrigin(req.headers)||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return error(res,403,'Same-origin JSON required');
 try{let body=req.body;if(typeof body==='string')body=JSON.parse(body);if(!body||typeof body!=='object'||Array.isArray(body))return error(res,400,'JSON object required');if(Buffer.byteLength(JSON.stringify(body))>3_000_000)return error(res,413,'Request too large');
 const op=body.op;if(op==='logout'){res.setHeader('Set-Cookie',sessionCookie());return send(res,200,{ok:true,data:true});}
 const token=op==='login'?body.token:cookieToken(req.headers);if(!validToken(token))return error(res,401,'Studio login required');
 if(!['login','call'].includes(op))return error(res,400,'Unknown session operation');
 const action=op==='login'?'capabilities':body.action,args=op==='login'?{}:body.args??{};
 if(typeof action!=='string'||!args||typeof args!=='object'||Array.isArray(args))return error(res,400,'Invalid Studio request');
 const r=await fetch(UPSTREAM,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,args}),redirect:'error',signal:AbortSignal.timeout(28000)});
 const data=await r.json().catch(()=>null);
 // A delayed 401 from an old token must not overwrite a newer successful login cookie.
 if(r.status===401)return error(res,401,'Studio login invalid or expired');
 if(!data||typeof data!=='object')return error(res,502,'Studio backend returned an invalid response');
 if(op==='login'&&r.ok&&data.ok===true){res.setHeader('Set-Cookie',sessionCookie(token));}
 return send(res,r.status,data);
 }catch(e){return error(res,e instanceof SyntaxError?400:502,e instanceof SyntaxError?'Invalid JSON':'Studio connection failed. Try again.');}
}
