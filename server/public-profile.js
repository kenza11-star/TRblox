import {readJson,cdnUrl} from './roblox-auth.js';
export function normalizeUsername(value){
 if(typeof value!=='string')return null;
 const s=value.trim().replace(/^@/,'');
 return /^[A-Za-z0-9_]{3,20}$/.test(s)?s:null;
}
const HEX=/^#?[0-9a-fA-F]{6}$/;
export function bodyColors(avatar){
 const source=avatar?.bodyColors;if(!source||typeof source!=='object')return null;
 const result={};
 for(const k of ['headColor','torsoColor','leftArmColor','rightArmColor','leftLegColor','rightLegColor']){
 const v=source[k+'3']??source[k];if(typeof v==='string'&&HEX.test(v))result[k]='#'+v.replace(/^#/,'').toLowerCase();
 }
 return Object.keys(result).length?result:null;
}
export async function lookupPublicProfile(username,fetcher=fetch){
 const name=normalizeUsername(username);if(!name)throw Object.assign(Error('Enter a valid Roblox username'),{status:400});
 const result=await readJson('https://users.roblox.com/v1/usernames/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usernames:[name],excludeBannedUsers:true})},fetcher);
 const u=result.data?.find(x=>typeof x.name==='string'&&x.name.toLowerCase()===name.toLowerCase());
 if(!u||!Number.isSafeInteger(u.id)||u.id<=0)throw Object.assign(Error('Roblox username not found'),{status:404});
 const id=String(u.id),q=new URLSearchParams({userIds:id,size:'150x150',format:'Png',isCircular:'false'});
 const [head,body,avatar]=await Promise.allSettled([
 readJson('https://thumbnails.roblox.com/v1/users/avatar-headshot?'+q,{},fetcher),
 readJson('https://thumbnails.roblox.com/v1/users/avatar?'+new URLSearchParams({userIds:id,size:'420x420',format:'Png',isCircular:'false'}),{},fetcher),
 readJson('https://avatar.roblox.com/v2/avatar/users/'+id+'/avatar',{},fetcher)
 ]);
 function picture(r){const row=r.status==='fulfilled'&&r.value?.data?.find(x=>String(x.targetId)===id);return row&&row.state==='Completed'?cdnUrl(row.imageUrl):null;}
 return {id,username:u.name,displayName:typeof u.displayName==='string'?u.displayName:u.name,picture:picture(head),avatarPicture:picture(body),colors:avatar.status==='fulfilled'?bodyColors(avatar.value):null,publicOnly:true};
}
