import * as T from 'three';
import {PART_EXT,extDefaults} from './visual-contract.js';
import {RemoteMaterials,clearRemoteMaps} from './remote-materials.js';
import {buildSurfaceMaps,surfaceSample} from './surface-maps.js';
const scales=[.25,.5,1,2,4,8,16];
export function textureValue(kind,x,y){return surfaceSample(kind,x/128,y/128).height;}
export function pbrSettings(p={}){return {...extDefaults(PART_EXT),...Object.fromEntries(Object.keys(PART_EXT).filter(k=>p[k]!==undefined).map(k=>[k,p[k]]))};}
export class PBRLibrary{
 constructor(){this.cache=new Map();this.canvasCache=new Map();this.remote=new RemoteMaterials();}
 release(m){this.remote.release(m);}
 retry(m){this.remote.retry(m);}
 textures(kind,scale){const s=scales.reduce((a,b)=>Math.abs(b-scale)<Math.abs(a-scale)?b:a),key=kind+':'+s;if(this.cache.has(key))return this.cache.get(key);
 let images=this.canvasCache.get(kind);if(!images){const size=256,maps=buildSurfaceMaps(kind,size);images={};for(const [role,bytes] of Object.entries(maps)){const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),im=ctx.createImageData(size,size);im.data.set(bytes);ctx.putImageData(im,0,0);images[role]=canvas;}this.canvasCache.set(kind,images);}
 const make=(role,space)=>{const t=new T.CanvasTexture(images[role]);t.colorSpace=space;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(s,s);t.anisotropy=4;return t;};
 const out={map:make('color',T.SRGBColorSpace),bump:make('height',T.NoColorSpace),roughness:make('roughness',T.NoColorSpace)};this.cache.set(key,out);return out;
 }
 apply(m,p,baseMap){const q=pbrSettings(p);const active=q.PBREnabled===true;
 clearRemoteMaps(m);m.map=baseMap||null;m.bumpScale=0;m.normalScale.set(1,1);m.aoMapIntensity=1;if(!active||!q.PBRAsset){this.remote.release(m);m.userData.pbrStatus='local';}m.clearcoat=0;m.clearcoatRoughness=.25;m.transmission=0;m.ior=1.5;m.thickness=0;
 if(active){m.color.setRGB(...(p.Color||[.64,.64,.64]),T.SRGBColorSpace);m.metalness=q.PBRMetalness;m.roughness=q.PBRRoughness;m.emissive.setRGB(...q.PBREmissionColor,T.SRGBColorSpace);m.emissiveIntensity=q.PBREmission;m.clearcoat=q.PBRCoat;m.clearcoatRoughness=q.PBRCoatRoughness;m.transmission=q.PBRTransmission;m.ior=q.PBRIOR;m.thickness=q.PBRThickness;
 if(q.PBRAsset){m.map=null;this.remote.request(q,m);}else if(q.PBRTexture!=='None'){const t=this.textures(q.PBRTexture,q.PBRScale);m.map=t.map;m.bumpMap=t.bump;m.roughnessMap=t.roughness;m.bumpScale=q.PBRBump;}else m.map=null;
 if(m.transmission>0){m.opacity=1;m.transparent=false;m.depthWrite=true;}
 }
 m.needsUpdate=true;
 }
}
