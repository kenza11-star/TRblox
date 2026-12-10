import {evaluateModifiers} from './topology.js';
import {baseMesh,BASE_MESHES} from './clay-studio.js';
export const GRAPH_KINDS=['Transform','Join','Primitive','Smooth','Subdivide','Mirror','Weld','Solidify'];
const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
function mesh(g){const v=g?.Vertices,i=g?.Indices;if(!Array.isArray(v)||!Array.isArray(i)||v.length<9||v.length>24000||v.length%3||i.length<3||i.length>24000||i.length%3||v.some(x=>!finite(x,-.500001,.500001))||i.some(x=>!Number.isInteger(x)||x<0||x>=v.length/3))throw Error('Invalid or oversized graph mesh');return {Vertices:[...v],Indices:[...i]};}
export function evaluateGeometryGraph(input,graph){
 if(!graph||!Array.isArray(graph.nodes)||graph.nodes.length<1||graph.nodes.length>8||typeof graph.output!=='string')throw Error('Graph needs 1–8 nodes and an output');
 const nodes=new Map();for(const n of graph.nodes){if(!n||typeof n.id!=='string'||!/^n[0-9]{1,6}$/.test(n.id)||nodes.has(n.id)||!GRAPH_KINDS.includes(n.kind))throw Error('Invalid graph node');nodes.set(n.id,n);}
 const cache=new Map([['source',mesh(input)]]),visiting=new Set(),report=[];
 function resolve(id){if(cache.has(id))return cache.get(id);if(visiting.has(id))throw Error('Graph contains a cycle');const n=nodes.get(id);if(!n)throw Error('Missing graph input: '+id);visiting.add(id);let g;
 if(n.kind==='Primitive'){if(!BASE_MESHES.includes(n.shape)||!Number.isInteger(n.resolution)||n.resolution<8||n.resolution>32)throw Error('Invalid primitive');g=baseMesh(n.shape,n.resolution);}
 else if(n.kind==='Join'){const a=resolve(n.a),b=resolve(n.b);g={Vertices:[...a.Vertices,...b.Vertices],Indices:[...a.Indices,...b.Indices.map(i=>i+a.Vertices.length/3)]};}
 else if(n.kind==='Transform'){const a=resolve(n.a),s=n.scale,o=n.offset;if(!finite(s,.05,2)||!Array.isArray(o)||o.length!==3||o.some(x=>!finite(x,-.5,.5)))throw Error('Invalid transform');g={Vertices:a.Vertices.map((v,i)=>v*s+o[i%3]),Indices:a.Indices};}
 else{const a=resolve(n.a),operation=n.kind.toLowerCase(),amount=n.amount??.1,axis=n.axis??0;g=evaluateModifiers(a,[{operation,amount,axis}]);}
 g=mesh(g);visiting.delete(id);cache.set(id,g);report.push({id,kind:n.kind,vertices:g.Vertices.length/3,triangles:g.Indices.length/3});return g;
 }
 if(graph.output==='source')throw Error('Choose an operation as output');const properties=resolve(graph.output);for(const n of graph.nodes)resolve(n.id);return {properties,report};
}
export function defaultGeometryGraph(){return {nodes:[{id:'n1',kind:'Transform',a:'source',scale:.45,offset:[-.25,0,0]},{id:'n2',kind:'Transform',a:'source',scale:.45,offset:[.25,0,0]},{id:'n3',kind:'Join',a:'n1',b:'n2'}],output:'n3'};}
