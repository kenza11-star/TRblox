import test from 'node:test';import assert from 'node:assert/strict';import {jumpSpeed,smoothAngle} from '../src/player.js';
test('jump height uses ballistic equation and no artificial jump without gravity',()=>{const g=196.2,v=jumpSpeed(g);assert.ok(Math.abs(v*v/(2*g)-5)<1e-8);assert.equal(jumpSpeed(0),0);});
test('turns across pi use shortest path',()=>{const a=smoothAngle(Math.PI-.05,-Math.PI+.05,1/60);assert.ok(a>Math.PI-.05&&a<Math.PI+.05);});
