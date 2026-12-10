export const BACKEND='https://3ditorblox.vercel.app';
export class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
export class StudioAPI{
 constructor({fetcher=(...args)=>globalThis.fetch(...args)}={}){this.fetcher=fetcher;this.generation=0;}
 invalidate(){this.generation++;}
 async request(body){const generation=this.generation;const r=await this.fetcher('/api/session',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});const data=await r.json().catch(()=>null);if(generation!==this.generation)throw new ApiError(0,'Session changed; request discarded');if(!r.ok||!data?.ok){const e=new ApiError(r.status,data?.error?.message||'HTTP '+r.status);if(r.status===401&&body.op==='call')this.onUnauthorized?.();throw e;}return data.data;}
 login(token){if(typeof token!=='string'||token.trim().length<32)throw Error('Masukkan STUDIO_AUTH_TOKEN');this.invalidate();return this.request({op:'login',token:token.trim()});}
 disconnect(){this.invalidate();return this.request({op:'logout'});}
 call(action,args={}){return this.request({op:'call',action,args});}
}
export function download(name,data,type='application/json'){const u=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);}
