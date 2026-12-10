import * as C from 'cannon-es';
// Exact static mesh collision for sphere/capsule playtest. Cannon's Trimesh does not support all box/convex pairs.
export function terrainCollider(geometry,size){const v=geometry.Vertices,i=geometry.Indices;if(!Array.isArray(v)||v.length<9||v.length>24000||!Array.isArray(i)||i.length<3||i.length>24000||!Array.isArray(size)||size.length!==3||size.some(x=>!Number.isFinite(x)||x<=0))throw Error('Invalid terrain collider');return new C.Trimesh(v.map((x,n)=>x*size[n%3]),i);}
