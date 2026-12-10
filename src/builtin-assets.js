import {inspectGLB,MAX_GLB} from './asset-contract.js';
export const BUILTIN_ASSETS=Object.freeze([
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000001",
    "pack": "nature-kit",
    "name": "Oak tree",
    "height": 7,
    "file": "nature-kit-tree-oak.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000002",
    "pack": "nature-kit",
    "name": "Large rock",
    "height": 2,
    "file": "nature-kit-rock-largea.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000003",
    "pack": "nature-kit",
    "name": "Wooden bridge",
    "height": 2,
    "file": "nature-kit-bridge-wood.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000004",
    "pack": "nature-kit",
    "name": "Purple flowers",
    "height": 0.6,
    "file": "nature-kit-flower-purplea.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000005",
    "pack": "furniture-kit",
    "name": "Bench",
    "height": 1.5,
    "file": "furniture-kit-bench.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000006",
    "pack": "furniture-kit",
    "name": "Bookcase",
    "height": 3,
    "file": "furniture-kit-bookcaseopen.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000007",
    "pack": "furniture-kit",
    "name": "Chair",
    "height": 1.6,
    "file": "furniture-kit-chair.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  },
  {
    "id": "2b8d9a19-7c35-4cf8-9b21-000000000008",
    "pack": "furniture-kit",
    "name": "Table",
    "height": 1.5,
    "file": "furniture-kit-table.glb",
    "license": "CC0-1.0",
    "author": "Kenney"
  }
].map(Object.freeze));
export function builtinAsset(id){return BUILTIN_ASSETS.find(a=>a.id===id);}
export function searchBuiltinAssets(query='',pack='All'){const q=query.trim().toLowerCase();return BUILTIN_ASSETS.filter(a=>(pack==='All'||a.pack===pack)&&(!q||(a.name+' '+a.pack).toLowerCase().includes(q)));}
export async function readBuiltinAsset(id,load=fetch){const a=builtinAsset(id);if(!a)return undefined;const r=await load((import.meta.env?.BASE_URL||'/')+'builtin-assets/'+a.file,{credentials:'same-origin',redirect:'error'});if(!r.ok)throw Error('Built-in asset HTTP '+r.status);if(Number(r.headers.get('content-length'))>MAX_GLB)throw Error('Asset exceeds size limit');const bytes=await r.arrayBuffer();return {id:a.id,name:a.name+'.glb',bytes,meta:inspectGLB(bytes),builtin:true};}
export function assetPlacement(dims,height,target){if(!Array.isArray(dims)||dims.length!==3||dims.some(x=>!Number.isFinite(x)||x<=0)||!Number.isFinite(height)||height<=0||height>128||!Array.isArray(target)||target.length!==3||target.some(x=>!Number.isFinite(x)))throw Error('Invalid asset placement');const scale=Math.min(height/dims[1],128/Math.max(...dims));const size=dims.map(x=>Math.max(.05,x*scale));return {Size:size,Position:[target[0],target[1]+size[1]/2,target[2]]};}
