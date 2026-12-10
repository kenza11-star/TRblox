import * as T from 'three';
import {CLASSIC_HEIGHT,createClassicAvatar,disposeClassic} from './classic-avatar.js';
import {actorRecipe} from './actor-character.js';
import {buildCharacter,disposeCharacter} from './character-builder.js';
import {prepareDecodedAsset} from './asset-library.js';
export function actorSignature(n){const p=n.properties||{};return JSON.stringify([n.name,...Object.keys(p).filter(k=>k.startsWith('Character')).sort().map(k=>[k,p[k]])]);}
function shadow(root){root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});}
export function generatedPlayerAsset(n){const {root,clips}=buildCharacter(actorRecipe(n));shadow(root);return prepareDecodedAsset({scene:root,animations:clips});}
export function createActorPreview(n){
 if(!n.properties?.CharacterStyle||n.properties.CharacterStyle==='classic'){const a=createClassicAvatar();a.signature=actorSignature(n);return a;}
 const built=buildCharacter(actorRecipe(n)),model=built.root,root=new T.Group();model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y,k=CLASSIC_HEIGHT/Math.max(.001,height);model.scale.setScalar(k);model.position.y=-bounds.min.y*k;root.add(model);shadow(root);
 const get=name=>model.getObjectByName(name);const a={root,model,generated:true,head:get('Head'),torso:get('Torso'),limbs:[{arm:get('ShoulderL'),leg:get('HipL')},{arm:get('ShoulderR'),leg:get('HipR')}],signature:actorSignature(n)};
 a.rest=[a.head,a.torso,...a.limbs.flatMap(l=>[l.arm,l.leg])].map(j=>[j,j.rotation.clone()]);return a;
}
export function resetActorPreview(a){if(a.rest){for(const [j,r] of a.rest)j.rotation.copy(r);}else for(const j of [a.head,a.torso,...a.limbs.flatMap(l=>[l.arm,l.leg])])j.rotation.set(0,0,0);}
export function disposeActorPreview(a){if(a.generated)disposeCharacter(a.model);else disposeClassic(a);}
