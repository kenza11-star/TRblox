import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateGeometryGraph,defaultGeometryGraph} from '../src/geometry-graph.js';
const triangle={Vertices:[-.5,0,0,.5,0,0,0,.5,0],Indices:[0,1,2]};
test('branched graph joins translated copies with correct indices',()=>{const g=evaluateGeometryGraph(triangle,defaultGeometryGraph());assert.equal(g.properties.Vertices.length,18);assert.deepEqual(g.properties.Indices,[0,1,2,3,4,5]);assert.equal(g.report.length,3);assert.deepEqual(triangle.Indices,[0,1,2]);});
test('graph rejects cycles and missing references',()=>{assert.throws(()=>evaluateGeometryGraph(triangle,{nodes:[{id:'n1',kind:'Transform',a:'n1',scale:1,offset:[0,0,0]}],output:'n1'}),/cycle/);assert.throws(()=>evaluateGeometryGraph(triangle,{nodes:[{id:'n1',kind:'Join',a:'source',b:'missing'}],output:'n1'}),/Missing/);});
test('graph rejects out of bounds transforms',()=>{assert.throws(()=>evaluateGeometryGraph(triangle,{nodes:[{id:'n1',kind:'Transform',a:'source',scale:2,offset:[0,0,0]}],output:'n1'}),/Invalid/);});
test('primitive and modifier nodes invoke the existing mesh pipeline',()=>{const result=evaluateGeometryGraph(triangle,{nodes:[{id:'n1',kind:'Primitive',shape:'Grid plane',resolution:8},{id:'n2',kind:'Subdivide',a:'n1'}],output:'n2'});assert.ok(result.properties.Indices.length>result.report[0].triangles*3);});
