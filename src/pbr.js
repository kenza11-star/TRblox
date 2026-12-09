import * as T from 'three';
import {PART_EXT,extDefaults} from './visual-contract.js';
import {RemoteMaterials,clearRemoteMaps} from './remote-materials.js';
const scales=[.25,.5,1,2,4,8,16];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
export function textureValue(kind,x,y){
 const u=x/128,v=y/128,r=hash(x,y),noise=hash(Math.floor(x/4),Math.floor(y/4));
 switch(kind){
 case 'Brick':{const row=Math.floor(y/16),xx=(x+(row%2)*16)%32;return y%16<2||xx<2?.32:.73+.20*noise+.07*r;}
 case 'Tiles':return x%32<2||y%32<2?.35:.93+.06*r;
 case 'Wood':return .65+.19*Math.sin(2*Math.PI*(u*10+.24*Math.sin(v*2*Math.PI)))+.12*noise;
 case 'Metal':return .82+.12*hash(0,y)+.06*r;
 case 'Marble':return .94-.44*Math.pow(Math.abs(Math.sin((u+v)*Math.PI*3+.7*Math.sin(v*6.28)+.25*Math.sin(u*18.85))),12);
 case 'Fabric':return .63+.24*((x%4<2)===(y%4<2)?1:0)+.09*r;
 case 'Grass':return .53+.32*r+.12*noise;
 case 'Sand':return .78+.19*r;
 case 'Stone':return .56+.32*noise+.10*r;
 case 'Water':return .75+.16*Math.sin(u*25.1327+Math.sin(v*12.5664))+.08*Math.cos(v*18.8496);
 default:return .70+.22*noise+.08*r;
 }
}
export function pbrSettings(p={}){return {...extDefaults(PART_EXT),...Object.fromEntries(Object.keys(PART_EXT).filter(k=>p[k]!==undefined).map(k=>[k,p[k]]))};}
export class PBRLibrary{
 constructor(){this.cache=new Map();this.remote=new RemoteMaterials();}
 release(m){this.remote.release(m);}
 retry(m){this.remote.retry(m);}
 textures(kind,scale){const s=scales.reduce((a,b)=>Math.abs(b-scale)<Math.abs(a-scale)?b:a),key=kind+':'+s;if(this.cache.has(key))return this.cache.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),im=ctx.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,v=Math.round(clamp(textureValue(kind,x,y),0,1)*255);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}ctx.putImageData(im,0,0);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(s,s);const bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
 const out={map,bump};this.cache.set(key,out);return out;
 }
 apply(m,p,baseMap){const q=pbrSettings(p);const active=q.PBREnabled===true;
 clearRemoteMaps(m);m.map=baseMap||null;m.bumpScale=0;m.normalScale.set(1,1);m.aoMapIntensity=1;if(!active||!q.PBRAsset){this.remote.release(m);m.userData.pbrStatus='local';}m.clearcoat=0;m.clearcoatRoughness=.25;m.transmission=0;m.ior=1.5;m.thickness=0;
 if(active){m.color.setRGB(...(p.Color||[.64,.64,.64]),T.SRGBColorSpace);m.metalness=q.PBRMetalness;m.roughness=q.PBRRoughness;m.emissive.setRGB(...q.PBREmissionColor,T.SRGBColorSpace);m.emissiveIntensity=q.PBREmission;m.clearcoat=q.PBRCoat;m.clearcoatRoughness=q.PBRCoatRoughness;m.transmission=q.PBRTransmission;m.ior=q.PBRIOR;m.thickness=q.PBRThickness;
 if(q.PBRAsset){m.map=null;this.remote.request(q,m);}else if(q.PBRTexture!=='None'){const t=this.textures(q.PBRTexture,q.PBRScale);m.map=t.map;m.bumpMap=t.bump;m.bumpScale=q.PBRBump;}else m.map=null;
 if(m.transmission>0){m.opacity=1;m.transparent=false;m.depthWrite=true;}
 }
 m.needsUpdate=true;
 }
}
