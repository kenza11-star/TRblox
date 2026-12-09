import {guiPreview} from './advanced-preview.js';
import {GUI_OBJECTS} from './advanced.js';
import {moveGuiPosition,guiMoveOperations} from './gui-designer-math.js';
export function openGuiDesigner({project,mutate,getProject,el,btn,modal,guarded,handle}){
 const screens=project.scene.instances.filter(n=>n.className==='ScreenGui'&&n.properties.Enabled!==false);if(!screens.length)throw Error('Create a ScreenGui or UI template first');
 const originals=new Map(project.scene.instances.filter(n=>GUI_OBJECTS.includes(n.className)).map(n=>[n.id,[...(n.properties.Position??[0,0,0,0])]])),changes=new Map(),preview=el('div',{class:'gui-preview gui-design-surface'}),select=el('select',{},screens.map(n=>el('option',{value:n.id,text:n.name}))),status=el('p',{class:'notice',text:'Drag a visible GUI element to change its position.'}),dialog=document.getElementById('dialog');
 let active=null;
 const node=id=>project.scene.instances.find(n=>n.id===id);
 const redraw=()=>{guiPreview(preview,{instances:project.scene.instances.filter(n=>n.className!=='ScreenGui'||n.id===select.value).map(n=>changes.has(n.id)?{...n,properties:{...n.properties,Position:changes.get(n.id)}}:n)});status.textContent=changes.size+' edited element(s) · changes are not saved yet';};
 const style=(e,pos)=>{e.style.left='calc('+pos[0]*100+'% + '+pos[1]+'px)';e.style.top='calc('+pos[2]*100+'% + '+pos[3]+'px)';};
 preview.addEventListener('pointerdown',e=>{const target=e.target.closest('[data-gui-node-id]');if(!target||active)return;const id=target.dataset.guiNodeId;if(!originals.has(id))return;e.preventDefault();active={id,target,pointer:e.pointerId,x:e.clientX,y:e.clientY,position:[...(changes.get(id)||originals.get(id))]};preview.setPointerCapture(e.pointerId);status.textContent='Moving '+node(id).name;});
 preview.addEventListener('pointermove',e=>{if(!active||active.pointer!==e.pointerId)return;try{const next=moveGuiPosition(active.position,e.clientX-active.x,e.clientY-active.y);changes.set(active.id,next);style(active.target,next);}catch(err){handle(err);}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])preview.addEventListener(event,e=>{if(active?.pointer===e.pointerId){active=null;status.textContent=changes.size+' edited element(s) · changes are not saved yet';}});
 select.onchange=()=>{active=null;redraw();};
 modal('GUI Layout Designer',[el('label',{text:'Screen'},[select]),preview,status,btn('Reset unsaved positions',()=>{active=null;changes.clear();redraw();}),el('p',{class:'notice',text:'Drag updates pixel offsets while preserving scale and anchor. Nested and rotated GUI objects are preview approximations. Scripts and images are not executed.'})],[btn('Save layout',guarded(async()=>{const current=getProject();if(current.id!==project.id||current.revision!==project.revision)throw Error('Scene changed; close and reopen layout designer');const ops=guiMoveOperations(originals,changes);if(!ops.length)throw Error('No changes to save');if(await mutate(ops,{pick:false}))dialog.close();}),'primary')]);
 redraw();
}
