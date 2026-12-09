const LAST='trblox-last-cloud-project-v1';
export function rememberProject(id,storage=globalThis.localStorage){try{if(typeof id==='string'&&id)storage.setItem(LAST,id);}catch{}}
export function preferredProject(rows,storage=globalThis.localStorage){let id;try{id=storage.getItem(LAST);}catch{}return rows.find(r=>r.id===id)||rows[0]||null;}
export async function storageStatus(storage=globalThis.navigator?.storage){if(!storage)return {persistent:false,usage:0,quota:0};try{const e=await storage.estimate();return {persistent:!!await storage.persisted?.(),usage:e.usage||0,quota:e.quota||0};}catch{return {persistent:false,usage:0,quota:0};}}
export async function requestPersistentStorage(storage=globalThis.navigator?.storage){try{return !!(await storage?.persisted?.()||await storage?.persist?.());}catch{return false;}}
