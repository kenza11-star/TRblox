// Seamless deterministic material synthesis. All samples use periodic coordinates.
const mod=(x,n)=>((x%n)+n)%n,fract=x=>x-Math.floor(x),clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,soft=t=>t*t*(3-2*t);
function random(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,2246822519);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(u,v,n,s){const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),a=soft(fract(x)),b=soft(fract(y)),h=(x,y)=>random(mod(x,n),mod(y,n),s);return mix(mix(h(ix,iy),h(ix+1,iy),a),mix(h(ix,iy+1),h(ix+1,iy+1),a),b);}
export function surfaceSample(kind,u,v){
 u=fract(u);v=fract(v);const a=noise(u,v,5,7),b=noise(u,v,13,11),c=noise(u,v,37,19),d=noise(u,v,101,23),n=a*.42+b*.28+c*.2+d*.1;let h=n,l=.82+n*.15,r=.8;
 switch(kind){
 case 'Grass':h=.37*n+.48*c+.15*d;l=.55+.36*n+.09*d;r=.82+.16*b;break;
 case 'Sand':h=.28*b+.28*c+.44*d;l=.78+.17*n+.05*d;r=.88+.1*c;break;
 case 'Stone':{const veins=Math.abs(Math.sin(2*Math.PI*(u*3+v*2+(a-.5)*1.6+(b-.5)*.35)));h=.6*n+.4*soft(veins);l=.55+.35*h+.1*c;r=.72+.22*n;break;}
 case 'Wood':{const grain=Math.sin(2*Math.PI*(u*13+(a-.5)*1.2+.12*Math.sin(v*6.2831853)));h=.45+.28*grain+.18*c;l=.73+.19*grain+.08*b;r=.57+.24*n;break;}
 case 'Metal':h=.5+.13*Math.sin(v*2*Math.PI*72)+.12*d;l=.89+.08*h;r=.32+.25*b;break;
 case 'Marble':{const vein=Math.pow(Math.abs(Math.sin(2*Math.PI*(u*2+v*2+a*.9+b*.25))),15);h=.65+.08*c;l=.97-.42*vein;r=.22+.2*n;break;}
 case 'Fabric':h=.5+.18*Math.sin(u*2*Math.PI*64)*Math.sin(v*2*Math.PI*64)+.15*d;l=.83+.16*h;r=.88+.11*c;break;
 case 'Brick':{const row=Math.floor(v*8),x=fract(u*4+(row%2)*.5),y=fract(v*8),edge=Math.min(x,1-x,y,1-y),mortar=soft(clamp(edge/.07));h=.18+.65*mortar+.08*c;l=.48+.43*mortar+.09*n;r=.8+.16*n;break;}
 case 'Tiles':{const x=fract(u*4),y=fract(v*4),edge=Math.min(x,1-x,y,1-y),m=soft(clamp(edge/.025));h=.15+.74*m+.04*c;l=.45+.49*m+.02*c;r=.25+.53*(1-m)+.025*b;break;}
 case 'Water':h=.5+.21*Math.sin(2*Math.PI*(u*4+.22*Math.sin(v*2*Math.PI*3)))+.15*Math.cos(2*Math.PI*(v*5+u*2));l=.89+.1*h;r=.12+.18*n;break;
 default:h=.5*n+.25*c+.25*d;l=.67+.29*n+.04*d;r=.78+.19*n;
 }
 return {color:clamp(l),height:clamp(h),roughness:clamp(r)};
}
export function buildSurfaceMaps(kind,size=256){if(!Number.isInteger(size)||size<16||size>512)throw Error('Invalid surface resolution');const color=new Uint8Array(size*size*4),height=new Uint8Array(color.length),roughness=new Uint8Array(color.length);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=surfaceSample(kind,x/size,y/size),i=(y*size+x)*4;for(let j=0;j<3;j++){color[i+j]=Math.round(s.color*255);height[i+j]=Math.round(s.height*255);roughness[i+j]=Math.round(s.roughness*255);}color[i+3]=height[i+3]=roughness[i+3]=255;}return {color,height,roughness};}
