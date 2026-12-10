import {characterRecipe} from './character-recipe.js';
export const CAMERA_MODES=['ThirdPerson','FirstPerson','Free'];
const colorKeys=['skin','hair','shirt','pants','boots','accent'];
const field=k=>'Character'+k[0].toUpperCase()+k.slice(1);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const hex=value=>'#'+value.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('');
export function actorProperties(raw={},camera='ThirdPerson',position=[0,0,0]){
 const r=characterRecipe(raw);if(!CAMERA_MODES.includes(camera)||!Array.isArray(position)||position.length!==3||position.some(x=>!Number.isFinite(x)||Math.abs(x)>98000))throw Error('Invalid playable character placement or camera mode');
 return {Position:position,Orientation:[0,0,0],Playable:true,CameraMode:camera,CharacterStyle:r.style,CharacterHairStyle:r.hairStyle,CharacterCape:r.cape,CharacterHelmet:r.helmet,...Object.fromEntries(colorKeys.map(k=>[field(k),rgb(r[k])]))};
}
export function actorRecipe(node){
 const p=node.properties||{},r={name:(node.name||'Character').slice(0,80),style:p.CharacterStyle||'stylized',hairStyle:p.CharacterHairStyle||'short',cape:p.CharacterCape??false,helmet:p.CharacterHelmet??false};
 for(const k of colorKeys)if(Array.isArray(p[field(k)]))r[k]=hex(p[field(k)]);
 return characterRecipe(r);
}
export function preferredActor(instances,selected=null){return instances.find(n=>n.id===selected&&n.className==='StudioActor')||instances.find(n=>n.className==='StudioActor'&&n.properties?.Playable===true)||null;}
export function activateActorOperations(instances,actorId,camera,request=null){if(!CAMERA_MODES.includes(camera))throw Error('Invalid camera mode');const a=instances.find(n=>n.id===actorId&&n.className==='StudioActor');if(!a)throw Error('Select a StudioActor');return [...instances.filter(n=>n.className==='StudioActor'&&n.id!==actorId&&n.properties?.Playable===true).map(n=>({type:'update',id:n.id,properties:{Playable:false}})),{type:'update',id:actorId,properties:{Playable:true,CameraMode:camera,...(request===null?{}:{ViewRequest:request})}}];}

export function viewRequestVersion(instances){return Math.max(0,...instances.filter(n=>n.className==='StudioActor').map(n=>Number.isInteger(n.properties?.ViewRequest)?n.properties.ViewRequest:0));}
export function pendingPlayerView(instances,seen){const n=preferredActor(instances);return n&&Number.isInteger(n.properties.ViewRequest)&&n.properties.ViewRequest>seen&&CAMERA_MODES.includes(n.properties.CameraMode)?{actorId:n.id,camera:n.properties.CameraMode,request:n.properties.ViewRequest}:null;}
