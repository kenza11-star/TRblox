import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {AnimationGraphPlayer,validateTransition} from '../src/animation-graph.js';
test('validates mapping and rejects missing states',()=>{assert.equal(validateTransition({Walk:1},'Walk',2,.3),1);assert.throws(()=>validateTransition({},'Walk',2,.3));assert.throws(()=>validateTransition({Walk:1},'Walk',2,8));});
test('real mixer transitions and clears outgoing action',()=>{const root=new T.Object3D(),clips=[new T.AnimationClip('Idle',2,[new T.NumberKeyframeTrack('.position[x]',[0,2],[0,0])]),new T.AnimationClip('Walk',2,[new T.NumberKeyframeTrack('.position[x]',[0,2],[1,1])])],mixer=new T.AnimationMixer(root),p=new AnimationGraphPlayer(mixer,clips);
 p.transition({Idle:0},'Idle',.5);p.update(.1);p.transition({Walk:1},'Walk',.5);p.update(.25);assert.ok(root.position.x>0&&root.position.x<1);p.update(.3);assert.equal(p.outgoing,null);assert.ok(Math.abs(root.position.x-1)<.001);p.stop();assert.equal(p.current,null);
});
