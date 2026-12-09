import * as T from 'three';
import {GUI_OBJECTS} from './advanced.js';
const color=c=>new T.Color().setRGB(...c,T.SRGBColorSpace);
export class AdvancedPreview{
 constructor(v){this.v=v;this.meshData=new Map();this.effects=new Map();}
 sync(nodes){
 const geometries=[...nodes.values()].filter(n=>n.className==='StudioGeometry'&&n.properties.Vertices?.length&&this.v.meshes.has(n.parentId)),wanted=new Set(geometries.map(n=>n.id));
 for(const [id,o] of this.meshData)if(!wanted.has(id)){o.geometry.dispose();this.meshData.delete(id);}
 for(const n of geometries){const p=n.properties,signature=JSON.stringify([p.Vertices,p.Indices]);let o=this.meshData.get(n.id);if(!o||o.signature!==signature){o?.geometry.dispose();const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.Vertices,3));g.setIndex(p.Indices);g.computeVertexNormals();g.computeBoundingSphere();o={geometry:g,signature};this.meshData.set(n.id,o);}this.v.meshes.get(n.parentId).geometry=o.geometry;}
 const available=[...nodes.values()].filter(n=>['Beam','Trail'].includes(n.className)&&n.properties.Enabled!==false).slice(0,24),keep=new Set(available.map(n=>n.id));
 for(const [id,o] of this.effects)if(!keep.has(id)){this.v.scene.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.dispose();this.effects.delete(id);}
 for(const n of available){let o=this.effects.get(n.id);if(!o){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(65*3),3));const mesh=new T.Line(g,new T.LineBasicMaterial({transparent:true}));mesh.frustumCulled=false;this.v.scene.add(mesh);o={mesh};this.effects.set(n.id,o);}o.n=n;o.mesh.material.color.copy(color(n.properties.Color||[.4,.7,1]));o.mesh.material.opacity=1-(n.properties.Transparency||0);}
 }
 attachment(id){const n=this.v.nodes.get(id);if(n?.className!=='Attachment')return null;const m=this.v.meshes.get(n.parentId);if(!m)return null;return new T.Vector3(...(n.properties.Position||[0,0,0])).applyQuaternion(m.quaternion).add(m.position);}
 frame(){for(const o of this.effects.values()){const p=o.n.properties,a=this.attachment(p.Attachment0),b=this.attachment(p.Attachment1);o.mesh.visible=!!(a&&b);if(!a||!b)continue;const arr=o.mesh.geometry.attributes.position.array,segments=Math.min(64,p.Segments||20),d=b.clone().sub(a);for(let i=0;i<=segments;i++){const t=i/segments,q=a.clone().addScaledVector(d,t);q.y+=4*t*(1-t)*((p.CurveSize0||0)+(p.CurveSize1||0))*.5;arr.set(q.toArray(),i*3);}o.mesh.geometry.setDrawRange(0,segments+1);o.mesh.geometry.attributes.position.needsUpdate=true;}}
}
const cssColor=(c,a=1)=>'rgba('+c.map(x=>Math.round(x*255)).join(',')+','+a+')';
const dim=(scale,offset)=>'calc('+scale*100+'% + '+offset+'px)';
export function guiPreview(host,scene){
 host.replaceChildren();const byParent=new Map();for(const n of scene.instances){const a=byParent.get(n.parentId)||[];a.push(n);byParent.set(n.parentId,a);}
 const draw=(n,parent)=>{const p=n.properties||{};if(n.className==='ScreenGui'){if(p.Enabled===false)return;const e=document.createElement('div');e.className='gui-screen';e.style.zIndex=p.DisplayOrder||0;parent.append(e);for(const c of byParent.get(n.id)||[])draw(c,e);return;}
 if(!GUI_OBJECTS.includes(n.className)||p.Visible===false)return;const e=document.createElement(n.className.endsWith('Button')?'button':'div'),pos=p.Position||[0,0,0,0],size=p.Size||[0,200,0,60],anchor=p.AnchorPoint||[0,0];e.className='gui-object';Object.assign(e.style,{left:dim(pos[0],pos[1]),top:dim(pos[2],pos[3]),width:dim(size[0],size[1]),height:dim(size[2],size[3]),transform:'translate('+(-anchor[0]*100)+'%,'+(-anchor[1]*100)+'%) rotate('+(p.Rotation||0)+'deg)',background:cssColor(p.BackgroundColor3||[.12,.15,.18],1-(p.BackgroundTransparency||0)),zIndex:p.ZIndex||1,border:(p.BorderSizePixel||0)+'px solid #222',color:cssColor(p.TextColor3||[1,1,1],1-(p.TextTransparency||0)),fontSize:(p.TextSize||18)+'px',whiteSpace:p.TextWrapped===false?'nowrap':'pre-wrap'});if(n.className.startsWith('Text'))e.textContent=p.Text||'';if(n.className.startsWith('Image'))e.textContent=p.Image?'Roblox image '+p.Image.split('//').at(-1):'Image';parent.append(e);
 for(const child of byParent.get(n.id)||[]){const q=child.properties;if(child.className==='UICorner')e.style.borderRadius=dim(...q.CornerRadius);else if(child.className==='UIStroke'&&q.Enabled!==false)e.style.outline=q.Thickness+'px solid '+cssColor(q.Color,1-q.Transparency);else draw(child,e);}
 };for(const n of scene.instances.filter(n=>n.className==='ScreenGui'))draw(n,host);
}
