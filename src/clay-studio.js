import {primitive,meshOperations} from './mesh-studio.js';
export const BASE_MESHES=['Wedge','Rounded cube','Clay sphere','Clay block','Ellipsoid','Tube','Ring','Hemisphere','Head base','Torso base','Hand base','Foot base','Grid plane','Hex prism','Frustum','Rounded slab','Eye base','Finger base','Limb base','Ear base'];
export const MANNEQUINS=['Neutral mannequin','Articulated mannequin','Stylized mannequin','Robot mannequin'];
export const DEFORMS=['bend','twist','taper','bulge','flatten','push','pull','grab','relax','inflate','pinch'];
const round=x=>Math.round(x*1e6)/1e6,limit=x=>round(Math.min(.5,Math.max(-.5,x)));
const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const vec=(x,a,b)=>Array.isArray(x)&&x.length===3&&x.every(v=>finite(v,a,b));
function checked(v,i){if(v.length>24000||i.length>24000||v.some(x=>!Number.isFinite(x))||i.some(x=>!Number.isInteger(x)||x<0||x>=v.length/3))throw Error('Invalid or oversized mesh');return {Vertices:v.map(limit),Indices:i};}
function gridBox(n,rounded){const v=[],i=[],map=new Map(),at=p=>{const key=p.map(round).join(',');if(map.has(key))return map.get(key);let q=p;if(rounded){const c=p.map(x=>Math.max(-.32,Math.min(.32,x))),d=p.map((x,j)=>x-c[j]),l=Math.hypot(...d);q=c.map((x,j)=>x+.18*d[j]/l);}const id=v.length/3;v.push(...q);map.set(key,id);return id;};for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const b=(axis+1)%3,c=(axis+2)%3;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const point=(u,w)=>{const p=[0,0,0];p[axis]=sign*.5;p[b]=u/n-.5;p[c]=w/n-.5;return at(p);};const a=point(x,y),b1=point(x+1,y),c1=point(x,y+1),d=point(x+1,y+1);i.push(...(sign>0?[a,b1,c1,b1,d,c1]:[a,c1,b1,b1,c1,d]));}}return checked(v,i);}
function rings(profile,n){const v=[],i=[];for(const [rx,y,rz] of profile)for(let k=0;k<n;k++){const a=2*Math.PI*k/n;v.push(rx*Math.cos(a),y,rz*Math.sin(a));}for(let j=0;j<profile.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=a+n,d=b+n;i.push(a,c,b,b,c,d);}return checked(v,i);}
export function baseMesh(shape,resolution=24){if(!BASE_MESHES.includes(shape)||!Number.isInteger(resolution)||resolution<8||resolution>40)throw Error('Invalid base mesh');const n=resolution;
 if(shape==='Grid plane'){const v=[],i=[],m=Math.min(32,n);for(let z=0;z<=m;z++)for(let x=0;x<=m;x++)v.push(x/m-.5,0,z/m-.5);for(let z=0;z<m;z++)for(let x=0;x<m;x++){const a=z*(m+1)+x,b=a+1,c=a+m+1,d=c+1;i.push(a,c,b,b,c,d);}return checked(v,i);}
 if(shape==='Hex prism')return rings([[0,-.5,0],[.5,-.5,.5],[.5,.5,.5],[0,.5,0]],6);
 if(shape==='Frustum')return rings([[0,-.5,0],[.5,-.5,.5],[.28,.5,.28],[0,.5,0]],n);
 if(shape==='Rounded slab')return gridBox(Math.min(16,Math.max(4,Math.floor(n/2))),true);
 if(shape==='Eye base')return primitive('UV Sphere',n);
 if(shape==='Finger base')return rings([[0,-.5,0],[.34,-.47,.34],[.43,-.33,.43],[.48,.04,.48],[.4,.31,.4],[.25,.46,.25],[0,.5,0]],n);
 if(shape==='Limb base')return rings([[0,-.5,0],[.28,-.47,.28],[.39,-.32,.39],[.49,.05,.49],[.46,.3,.46],[.3,.46,.3],[0,.5,0]],n);
 if(shape==='Ear base')return rings([[0,-.5,0],[.22,-.43,.24],[.45,-.14,.42],[.48,.2,.45],[.29,.42,.29],[0,.5,0]],n);
 if(shape==='Wedge')return checked([-.5,-.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,-.5,.5,-.5,.5,.5,.5,.5,.5],[0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,1,5,2,0,4,5,0,5,1]);
 if(shape==='Rounded cube'||shape==='Clay block')return gridBox(Math.min(20,Math.max(4,Math.floor(n/2))),shape==='Rounded cube');
 if(shape==='Clay sphere'||shape==='Ellipsoid'){const g=primitive('UV Sphere',n);if(shape==='Ellipsoid')g.Vertices=g.Vertices.map((x,k)=>limit(x*(k%3===1?1:k%3===0?.78:.72)));return g;}
 if(shape==='Ring')return primitive('Torus',n);
 if(shape==='Tube')return rings([[.5,-.5,.5],[.5,.5,.5],[.35,.5,.35],[.35,-.5,.35],[.5,-.5,.5]],n);
 if(shape==='Hemisphere'){const p=[[0,-.5,0],[.5,-.5,.5]];for(let j=1;j<=n/2;j++){const a=Math.PI/2*j/Math.floor(n/2);p.push([.5*Math.cos(a),-.5+Math.sin(a),.5*Math.cos(a)]);}return rings(p,n);}
 if(shape==='Head base')return rings([[0,-.5,0],[.22,-.48,.23],[.37,-.28,.37],[.43,-.04,.43],[.46,.22,.43],[.35,.42,.34],[.12,.49,.12],[0,.5,0]],n);
 if(shape==='Torso base')return rings([[0,-.5,0],[.32,-.49,.36],[.35,-.27,.34],[.46,.08,.41],[.48,.28,.39],[.33,.43,.3],[.15,.5,.19],[0,.5,0]],n);
 if(shape==='Hand base')return rings([[0,-.5,0],[.22,-.48,.35],[.37,-.26,.43],[.45,.12,.38],[.31,.38,.25],[.13,.48,.17],[0,.5,0]],n);
 return rings([[0,-.5,0],[.37,-.48,.4],[.48,-.24,.47],[.45,.02,.4],[.3,.29,.3],[.22,.48,.25],[0,.5,0]],n);
}
export function baseOperations({shape,position=[0,1,0],size=[2,2,2],name=shape,resolution=24,orientation=[0,0,0],material='Matte clay'},parent,uid,presets){if(!vec(position,-100000,100000)||!vec(size,.05,128)||!vec(orientation,-36000,36000)||!Object.hasOwn(presets,material))throw Error('Invalid base transform or material');const id=uid();return [{type:'create',id,className:'Part',parentId:parent,name,properties:{Position:position,Size:size,Orientation:orientation,Anchored:true,...presets[material]}},{type:'create',id:uid(),className:'StudioGeometry',parentId:id,name:'Editable mesh',properties:baseMesh(shape,resolution)}];}
export function mannequinOperations({kind='Neutral mannequin',origin=[0,0,0],height=6,material='Matte clay'},parent,uid,presets){
 if(!MANNEQUINS.includes(kind)||!vec(origin,-99900,99900)||!finite(height,2,12)||!Object.hasOwn(presets,material))throw Error('Invalid mannequin');
 const id=uid(),ops=[{type:'create',id,className:'Model',parentId:parent,name:kind}],s=height/6,stylized=kind==='Stylized mannequin',robot=kind==='Robot mannequin',jointed=kind==='Articulated mannequin'||robot;
 const add=(name,shape,p,sz,rot=[0,0,0])=>{const args={shape,name,position:p.map((v,i)=>origin[i]+s*v),size:sz.map(v=>v*s),orientation:rot,material,resolution:16};const a=BASE_MESHES.includes(shape)?baseOperations(args,id,uid,presets):meshOperations(args,id,uid,presets);a[0].properties.Orientation=rot;ops.push(...a);};
 const head=stylized?1.04:.84;
 add('Head','Head base',[0,5.47,0],[head,.96,head*.91]);add('Neck','Capsule',[0,4.91,0],[.33,.45,.33]);
 add('Upper torso',robot?'Rounded cube':'Torso base',[0,4.13,0],[1.48,1.36,.76]);add('Waist','UV Sphere',[0,3.53,0],[1.05,.64,.66]);add('Pelvis','Rounded cube',[0,3.09,0],[1.18,.6,.76]);
 for(const [side,sign] of [['L',-1],['R',1]]){
 add('Shoulder '+side,'UV Sphere',[sign*.77,4.61,0],[.43,.43,.43]);add('Upper arm '+side,'Capsule',[sign*.97,4.07,0],[.45,1.05,.47],[0,0,sign*22]);add('Elbow '+side,'UV Sphere',[sign*1.18,3.6,0],[.35,.35,.35]);add('Forearm '+side,'Capsule',[sign*1.35,3.14,0],[.36,.94,.39],[0,0,sign*20]);add('Hand '+side,'Hand base',[sign*1.52,2.59,0],[.31,.51,.25],[0,0,sign*15]);
 add('Thigh '+side,'Capsule',[sign*.34,2.31,0],[.63,1.41,.66]);add('Knee '+side,'UV Sphere',[sign*.34,1.6,0],[.47,.43,.49]);add('Shin '+side,'Capsule',[sign*.34,.98,0],[.46,1.25,.47]);add('Foot '+side,'Foot base',[sign*.34,.23,.17],[.48,.46,.85]);if(jointed)add('Hip joint '+side,'UV Sphere',[sign*.34,2.95,0],[.58,.48,.58]);
 }return ops;
}
export function deformMesh(g,{operation,axis=1,amount=.1,center=[0,0,0],radius=.25,direction=[0,0,1],symmetry=false}){
 if(!DEFORMS.includes(operation)||![0,1,2].includes(axis)||!finite(amount,-1,1)||!vec(center,-.5,.5)||!finite(radius,.02,1.5)||!vec(direction,-1,1)||typeof symmetry!=='boolean')throw Error('Invalid sculpt parameters');
 const v=[...g.Vertices],idx=[...g.Indices];if(!v.length||v.length%3||idx.length%3||v.some(x=>!finite(x,-.500001,.500001))||idx.some(x=>!Number.isInteger(x)||x<0||x>=v.length/3))throw Error('Invalid source mesh');const b=(axis+1)%3,c=(axis+2)%3,adj=operation==='relax'?Array.from({length:v.length/3},()=>new Set()):null;if(adj)for(let k=0;k<idx.length;k+=3)for(const x of idx.slice(k,k+3))for(const y of idx.slice(k,k+3))if(x!==y)adj[x].add(y);
 const dlen=Math.hypot(...direction);if(['push','pull','grab'].includes(operation)&&dlen<1e-6)throw Error('Direction cannot be zero');const old=[...v];
 for(let k=0;k<v.length;k+=3){const p=old.slice(k,k+3),t=p[axis];let out=[...p];
 if(operation==='bend'){const a=t*amount*Math.PI;out[axis]=Math.sin(a)/(Math.abs(amount)<1e-6?1:amount*Math.PI);if(Math.abs(amount)<1e-6)out[axis]=t;out[b]=p[b]+(1-Math.cos(a))*(amount<0?-1:1)*.35;}
 else if(operation==='twist'){const a=t*amount*Math.PI*2;out[b]=p[b]*Math.cos(a)-p[c]*Math.sin(a);out[c]=p[b]*Math.sin(a)+p[c]*Math.cos(a);}
 else if(operation==='taper'||operation==='bulge'){const f=1+amount*(operation==='taper'?t:1-Math.abs(t)*2)*.75;out[b]*=f;out[c]*=f;}
 else if(operation==='flatten')out[axis]*=1-Math.abs(amount)*.95;
 else{const mirrored=[-center[0],center[1],center[2]],dist=Math.hypot(...p.map((x,j)=>x-center[j])),mirrorDist=symmetry?Math.hypot(...p.map((x,j)=>x-mirrored[j])):Infinity,mirror=mirrorDist<dist,dist0=Math.min(dist,mirrorDist),w=Math.max(0,1-dist0/radius);const fall=w*w*(3-2*w);if(fall>0){if(adj){const near=adj[k/3];if(near.size)for(let j=0;j<3;j++){let sum=0;for(const n of near)sum+=old[n*3+j];out[j]+=Math.abs(amount)*fall*(sum/near.size-p[j]);}}else if(operation==='inflate'||operation==='pinch'){const focus=mirror?mirrored:center;if(operation==='pinch'){for(let j=0;j<3;j++)out[j]+=(focus[j]-p[j])*Math.abs(amount)*fall*.75;}else{const len=Math.hypot(...p);if(len>1e-6)for(let j=0;j<3;j++)out[j]+=p[j]/len*amount*fall;}}else{const a=amount*fall*(operation==='push'?-1:1);for(let j=0;j<3;j++)out[j]+=direction[j]/dlen*a*(mirror&&j===0?-1:1);}}}
 for(let j=0;j<3;j++)v[k+j]=out[j];
 }return checked(v,idx);
}
