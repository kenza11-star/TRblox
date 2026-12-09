// Lightweight isometric artwork for the actual built-in templates, no extra GPU contexts.
const palette={stone:['#aeb7c1','#788693','#596674'],grass:['#8eb077','#597c48','#45683b'],wood:['#d4bc8c','#a48b61','#806b4b'],roof:['#8492a4','#536375','#3c4c5e'],blue:['#86b2df','#4e85b8','#396792'],white:['#e5e9eb','#aeb9c5','#8796a5']};
const iso=(x,y,z)=>[64+(x-z)*8,56+(x+z)*4-y*8];
function block(x,y,z,w,h,d,c='stone'){
 const [top,left,right]=palette[c];const pts=a=>a.map(p=>iso(...p).join(',')).join(' ');
 return '<polygon points="'+pts([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]])+'" fill="'+top+'"/><polygon points="'+pts([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]])+'" fill="'+left+'"/><polygon points="'+pts([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]])+'" fill="'+right+'"/>';
}
export function assetPreview(name){
 let art='';const base=()=>block(-3,0,-3,6,.35,6,'grass');
 if(name==='Starter')art=block(-3,0,-3,6,.25,6,'stone')+block(-.65,.25,-.65,1.3,.16,1.3,'white');
 else if(name==='House')art=base()+block(-1.8,.35,-1.5,3.6,2.2,3,'wood')+block(-2,2.55,-1.7,4,.45,3.4,'roof');
 else if(name==='Forest'){art=base();for(const [x,z] of [[-1.8,-1.8],[1,-1.5],[-1.6,1],[1.2,1.2]])art+=block(x,.35,z,.45,1.7,.45,'wood')+block(x-.7,1.7,z-.7,1.8,1.6,1.8,'grass');}
 else if(name==='Stairs'){for(let i=3;i>=0;i--)art+=block(-1.5,0,-2+i,3,4-i,1,'stone');}
 else if(name==='Heightfield'){for(let z=0;z<4;z++)for(let x=0;x<4;x++)art+=block(x*1.5-3,0,z*1.5-3,1.5,.35+(Math.sin(x)*Math.cos(z)+1)*.9,1.5,'grass');}
 else if(name==='Physics lab')art=base()+block(-1,.35,-1,1.4,1.4,1.4,'blue')+block(.6,1.7,.4,1.3,1.3,1.3,'blue');
 else if(name==='Part')art=block(-1.5,0,-1,3,2,2,'stone');
 else if(name==='SpawnLocation')art=block(-2,0,-2,4,.4,4,'white')+'<path d="M64 38l3 8 13 2-12 4-4 9-4-9-12-4 13-2z" fill="#3a444f"/>';
 else if(name==='Script')art='<rect x="44" y="17" width="40" height="49" rx="3" fill="#354b40" stroke="#769781"/><path d="m58 34-7 7 7 7m12-14 7 7-7 7m-3-18-6 22" fill="none" stroke="#b9d8bb" stroke-width="2.5" stroke-linecap="round"/>';
 return '<svg class="asset-art" viewBox="0 0 128 88" aria-hidden="true"><path d="M12 68L64 42l52 26-52 20z" fill="#111820" opacity=".24"/>'+art+'</svg>';
}
