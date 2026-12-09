import test from 'node:test';
import assert from 'node:assert/strict';
import {dungeonOperations,cinematicTracks,environmentOperations,uiOperations,fragmentOperations,profileStats} from '../src/expansion.js';
import {makeProject,applyLocal,root} from '../src/model.js';
import {validateTracks} from '../src/timeline.js';
const uuid=()=>{let n=0;return()=>('00000000-0000-4000-8000-'+String(++n).padStart(12,'0'));};
test('dungeon is deterministic, connected and bounded',()=>{
 const a=dungeonOperations({size:8,seed:42},'workspace',uuid()),b=dungeonOperations({size:8,seed:42},'workspace',uuid());
 assert.deepEqual(a,b);assert.equal(a.passages.length,63);assert.ok(a.operations.length<150);
 const seen=new Set([0]);for(let i=0;i<64;i++)for(const [x,y] of a.passages){if(seen.has(x))seen.add(y);if(seen.has(y))seen.add(x);}
 assert.equal(seen.size,64);assert.throws(()=>dungeonOperations({size:100},'workspace',uuid()));
});
test('camera presets satisfy track validation',()=>{
 for(const mode of ['Orbit','Dolly','Reveal'])assert.equal(validateTracks(cinematicTracks({mode}),8).length,2);
 const keys=cinematicTracks()[0].keys;assert.ok(Math.abs(keys[0].value[2]-keys.at(-1).value[2])<1e-8);
 assert.throws(()=>cinematicTracks({duration:0}));
});
test('generated operations satisfy the existing local scene contract',()=>{
 const p=makeProject('Upgrade test'),id=uuid(),world=root(p).id,lighting=root(p,'Lighting').id,gui=root(p,'StarterGui').id;
 const ops=[...dungeonOperations({size:3},world,id).operations,...environmentOperations('Night',null,lighting,id),...uiOperations('Inventory',gui,id)];
 const next=applyLocal(p,ops).project;
 assert.equal(next.scene.instances.filter(n=>n.className==='StudioEnvironment').length,1);
 assert.equal(next.scene.instances.filter(n=>n.name.startsWith('Slot ')&&n.className==='Frame').length,9);
 const existing=next.scene.instances.find(n=>n.className==='StudioEnvironment');
 assert.equal(environmentOperations('Day',existing.id,lighting,id)[0].type,'update');
});
test('fragment copies are dynamic and non-destructive',()=>{
 const node={className:'Part',properties:{Position:[0,8,0],Size:[4,4,4],Color:[.5,.5,.5]}},before=structuredClone(node);
 const ops=fragmentOperations(node,3,'workspace',uuid());assert.equal(ops.length,28);assert.ok(ops.slice(1).every(o=>!o.properties.Anchored));assert.deepEqual(node,before);
 assert.throws(()=>fragmentOperations({...node,properties:{...node.properties,Shape:'Ball'}},2,'workspace',uuid()));
});
test('profiler reports actual counts and unknown values as null',()=>{assert.deepEqual(profileStats({render:{calls:8,triangles:200},memory:{textures:2,geometries:3}},14,'60 FPS'),{frameText:'60 FPS',instances:14,drawCalls:8,triangles:200,geometries:3,textures:2});assert.equal(profileStats({},0).drawCalls,null);});
