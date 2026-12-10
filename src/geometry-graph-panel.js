import {GRAPH_KINDS,evaluateGeometryGraph,defaultGeometryGraph} from './geometry-graph.js';
import {BASE_MESHES} from './clay-studio.js';
export function renderGeometryGraph(host,{el,btn,safe,ensure,apply,draw,original}){
 let graph=defaultGeometryGraph(),result=null,signature='';
 const cards=el('div',{class:'geometry-graph-cards'}),controls=el('div',{class:'character-tools'}),status=el('p',{class:'notice',text:'Preview the graph before applying.'}),json=el('textarea',{rows:'8',spellcheck:'false','aria-label':'Geometry graph JSON'}),canvas=el('canvas',{width:'480',height:'240',class:'pro-preview'});
 const select=(values,value,onChange)=>{const e=el('select',{},values.map(v=>el('option',{value:v,text:v})));e.value=value;e.onchange=()=>onChange(e.value);return e;};
 const num=(value,min,max,step,onChange)=>{const e=el('input',{type:'number',value,min,max,step});e.oninput=()=>{onChange(e.value.trim()?Number(e.value):null);};return e;};
 const field=(text,input)=>el('label',{text},[input]),invalidate=()=>{result=null;signature='';status.textContent='Graph changed; preview again.';json.value=JSON.stringify(graph,null,2);};
 const defaults=(kind,id,a='source')=>({id,kind,a,...(kind==='Transform'?{scale:.5,offset:[0,0,0]}:kind==='Join'?{b:'source'}:kind==='Primitive'?{shape:'Clay sphere',resolution:16}:kind==='Weld'?{amount:.001}:{amount:.1,axis:0})});
 const set=(node,key,value)=>{node[key]=value;invalidate();};
 function rebuild(){
 cards.replaceChildren();controls.replaceChildren();const ids=['source',...graph.nodes.map(n=>n.id)];
 cards.append(el('div',{class:'geometry-node'},[el('strong',{text:'Source · selected mesh'})]));
 for(const [index,n] of graph.nodes.entries()){
 const inputs=ids.slice(0,index+1);
 const content=[el('strong',{text:n.id}),field('Operation',select(GRAPH_KINDS,n.kind,v=>{graph.nodes[index]=defaults(v,n.id,n.a??'source');invalidate();rebuild();}))];
 if(n.kind==='Primitive'){content.push(field('Shape',select(BASE_MESHES,n.shape,v=>set(n,'shape',v))),field('Resolution',num(n.resolution,8,32,1,v=>set(n,'resolution',v))));}
 else{content.push(field('Input A',select(inputs,n.a,v=>set(n,'a',v))));
 if(n.kind==='Join')content.push(field('Input B',select(inputs,n.b,v=>set(n,'b',v))));
 if(n.kind==='Transform'){content.push(field('Scale',num(n.scale,.05,2,.05,v=>set(n,'scale',v))));for(let j=0;j<3;j++)content.push(field('Offset '+['X','Y','Z'][j],num(n.offset[j],-.5,.5,.05,v=>{n.offset[j]=v;invalidate();})));}
 if(['Smooth','Weld','Solidify'].includes(n.kind))content.push(field('Amount',num(n.amount??.1,.000001,1,.01,v=>set(n,'amount',v))));
 if(n.kind==='Mirror')content.push(field('Axis',select(['0','1','2'],String(n.axis??0),v=>set(n,'axis',Number(v)))));
 }
 cards.append(el('div',{class:'geometry-node'},content));}
 const addBtn=btn('Add node',()=>{if(graph.nodes.length>=8)return;let id=1;while(graph.nodes.some(n=>n.id==='n'+id))id++;const last=graph.nodes.at(-1)?.id??'source';graph.nodes.push(defaults('Transform','n'+id,last));graph.output='n'+id;invalidate();rebuild();});addBtn.disabled=graph.nodes.length>=8;
 const remove=btn('Remove last',()=>{if(!graph.nodes.length)return;const removed=graph.nodes.pop();if(graph.output===removed.id)graph.output=graph.nodes.at(-1)?.id??'source';invalidate();rebuild();});remove.disabled=!graph.nodes.length;
 controls.append(addBtn,remove,field('Output',select(graph.nodes.map(n=>n.id),graph.output,v=>{graph.output=v;invalidate();})));
 }
 function preview(){ensure();result=evaluateGeometryGraph(original,graph);signature=JSON.stringify(graph);draw(canvas,result.properties.Vertices,result.properties.Indices);status.textContent=result.report.map(r=>r.id+' '+r.kind+': '+r.vertices+' vertices / '+r.triangles+' triangles').join(' · ');}
 const importGraph=()=>{ensure();const next=JSON.parse(json.value);evaluateGeometryGraph(original,next);const seen=new Set(['source']);for(const n of next.nodes){if(n.kind!=='Primitive'&&!seen.has(n.a)||n.kind==='Join'&&!seen.has(n.b))throw Error('Arrange inputs before their dependent nodes');seen.add(n.id);}graph=next;invalidate();rebuild();};
 host.append(el('strong',{text:'Geometry Nodes · branched mesh graph'}),canvas,cards,controls,el('div',{class:'character-tools'},[btn('Preview graph',safe(preview)),btn('Bake graph to selected mesh',safe(async()=>{if(!result||signature!==JSON.stringify(graph))throw Error('Preview the current graph first');await apply(result.properties);}), 'primary'),btn('Reset graph',()=>{graph=defaultGeometryGraph();invalidate();rebuild();})]),status,el('details',{},[el('summary',{text:'Graph JSON · copy or import'}),json,btn('Load JSON graph',safe(importGraph))]),el('p',{class:'notice',text:'Connected input selectors, branching and join; max 8 nodes. Preview uses projected wireframe. Bake updates selected mesh only; graph JSON is not stored remotely. No arbitrary code or shader execution.'}));
 invalidate();rebuild();draw(canvas,original.Vertices,original.Indices);
}
