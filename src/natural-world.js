// Shared deterministic natural landscape generator. No external assets or schema changes.
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function hash(x,z,seed){let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed,2246822519);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(x,z,seed){const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);return mix(mix(hash(a,b,seed),hash(a+1,b,seed),u),mix(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);}
export const NATURAL_BIOMES=['Mixed','Forest','Desert','Snow','Island','Fantasy','Alpine'];
const palettes={Mixed:['Grass',[.47,.58,.32]],Forest:['Grass',[.39,.52,.29]],Desert:['Sand',[.83,.71,.48]],Snow:['Snow',[.84,.89,.95]],Island:['Grass',[.45,.62,.34]],Fantasy:['Grass',[.44,.58,.36]],Alpine:['Rock',[.48,.48,.45]]};
const physical=(Material,Color,PBRTexture,PBRScale=4,PBRRoughness=.88,PBRBump=.07)=>({Material,Color,PBREnabled:true,PBRTexture,PBRScale,PBRRoughness,PBRBump,PBRMetalness:0});
const op=(id,parentId,className,name,properties={})=>({type:'create',id,parentId,className,name,properties});
const precision=x=>Math.round(x*100000)/100000;
function lathe(rings,segments,seed,variation=.08){
 const Vertices=[],Indices=[];
 for(let j=0;j<rings.length;j++){const [y,r,ox=0,oz=0]=rings[j];for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments,rr=r*(1+variation*(hash(i,j,seed)*2-1));Vertices.push(precision(clamp(ox+Math.cos(a)*rr,-.5,.5)),precision(y),precision(clamp(oz+Math.sin(a)*rr,-.5,.5)));}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*segments+i,b=j*segments+(i+1)%segments,c=a+segments,d=b+segments;Indices.push(a,c,b,b,c,d);}
 return {Vertices,Indices};
}
export function naturalWorldOperations({origin=[0,0,0],size=8,tile=16,seed=1,biome='Fantasy'}={},parentId,id=()=>globalThis.crypto.randomUUID()){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(v=>finite(v,-98000,98000))||!Number.isInteger(size)||size<2||size>12||!finite(tile,8,128)||!Number.isSafeInteger(seed)||!NATURAL_BIOMES.includes(biome))throw Error('Invalid natural world settings');
 const extent=size*tile,segments=extent>240?48:32,side=segments+1,amplitude=Math.min(72,extent*(biome==='Desert'?.085:biome==='Alpine'?.24:.14));
 const height=(u,v)=>{let n=noise(u*3.7+19,v*3.7+23,seed)*.68+noise(u*8.2+5,v*8.2+11,seed+1)*.23+noise(u*17.5,v*17.5,seed+2)*.09;const ridge=Math.pow(Math.abs(n-.5)*2,1.4);
 let y=(n-.35)*amplitude+(biome==='Alpine'?ridge*amplitude*.65:0);if(biome==='Island'){const radius=Math.hypot(u-.5,v-.5);y+=amplitude*(.35-2.5*smooth(clamp((radius-.22)/.47,0,1)));}return y;};
 const heights=[];for(let z=0;z<side;z++)for(let x=0;x<side;x++)heights.push(height(x/segments,z/segments));
 const low=Math.min(...heights),high=Math.max(...heights),thickness=Math.max(.1,high-low),mid=(low+high)/2;
 const Vertices=[],Indices=[];for(let z=0;z<side;z++)for(let x=0;x<side;x++)Vertices.push(precision(x/segments-.5),precision((heights[z*side+x]-mid)/thickness),precision(z/segments-.5));
 for(let z=0;z<segments;z++)for(let x=0;x<segments;x++){const a=z*side+x,b=a+1,c=a+side,d=c+1;Indices.push(a,c,b,b,c,d);}
 const group=id(),terrain=id(),[ox,oy,oz]=origin,[material,color]=palettes[biome],ops=[op(group,parentId,'Model',biome+' landscape'),op(terrain,group,'Part','Continuous terrain',{Position:[ox,oy+mid,oz],Size:[extent,thickness,extent],Anchored:true,CanCollide:true,...physical(material,color,material==='Rock'?'Stone':material==='Snow'?'Sand':material,extent>=128?16:8,.94,.09)}),op(id(),terrain,'StudioGeometry','Terrain surface',{Vertices,Indices,UVMode:'XZ',SourceFormat:'terrain-grid',SourceName:'TRblox natural terrain'})];
 const surface=(u,v)=>{const x=clamp(u*segments,0,segments-1e-8),z=clamp(v*segments,0,segments-1e-8),i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,p=heights[j*side+i],q=heights[j*side+i+1],r=heights[(j+1)*side+i],s=heights[(j+1)*side+i+1];return a+b<=1?p+a*(q-p)+b*(r-p):s+(1-a)*(r-s)+(1-b)*(q-s);};
 function mesh(name,position,scale,surfaceProps,geometry,collide=false){const pid=id();ops.push(op(pid,group,'Part',name,{Position:position,Size:scale,Anchored:true,CanCollide:collide,...surfaceProps}),op(id(),pid,'StudioGeometry',name+' mesh',{...geometry,UVMode:'Spherical',SourceFormat:'procedural'}));}
 let state=seed>>>0;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);const count=Math.min(32,Math.max(8,size*3)),trees=['Mixed','Forest','Island','Fantasy','Alpine'].includes(biome);
 for(let i=0;i<count;i++){const u=.07+rand()*.86,v=.07+rand()*.86;if(Math.hypot(u-.5,v-.5)<.095)continue;const y=surface(u,v);if(biome==='Island'&&y<.75)continue;const x=ox+(u-.5)*extent,z=oz+(v-.5)*extent;
 if(trees&&rand()>.23){const h=4+rand()*Math.min(9,extent*.1),width=h*(.32+rand()*.15),pine=biome==='Alpine'||rand()>.72;const trunk=lathe([[-.5,.43],[.0,.28,.03,0],[.49,.13,.05,.02],[.5,0,.05,.02]],10,seed+i,.14);
 mesh('Tapered tree trunk',[x,oy+y+h*.31,z],[h*.13,h*.65,h*.13],physical('Wood',[.42,.31,.21],'Wood',2,.88,.055),trunk,true);
 const leaf=pine?lathe([[-.5,.06],[-.38,.45],[-.15,.25],[-.10,.36],[.13,.18],[.18,.25],[.5,0]],16,seed+i,.12):lathe([[-.5,0],[-.40,.28],[-.19,.43],[.03,.47],[.28,.33],[.44,.16],[.5,0]],20,seed+i,.16);
 mesh('Sculpted tree canopy',[x,oy+y+h*.76,z],[width,h*.57,width],physical('Grass',[.28+rand()*.09,.40+rand()*.12,.19+rand()*.08],'Grass',2,.95,.04),leaf);
 }else{const w=1.3+rand()*Math.min(5,extent*.06),h=w*(.35+rand()*.55),rock=lathe([[-.5,0],[-.42,.35],[-.05,.46],[.29,.36],[.48,.09],[.5,0]],12,seed+i,.20);mesh('Weathered rock',[x,oy+y+h*.32,z],[w,h,w*.78],physical('Rock',[.47,.47,.44],'Stone',2,.91,.085),rock);}
 }
 if(biome==='Island')ops.push(op(id(),group,'Part','Coastal water',{Position:[ox,oy-.07,oz],Size:[extent,.12,extent],Anchored:true,CanCollide:false,...physical('Glass',[.19,.46,.54],'Water',16,.19,.025),PBRCoat:.65,PBRCoatRoughness:.15,Transparency:.19}));
 return ops;
}
