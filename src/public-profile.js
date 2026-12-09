const KEY='trblox-public-username';
export function savedUsername(){try{return localStorage.getItem(KEY)||'';}catch{return '';}}
export function saveUsername(name){try{if(name)localStorage.setItem(KEY,name);else localStorage.removeItem(KEY);}catch{}}
export async function fetchPublicProfile(username){
 const r=await fetch('/api/roblox?action=public-profile&username='+encodeURIComponent(username),{cache:'no-store',signal:AbortSignal.timeout(25000)});
 const d=await r.json().catch(()=>null);if(!r.ok||!d?.profile)throw Error(d?.error||'Profile service unavailable');
 return d.profile;
}
