import {inspectGLB,MAX_GLB} from './asset-contract.js';
import {validateAvatarProfile} from './playtest-profile.js';
import {validatePlayerControls} from './player-controls.js';
export const MAX_ZIP=64*1024*1024;
const fail=s=>{throw Error(s);};
export function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
export async function extractAvatar(buffer,filename,quality='mobile'){
 if(!(buffer instanceof ArrayBuffer))fail('Invalid file');
 if(/\.glb$/i.test(filename)){inspectGLB(buffer);return {name:filename,buffer};}
 if(!/\.zip$/i.test(filename)||buffer.byteLength<22||buffer.byteLength>MAX_ZIP)fail('Choose a ZIP up to 64 MiB or a GLB up to 40 MiB');
 const v=new DataView(buffer),bytes=new Uint8Array(buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);let end=-1;
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)!==0||u16(end+6)!==0||u16(end+8)!==u16(end+10))fail('Unsupported ZIP directory');
 const count=u16(end+10),start=u32(end+16),size=u32(end+12);if(count>1024||start+size!==end)fail('ZIP directory exceeds limits');
 const entries=[];let p=start;
 for(let i=0;i<count;i++){if(p+46>end||u32(p)!==0x02014b50)fail('Invalid ZIP entry');const len=u16(p+28),extra=u16(p+30),comment=u16(p+32),next=p+46+len+extra+comment;if(next>end)fail('Invalid ZIP entry length');
 const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+len)),base=name.split('/').at(-1).toLowerCase();
 if(/^humanoid_(mobile|low|medium|high)\.glb$/.test(base))entries.push({name,base,flags:u16(p+8),method:u16(p+10),crc:u32(p+16),compressed:u32(p+20),length:u32(p+24),offset:u32(p+42)});p=next;}
 if(p!==end)fail('Invalid ZIP directory size');
 const entry=entries.find(e=>e.base==='humanoid_'+quality+'.glb')??entries.find(e=>e.base==='humanoid_mobile.glb')??entries.find(e=>e.base==='humanoid_low.glb')??entries[0];
 if(!entry)fail('No humanoid GLB found. Import the character GLB directly.');
 const {offset,length,compressed,method,flags,crc}=entry;if(length<20||length>MAX_GLB||compressed<1||offset+30>start||(flags&1)||![0,8].includes(method))fail('Unsupported or oversized avatar entry');
 if(u32(offset)!==0x04034b50||u16(offset+8)!==method||(u16(offset+6)&1))fail('Invalid local ZIP entry');
 const from=offset+30+u16(offset+26)+u16(offset+28);if(from+compressed>start)fail('ZIP entry outside file');
 const localName=new TextDecoder().decode(bytes.subarray(offset+30,offset+30+u16(offset+26)));if(localName!==entry.name)fail('ZIP names do not match');
 const payload=bytes.subarray(from,from+compressed);let out;
 if(method===0){if(payload.length!==length)fail('ZIP size mismatch');out=payload.slice();}
 else{const reader=new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();out=new Uint8Array(length);let at=0;try{while(true){const {done,value}=await reader.read();if(done)break;if(at+value.length>length){await reader.cancel();fail('ZIP expanded beyond expected size');}out.set(value,at);at+=value.length;}if(at!==length)fail('ZIP size mismatch');}finally{reader.releaseLock();}}
 if(crc32(out)!==crc)fail('ZIP integrity check failed');inspectGLB(out.buffer);return {name:entry.base,buffer:out.buffer};
}
export function avatarSettings(assetKey,clips,{arena=true}={}){
 const names=new Set(clips.map(c=>c.name));const choose=(...options)=>options.find(n=>names.has(n));
 const mapping={Idle:choose('Idle','Idle_Breathing'),Walk:choose('Walk','Cinematic_Walk'),Run:choose('Run','Sprint'),Jump:choose('Jump_Start','Jump'),Fall:choose('Fall','Jump_Air')};
 const mapped=Object.fromEntries(Object.entries(mapping).filter(([,v])=>v));
 const labels=[['Scan','Scan'],['Focus_Mode','Focus'],['Serious_Mode','Serious'],['Power_On','Power on'],['Power_Off','Power off'],['Wave','Wave'],['Inspect_Environment','Inspect'],['Sit','Sit']];
 const abilities=labels.filter(([clip])=>names.has(clip)).map(([animation,label])=>{const clip=clips.find(c=>c.name===animation),duration=Math.max(.15,Math.min(5,Number.isFinite(clip.duration)?clip.duration:1));return {type:'Animation',animation,label,duration,cooldown:Math.max(.5,duration+.25)};});
 return {AvatarProfile:validateAvatarProfile({assetKey,clips:mapped,arena,waveSize:4}),PlayerControls:validatePlayerControls({jump:true,sprint:true,abilities})};
}
export function avatarOperations(project,settings,id=()=>crypto.randomUUID()){
 const ws=project.scene.instances.find(n=>n.service&&n.className==='Workspace');if(!ws)fail('Workspace not found');
 if(project.scene.instances.some(n=>!n.service))fail('Project is not empty; import through an existing actor instead');
 const actorId=id();return {actorId,operations:[{type:'create',id:id(),parentId:ws.id,className:'Part',name:'Arena floor',properties:{Position:[0,-.5,0],Size:[80,1,80],Color:[.23,.25,.28],Material:'Concrete',Anchored:true,CanCollide:true}},{type:'create',id:actorId,parentId:ws.id,className:'StudioActor',name:'Noid',properties:{Position:[0,0,0],Playable:true,CameraMode:'ThirdPerson',CharacterStyle:'robot',...settings}}]};
}
