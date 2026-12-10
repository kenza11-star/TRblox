import {validateTracks} from './timeline.js';
import {validatePlayerControls} from './player-controls.js';
import {validateAvatarProfile} from './playtest-profile.js';
// Studio-only scene extensions. No URLs, executable shaders, or unbounded asset data.
const n=(min,max,d)=>({kind:'number',min,max,default:d});
const b=d=>({kind:'boolean',default:d});
const e=(values,d)=>({kind:'enum',values,default:d});
const c=d=>({kind:'color',default:d});
const v=(min,max,d)=>({kind:'vector',min,max,default:d});
export const PART_EXT={PBREnabled:b(false),RobloxColorMap:{kind:'robloxAsset',default:''},RobloxNormalMap:{kind:'robloxAsset',default:''},RobloxRoughnessMap:{kind:'robloxAsset',default:''},RobloxMetalnessMap:{kind:'robloxAsset',default:''},RobloxStudsPerTile:n(.1,256,4),PBRAsset:{kind:'asset',default:''},PBRResolution:e(['1k','2k'],'1k'),PBRNormal:n(0,3,1),PBRAO:n(0,1,1),PBRMetalness:n(0,1,0),PBRRoughness:n(0,1,.55),PBREmission:n(0,8,0),PBREmissionColor:c([1,1,1]),PBRCoat:n(0,1,0),PBRCoatRoughness:n(0,1,.25),PBRTransmission:n(0,1,0),PBRIOR:n(1,2.5,1.5),PBRThickness:n(0,8,.5),PBRTexture:e(['None','Concrete','Brick','Wood','Stone','Metal','Fabric','Grass','Sand','Tiles','Marble','Water'],'None'),PBRScale:n(.25,16,2),PBRBump:n(0,.2,.035)};
export const ENV_EXT={AmbientOcclusion:b(false),AORadius:n(1,24,6),HDRIAsset:{kind:'asset',default:''},HDRIResolution:e(['1k','2k'],'1k'),HDRIIntensity:n(0,3,1),HDRIBackground:b(false),RobloxClockTime:n(0,24,14),SkyColor:c([.67,.78,.88]),SunColor:c([1,.94,.84]),SunIntensity:n(0,5,2),AmbientIntensity:n(0,4,1.5),SunAzimuth:n(-180,180,40),SunElevation:n(5,90,55),Exposure:n(.25,3,1),FogDensity:n(0,.05,0),Bloom:b(false),BloomStrength:n(0,2,.45),BloomThreshold:n(0,3,1),Shadows:b(true),Reflections:b(true)};
export const EMITTER_EXT={RobloxParticleTexture:{kind:'robloxAsset',default:''},Effect:e(['Sparks','Fireflies','Mist','Smoke','Snow','Rain','Magic','Dust','Bubbles'],'Fireflies'),Enabled:b(true),Color:c([.85,.93,1]),Rate:n(1,100,25),Lifetime:n(.2,10,3),Speed:n(0,25,2),ParticleSize:n(.05,4,.25),Spread:n(0,20,2),Opacity:n(0,1,.8),Gravity:v(-50,50,[0,0,0]),Additive:b(true)};
export const SEQUENCE_EXT={Duration:n(.1,180,10),Loop:b(false),NativeEnabled:b(false),Tracks:{kind:'tracks',default:[]}};
export const ACTOR_EXT={Position:v(-100000,100000,[0,0,0]),Orientation:v(-36000,36000,[0,0,0]),Playable:b(false),PlayerControls:{kind:'playerControls',default:validatePlayerControls()},AvatarProfile:{kind:'avatarProfile',default:validateAvatarProfile()},ViewRequest:n(0,2147483647,0),CameraMode:e(['ThirdPerson','FirstPerson','Free'],'ThirdPerson'),CharacterStyle:e(['classic','stylized','block','robot'],'classic'),CharacterHairStyle:e(['short','long','none'],'short'),CharacterCape:b(false),CharacterHelmet:b(false),CharacterSkin:c([0.7411764705882353,0.5490196078431373,0.4]),CharacterHair:c([0.18823529411764706,0.16470588235294117,0.1450980392156863]),CharacterShirt:c([0.18823529411764706,0.3686274509803922,0.6274509803921569]),CharacterPants:c([0.1568627450980392,0.2,0.25882352941176473]),CharacterBoots:c([0.1607843137254902,0.1803921568627451,0.20784313725490197]),CharacterAccent:c([0.7254901960784313,0.26666666666666666,0.21568627450980393])};
export const EXT_CLASSES={StudioEnvironment:ENV_EXT,StudioEmitter:EMITTER_EXT,StudioSequence:SEQUENCE_EXT,StudioActor:ACTOR_EXT};
export function extensionFields(cls){return ['Part','WedgePart','SpawnLocation'].includes(cls)?PART_EXT:EXT_CLASSES[cls]||{};}
export const extDefaults=fields=>Object.fromEntries(Object.entries(fields).map(([k,s])=>[k,structuredClone(s.default)]));
export function validateExt(s,x){if(s.kind==='avatarProfile')return validateAvatarProfile(x);if(s.kind==='playerControls')return validatePlayerControls(x);if(s.kind==='tracks'){return validateTracks(x);}else if(s.kind==='robloxAsset'){if(typeof x!=='string'||(x!==''&&!/^rbxassetid:\/\/[1-9][0-9]{0,19}$/.test(x)))throw Error('Use rbxassetid:// followed by an approved Roblox image asset ID, or empty');}else if(s.kind==='asset'){if(typeof x!=='string'||(x!==''&&!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(x)))throw Error('Invalid Poly Haven asset ID');}else if(s.kind==='number'){if(typeof x!=='number'||!Number.isFinite(x)||x<s.min||x>s.max)throw Error('Number outside '+s.min+'..'+s.max);}else if(s.kind==='boolean'){if(typeof x!=='boolean')throw Error('Expected boolean');}else if(s.kind==='enum'){if(!s.values.includes(x))throw Error('Unsupported value');}else{const min=s.kind==='color'?0:s.min,max=s.kind==='color'?1:s.max;if(!Array.isArray(x)||x.length!==3||x.some(a=>typeof a!=='number'||!Number.isFinite(a)||a<min||a>max))throw Error('Invalid vector');}return structuredClone(x);}
const preset=(Material,Color,texture,metal,rough,extra={})=>({Material,Color,...extDefaults(PART_EXT),PBREnabled:true,PBRTexture:texture,PBRMetalness:metal,PBRRoughness:rough,...extra});
export const MATERIAL_LIBRARY={

 'Matte clay':preset('SmoothPlastic',[.65,.48,.39],'None',0,.9),
 'Satin aluminum':preset('Metal',[.78,.8,.82],'Metal',.85,.42),
 'Brass':preset('Metal',[.71,.52,.25],'Metal',.9,.31),
 'Titanium':preset('Metal',[.42,.47,.52],'Metal',.92,.33),
 'Black anodized':preset('Metal',[.07,.09,.11],'None',.8,.29),
 'Ivory ceramic':preset('SmoothPlastic',[.92,.87,.76],'None',0,.29,{PBRCoat:.65}),
 'Terracotta':preset('Brick',[.68,.3,.19],'Concrete',0,.86),
 'Denim':preset('Fabric',[.14,.27,.43],'Fabric',0,.96),
 'Canvas linen':preset('Fabric',[.72,.66,.53],'Fabric',0,.91),
 'Velvet':preset('Fabric',[.3,.09,.14],'Fabric',0,.88),
 'Pine':preset('WoodPlanks',[.83,.65,.39],'Wood',0,.67),
 'Bamboo':preset('WoodPlanks',[.68,.61,.31],'Wood',0,.65),
 'Charcoal wood':preset('WoodPlanks',[.16,.13,.11],'Wood',0,.87),
 'Smoky glass':preset('Glass',[.42,.45,.49],'None',0,.16,{PBRTransmission:.75}),
 'Amber glass':preset('Glass',[.85,.48,.12],'None',0,.13,{PBRTransmission:.85}),
 'Ice':preset('Glass',[.66,.85,.96],'None',0,.22,{PBRTransmission:.65,PBRIOR:1.31}),
 'Matte vinyl':preset('SmoothPlastic',[.17,.23,.27],'None',0,.76),
 'Gloss lacquer':preset('SmoothPlastic',[.19,.32,.37],'None',0,.17,{PBRCoat:1}),
 'Satin paper':preset('SmoothPlastic',[.9,.88,.81],'None',0,.83),
 'Cork':preset('Wood',[.66,.47,.28],'Stone',0,.91),
 'Slate':preset('Rock',[.24,.27,.31],'Stone',0,.83),
 'Basalt':preset('Rock',[.16,.17,.18],'Stone',0,.91),
 'Rose marble':preset('Marble',[.79,.53,.53],'Marble',0,.29),
 'Moss stone':preset('Rock',[.32,.41,.25],'Stone',0,.94),
 'Pearlescent paint':preset('SmoothPlastic',[.78,.79,.83],'None',.35,.2,{PBRCoat:.8}),
 'Brushed steel':preset('Metal',[.62,.66,.71],'Metal',.92,.28,{PBRBump:.018}),
 'Polished gold':preset('Metal',[.83,.57,.18],'None',1,.19),
 'Weathered concrete':preset('Concrete',[.56,.56,.53],'Concrete',0,.88),
 'Red brick':preset('Brick',[.59,.26,.19],'Brick',0,.84),
 'Oak wood':preset('WoodPlanks',[.67,.44,.25],'Wood',0,.61),
 'Dark walnut':preset('WoodPlanks',[.31,.18,.11],'Wood',0,.5),
 'White marble':preset('Marble',[.88,.88,.86],'Marble',0,.23,{PBRCoat:.3}),
 'Black granite':preset('Granite',[.21,.22,.24],'Stone',0,.36),
 'Ceramic tile':preset('SmoothPlastic',[.8,.86,.88],'Tiles',0,.28,{PBRCoat:.5}),
 'Clear glass':preset('Glass',[.94,.98,1],'None',0,.08,{PBRTransmission:.97,PBRIOR:1.5}),
 'Painted metal':preset('Metal',[.18,.26,.35],'None',.45,.38,{PBRCoat:.65}),
 'Soft fabric':preset('Fabric',[.47,.49,.54],'Fabric',0,.94),
 'Grass':preset('Grass',[.28,.5,.2],'Grass',0,.93),
 'Sand':preset('Sand',[.79,.68,.46],'Sand',0,.95),
 'Water':preset('Glass',[.45,.72,.85],'Water',0,.15,{PBRTransmission:.85,PBRIOR:1.33,PBRBump:.04}),
 'Warm emissive':preset('Neon',[1,.62,.22],'None',0,.35,{PBREmission:3,PBREmissionColor:[1,.58,.19]}),
 'Cool emissive':preset('Neon',[.2,.65,1],'None',0,.35,{PBREmission:3,PBREmissionColor:[.2,.65,1]}),
 'Asphalt':preset('Concrete',[.19,.19,.20],'Stone',0,.94),
 'Copper':preset('Metal',[.75,.42,.25],'Metal',.95,.32),
 'Chrome':preset('Metal',[.86,.89,.92],'None',1,.09),
 'Rust':preset('CorrodedMetal',[.49,.24,.12],'Stone',.45,.88),
 'Rubber':preset('SmoothPlastic',[.10,.10,.11],'Concrete',0,.87),
 'Leather':preset('Fabric',[.31,.20,.15],'Fabric',0,.67),
 'Snow':preset('Snow',[.94,.97,1],'Sand',0,.86),
 'Mud':preset('Mud',[.27,.19,.12],'Stone',0,.83),
 'Frosted glass':preset('Glass',[.93,.97,1],'None',0,.45,{PBRTransmission:.85}),
 'Glazed porcelain':preset('SmoothPlastic',[.92,.92,.9],'None',0,.2,{PBRCoat:.8}),
 'Painted plaster':preset('Concrete',[.84,.82,.77],'Concrete',0,.85),
 'Black carbon':preset('Metal',[.16,.17,.18],'Fabric',.55,.3,{PBRCoat:.5}),
 'Wet stone':preset('Rock',[.36,.38,.40],'Stone',0,.28,{PBRCoat:.55}),
 'Limestone':preset('Sandstone',[.76,.72,.61],'Stone',0,.79)
};
export const BUILD_GUIDE={units:'studs; Y up; degrees Y-X-Z; RGB 0..1',avatar:{type:'TRblox Classic R6-style',height:4.94,width:3.9,depth:1.05,collisionHeight:4.94,collisionDiameter:1.78,walkSpeedMax:16,sprintSpeed:23,jumpHeight:5},recommended:{doorOpening:[5,8],corridorWidth:8,ceilingHeight:10,stairsRiser:.5,stairsTread:1.5,stairsWidth:6,playerSpawnClearance:[6,8,6],roadLaneWidth:12,typicalFloorThickness:.5},note:'Recommendations, not native Roblox measurements. Current controller has no dedicated stair-step solver; use ramp collision or shallow steps and playtest. Keep passages wider than visible avatar, avoid spawning inside geometry. Build in batches, use anchored parts for architecture, and inspect real dimensions before placing objects.'};
