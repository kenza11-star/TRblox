import test from 'node:test';import assert from 'node:assert/strict';import {movement,grounded} from '../src/player.js';
test('camera-relative movement is normalized',()=>{const [x,z]=movement(1,1,0);assert.ok(Math.abs(Math.hypot(x,z)-1)<1e-10);const [a,b]=movement(0,-1,Math.PI/2);assert.ok(Math.abs(a+1)<1e-10);assert.ok(Math.abs(b)<1e-10);});
test('ground contact distinguishes ground and walls',()=>{const body={},other={};assert.equal(grounded([{bi:body,bj:other,ni:{y:-1}}],body),true);assert.equal(grounded([{bi:other,bj:body,ni:{y:1}}],body),true);assert.equal(grounded([{bi:body,bj:other,ni:{y:0}}],body),false);});

import * as C from 'cannon-es';
test('actual cannon contacts recognize floor',()=>{const world=new C.World({gravity:new C.Vec3(0,-30,0)});const floor=new C.Body({mass:0,shape:new C.Box(new C.Vec3(10,.5,10)),position:new C.Vec3(0,-.5,0)});const body=new C.Body({mass:4,shape:new C.Sphere(.82),position:new C.Vec3(0,3,0)});world.addBody(floor);world.addBody(body);for(let i=0;i<120;i++)world.step(1/60);assert.ok(body.position.y>.7);assert.ok(grounded(world.contacts,body));});
