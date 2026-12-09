export const VISUAL_DEFAULTS=Object.freeze({preset:'Studio',quality:'Balanced',exposure:1,sun:2,ambient:1.85,fog:.0045,sky:'#c3cbd6',shadows:true,bloom:false,particle:'None',particleTarget:null});
export const PRESETS=Object.freeze({
 Studio:{sky:'#c3cbd6',sun:2,ambient:1.85,fog:.0045,exposure:1,bloom:false},
 Daylight:{sky:'#a9cfee',sun:3,ambient:1.4,fog:.002,exposure:1.05,bloom:false},
 Sunset:{sky:'#dab293',sun:2.6,ambient:1.15,fog:.008,exposure:1,bloom:true},
 Night:{sky:'#172738',sun:.25,ambient:.38,fog:.009,exposure:1.35,bloom:true},
 'Material preview':{sky:'#a3a6ad',sun:2.4,ambient:2.1,fog:0,exposure:1,bloom:false}
});
const clamp=(v,min,max,d)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d;
export function visualSettings(input={}){
 const v={...VISUAL_DEFAULTS,...input};
 return {preset:Object.hasOwn(PRESETS,v.preset)?v.preset:'Studio',quality:['Low','Balanced','High'].includes(v.quality)?v.quality:'Balanced',exposure:clamp(v.exposure,.25,3,1),sun:clamp(v.sun,0,5,2),ambient:clamp(v.ambient,0,4,1.85),fog:clamp(v.fog,0,.05,.0045),sky:typeof v.sky==='string'&&/^#[0-9a-f]{6}$/i.test(v.sky)?v.sky:'#c3cbd6',shadows:v.shadows===true,bloom:v.bloom===true,particle:['None','Sparks','Fireflies','Mist'].includes(v.particle)?v.particle:'None',particleTarget:typeof v.particleTarget==='string'&&/^[a-f0-9-]{36}$/i.test(v.particleTarget)?v.particleTarget:null};
}
export function materialValues(p={}){
 const metal=['Metal','DiamondPlate','CorrodedMetal','Foil'].includes(p.Material),glass=['Glass','Ice'].includes(p.Material);
 const rough={Metal:.24,DiamondPlate:.38,CorrodedMetal:.82,Foil:.18,Glass:.12,Ice:.21,SmoothPlastic:.27,Neon:.4,Wood:.7,WoodPlanks:.7,Grass:.95,Sand:.94,Concrete:.88,Marble:.31};
 return {metalness:metal?.78:Math.min(.8,Math.max(0,Number(p.Reflectance)||0)),roughness:rough[p.Material]??.75,emissiveIntensity:p.Material==='Neon'?2.4:0,opacity:Math.max(0,Math.min(1,1-(Number(p.Transparency)||0))),glass};
}
