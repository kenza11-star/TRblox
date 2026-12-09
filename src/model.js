import {validateSequences} from './timeline.js';
import {ADVANCED,AUDIO_FIELDS,advancedDefaults,advancedParent,validateAdvanced,validateAdvancedScene} from './advanced.js';
import {PART_EXT,EXT_CLASSES,extensionFields,extDefaults,validateExt} from './visual-contract.js';
export const SERVICES=['Workspace','Lighting','ReplicatedStorage','ServerStorage','ServerScriptService','StarterGui','StarterPack','StarterPlayer','SoundService'];
export const PARTS=['Part','WedgePart','SpawnLocation'];
export const SCRIPTS=['Script','LocalScript','ModuleScript'];
export const MATERIALS=['Plastic','SmoothPlastic','Neon','Wood','WoodPlanks','Marble','Slate','Concrete','Granite','Brick','Pebble','Cobblestone','Rock','Sandstone','Basalt','Metal','DiamondPlate','CorrodedMetal','Foil','Grass','Sand','Fabric','Snow','Mud','Ground','Glass','Ice'];
export const CLASSES=[...PARTS,'Model','Folder',...SCRIPTS,'Attachment','PointLight','SpotLight','SurfaceLight','Sound','Decal','SpecialMesh',...Object.keys(EXT_CLASSES),...Object.keys(ADVANCED)];
export const uid=()=>globalThis.crypto.randomUUID();
export const clone=x=>structuredClone(x);
export const isPart=n=>!!n&&PARTS.includes(n.className);
export const root=(p,c='Workspace')=>p?.scene.instances.find(n=>n.service&&n.className===c);
export function defaults(cls){
 if(Object.hasOwn(EXT_CLASSES,cls))return extDefaults(EXT_CLASSES[cls]);
 if(Object.hasOwn(ADVANCED,cls))return advancedDefaults(cls);
 if(PARTS.includes(cls))return {Position:[0,2,0],Orientation:[0,0,0],Size:[4,1,2],Color:[.64,.64,.64],Material:'Plastic',Anchored:true,CanCollide:true,Transparency:0,Reflectance:0,CastShadow:true,...(cls==='Part'?{Shape:'Block'}:cls==='SpawnLocation'?{Neutral:true,Duration:0}:{})};
 if(SCRIPTS.includes(cls))return cls==='ModuleScript'?{Source:'return {}'}:{Source:'',Disabled:true};
 if(cls==='Attachment')return {Position:[0,0,0],Orientation:[0,0,0]};
 if(cls.endsWith('Light'))return {Color:[1,1,1],Brightness:1,Range:12,Enabled:true,Shadows:false,...(cls==='PointLight'?{}:{Angle:45})};
 if(cls==='Sound')return {Volume:.5,Looped:false,PlaybackSpeed:1,...Object.fromEntries(Object.entries(AUDIO_FIELDS).map(([k,d])=>[k,d.default]))};
 if(cls==='Decal')return {Transparency:0};
 if(cls==='SpecialMesh')return {MeshType:'FileMesh',Scale:[1,1,1],Offset:[0,0,0]};
 return {};
}
export function makeProject(name){
 const now=new Date().toISOString();
 return {id:uid(),name,revision:0,created_at:now,updated_at:now,scene:{instances:SERVICES.map(className=>({id:uid(),className,name:className,parentId:null,properties:{},service:true}))}};
}
function checkParent(n,p){
 if(!p)throw Error('Parent tidak ditemukan');
 if(!advancedParent(n.className,p.className))throw Error('Invalid '+n.className+' parent');
 if(['StudioGeometry','StudioAsset','StudioCode','StudioBuildStage','StudioLogic','UICorner','UIStroke','Beam','Trail','Animation','Motor6D','Animator'].includes(p.className))throw Error('Unsupported child class');
 if(Object.hasOwn(EXT_CLASSES,p.className))throw Error('Visual nodes cannot contain children');
 if(['StudioSequence','StudioActor'].includes(n.className)&&p.className!=='Workspace')throw Error('Cinematic nodes require Workspace');
 if(n.className==='StudioEnvironment'&&p.className!=='Lighting')throw Error('Environment requires Lighting');
 if(n.className==='StudioEmitter'&&!isPart(p)&&p.className!=='Attachment')throw Error('Emitter requires Part or Attachment');
 if(['Attachment','Decal','SpecialMesh'].includes(n.className)&&!isPart(p))throw Error('Parent harus BasePart');
 if(n.className.endsWith('Light')&&!isPart(p)&&p.className!=='Attachment')throw Error('Parent harus BasePart atau Attachment');
 if(!['Attachment','Decal','SpecialMesh','PointLight','SpotLight','SurfaceLight'].includes(n.className)&&['Script','LocalScript','ModuleScript','Sound','Decal','SpecialMesh','PointLight','SpotLight','SurfaceLight'].includes(p.className))throw Error('Parent tidak didukung');
}
function validateVisualProps(cls,props={}){const fields=extensionFields(cls),adv=ADVANCED[cls]|| (cls==='Sound'?AUDIO_FIELDS:null);if(adv){for(const [k,v] of Object.entries(props)){if(adv[k])validateAdvanced(adv[k],v);else if(ADVANCED[cls])throw Error('Unsupported '+cls+' property '+k);}}for(const [k,v] of Object.entries(props)){if(Object.hasOwn(fields,k))validateExt(fields[k],v);else if(Object.hasOwn(EXT_CLASSES,cls)||k.startsWith('PBR'))throw Error('Unsupported visual property '+k);}}
export function applyLocal(project,ops){
 if(!ops.length||ops.length>500)throw Error('Maksimum 500 operasi');
 const next=clone(project),ns=next.scene.instances,find=id=>ns.find(n=>n.id===id),created=[];
 for(const o of ops){
  if(o.type==='create'){
   if(!CLASSES.includes(o.className))throw Error('Class tidak didukung');
   validateVisualProps(o.className,o.properties);const n={id:o.id||uid(),className:o.className,name:o.name||o.className,parentId:o.parentId,service:false,properties:{...defaults(o.className),...o.properties}};
   if(find(n.id))throw Error('ID duplikat');checkParent(n,find(n.parentId));ns.push(n);created.push(n.id);
  }else{
   const n=find(o.id);if(!n||n.service)throw Error('Objek tidak dapat diubah');
   if(o.type==='update'){
    if(o.parentId!==undefined){const p=find(o.parentId);checkParent(n,p);let cur=p;while(cur){if(cur.id===n.id)throw Error('Parent cycle');cur=find(cur.parentId);}n.parentId=p.id;}
    if(o.name!==undefined)n.name=o.name;
    if(o.properties){validateVisualProps(n.className,o.properties);n.properties={...n.properties,...clone(o.properties)};}
   }else if(o.type==='delete'){
    if(o.confirm!==true)throw Error('Konfirmasi diperlukan');const ids=new Set([n.id]);for(let i=0;i<ns.length;i++)for(const x of ns)if(ids.has(x.parentId))ids.add(x.id);for(let i=ns.length-1;i>=0;i--)if(ids.has(ns[i].id))ns.splice(i,1);
   }else if(o.type==='duplicate'){
    const src=[...ns];const rec=(node,parentId)=>{const id=uid();ns.push({...clone(node),id,parentId});for(const c of src.filter(x=>x.parentId===node.id))rec(c,id);return id;};
    const p=find(o.parentId||n.parentId);checkParent(n,p);created.push(rec(n,p.id));
   }else throw Error('Operasi tidak dikenal');
  }
 }
 validateSequences(ns);validateAdvancedScene(ns);
 if(ns.filter(n=>n.className==='StudioEnvironment').length>1)throw Error('Only one StudioEnvironment per project');
 if(ns.length>3000||JSON.stringify(next.scene).length>2400000)throw Error('Batas scene terlampaui');
 next.revision++;next.updated_at=new Date().toISOString();return {project:next,created};
}
export const part=(parentId,name,Position,Size,Color,extra={})=>({type:'create',id:uid(),className:'Part',parentId,name,properties:{Position,Size,Color,...extra}});
export function prefab(project,kind,count=8){
 const ws=root(project).id,g=uid(),ops=[{type:'create',id:g,className:'Model',name:kind,parentId:ws}];
 const add=(name,p,s,c,e)=>ops.push(part(g,name,p,s,c,e));
 if(kind==='Starter'){add('Baseplate',[0,-.5,0],[128,1,128],[.58,.59,.61],{Material:'Concrete'});ops.push({type:'create',id:uid(),className:'SpawnLocation',parentId:g,name:'SpawnLocation',properties:{...defaults('SpawnLocation'),Position:[0,.3,0],Size:[6,.6,6],Color:[.93,.93,.93],Material:'SmoothPlastic'}});}
 else if(kind==='Baseplate')add('Ground',[0,-.5,0],[64,1,64],[.35,.5,.31],{Material:'Grass'});
 else if(kind==='House'){
  add('Foundation',[0,.25,0],[12,.5,10],[.38,.4,.43],{Material:'Concrete'});
  add('Back wall',[0,3,-4.75],[12,5,.5],[.82,.76,.62],{Material:'WoodPlanks'});
  for(const x of [-5.75,5.75])add('Side wall',[x,3,0],[.5,5,10],[.82,.76,.62],{Material:'WoodPlanks'});
  for(const x of [-3.5,3.5])add('Front wall',[x,3,4.75],[5,5,.5],[.82,.76,.62],{Material:'WoodPlanks'});
  add('Lintel',[0,5,4.75],[2,1,.5],[.82,.76,.62]);
  add('Roof',[0,5.9,0],[13,.8,11],[.25,.29,.34],{Material:'Slate'});
 }else if(kind==='Stairs'){
  for(let i=0;i<count;i++)add('Step '+(i+1),[0,(i+1)*.5,(i-count/2)*1.5],[5,i+1,1.5],[.57,.58,.6],{Material:'Concrete'});
 }else if(kind==='Forest'){
  for(let i=0;i<count;i++){const x=(i%4-1.5)*7,z=(Math.floor(i/4)-1)*7;add('Trunk',[x,2,z],[.8,4,.8],[.36,.22,.1],{Material:'Wood'});add('Crown',[x,5,z],[4,4,4],[.22,.46,.23],{Shape:'Ball',Material:'Grass'});}
 }else if(kind==='Heightfield'){
  const n=Math.min(16,Math.max(2,count));
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){const h=1+2*(Math.sin(x*.46)*Math.cos(z*.4)+1);add('Tile '+x+','+z,[(x-(n-1)/2)*4,h/2-1,(z-(n-1)/2)*4],[4,h,4],[.24+h*.035,.42+h*.035,.22],{Material:'Grass'});}
 }else if(kind==='Physics lab'){
  add('Platform',[0,-.5,0],[30,1,30],[.3,.33,.37],{Material:'Concrete'});
  for(let i=0;i<count;i++)add('Dynamic '+i,[(i%4-1.5)*2,2+Math.floor(i/4)*3,0],[1.5,1.5,1.5],[.28,.55,.83],{Anchored:false});
 }else throw Error('Template tidak dikenal');
 return ops;
}
export function recipeSource(input){
 const name=String(input.output||'').trim(),qty=Number(input.quantity);
 if(!/^[\w -]{1,60}$/.test(name)||!Number.isInteger(qty)||qty<1||qty>9999)throw Error('Output atau jumlah tidak valid');
 const ingredients={};for(const line of String(input.ingredients).split('\n').filter(x=>x.trim())){const [k,...rest]=line.split(':');const key=k.trim(),n=Number(rest.join(':').trim());if(!/^[\w -]{1,60}$/.test(key)||!Number.isInteger(n)||n<1||n>9999)throw Error('Gunakan format Wood: 2');if(Object.hasOwn(ingredients,key))throw Error('Bahan duplikat');Object.defineProperty(ingredients,key,{value:n,enumerable:true});}
 if(!Object.keys(ingredients).length)throw Error('Masukkan minimal satu bahan');
 return '-- Recipe data for a server-side crafting system.\nreturn {\n  Output = '+JSON.stringify(name)+',\n  Quantity = '+qty+',\n  Ingredients = {\n'+Object.entries(ingredients).map(([k,v])=>'    ['+JSON.stringify(k)+'] = '+v+',').join('\n')+'\n  },\n}';
}
export function arrayOps(n,axis,count,spacing){
 if(!isPart(n)||!Number.isInteger(count)||count<2||count>100||!Number.isFinite(spacing))throw Error('Array parameter tidak valid');
 return Array.from({length:count-1},(_,i)=>{const p=clone(n.properties);p.Position[axis]+=(i+1)*spacing;return {type:'create',id:uid(),className:n.className,parentId:n.parentId,name:n.name+' '+(i+2),properties:p};});
}
export function validateNumber(v,min,max){const x=Number(v);if(v===''||!Number.isFinite(x)||x<min||x>max)throw Error('Nilai di luar batas');return x;}
