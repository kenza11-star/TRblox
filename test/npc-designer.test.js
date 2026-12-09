import test from 'node:test';
import assert from 'node:assert/strict';
import {patrolRoute,npcOperations} from '../src/npc-designer.js';
import {makeProject,applyLocal,root} from '../src/model.js';
const uid=()=>crypto.randomUUID();
test('rectangular route uses distance-based timing and closes',()=>{const p=patrolRoute(12,8,4);assert.equal(p.duration,10);assert.deepEqual(p.points[0],p.points.at(-1));assert.throws(()=>patrolRoute(128,128,1));});
test('NPC emits valid scene operations and an opt-in native script',()=>{const p=makeProject('NPC test'),ops=npcOperations({name:'Guide',dialogue:'He said "hello"',origin:[0,0,0]},root(p).id,root(p,'ServerScriptService').id,uid);const n=applyLocal(p,ops).project;const script=n.scene.instances.find(n=>n.className==='Script');assert.ok(script.properties.Disabled);assert.ok(script.properties.Source.includes('PivotTo'));assert.ok(script.properties.Source.includes(JSON.stringify('He said "hello"')));assert.equal(n.scene.instances.find(n=>n.className==='StudioSequence').properties.Tracks.length,6);});
test('invalid NPC names and multiline dialogue are rejected',()=>{assert.throws(()=>npcOperations({name:'bad"name'},'workspace','scripts',uid));assert.throws(()=>npcOperations({name:'Guide',dialogue:'a\nb'},'workspace','scripts',uid));});
