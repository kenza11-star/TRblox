import {makeProject} from './model.js';
import {mapDocument,MAP_JSON_LIMIT} from './map-package.js';
// Strict, deliberately limited interchange. No external fetch, XML entities, or source execution.
const classes=new Set(['Folder','Model','Part','WedgePart','SpawnLocation','Script','LocalScript','ModuleScript']);
const mats={256:'Plastic',272:'SmoothPlastic',288:'Neon',512:'Wood',528:'WoodPlanks',784:'Marble',800:'Slate',816:'Concrete',832:'Granite',848:'Brick',864:'Pebble',880:'Cobblestone',896:'Rock',912:'Sandstone',788:'Basalt',1088:'Metal',1056:'DiamondPlate',1040:'CorrodedMetal',1072:'Foil',1280:'Grass',1296:'Sand',1312:'Fabric',1328:'Snow',1344:'Mud',1360:'Ground',1568:'Glass',1536:'Ice'};
const shape={0:'Ball',1:'Block',2:'Cylinder'};
const children=(e,t)=>Array.from(e?.children||[]).filter(n=>n.tagName===t);
const get=(e,k)=>Array.from(e?.children||[]).find(n=>n.getAttribute('name')===k);
function numeric(e,min,max){if(!e||!e.textContent.trim())throw Error('Missing numeric property');const v=Number(e.textContent);if(!Number.isFinite(v)||v<min||v>max)throw Error('Native property outside supported range');return v;}
function vector(e,keys,min,max){return keys.map(k=>numeric(children(e,k)[0],min,max));}
function boolean(e){if(e.textContent==='true')return true;if(e.textContent==='false')return false;throw Error('Invalid native boolean');}
export function orientationFromMatrix(m){
 const clamp=x=>Math.max(-1,Math.min(1,x));const x=Math.asin(clamp(-m[5]));let y,z;
 if(Math.abs(m[5])<0.9999999){y=Math.atan2(m[2],m[8]);z=Math.atan2(m[3],m[4]);}
 else{y=Math.atan2(-m[6],m[0]);z=0;}
 return [x,y,z].map(v=>v*180/Math.PI);
}
export function readNativeRbxlx(xml,filename){
 if(typeof xml!=='string'||new TextEncoder().encode(xml).byteLength>MAP_JSON_LIMIT||/<!\s*(DOCTYPE|ENTITY)/i.test(xml))throw Error('Unsupported or oversized native XML');
 const dom=new DOMParser().parseFromString(xml,'application/xml');if(dom.querySelector('parsererror')||dom.documentElement.tagName!=='roblox')throw Error('Invalid RBXLX XML');
 const project=makeProject(filename.replace(/\.rbxlx$/i,'').trim().slice(0,100)||'Native map'),ns=project.scene.instances;
 const roots=new Map(ns.map(n=>[n.className,n.id])),warnings=new Map();let visited=0;
 const warn=k=>warnings.set(k,(warnings.get(k)||0)+1);
 function walk(item,parent,depth){
  if(++visited>3000||depth>90)throw Error('Native map exceeds supported hierarchy limits');
  const cls=item.getAttribute('class'),pr=children(item,'Properties')[0],name=(get(pr,'Name')?.textContent||cls||'Instance').slice(0,100);
  if(!classes.has(cls)){warn('Skipped class '+(cls||'unknown'));return;}
  const p={};if(['Part','WedgePart','SpawnLocation'].includes(cls)){
   const cf=get(pr,'CFrame'),size=get(pr,'size')||get(pr,'Size');if(!cf||!size)throw Error('Part lacks CFrame or size: '+name);
   p.Position=vector(cf,['X','Y','Z'],-100000,100000);p.Size=vector(size,['X','Y','Z'],.05,2048);
   const m=vector(cf,['R00','R01','R02','R10','R11','R12','R20','R21','R22'],-1.0001,1.0001);p.Orientation=orientationFromMatrix(m);
   const co=get(pr,'Color3uint8')||get(pr,'Color');if(co){if(co.tagName==='Color3uint8'){const v=numeric(co,0,4294967295);if(!Number.isInteger(v))throw Error('Invalid packed color');p.Color=[(v>>>16)&255,(v>>>8)&255,v&255].map(x=>x/255);}else if(co.tagName==='Color3')p.Color=vector(co,['R','G','B'],0,1);else warn('Unsupported color encoding');}
   const mat=get(pr,'Material');if(mat){const v=mats[mat.textContent.trim()];if(v)p.Material=v;else warn('Unsupported material');}
   for(const k of ['Anchored','CanCollide','CastShadow']){const q=get(pr,k);if(q)p[k]=boolean(q);}
   for(const k of ['Transparency','Reflectance']){const q=get(pr,k);if(q)p[k]=numeric(q,0,1);}
   if(cls==='Part'){const q=get(pr,'shape')||get(pr,'Shape');if(q){const v=shape[q.textContent.trim()];if(v)p.Shape=v;else warn('Unsupported part shape');}}
   if(cls==='SpawnLocation'){const q=get(pr,'Neutral');if(q)p.Neutral=boolean(q);const d=get(pr,'Duration');if(d)p.Duration=numeric(d,0,300);}
  }else if(cls.endsWith('Script')){const src=get(pr,'Source')?.textContent||'';if(src.length>100000)throw Error('Script source exceeds supported limit');p.Source=src;if(cls!=='ModuleScript')p.Disabled=true;}
  if(ns.length>=3000)throw Error('Maximum 3000 instances');
  const id=crypto.randomUUID();ns.push({id,className:cls,name,parentId:parent,service:false,properties:p});
  for(const c of children(item,'Item'))walk(c,id,depth+1);
 }
 for(const item of children(dom.documentElement,'Item')){const cls=item.getAttribute('class');if(roots.has(cls)){for(const child of children(item,'Item'))walk(child,roots.get(cls),0);}else warn('Skipped top-level '+(cls||'unknown'));}
 if(ns.length===roots.size)throw Error('No supported map objects found');
 return {doc:mapDocument(project),assets:new Map(),missing:[],warnings:['Subset import: only basic geometry, hierarchy and script text. Terrain, meshes, advanced properties and native effects do not transfer.',...Array.from(warnings,([k,n])=>k+': '+n)]};
}
