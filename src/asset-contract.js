export const MAX_GLB=40*1024*1024;
export function inspectGLB(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>MAX_GLB)throw Error('GLB must be 20 bytes–40 MiB');
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid GLB v2 header');
 const n=v.getUint32(12,true);if(n>buffer.byteLength-20||v.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB JSON chunk');
 let j;try{j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));}catch{throw Error('Invalid GLB JSON');}
 if(j.asset?.version!=='2.0')throw Error('Unsupported glTF version');
 for(const x of [...(j.buffers||[]),...(j.images||[])])if(x.uri&&!/^data:(?:image\/(?:png|jpeg|webp)|application\/(?:octet-stream|gltf-buffer));base64,/.test(x.uri))throw Error('External GLB resources are not allowed');
 if((j.nodes||[]).length>1500||(j.accessors||[]).length>10000||(j.images||[]).length>32||(j.animations||[]).length>100)throw Error('GLB exceeds preview complexity limit');
 let triangles=0;for(const m of j.meshes||[])for(const p of m.primitives||[]){const a=j.accessors?.[p.indices??p.attributes?.POSITION];if(!a||!Number.isSafeInteger(a.count)||a.count<0)throw Error('Invalid geometry accessor');triangles+=Math.ceil(a.count/3);}
 if(triangles>300000)throw Error('GLB exceeds 300,000 triangle preview budget');
 const unsupported=(j.extensionsRequired||[]).filter(x=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(x));if(unsupported.length)throw Error('Compressed GLB requires conversion: '+unsupported.join(', '));
 return {triangles,skins:(j.skins||[]).length,animations:(j.animations||[]).length,images:(j.images||[]).length,bytes:buffer.byteLength};
}
export function safeModelURL(raw){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||!/(^|\.)fal\.media$/.test(u.hostname))throw Error('Unsupported model URL');return u.href;}
