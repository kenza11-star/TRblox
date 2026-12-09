export const BACKEND='https://3ditorblox.vercel.app';
export class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
export class StudioAPI{
 #token='';
 connect(token){if(typeof token!=='string'||token.trim().length<32)throw Error('Masukkan STUDIO_AUTH_TOKEN');this.#token=token.trim();}
 disconnect(){this.#token='';}
 async call(action,args={}){
  if(!this.#token)throw Error('Belum terhubung');
  const r=await fetch(BACKEND+'/api/studio',{method:'POST',headers:{Authorization:'Bearer '+this.#token,'Content-Type':'application/json'},body:JSON.stringify({action,args}),signal:AbortSignal.timeout(30000)});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data?.ok)throw new ApiError(r.status,data?.error?.message||'HTTP '+r.status);
  return data.data;
 }
}
export function download(name,data,type='application/json'){const u=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
