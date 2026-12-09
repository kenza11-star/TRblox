// Deterministic scene builders using existing scene classes.
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
function vec(a,min,max){if(!Array.isArray(a)||a.length!==3||!a.every(n=>finite(n,min,max)))throw Error('Invalid vector');return a;}
const add=(id,parentId,className,name,properties={})=>({type:'create',id:id(),parentId,className,name,properties});
function part(id,parent,name,Position,Size,Color,extra={}){
 vec(Position,-100000,100000);vec(Size,.05,2048);vec(Color,0,1);
 return add(id,parent,'Part',name,{Position,Size,Color,Material:'Concrete',Anchored:true,...extra});
}
export function dungeonOperations({origin=[0,0,0],size=5,tile=16,seed=1}={},parentId,id){
 vec(origin,-100000,100000);
 if(!Number.isInteger(size)||size<3||size>8||!finite(tile,8,32)||!Number.isSafeInteger(seed))throw Error('Dungeon: size 3–8, tile 8–32, integer seed');
 let state=seed>>>0;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const visited=new Set([0]),stack=[0],passages=[],open=new Set(),edge=(a,b)=>[Math.min(a,b),Math.max(a,b)].join(':');
 while(stack.length){const c=stack.at(-1),x=c%size,z=Math.floor(c/size),neighbors=[];
 if(x>0)neighbors.push(c-1);if(x<size-1)neighbors.push(c+1);if(z>0)neighbors.push(c-size);if(z<size-1)neighbors.push(c+size);
 const next=neighbors.filter(n=>!visited.has(n));if(!next.length){stack.pop();continue;}
 const n=next[Math.floor(rand()*next.length)];visited.add(n);stack.push(n);open.add(edge(c,n));passages.push([c,n]);}
 const group=add(id,parentId,'Model','Dungeon '+seed),ops=[group],p=group.id,[ox,oy,oz]=origin,wallH=tile*.6,t=1.2,stone=[.37,.39,.43];
 ops.push(part(id,p,'Dungeon floor',[ox+(size-1)*tile/2,oy-.5,oz+(size-1)*tile/2],[size*tile,1,size*tile],[.25,.27,.30],{Material:'Slate'}));
 const wall=(name,x,z,sx,sz)=>ops.push(part(id,p,name,[ox+x,oy+wallH/2,oz+z],[sx,wallH,sz],stone,{Material:'Slate'}));
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){const c=z*size+x;
 if(x===0&&z!==0)wall('West '+z,-tile/2,z*tile,t,tile);
 if(z===0)wall('North '+x,x*tile,-tile/2,tile,t);
 if(x===size-1){if(z!==size-1)wall('East '+z,(x+.5)*tile,z*tile,t,tile);}else if(!open.has(edge(c,c+1)))wall('Wall X '+c,(x+.5)*tile,z*tile,t,tile);
 if(z===size-1)wall('South '+x,x*tile,(z+.5)*tile,tile,t);else if(!open.has(edge(c,c+size)))wall('Wall Z '+c,x*tile,(z+.5)*tile,tile,t);}
 return {operations:ops,passages,entrance:0,exit:size*size-1};
}
export function cinematicTracks({target=[0,2,0],duration=8,radius=24,height=10,mode='Orbit'}={}){
 vec(target,-100000,100000);
 if(!finite(duration,1,120)||!finite(radius,2,500)||!finite(height,-100,500)||!['Orbit','Dolly','Reveal'].includes(mode))throw Error('Invalid camera path');
 const [x,y,z]=target,positions=[];
 if(mode==='Orbit')for(let i=0;i<=16;i++){const a=i*Math.PI/8;positions.push([x+Math.cos(a)*radius,y+height,z+Math.sin(a)*radius]);}
 if(mode==='Dolly')positions.push([x,y+height,z+radius],[x,y+height*.5,z+radius*.25]);
 if(mode==='Reveal')positions.push([x+radius*.7,y+1,z+radius],[x,y+height,z+radius*.65]);
 positions.forEach(v=>vec(v,-100000,100000));
 const keys=positions.map((value,i)=>({time:duration*i/(positions.length-1),value,ease:mode==='Orbit'?'Linear':'Smooth'}));
 return [{target:'camera',channel:'CameraPosition',keys},{target:'camera',channel:'CameraTarget',keys:[{time:0,value:[...target],ease:'Linear'},{time:duration,value:[...target],ease:'Linear'}]}];
}
export const ENVIRONMENTS={
 Day:{RobloxClockTime:14,SkyColor:[.67,.78,.88],SunColor:[1,.94,.84],SunIntensity:2,AmbientIntensity:1.5,SunElevation:55,Exposure:1,FogDensity:.002},
 Sunset:{RobloxClockTime:18,SkyColor:[.72,.42,.32],SunColor:[1,.68,.39],SunIntensity:1.7,AmbientIntensity:.65,SunElevation:8,Exposure:1,FogDensity:.004},
 Night:{RobloxClockTime:0,SkyColor:[.07,.10,.19],SunColor:[.50,.64,1],SunIntensity:.25,AmbientIntensity:.4,SunElevation:20,Exposure:.8,FogDensity:.003},
 Fog:{RobloxClockTime:9,SkyColor:[.55,.62,.64],SunColor:[.85,.9,.92],SunIntensity:.7,AmbientIntensity:1,SunElevation:35,Exposure:1,FogDensity:.025}
};
export function environmentOperations(preset,existing,lightingId,id){
 if(!Object.hasOwn(ENVIRONMENTS,preset))throw Error('Unknown environment');
 const properties=JSON.parse(JSON.stringify(ENVIRONMENTS[preset]));
 return existing?[{type:'update',id:existing,properties}]:[add(id,lightingId,'StudioEnvironment',preset+' environment',properties)];
}
export function uiOperations(kind,parentId,id){
 if(!['Inventory','Lobby','Quest'].includes(kind))throw Error('Unknown UI template');
 const root=add(id,parentId,'ScreenGui',kind+' UI',{ResetOnSpawn:false}),ops=[root];
 const panel=add(id,root.id,'Frame',kind,{AnchorPoint:[.5,.5],Position:[.5,0,.5,0],Size:[0,kind==='Inventory'?280:260,0,kind==='Inventory'?242:146],BackgroundColor3:[.09,.11,.14]});ops.push(panel,add(id,panel.id,'UICorner','Panel corner',{CornerRadius:[0,8]}));
 const label=(parent,name,text,pos,size,extra={})=>add(id,parent,'TextLabel',name,{Text:text,Position:pos,Size:size,BackgroundTransparency:1,TextColor3:[.92,.94,.97],TextSize:16,...extra});
 ops.push(label(panel.id,'Title',kind,[0,12,0,8],[1,-24,0,34],{TextSize:22}));
 if(kind==='Inventory'){for(let i=0;i<9;i++){const slot=add(id,panel.id,'Frame','Slot '+(i+1),{Position:[0,12+(i%3)*86,0,48+Math.floor(i/3)*60],Size:[0,80,0,54],BackgroundColor3:[.17,.20,.24]});ops.push(slot,label(slot.id,'Slot number',String(i+1),[0,0,0,0],[1,0,1,0]));}}
 else if(kind==='Quest'){ops.push(label(panel.id,'Objective','Explore the map',[0,12,0,50],[1,-24,0,36]),label(panel.id,'Progress','Progress: 0 / 1',[0,12,0,88],[1,-24,0,36]));}
 else{ops.push(label(panel.id,'Subtitle','Welcome to the experience',[0,12,0,50],[1,-24,0,36]),label(panel.id,'Status','Ready',[0,12,0,88],[1,-24,0,36]));}
 return ops;
}
export function fragmentOperations(node,divisions,parentId,id){
 if(node?.className!=='Part'||!node.properties||!Number.isInteger(divisions)||divisions<2||divisions>4)throw Error('Select a box Part; divisions 2–4');
 const p=node.properties,size=vec(p.Size,.05,2048),pos=vec(p.Position,-100000,100000);
 if((p.Shape??'Block')!=='Block'||p.Orientation?.some(v=>Math.abs(v)>1e-6)||size.some(v=>v/divisions<.1))throw Error('Requires an axis-aligned box of sufficient size');
 const g=add(id,parentId,'Model','Physics fragments'),ops=[g],cell=size.map(v=>v/divisions),color=p.Color??[.65,.65,.65],offset=size[0]+2;
 for(let x=0;x<divisions;x++)for(let y=0;y<divisions;y++)for(let z=0;z<divisions;z++){
 const center=[x,y,z].map((n,i)=>pos[i]-size[i]/2+cell[i]*(n+.5)+(i===0?offset:0));
 ops.push(part(id,g.id,'Fragment '+x+'-'+y+'-'+z,center,cell.map(v=>v*.94),color,{Material:p.Material??'Plastic',Anchored:false}));}
 return ops;
}
export function profileStats(info,instanceCount,frameText=''){
 const value=n=>Number.isFinite(n)&&n>=0?n:null;
 return {frameText,instances:instanceCount,drawCalls:value(info?.render?.calls),triangles:value(info?.render?.triangles),geometries:value(info?.memory?.geometries),textures:value(info?.memory?.textures)};
}
