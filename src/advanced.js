// Shared serializable scene contract. No network, eval, or arbitrary executable values.
const n=(min,max,d)=>({kind:'number',type:'float',min,max,default:d});
const int=(min,max,d)=>({...n(min,max,d),type:'int'});
const b=d=>({kind:'boolean',type:'bool',default:d});
const s=(max,d='')=>({kind:'text',type:'string',max,default:d});
const a=()=>({kind:'asset',type:'Content',default:''});
const ref=()=>({kind:'ref',type:'Ref',default:''});
const v=(min,max,d,type='Vector3')=>({kind:'vector',type,min,max,length:d.length,default:d});
const c=d=>({...v(0,1,d,'Color3'),kind:'color'});
const seq=(d,type)=>({...n(0,1,d),type});
const gui={Position:v(-10000,10000,[0,0,0,0],'UDim2'),Size:v(-10000,10000,[0,200,0,60],'UDim2'),AnchorPoint:v(0,1,[0,0],'Vector2'),BackgroundColor3:c([.12,.15,.18]),BackgroundTransparency:n(0,1,0),Visible:b(true),Rotation:n(-360,360,0),ZIndex:int(1,100,1),BorderSizePixel:int(0,16,0)};
const text={...gui,Text:s(2000,'Label'),TextColor3:c([1,1,1]),TextTransparency:n(0,1,0),TextSize:int(8,100,18),TextScaled:b(false),TextWrapped:b(true)};
const image={...gui,Image:a(),ImageColor3:c([1,1,1]),ImageTransparency:n(0,1,0)};
const fx={Attachment0:ref(),Attachment1:ref(),Enabled:b(true),Color:c([.4,.7,1]),Transparency:seq(0,'NumberSequence'),Texture:a(),LightEmission:n(0,1,.5)};
export const ADVANCED={
 ScreenGui:{Enabled:b(true),IgnoreGuiInset:b(false),ResetOnSpawn:b(true),DisplayOrder:int(0,100,0)},
 Frame:gui,TextLabel:text,TextButton:{...text,AutoButtonColor:b(true)},ImageLabel:image,ImageButton:{...image,AutoButtonColor:b(true)},
 UICorner:{CornerRadius:v(0,100,[0,8],'UDim')},UIStroke:{Color:c([1,1,1]),Thickness:n(0,20,1),Transparency:n(0,1,0),Enabled:b(true)},
 Beam:{...fx,Width0:n(0,32,.3),Width1:n(0,32,.3),CurveSize0:n(-256,256,0),CurveSize1:n(-256,256,0),FaceCamera:b(true),Segments:int(1,100,12),TextureSpeed:n(-20,20,1),TextureLength:n(.1,100,1)},
 Trail:{...fx,Lifetime:n(.05,20,.7),MinLength:n(0,100,.05),FaceCamera:b(true)},
 Animation:{AnimationId:a()},AnimationController:{},Animator:{},Motor6D:{Part0:ref(),Part1:ref(),C0:v(-10000,10000,[0,0,0],'CFramePosition'),C1:v(-10000,10000,[0,0,0],'CFramePosition')},
 StudioCode:{Source:{kind:'code',type:'studioOnly',max:64000,default:''}},
 StudioBuildStage:{Label:{...s(100,'Ready'),type:'studioOnly'},Step:{...int(1,30,1),type:'studioOnly'},Total:{...int(1,30,1),type:'studioOnly'},OperationCount:{...int(1,50,1),type:'studioOnly'}},
 StudioAsset:{ProviderResolution:{kind:'enum',type:'studioOnly',values:['1k','2k'],default:'1k'},SourceFormat:{...s(16),type:'studioOnly'},SourceName:{...s(100),type:'studioOnly'},AnimationNames:{...s(2000),type:'studioOnly'},AssetKey:s(64),Clip:s(200),RobloxMeshId:a(),RobloxTextureId:a()},
 StudioGeometry:{UVMode:{kind:'enum',type:'studioOnly',values:['Auto','XY','XZ','YZ','Cylindrical','Spherical'],default:'Auto'},UVScale:v(.1,16,[1,1],'studioOnly'),UVOffset:v(-4,4,[0,0],'studioOnly'),SourceFormat:{...s(16),type:'studioOnly'},SourceName:{...s(100),type:'studioOnly'},Vertices:{kind:'vertices',type:'studioOnly',default:[]},Indices:{kind:'indices',type:'studioOnly',default:[]},RobloxMeshId:a(),RobloxTextureId:a()},
 StudioLogic:{Event:{kind:'enum',type:'studioOnly',values:['Touch','Start'],default:'Touch'},Trigger:ref(),Action:{kind:'enum',type:'studioOnly',values:['ToggleDoor','Checkpoint','SetAttribute','AddAttribute','PlaySound','PlayAnimation'],default:'ToggleDoor'},Target:ref(),Attribute:s(48,'Coins'),Amount:n(-100000,100000,1),Cooldown:n(.1,60,1),Enabled:b(false)}
};
export const AUDIO_FIELDS={RollOffMinDistance:n(0,10000,10),RollOffMaxDistance:n(1,10000,100),Playing:b(false)};
export const GUI_OBJECTS=['Frame','TextLabel','TextButton','ImageLabel','ImageButton'];
export const BASE_CLASSES=['Part','WedgePart','SpawnLocation'];
export const ADVANCED_LIMITS={meshVertices:8000,meshIndices:24000,logicNodes:48,worldTiles:144,guiObjects:160,beamTrail:48};
export const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
export function validateAdvanced(d,x){
 let ok=false;
 switch(d.kind){
 case 'number':ok=finite(x,d.min,d.max)&&(d.type!=='int'||Number.isInteger(x));break;
 case 'boolean':ok=typeof x==='boolean';break;
 case 'code':ok=typeof x==='string'&&x.length<=d.max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/.test(x);break;
 case 'text':ok=typeof x==='string'&&x.length<=d.max&&!/[\u0000-\u001f\uFFFE\uFFFF]/.test(x);break;
 case 'asset':ok=typeof x==='string'&&(x===''||/^rbxassetid:\/\/[1-9][0-9]{0,19}$/.test(x));break;
 case 'ref':ok=typeof x==='string'&&(x===''||UUID.test(x));break;
 case 'vector':case 'color':ok=Array.isArray(x)&&x.length===d.length&&x.every(y=>finite(y,d.min,d.max));break;
 case 'enum':ok=d.values.includes(x);break;
 case 'vertices':ok=Array.isArray(x)&&x.length<=ADVANCED_LIMITS.meshVertices*3&&x.length%3===0&&x.every(y=>finite(y,-.500001,.500001));break;
 case 'indices':ok=Array.isArray(x)&&x.length<=ADVANCED_LIMITS.meshIndices&&x.length%3===0&&x.every(y=>Number.isInteger(y)&&y>=0&&y<ADVANCED_LIMITS.meshVertices);break;
 }
 if(!ok)throw Error('Invalid '+d.kind+' value');
 return structuredClone(x);
}
export function advancedDefaults(cls){return Object.fromEntries(Object.entries(ADVANCED[cls]||{}).map(([k,d])=>[k,structuredClone(d.default)]));}
export function advancedParent(cls,pc){
 if(cls==='ScreenGui')return pc==='StarterGui';
 if(GUI_OBJECTS.includes(cls))return pc==='ScreenGui'||GUI_OBJECTS.includes(pc);
 if(['UICorner','UIStroke'].includes(cls))return GUI_OBJECTS.includes(pc);
 if(['Beam','Trail'].includes(cls))return BASE_CLASSES.includes(pc)||pc==='Attachment';
 if(cls==='Motor6D')return BASE_CLASSES.includes(pc);
 if(cls==='Animator')return pc==='AnimationController';
 if(cls==='AnimationController')return pc==='Model';
 if(cls==='Animation')return ['Model','Folder','ReplicatedStorage','AnimationController'].includes(pc);
 if(cls==='StudioGeometry'||cls==='StudioAsset')return BASE_CLASSES.includes(pc);
 if(cls==='StudioCode'||cls==='StudioLogic'||cls==='StudioBuildStage')return pc==='Workspace';
 return true;
}
export function validateAdvancedScene(nodes){
 const byId=new Map(nodes.map(n=>[n.id,n])),count=cls=>nodes.filter(n=>cls.includes(n.className)).length;
 if(count(['StudioLogic'])>48||count(['ScreenGui',...GUI_OBJECTS,'UICorner','UIStroke'])>160||count(['Beam','Trail'])>48)throw Error('Advanced scene limits exceeded');
 if(count(['StudioCode'])>32)throw Error('Maximum 32 Code Studio scripts');
 if(count(['StudioBuildStage'])>1)throw Error('Only one build progress marker');
 const geometries=new Set();
 for(const n of nodes){const def=ADVANCED[n.className];if(!def)continue;const p=n.properties;
 if(!advancedParent(n.className,byId.get(n.parentId)?.className))throw Error('Invalid '+n.className+' parent');
 for(const [k,d] of Object.entries(def)){if(p[k]!==undefined)validateAdvanced(d,p[k]);}
 if(n.className==='StudioBuildStage'&&p.Step>p.Total)throw Error('Build stage exceeds total');
 if(n.className==='StudioAsset'){if(!UUID.test(p.AssetKey||''))throw Error('StudioAsset requires local asset UUID');if(geometries.has(n.parentId))throw Error('Only one custom asset per part');geometries.add(n.parentId);}
 if(n.className==='StudioGeometry'){if(geometries.has(n.parentId))throw Error('Only one geometry per part');geometries.add(n.parentId);const verts=p.Vertices||[],indices=p.Indices||[];if(indices.some(i=>i>=verts.length/3)||Boolean(verts.length)!==Boolean(indices.length))throw Error('Invalid mesh topology');}
 if(['Beam','Trail','Motor6D'].includes(n.className)){for(const k of n.className==='Motor6D'?['Part0','Part1']:['Attachment0','Attachment1']){const t=byId.get(p[k]);if(t&&!(n.className==='Motor6D'?BASE_CLASSES.includes(t.className):t.className==='Attachment'))throw Error('Invalid reference '+k);}}
 if(n.className==='StudioLogic'){if(!/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(p.Attribute||''))throw Error('Invalid attribute name');const trigger=byId.get(p.Trigger),target=byId.get(p.Target);if(trigger&&!BASE_CLASSES.includes(trigger.className))throw Error('Trigger must be BasePart');if(target&&(p.Action==='ToggleDoor'?!BASE_CLASSES.includes(target.className):p.Action==='Checkpoint'?target.className!=='SpawnLocation':p.Action==='PlaySound'?target.className!=='Sound':p.Action==='PlayAnimation'?target.className!=='Animation':false))throw Error('Invalid action target');}
 }
}
const op=(parentId,name,Position,Size,Color,extra={})=>({type:'create',className:'Part',parentId,name,properties:{Position,Size,Color,Anchored:true,...extra}});
const validVec=(x,min,max)=>Array.isArray(x)&&x.length===3&&x.every(y=>finite(y,min,max));
export function generateWorld({origin=[0,0,0],size=12,tile=16,seed=1,biome='Mixed'},parentId){
 if(!validVec(origin,-100000,100000)||!Number.isInteger(size)||size<2||size>12||!finite(tile,8,128)||!Number.isSafeInteger(seed)||!['Mixed','Forest','Desert','Snow','City','Island'].includes(biome))throw Error('Invalid world settings');
 let state=seed>>>0;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);const out=[];
 const colors={Forest:[.29,.47,.22],Desert:[.76,.66,.42],Snow:[.9,.94,.98],City:[.33,.35,.38],Island:[.43,.65,.34]},mat={Forest:'Grass',Desert:'Sand',Snow:'Snow',City:'Concrete',Island:'Grass'};
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
 const zone=biome==='Mixed'?(x<size/2?(z<size/2?'Forest':'Snow'):(z<size/2?'Desert':'City')):biome,px=origin[0]+x*tile,pz=origin[2]+z*tile,noise=(Math.sin(x*.71+seed*.001)*Math.cos(z*.57)+1)/2,road=zone==='City'&&(x%3===1||z%3===1),water=zone==='Island'&&Math.hypot(x-(size-1)/2,z-(size-1)/2)>size*.43;
 const height=road||zone==='City'?1:1+Math.round(noise*tile*.24),y=origin[1]+height/2-1;
 out.push(op(parentId,'Ground '+zone+' '+x+'-'+z,[px,y,pz],[tile,height,tile],water?[.19,.49,.67]:road?[.16,.17,.19]:colors[zone],{Material:water?'Glass':road?'Concrete':mat[zone],Transparency:water?.25:0,CanCollide:!water}));
 const r=rand();if(!water&&!road&&zone==='Forest'&&r>.58){out.push(op(parentId,'Tree trunk',[px,y+height/2+3,pz],[1,6,1],[.31,.2,.12],{Material:'Wood'}),op(parentId,'Tree crown',[px,y+height/2+7,pz],[7,7,7],[.19,.38,.19],{Material:'Grass',Shape:'Ball',CanCollide:false}));}
 if(zone==='City'&&!road&&r>.45){const h=8+Math.floor(rand()*30);out.push(op(parentId,'Building',[px,origin[1]+h/2,pz],[tile*.65,h,tile*.65],[.58,.62,.66],{Material:'Concrete'}));}
 }
 return out;
}
const bounds=(p,s)=>[p.map((x,i)=>x-s[i]/2),p.map((x,i)=>x+s[i]/2)];
export function boxBoolean({a,b,mode='Subtract',color=[.65,.65,.65],material='Plastic'},parentId){
 for(const q of [a,b])if(!q||!validVec(q.position,-100000,100000)||!validVec(q.size,.05,2048))throw Error('Invalid axis-aligned box');
 if(!['Subtract','Intersect','Union'].includes(mode))throw Error('Invalid box operation');
 const [al,ah]=bounds(a.position,a.size),[bl,bh]=bounds(b.position,b.size),lo=al.map((v,i)=>Math.max(v,bl[i])),hi=ah.map((v,i)=>Math.min(v,bh[i]));
 const out=[];const add=(l,h)=>{const size=h.map((v,i)=>v-l[i]);if(size.every(v=>v>=.05))out.push(op(parentId,'Boolean '+mode+' '+(out.length+1),l.map((v,i)=>(v+h[i])/2),size,color,{Material:material}));};
 const overlaps=hi.every((v,i)=>v>lo[i]);
 if(mode==='Intersect'){if(overlaps)add(lo,hi);return out;}
 if(!overlaps){add(al,ah);if(mode==='Union')add(bl,bh);return out;}
 let l=[...al],h=[...ah];for(let i=0;i<3;i++){const end=[...h];end[i]=lo[i];add(l,end);l[i]=lo[i];const start=[...l];start[i]=hi[i];add(start,h);h[i]=hi[i];}if(mode==='Union')add(bl,bh);return out;
}
export function extrudePolygon(points){
 if(!Array.isArray(points)||points.length<3||points.length>64||points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(x=>finite(x,-.5,.5))))throw Error('Convex polygon: 3–64 points in normalized coordinates [-.5,.5]');
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);const signs=points.map((p,i)=>Math.sign(cross(p,points[(i+1)%points.length],points[(i+2)%points.length])));
 if(signs.some(x=>!x||x!==signs[0]))throw Error('Only strictly convex ordered polygons supported');const pts=signs[0]<0?[...points].reverse():points,n=pts.length,vertices=[...pts.flatMap(p=>[...p,-.5]),...pts.flatMap(p=>[...p,.5])],indices=[];
 for(let i=1;i<n-1;i++)indices.push(0,i+1,i,n,n+i,n+i+1);
 for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(i,j,j+n,i,j+n,i+n);}return {Vertices:vertices,Indices:indices};
}
export function buildRig({origin=[0,0,0],rig='R6',name='Articulated rig',animationId=''},parentId,id=()=>globalThis.crypto.randomUUID()){
 if(!validVec(origin,-100000,100000)||!['R6','R15'].includes(rig))throw Error('Invalid rig');validateAdvanced(a(),animationId);
 const model=id(),out=[{type:'create',id:model,className:'Model',name,parentId}],parts=new Map();
 const add=(name,offset,size,color,parent=null)=>{const pos=origin.map((v,i)=>v+offset[i]),pid=id();parts.set(name,{id:pid,pos});out.push({...op(model,name,pos,size,color,{CanCollide:false,Anchored:!parent}),id:pid});if(parent){const base=parts.get(parent);out.push({type:'create',className:'Motor6D',parentId:base.id,name:parent+'_'+name,properties:{Part0:base.id,Part1:pid,C0:pos.map((v,i)=>v-base.pos[i]),C1:[0,0,0]}});}};
 const skin=[.96,.79,.24],shirt=[.05,.38,.68],legs=[.43,.57,.26];add(rig==='R6'?'Torso':'LowerTorso',[0,3,0],[2,rig==='R6'?2:1,1],shirt);
 const torso=rig==='R6'?'Torso':'UpperTorso';if(rig==='R15')add(torso,[0,4,0],[2,1,1],shirt,'LowerTorso');add('Head',[0,5.05,0],[1.2,1.1,1.1],skin,torso);
 for(const [side,sign] of [['Left',-1],['Right',1]]){if(rig==='R6'){add(side+' Arm',[1.5*sign,3,0],[1,2,1],skin,torso);add(side+' Leg',[.5*sign,1,0],[1,2,1],legs,torso);}else{add(side+'UpperArm',[1.5*sign,3.75,0],[.9,.9,.9],skin,torso);add(side+'LowerArm',[1.5*sign,2.85,0],[.85,.9,.85],skin,side+'UpperArm');add(side+'Hand',[1.5*sign,2.2,0],[.75,.4,.8],skin,side+'LowerArm');add(side+'UpperLeg',[.5*sign,1.9,0],[.95,1.2,.95],legs,'LowerTorso');add(side+'LowerLeg',[.5*sign,.9,0],[.9,.8,.9],legs,side+'UpperLeg');add(side+'Foot',[.5*sign,.3,.15],[.9,.4,1.2],legs,side+'LowerLeg');}}
 const controller=id();out.push({type:'create',id:controller,className:'AnimationController',parentId:model},{type:'create',className:'Animator',parentId:controller});if(animationId){const anim=id();out.push({type:'create',id:anim,className:'Animation',parentId:controller,properties:{AnimationId:animationId}},{type:'create',className:'StudioLogic',parentId,name:'Play rig animation',properties:{Event:'Start',Action:'PlayAnimation',Target:anim,Enabled:false}});}return out;
}
export function auditScene(scene){
 const nodes=scene.instances,map=new Map(nodes.map(n=>[n.id,n])),counts={},refs=[],boxes=[];let triangles=0;
 for(const n of nodes){counts[n.className]=(counts[n.className]||0)+1;const p=n.properties||{};if(BASE_CLASSES.includes(n.className)&&p.Position&&p.Size)boxes.push(n);if(n.className==='StudioGeometry')triangles+=(p.Indices?.length||0)/3;for(const [k,d] of Object.entries(ADVANCED[n.className]||{}))if(d.kind==='ref'&&p[k]&&!map.has(p[k]))refs.push({id:n.id,property:k});}
 const overlaps=[];const candidates=boxes.filter(n=>n.properties.CanCollide!==false&&!(n.properties.Orientation||[]).some(Math.abs)).slice(0,800);
 outer:for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){const a=candidates[i],b=candidates[j],[al,ah]=bounds(a.properties.Position,a.properties.Size),[bl,bh]=bounds(b.properties.Position,b.properties.Size);if(ah.every((v,k)=>Math.min(v,bh[k])-Math.max(al[k],bl[k])>.05)){overlaps.push([a.id,b.id]);if(overlaps.length>=50)break outer;}}
 const worldBounds=boxes.length?{min:[0,1,2].map(i=>Math.min(...boxes.map(n=>n.properties.Position[i]-n.properties.Size[i]/2))),max:[0,1,2].map(i=>Math.max(...boxes.map(n=>n.properties.Position[i]+n.properties.Size[i]/2)))}:null;
 return {counts,triangles,worldBounds,missingReferences:refs,overlapCandidates:overlaps,checkedAxisAlignedParts:candidates.length,notes:['AABB overlap is advisory, not collision proof; intended walls may overlap. Rotated parts are excluded from overlap scan.','Mesh geometry preview requires approved Roblox asset ID for matching native export.']};
}
