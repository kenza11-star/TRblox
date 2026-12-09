import workerURL from './code-worker.js?worker&url';
import {inspectGLB} from './asset-contract.js';
import {validateSource} from './code-engine.js';
export const SANDBOX_POLICY="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none'; img-src data: blob:; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
export function sandboxDocument(){return '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+SANDBOX_POLICY+'"></head><body><script>'+String.raw`
(()=>{let started=false;addEventListener('message',function(e){
 if(started||e.source!==parent||e.data?.kind!=='run')return;
 started=true;
 const {source,workerSource,token}=e.data, origin=e.origin;
 const relay=(data,transfer=[])=>parent.postMessage({token,...data},origin,transfer);
 let w,url;
 const clean=()=>{w?.terminate();if(url)URL.revokeObjectURL(url);};
 try{
   url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
   w=new Worker(url);
   w.onerror=err=>{relay({kind:'error',message:String(err.message||'Worker failed')});clean();};
   w.onmessage=ev=>{
     const d=ev.data;
     if(d?.kind==='result'&&d.bytes instanceof ArrayBuffer&&d.bytes.byteLength<=41943040){
       relay({kind:'result',bytes:d.bytes},[d.bytes]);clean();
     }else if(d?.kind==='error'){
       relay({kind:'error',message:String(d.message).slice(0,1000)});clean();
     }else if(d?.kind==='log')relay({kind:'log',text:String(d.text).slice(0,800)});
   };
   w.postMessage({source});
 }catch(err){relay({kind:'error',message:String(err.message||err)});clean();}
});})();
`+'</script></body></html>';}
let bundlePromise;
function loadBundle(){if(import.meta.env.DEV)throw Error('Code Studio runner requires the bundled production build (npm run build / preview).');return bundlePromise??=fetch(workerURL,{credentials:'omit',redirect:'error'}).then(r=>{if(!r.ok)throw Error('Code worker bundle unavailable');return r.text();}).catch(e=>{bundlePromise=null;throw e;});}
export function runCodeSandbox(source,onLog=()=>{}){
 validateSource(source);let frame,timer,done=false,listener,rejectRun,resolveRun,logs=0;const token=crypto.randomUUID();
 const clean=()=>{clearTimeout(timer);if(listener)window.removeEventListener('message',listener);frame?.remove();};
 const finish=(error,result)=>{if(done)return;done=true;clean();if(error)rejectRun(error);else resolveRun(result);};
 const promise=new Promise((resolve,reject)=>{resolveRun=resolve;rejectRun=reject;});
 timer=setTimeout(()=>finish(Error('Code timed out after 15 seconds; simplify loops or geometry.')),15000);
 void (async()=>{try{const workerSource=await loadBundle();if(done)return;frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('title','Isolated code generator');frame.hidden=true;frame.referrerPolicy='no-referrer';
 listener=e=>{if(done||e.source!==frame?.contentWindow||e.origin!=='null'||e.data?.token!==token)return;const d=e.data;if(d.kind==='log'){if(logs++<40)onLog(String(d.text).slice(0,800));}else if(d.kind==='error')finish(Error(String(d.message).slice(0,1000)));else if(d.kind==='result'){try{const meta=inspectGLB(d.bytes);finish(null,{bytes:d.bytes,meta});}catch(err){finish(err);}}};window.addEventListener('message',listener);frame.onload=()=>{if(!done)frame.contentWindow.postMessage({kind:'run',token,source,workerSource},'*');};frame.srcdoc=sandboxDocument();document.body.append(frame);}catch(e){finish(e);}})();
 return {promise,cancel:()=>finish(Error('Run stopped'))};
}
