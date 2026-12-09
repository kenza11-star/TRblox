// Deterministic, dependency-free meshes shared with the browser.
export const PRIMITIVES=['Cube','UV Sphere','Icosphere','Cylinder','Cone','Torus','Capsule','Plane','Disc','Vase','Bowl','Pyramid'];
const TAU=Math.PI*2,clamp=x=>Math.max(-.5,Math.min(.5,Math.round(x*1e6)/1e6));
function mesh(v,i){if(v.length>24000||i.length>24000)throw Error('Mesh exceeds geometry limits');return {Vertices:v.map(clamp),Indices:i};}
function lathe(profile,n){const v=[],i=[];for(const [r,y] of profile)for(let k=0;k<n;k++){const a=TAU*k/n;v.push(r*Math.cos(a),y,r*Math.sin(a));}for(let j=0;j<profile.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=a+n,d=b+n;i.push(a,c,b,b,c,d);}return mesh(v,i);}
export function primitive(kind,resolution=20){
 if(!PRIMITIVES.includes(kind)||!Number.isInteger(resolution)||resolution<8||resolution>48)throw Error('Invalid primitive or resolution');
 const n=resolution;
 if(kind==='Cube'||kind==='Pyramid'){const v=[-.5,-.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,-.5,.5];if(kind==='Pyramid')return mesh([...v,0,.5,0],[0,1,2,0,2,3,0,4,1,1,4,2,2,4,3,3,4,0]);return mesh([...v,-.5,.5,-.5,.5,.5,-.5,.5,.5,.5,-.5,.5,.5],[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);}
 if(kind==='Plane')return mesh([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],[0,2,1,0,3,2]);
 if(kind==='Disc'){const v=[0,0,0],i=[];for(let k=0;k<n;k++){const a=TAU*k/n;v.push(.5*Math.cos(a),0,.5*Math.sin(a));i.push(0,(k+1)%n+1,k+1);}return mesh(v,i);}
 if(kind==='Torus'){const v=[],i=[],m=Math.max(8,Math.floor(n/2));for(let j=0;j<n;j++)for(let k=0;k<m;k++){const a=TAU*j/n,b=TAU*k/m,r=.34+.16*Math.cos(b);v.push(r*Math.cos(a),.16*Math.sin(b),r*Math.sin(a));}for(let j=0;j<n;j++)for(let k=0;k<m;k++){const a=j*m+k,b=((j+1)%n)*m+k,c=j*m+(k+1)%m,d=((j+1)%n)*m+(k+1)%m;i.push(a,c,b,b,c,d);}return mesh(v,i);}
 if(kind==='Icosphere'){const t=(1+Math.sqrt(5))/2,v=[-1,t,0,1,t,0,-1,-t,0,1,-t,0,0,-1,t,0,1,t,0,-1,-t,0,1,-t,t,0,-1,t,0,1,-t,0,-1,-t,0,1],i=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];let g=mesh(v.map(x=>x/(2*Math.hypot(1,t))),i);for(let pass=0;pass<(n>=32?2:1);pass++){g=subdivide(g);for(let k=0;k<g.Vertices.length;k+=3){const l=Math.hypot(...g.Vertices.slice(k,k+3));for(let a=0;a<3;a++)g.Vertices[k+a]=clamp(g.Vertices[k+a]/l*.5);}}return g;}
 if(kind==='Cylinder')return lathe([[0,-.5],[.5,-.5],[.5,.5],[0,.5]],n);
 if(kind==='Cone')return lathe([[0,-.5],[.5,-.5],[0,.5]],n);
 if(kind==='Vase')return lathe([[0,-.5],[.28,-.5],[.42,-.37],[.47,-.12],[.32,.15],[.21,.34],[.28,.5],[.22,.5],[.15,.34],[.24,.15],[.38,-.12],[.34,-.32],[.2,-.43],[0,-.43]],n);
 if(kind==='Bowl')return lathe([[0,-.45],[.24,-.45],[.39,-.24],[.5,.15],[.46,.15],[.34,-.2],[.21,-.38],[0,-.38]],n);
 const p=[],m=Math.max(6,Math.floor(n/2));if(kind==='Capsule'){for(let j=0;j<=m;j++){const a=-Math.PI/2+Math.PI/2*j/m;p.push([.25*Math.cos(a),-.25+.25*Math.sin(a)]);}for(let j=0;j<=m;j++){const a=Math.PI/2*j/m;p.push([.25*Math.cos(a),.25+.25*Math.sin(a)]);}}else for(let j=0;j<=m;j++){const a=-Math.PI/2+Math.PI*j/m;p.push([.5*Math.cos(a),.5*Math.sin(a)]);}return lathe(p,n);
}
export function subdivide(g){const v=[...g.Vertices],i=[],edges=new Map();const mid=(a,b)=>{const k=Math.min(a,b)+':'+Math.max(a,b);if(edges.has(k))return edges.get(k);const id=v.length/3;for(let j=0;j<3;j++)v.push((v[a*3+j]+v[b*3+j])/2);edges.set(k,id);return id;};for(let k=0;k<g.Indices.length;k+=3){const [a,b,c]=g.Indices.slice(k,k+3),ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);i.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);}return mesh(v,i);}
export function editMesh(g,{operation,axis=0,index=0,amount=0}){
 if(![0,1,2].includes(axis)||!Number.isFinite(amount)||Math.abs(amount)>1)throw Error('Invalid mesh edit');
 if(operation==='subdivide')return subdivide(g);
 const v=[...g.Vertices],i=[...g.Indices];
 if(operation==='vertex'){if(!Number.isInteger(index)||index<0||index>=v.length/3)throw Error('Invalid vertex index');const k=index*3+axis,x=v[k]+amount;if(x<-.5||x>.5)throw Error('Vertex exceeds normalized bounds');v[k]=x;}
 else if(operation==='mirror'){for(let k=axis;k<v.length;k+=3)v[k]*=-1;for(let k=0;k<i.length;k+=3)[i[k+1],i[k+2]]=[i[k+2],i[k+1]];}
 else if(operation==='smooth'){const adj=Array.from({length:v.length/3},()=>new Set());for(let k=0;k<i.length;k+=3){const t=i.slice(k,k+3);for(const a of t)for(const b of t)if(a!==b)adj[a].add(b);}const old=[...v],w=Math.max(0,Math.min(1,amount));for(let a=0;a<adj.length;a++)if(adj[a].size)for(let j=0;j<3;j++){let sum=0;for(const b of adj[a])sum+=old[b*3+j];v[a*3+j]=old[a*3+j]*(1-w)+sum/adj[a].size*w;}}
 else throw Error('Unsupported mesh edit');return mesh(v,i);
}
export const ASSETS=['Table','Chair','Bookshelf','Sofa','Bed','Floor lamp','Potted plant','Barrel','Vase','Bowl','Stone pillar','Street lamp','Bench','Crate','Door','Window','Tree','Rock'];
export function assetParts(name){
 const p=(shape,position,size,material)=>({shape,position,size,material});
 const wood='Oak wood',dark='Dark walnut',steel='Brushed steel',cloth='Soft fabric',stone='Weathered concrete',green='Grass';
 const legs=(x,z,h,mat=wood)=>[-1,1].flatMap(a=>[-1,1].map(b=>p('Cube',[a*x,h/2,b*z],[.25,h,.25],mat)));
 const catalog={
 Table:[p('Cube',[0,2.55,0],[4,.25,2.5],wood),...legs(1.7,1,2.45)],
 Chair:[p('Cube',[0,1.45,0],[1.5,.2,1.5],wood),p('Cube',[0,2.2,-.65],[1.5,1.4,.18],wood),...legs(.55,.55,1.4)],
 Bookshelf:[...[-1,1].map(a=>p('Cube',[a*1.45,2.25,0],[.2,4.5,1.1],dark)),...Array.from({length:5},(_,i)=>p('Cube',[0,.15+i*1.05,0],[2.8,.18,1.1],wood)),p('Cube',[0,2.2,-.53],[2.8,4.4,.1],dark)],
 Sofa:[p('Cube',[0,.65,0],[3.6,1.1,1.6],cloth),p('Cube',[0,1.6,-.63],[3.6,1.4,.45],cloth),...[-1,1].map(a=>p('Cube',[a*1.55,1.15,0],[.48,1.05,1.6],cloth))],
 Bed:[p('Cube',[0,.35,0],[3.1,.65,5.2],dark),p('Cube',[0,.82,0],[2.9,.45,5],cloth),p('Cube',[0,1.1,-1.8],[2.3,.3,.9],'Glazed porcelain'),p('Cube',[0,1.1,-2.55],[3.1,1.6,.2],wood)],
 'Floor lamp':[p('Cylinder',[0,.12,0],[1,.24,1],steel),p('Cylinder',[0,1.75,0],[.12,3.3,.12],steel),p('Cone',[0,3.2,0],[1.1,.8,1.1],'Warm emissive')],
 'Potted plant':[p('Vase',[0,.5,0],[1,1,1],'Glazed porcelain'),p('Cylinder',[0,1.2,0],[.12,1.5,.12],wood),...[-1,1].map(a=>p('UV Sphere',[a*.3,1.65,0],[.75,.5,.65],green)),p('UV Sphere',[0,2,0],[.65,.65,.65],green)],
 Barrel:[p('Cylinder',[0,1,0],[1.5,2,1.5],wood),...[-.7,.7].map(y=>p('Torus',[0,1+y,0],[1.58,.3,1.58],steel))],
 Vase:[p('Vase',[0,.85,0],[1.3,1.7,1.3],'Glazed porcelain')],
 Bowl:[p('Bowl',[0,.4,0],[1.7,1.2,1.7],'Glazed porcelain')],
 'Stone pillar':[p('Cube',[0,.2,0],[1.5,.4,1.5],stone),p('Cylinder',[0,2.2,0],[1,4,1],stone),p('Cube',[0,4.3,0],[1.5,.35,1.5],stone)],
 'Street lamp':[p('Cylinder',[0,.15,0],[.9,.3,.9],steel),p('Cylinder',[0,2.5,0],[.17,5,.17],steel),p('UV Sphere',[0,5.1,0],[.7,.7,.7],'Warm emissive')],
 Bench:[p('Cube',[0,.85,0],[3,.2,1],wood),...legs(1.1,.35,.8,steel)],
 Crate:[p('Cube',[0,.8,0],[1.6,1.6,1.6],wood),...[-1,1].map(a=>p('Cube',[a*.81,.8,0],[.07,1.6,1.6],dark))],
 Door:[p('Cube',[0,1.8,0],[1.8,3.6,.2],wood),p('UV Sphere',[.65,1.7,.15],[.17,.17,.17],'Polished gold')],
 Window:[p('Cube',[0,1.6,0],[2.5,2.5,.12],'Clear glass'),...[-1,1].map(a=>p('Cube',[a*1.3,1.6,0],[.15,2.8,.23],wood)),...[-1,1].map(a=>p('Cube',[0,1.6+a*1.3,0],[2.7,.15,.23],wood))],
 Tree:[p('Cylinder',[0,1.6,0],[.5,3.2,.5],wood),p('UV Sphere',[0,3.5,0],[2.8,2.5,2.8],green),p('UV Sphere',[.7,4.1,0],[1.7,1.8,1.7],green)],
 Rock:[p('Icosphere',[0,.5,0],[1.7,1,1.3],'Black granite')]
 };
 if(!Object.hasOwn(catalog,name))throw Error('Unknown asset');return catalog[name];
}
export function meshOperations({shape,name=shape,position=[0,1,0],size=[2,2,2],resolution=20,material},parent,uid,presets){
 if(!Array.isArray(position)||position.length!==3||position.some(v=>!Number.isFinite(v)||Math.abs(v)>100000)||!Array.isArray(size)||size.length!==3||size.some(v=>!Number.isFinite(v)||v<.05||v>128))throw Error('Invalid mesh transform');
 const id=uid(),properties={Position:position,Size:size,Anchored:true,...(material&&Object.hasOwn(presets,material)?presets[material]:{})};
 return [{type:'create',id,className:'Part',name,parentId:parent,properties},{type:'create',id:uid(),className:'StudioGeometry',name:'Mesh',parentId:id,properties:primitive(shape,resolution)}];
}
export function assetOperations(name,origin,parent,uid,presets){const id=uid(),ops=[{type:'create',id,className:'Model',name,parentId:parent}];for(const p of assetParts(name))ops.push(...meshOperations({shape:p.shape,name:p.shape,position:p.position.map((v,i)=>v+origin[i]),size:p.size,resolution:12,material:p.material},id,uid,presets));return ops;}
export function stageOperations(scene,args,uid){
 const {label,step,total,operations}=args;if(typeof label!=='string'||!label.trim()||label.length>100||!Number.isInteger(step)||!Number.isInteger(total)||step<1||step>total||total>30||!Array.isArray(operations)||operations.length<1||operations.length>50||operations.some(o=>!['create','update'].includes(o.type)||o.className==='StudioBuildStage'))throw Error('Invalid build stage');
 const ws=scene.instances.find(n=>n.service&&n.className==='Workspace'),marker=scene.instances.find(n=>n.className==='StudioBuildStage');
 if(!ws)throw Error('Workspace missing');const properties={Label:label,Step:step,Total:total,OperationCount:operations.length};
 return [...operations,marker?{type:'update',id:marker.id,properties}:{type:'create',id:uid(),className:'StudioBuildStage',parentId:ws.id,name:'AI Build Progress',properties}];
}
