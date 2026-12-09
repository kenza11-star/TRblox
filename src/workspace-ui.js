// UI-only preferences: never mutate scene data or cloud authorization.
export const UI_DEFAULTS=Object.freeze({left:186,right:248,bottom:184,compact:false,ribbon:false});
export function uiPreferences(raw={}){
 const clamp=(x,min,max,d)=>typeof x==='number'&&Number.isFinite(x)?Math.round(Math.min(max,Math.max(min,x))):d;
 return {left:clamp(raw.left,116,340,186),right:clamp(raw.right,150,420,248),bottom:clamp(raw.bottom,92,420,184),compact:raw.compact===true,ribbon:raw.ribbon===true};
}
export function propertyGroup(key){
 if(['Duration','Loop','NativeEnabled','Tracks'].includes(key))return 'Animation';
 if(key.startsWith('Roblox'))return 'Roblox Export';
 if(key.startsWith('PBR'))return 'PBR Surface';
 if(['Effect','Rate','Lifetime','Speed','ParticleSize','Spread','Opacity','Gravity','Additive'].includes(key))return 'Particles';
 if(['SkyColor','SunColor','SunIntensity','AmbientIntensity','SunAzimuth','SunElevation','Exposure','FogDensity','Bloom','BloomStrength','BloomThreshold','Reflections'].includes(key))return 'Environment';
 if(['Position','Orientation','Size','Scale','Offset','CFrame'].includes(key))return 'Transform';
 if(['Color','Material','Transparency','Reflectance','Shape','CastShadow','Texture','TextureId','MeshId','MeshType'].includes(key))return 'Appearance';
 if(['Anchored','CanCollide','CanTouch','CanQuery','Massless','Locked','CustomPhysicalProperties'].includes(key))return 'Physics';
 if(['Brightness','Range','Angle','Enabled','Shadows','Face'].includes(key))return 'Lighting';
 if(['Volume','PlaybackSpeed','Looped','SoundId'].includes(key))return 'Audio';
 if(['Source','Disabled'].includes(key))return 'Script';
 return 'Other';
}
export function nodeTone(n){
 if(n.service)return 'service';
 if(['Script','LocalScript','ModuleScript'].includes(n.className))return 'script';
 if(['PointLight','SpotLight','SurfaceLight'].includes(n.className))return 'light';
 if(['Model','Folder'].includes(n.className))return 'folder';
 if(n.className==='SpawnLocation')return 'spawn';
 return 'part';
}
export function dockLimits(width,side,other=0){
 return Math.max(side==='left'?116:150,Math.min(side==='left'?340:420,width-other-220));
}
export function installWorkspaceUI({app,workspace,onFocus,onView,onReset}){
 const key='trblox-workspace-ui-v1';let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 let prefs=uiPreferences(saved);
 const $=id=>document.getElementById(id);
 const apply=()=>{
  const width=workspace.clientWidth||innerWidth,scale=width<1000?.8:1;
  workspace.style.setProperty('--left-size',Math.max(116,Math.round(prefs.left*scale))+'px');
  workspace.style.setProperty('--right-size',Math.max(150,Math.round(prefs.right*scale))+'px');
  workspace.style.setProperty('--bottom-size',Math.min(prefs.bottom,Math.max(92,workspace.clientHeight*.58))+'px');
  app.classList.toggle('compact-ui',prefs.compact);app.classList.toggle('ribbon-collapsed',prefs.ribbon);
  $('compactUI').classList.toggle('active',prefs.compact);$('toggleRibbon').setAttribute('aria-expanded',String(!prefs.ribbon));$('toggleRibbon').textContent=prefs.ribbon?'⌄':'⌃';
 };
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}};
 const set=(patch)=>{prefs=uiPreferences({...prefs,...patch});apply();save();};
 function bind(id,axis,get){
  const e=$(id);let start=null;
  e.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;ev.preventDefault();start={id:ev.pointerId,x:ev.clientX,y:ev.clientY,base:{...prefs}};e.setPointerCapture(ev.pointerId);app.classList.add('resizing-ui');});
  e.addEventListener('pointermove',ev=>{if(!start||start.id!==ev.pointerId)return;const dx=ev.clientX-start.x,dy=ev.clientY-start.y;set(get(start.base,dx,dy));});
  const end=ev=>{if(start?.id!==ev.pointerId)return;start=null;app.classList.remove('resizing-ui');};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(event,end);
  e.addEventListener('keydown',ev=>{const delta={ArrowLeft:-12,ArrowRight:12,ArrowUp:-12,ArrowDown:12}[ev.key];if(delta===undefined)return;ev.preventDefault();set(get(prefs,axis==='x'?delta:0,axis==='y'?delta:0));});
 }
 bind('leftResize','x',(b,dx)=>({left:Math.min(dockLimits(workspace.clientWidth,'left',workspace.classList.contains('no-right')?0:workspace.querySelector('.right').clientWidth),b.left+dx)}));
 bind('rightResize','x',(b,dx)=>({right:Math.min(dockLimits(workspace.clientWidth,'right',workspace.classList.contains('no-left')?0:workspace.querySelector('.left').clientWidth),b.right-dx)}));
 bind('bottomResize','y',(b,dx,dy)=>({bottom:Math.min(Math.max(92,workspace.clientHeight*.58),b.bottom-dy)}));
 $('toggleRibbon').onclick=()=>set({ribbon:!prefs.ribbon});$('compactUI').onclick=()=>set({compact:!prefs.compact});
 $('resetUI').onclick=()=>{prefs=uiPreferences();workspace.classList.remove('no-left','no-right');if(innerWidth<=650)workspace.classList.add('no-left','no-right');else if(innerWidth<780)workspace.classList.add('no-left');apply();save();onReset?.();};
 $('viewportFocus').onclick=onFocus;$('viewportPerspective').onclick=()=>onView('perspective');
 $('viewportSolo').onclick=()=>{const solo=workspace.classList.contains('solo-view');if(solo){workspace.classList.remove('solo-view');}else{workspace.classList.add('solo-view');} $('viewportSolo').classList.toggle('active',!solo);};
 new ResizeObserver(apply).observe(workspace);apply();
 // Mobile side docks stop above the real bottom panel instead of intercepting its tabs.
 const panel=$('panel'),panelHeight=()=>{const value=Math.ceil(panel.getBoundingClientRect().height)+'px';if(workspace.style.getPropertyValue('--panel-covered-height')!==value)workspace.style.setProperty('--panel-covered-height',value);};new ResizeObserver(panelHeight).observe(panel);panelHeight();
}
