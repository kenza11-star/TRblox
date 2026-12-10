// Bounded visual wind and water motion, no particle or fog generation.
import * as T from 'three';
import {configureTerrainShader} from './terrain-material.js';
export function applyEnvironmentMotion(material,kind,clock,terrainMaps=null){
 const type=kind==='foliage'?'foliage':kind==='water-surface'?'water':kind==='terrain-grid'&&terrainMaps?'terrain':'none';
 if(material.userData.environmentMotion===type)return;
 material.userData.environmentMotion=type;
 material.side=type==='foliage'?T.DoubleSide:T.FrontSide;
 material.customProgramCacheKey=()=> 'environment-motion-v2:'+type;
 material.onBeforeCompile=shader=>{
  if(type==='none')return;
  if(type==='terrain'){configureTerrainShader(shader,terrainMaps);return;}
  shader.uniforms.envClock=clock;
  if(type==='foliage'){
   shader.vertexShader='uniform float envClock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat envBend = pow(clamp(position.y+0.5,0.0,1.0),2.0);\nvec3 envP = (modelMatrix * vec4(position,1.0)).xyz;\ntransformed.x += 0.0035 * envBend * sin(envClock*1.6+envP.x*0.27+envP.z*0.17);\ntransformed.z += 0.0025 * envBend * cos(envClock*1.15+envP.z*0.21);');
  }else{
   shader.vertexShader='varying vec2 envWaterXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nenvWaterXZ=(modelMatrix*vec4(position,1.0)).xz;');
   shader.fragmentShader='uniform float envClock; varying vec2 envWaterXZ;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat envWaveA=sin(envWaterXZ.x*2.1+envWaterXZ.y*0.6-envClock*1.8);\nfloat envWaveB=cos(envWaterXZ.y*1.8-envWaterXZ.x*0.4+envClock*1.2);\nnormal=normalize(normal+vec3(envWaveA*0.065,envWaveB*0.055,0.0));');
  }
 };
 material.needsUpdate=true;
}
