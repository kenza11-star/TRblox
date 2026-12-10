// Explicit, local operator bridge. No credential persistence, cloud runtime relay or arbitrary tools.
import {writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [command,arg,extra]=process.argv.slice(2);
const CLOUD='https://3ditorblox.vercel.app/api/studio';
async function json(url,token,body,headers={}){
 if(!token||/\s/.test(token))throw Error('Set the appropriate token in the environment');
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json',...headers},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(150000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 return {body:r.status===202||r.status===204?null:await r.json(),headers:r.headers};
}
async function local(tool,args={}){
 const port=Number(process.env.RUSTUDIO_MCP_PORT||44755);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid local MCP port');
 const url='http://127.0.0.1:'+port+'/mcp',token=process.env.RUSTUDIO_MCP_TOKEN;
 const init=await json(url,token,{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'TRblox native bridge',version:'1.0.0'}}});
 if(!init.body?.result)throw Error('MCP initialization failed');
 const headers={'MCP-Protocol-Version':init.body.result.protocolVersion};
 const sid=init.headers.get('mcp-session-id');if(sid)headers['MCP-Session-Id']=sid;
 await json(url,token,{jsonrpc:'2.0',method:'notifications/initialized'},headers);
 try{
 const result=await json(url,token,{jsonrpc:'2.0',id:2,method:'tools/call',params:{name:tool,arguments:args}},headers);
 if(result.body?.error||!result.body?.result||result.body.result.isError)throw Error('Rustudio rejected request: '+JSON.stringify(result.body?.error||result.body?.result?.content||{}).slice(0,1000));
 return result.body.result;
 }finally{if(sid)await fetch(url,{method:'DELETE',headers:{Authorization:'Bearer '+token,...headers},redirect:'error',signal:AbortSignal.timeout(5000)}).catch(()=>{});}
}
try{
 if(command==='pull'){
  if(!arg||!extra)throw Error('Usage: pull PROJECT_ID NEW_FILE.rbxlx');
  if(!extra.toLowerCase().endsWith('.rbxlx'))throw Error('Use .rbxlx extension');
  const r=await json(CLOUD,process.env.STUDIO_AUTH_TOKEN,{action:'native_sync_pull',args:{projectId:arg}});
  const d=r.body?.data;if(!r.body?.ok||!d?.changed||d.projectId!==arg||typeof d.xml!=='string')throw Error('Invalid cloud export');
  if(Buffer.byteLength(d.xml)!==d.bytes||createHash('sha256').update(d.xml).digest('hex')!==d.sha256)throw Error('Export checksum mismatch');
  await writeFile(resolve(extra),d.xml,{flag:'wx',mode:0o600});
  console.log(JSON.stringify({file:resolve(extra),revision:d.revision,warnings:d.compatibility?.warnings},null,2));
 }else if(command==='open'){
  if(!arg||extra!=='--confirm'||!arg.toLowerCase().endsWith('.rbxlx'))throw Error('Usage: open FILE.rbxlx --confirm');
  const file=resolve(arg);await readFile(file);console.log(JSON.stringify(await local('open_place',{file,discard_changes:false}),null,2));
 }else if(command==='status')console.log(JSON.stringify(await local('session_info'),null,2));
 else if(command==='output')console.log(JSON.stringify(await local('read_output',{limit:100}),null,2));
 else if(command==='play'&&arg==='--confirm')console.log(JSON.stringify(await local('play',{mode:'play'}),null,2));
 else if(command==='stop'&&arg==='--confirm')console.log(JSON.stringify(await local('stop'),null,2));
 else throw Error('Commands: pull PROJECT_ID NEW_FILE.rbxlx | open FILE.rbxlx --confirm | status | output | play --confirm | stop --confirm');
}catch(e){console.error(e.message);process.exitCode=1;}
