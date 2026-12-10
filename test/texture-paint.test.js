import test from 'node:test';
import assert from 'node:assert/strict';
import {uvPixel,strokeSamples} from '../src/texture-paint-math.js';
test('UVs map bottom-left to canvas coordinates and clamp out-of-range',()=>{assert.deepEqual(uvPixel(0,0,512),[0,511]);assert.deepEqual(uvPixel(1,1,512),[511,0]);assert.deepEqual(uvPixel(-1,2,512),[0,0]);assert.throws(()=>uvPixel(NaN,1,512));});
test('stroke interpolates bounded samples and includes endpoint',()=>{const s=strokeSamples([0,0],[100,20],5);assert.ok(s.length>1&&s.length<=256);assert.deepEqual(s.at(-1),[100,20]);assert.throws(()=>strokeSamples([0,0],[1,1],0));});
