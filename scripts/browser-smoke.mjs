import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {spawn} from 'node:child_process';
import {makeProject,applyLocal,root} from '../src/model.js';
const url='http://127.0.0.1:4173';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===79)throw Error('Preview server did not start');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1000,height:700},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let project=makeProject('Browser smoke test');const id=crypto.randomUUID(),world=root(project).id;
 project=applyLocal(project,[{type:'create',id,className:'Part',name:'Smoke cube',parentId:world,properties:{Position:[0,3,0],Size:[4,4,4]}}]).project;
 let saves=0;const calls=[];
 await page.route('**/api/session',async route=>{const body=route.request().postDataJSON();const {action,args={}}=body;calls.push(action||body.op);
 let data;try{switch(action){case 'capabilities':data={advanced:true,visualExtensions:true,timeline:true,classes:{},robloxConfigured:false};break;case 'list_projects':data=[{id:project.id,name:project.name,revision:project.revision}];break;case 'get_project':data=project;break;case 'apply_scene_operations':{assert.equal(args.expectedRevision,project.revision);const next=applyLocal(project,args.operations);project=next.project;data={created:next.created};break;}case 'create_snapshot':saves++;data={id:crypto.randomUUID()};break;case 'list_versions':data=[];break;default:throw Error('Unexpected mocked action '+action);}await route.fulfill({json:{ok:true,data}});}catch(e){await route.fulfill({status:400,json:{ok:false,error:{message:e.message}}});}});
 await page.goto(url);await page.locator('#projectName').filter({hasText:'Browser smoke test'}).waitFor();await page.locator('.auth-gate').waitFor({state:'hidden'});await page.locator('#canvas canvas').first().waitFor();console.log('PASS auth gate and WebGL viewport');
 await page.locator('[data-tab="advanced"]').click();
 await page.getByRole('button',{name:'Dungeon generator',exact:true}).click();
 const dialog=page.locator('#dialog');await dialog.getByRole('button',{name:'Create / apply',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.ok(project.scene.instances.some(n=>n.name==='Dungeon 1'));console.log('PASS dungeon generation and save');
 await page.locator('#tree .tree-row').filter({hasText:'Smoke cube'}).click();await page.getByRole('button',{name:'Fragment preview',exact:true}).click();await dialog.getByText('Dynamic block fragments',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Close',exact:true}).click();console.log('PASS Advanced follows selected object');
 await page.getByRole('button',{name:'Camera path',exact:true}).click();await dialog.getByRole('button',{name:'Create / apply',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.ok(project.scene.instances.some(n=>n.className==='StudioSequence'));
 await page.locator('[data-tab="timeline"]').click();await page.getByRole('button',{name:'Play',exact:true}).last().click();await page.getByRole('button',{name:'Pause',exact:true}).click();await page.getByRole('button',{name:'Stop',exact:true}).last().click();console.log('PASS camera path and timeline controls');
 await page.locator('[data-tab="versions"]').click();await page.getByRole('button',{name:'Named snapshot',exact:true}).click();await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.equal(saves,1);console.log('PASS named snapshot');
 await page.setViewportSize({width:390,height:844});await page.locator('[data-tab="advanced"]').click();await page.getByRole('button',{name:'Game profiler',exact:true}).click();await dialog.getByText('Renderer diagnostics',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Close',exact:true}).click();console.log('PASS mobile panel and profiler');
 assert.deepEqual(errors,[]);console.log('PASS no uncaught browser exceptions; '+calls.length+' intercepted API calls');
}finally{await browser?.close();server.kill();}
