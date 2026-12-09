export const defaults={name:'Character',style:'stylized',skin:'#bd8c66',hair:'#302a25',shirt:'#305ea0',pants:'#283342',boots:'#292e35',accent:'#b94437',hairStyle:'short',cape:false,helmet:false};
export function characterRecipe(a={}){
 if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Invalid character recipe');
 const x={...defaults};for(const k of Object.keys(defaults))if(Object.hasOwn(a,k))x[k]=a[k];
 if(typeof x.name!=='string'||!x.name.trim()||x.name.length>80)throw Error('Invalid character name');
 if(!['stylized','block','robot'].includes(x.style)||!['short','long','none'].includes(x.hairStyle))throw Error('Invalid character style');
 for(const k of ['skin','hair','shirt','pants','boots','accent'])if(typeof x[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(x[k]))throw Error('Invalid '+k+' color');
 for(const k of ['cape','helmet'])if(typeof x[k]!=='boolean')throw Error('Invalid '+k);
 return x;
}
