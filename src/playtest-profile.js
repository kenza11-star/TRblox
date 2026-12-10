// Shared validated settings for imported avatars and optional arcade playtest.
export const DEFAULT_AVATAR={assetKey:'',clips:{},arena:false,waveSize:4};
export const CLIP_STATES=['Idle','Walk','Run','Jump','Fall','Land'];
export function validateAvatarProfile(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid avatar profile');
 for(const k of Object.keys(raw))if(!Object.hasOwn(DEFAULT_AVATAR,k))throw Error('Unsupported avatar field '+k);
 const p={...DEFAULT_AVATAR,...raw};
 if(typeof p.assetKey!=='string'||(p.assetKey!==''&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.assetKey)))throw Error('Invalid local asset ID');
 if(typeof p.arena!=='boolean'||!Number.isInteger(p.waveSize)||p.waveSize<1||p.waveSize>8)throw Error('Invalid arena settings');
 if(!p.clips||typeof p.clips!=='object'||Array.isArray(p.clips))throw Error('Invalid clip mapping');
 for(const [key,value] of Object.entries(p.clips))if(!CLIP_STATES.includes(key)||typeof value!=='string'||!value.trim()||value.length>80)throw Error('Invalid clip mapping');
 return structuredClone(p);
}
