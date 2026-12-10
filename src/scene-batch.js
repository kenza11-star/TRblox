import {isPart,root,MATERIALS} from './model.js';
export const BATCH_LIMIT=500;
export function workspaceParts(project,{query='',kind='All'}={}){
 const ns=project.scene.instances,byId=new Map(ns.map(n=>[n.id,n])),ws=root(project)?.id,q=query.trim().toLowerCase();
 if(!['All','Part','WedgePart','SpawnLocation'].includes(kind))throw Error('Invalid part type');
 const within=n=>{const seen=new Set();while(n&&!seen.has(n.id)){if(n.id===ws)return true;seen.add(n.id);n=byId.get(n.parentId);}return false;};
 return ns.filter(n=>!n.service&&isPart(n)&&within(n)&&(kind==='All'||n.className===kind)&&(!q||(n.name+' '+n.className).toLowerCase().includes(q)));
}
export function batchPartOperations(project,ids,settings){
 if(!Array.isArray(ids)||!ids.length||ids.length>BATCH_LIMIT||new Set(ids).size!==ids.length)throw Error('Select 1–500 unique parts');
 const allowed=new Set(workspaceParts(project).map(n=>n.id));if(ids.some(id=>!allowed.has(id)))throw Error('Selection changed or contains a non-workspace part');
 const props={};for(const key of ['Anchored','CanCollide','CastShadow'])if(settings[key]!==undefined){if(typeof settings[key]!=='boolean')throw Error('Invalid '+key);props[key]=settings[key];}
 if(settings.Material!==undefined){if(!MATERIALS.includes(settings.Material))throw Error('Invalid material');props.Material=settings.Material;}
 if(settings.Transparency!==undefined){if(typeof settings.Transparency!=='number'||!Number.isFinite(settings.Transparency)||settings.Transparency<0||settings.Transparency>1)throw Error('Transparency must be 0–1');props.Transparency=settings.Transparency;}
 if(settings.Color!==undefined){if(!Array.isArray(settings.Color)||settings.Color.length!==3||settings.Color.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))throw Error('Invalid color');props.Color=settings.Color;}
 if(!Object.keys(props).length)throw Error('Choose at least one property');
 return ids.map(id=>({type:'update',id,properties:structuredClone(props)}));
}
