import * as C from 'cannon-es';

export function joystickVector(dx,dy,deadzone=.10){
 const length=Math.hypot(dx,dy);if(!Number.isFinite(length)||length<=deadzone)return [0,0];
 const amount=Math.min(1,(length-deadzone)/(1-deadzone));
 return [dx/length*amount,dy/length*amount];
}
export function motorVelocity(velocity,x,z,dt,acceleration=140){
 const dx=x-velocity.x,dz=z-velocity.z,len=Math.hypot(dx,dz);
 const step=Math.min(len,Math.max(0,dt)*acceleration);
 if(len>1e-8){velocity.x+=dx/len*step;velocity.z+=dz/len*step;}
 else{velocity.x=x;velocity.z=z;}
}
export function configurePlayerContacts(world,body){
 // Walking uses a motor, not tire traction. Preserve friction between map objects.
 const material=new C.Material({friction:0,restitution:0});body.material=material;
 const materials=new Set([world.defaultMaterial]);
 for(const other of world.bodies){if(other===body)continue;if(!other.material)other.material=world.defaultMaterial;materials.add(other.material);}
 const pairs=[];
 for(const other of materials){const pair=new C.ContactMaterial(material,other,{friction:0,restitution:0,contactEquationStiffness:1e8,contactEquationRelaxation:3});world.addContactMaterial(pair);pairs.push(pair);}
 return pairs;
}
