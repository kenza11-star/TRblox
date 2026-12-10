import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyNativeExport} from '../src/native-sync.js';
const xml='<roblox version="4"></roblox>',p={changed:true,projectId:'p',revision:4,xml,filename:'map-r4.rbxlx',bytes:Buffer.byteLength(xml),sha256:createHash('sha256').update(xml).digest('hex'),compatibility:{warnings:[]}};
test('verified export matches selected revision',async()=>assert.equal(await verifyNativeExport(p,'p',4),p));
test('stale or wrong project is rejected',async()=>{await assert.rejects(verifyNativeExport(p,'other',4));await assert.rejects(verifyNativeExport(p,'p',5));});
test('tampered payload or unsafe filename is rejected',async()=>{for(const x of [{sha256:'0'.repeat(64)},{bytes:0},{filename:'../map.rbxlx'}])await assert.rejects(verifyNativeExport({...p,...x},'p',4));});
