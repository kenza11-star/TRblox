// Declarative, bounded character controls. No arbitrary script execution.
export const ABILITY_TYPES=['Fire','Aura','Dash','Animation'];
export const ABILITY_KEYS=['1','2','3','4','f','g','r','t'];
export const DEFAULT_CONTROLS={jump:true,sprint:true,walkSpeed:16,runSpeed:23,jumpHeight:5,airJumps:0,abilities:[]};
const object=(x,name)=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid '+name);return x;};
const fields=(x,allowed)=>{for(const k of Object.keys(x))if(!allowed.includes(k))throw Error('Unsupported field '+k);};
const number=(x,min,max,name)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error('Invalid '+name);return x;};
const text=(x,max,name)=>{if(typeof x!=='string'||!x.trim()||x.length>max||/[\u0000-\u001f\u007f]/.test(x))throw Error('Invalid '+name);return x.trim();};
export function validatePlayerControls(raw={}){
 object(raw,'controls');fields(raw,Object.keys(DEFAULT_CONTROLS));
 const c={...DEFAULT_CONTROLS,...raw};
 for(const k of ['jump','sprint'])if(typeof c[k]!=='boolean')throw Error('Invalid '+k);
 number(c.walkSpeed,2,30,'walkSpeed');number(c.runSpeed,c.walkSpeed,40,'runSpeed');number(c.jumpHeight,1,14,'jumpHeight');number(c.airJumps,0,2,'airJumps');if(!Number.isInteger(c.airJumps))throw Error('Invalid airJumps');
 if(!Array.isArray(c.abilities)||c.abilities.length>8)throw Error('Maximum eight abilities');
 const seen=new Set();
 c.abilities=c.abilities.map((a,i)=>{object(a,'ability');fields(a,['type','label','key','cooldown','duration','color','animation']);
 if(!ABILITY_TYPES.includes(a.type))throw Error('Unsupported ability type');
 const key=a.key??ABILITY_KEYS[i];if(!ABILITY_KEYS.includes(key)||seen.has(key))throw Error('Invalid or duplicate ability key');seen.add(key);
 const color=a.color??(a.type==='Fire'?'#ff8a32':'#67c7ff');if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid ability color');
 const duration=number(a.duration??(a.type==='Dash'?.3:1.2),.15,a.type==='Dash'?.65:5,'duration');
 const cooldown=number(a.cooldown??3,Math.max(.5,duration),30,'cooldown');
 const animation=a.animation??'';if(typeof animation!=='string'||animation.length>80||/[\u0000-\u001f\u007f]/.test(animation))throw Error('Invalid animation name');if(a.type==='Animation'&&!animation.trim())throw Error('Animation ability requires a clip name');
 return {type:a.type,label:text(a.label??a.type,24,'label'),key,color,duration,cooldown,animation:animation.trim()};});
 return c;
}
export class AbilityClock{
 constructor(abilities){this.abilities=abilities;this.remaining=new Map();this.active=null;}
 trigger(key){const a=this.abilities.find(x=>x.key===key);if(!a||this.active||this.left(key)>0)return null;this.active={ability:a,remaining:a.duration};this.remaining.set(key,a.cooldown);return a;}
 left(key){return this.remaining.get(key)||0;}
 tick(dt){dt=Math.max(0,Number.isFinite(dt)?dt:0);for(const [k,t] of this.remaining)this.remaining.set(k,Math.max(0,t-dt));if(this.active){this.active.remaining-=dt;if(this.active.remaining<=0)this.active=null;}}
 clear(){this.active=null;this.remaining.clear();}
}
