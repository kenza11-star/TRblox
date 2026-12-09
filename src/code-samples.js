export const DNA_SAMPLE = `// THREE, root, animations and log are provided.
// Double helix, two material colors, real geometry and a spin clip.
const R = 0.9, H = 4.5, turns = 2.6;
const point = (t, phase) => new THREE.Vector3(
  R*Math.cos(t*Math.PI*2*turns+phase),
  H*(t-0.5),
  R*Math.sin(t*Math.PI*2*turns+phase)
);
const colors = [0x4e9ddf,0xe6b767];
for (let side=0; side<2; side++) {
  const points = Array.from({length:81}, (_,i)=>point(i/80,side*Math.PI));
  const curve = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve,80,0.075,8,false),
    new THREE.MeshStandardMaterial({
      color:colors[side], emissive:colors[side],
      emissiveIntensity:0.2, roughness:0.38, metalness:0.25
    })
  );
  mesh.name = 'Helix_'+side;
  root.add(mesh);
}
const barMat = new THREE.MeshStandardMaterial({
  color:0xd5e0ec,roughness:0.48,metalness:0.2
});
for(let i=0;i<18;i++) {
  const a=point(i/17,0), b=point(i/17,Math.PI);
  const bar=new THREE.Mesh(
    new THREE.CylinderGeometry(0.035,0.035,a.distanceTo(b),10),
    barMat
  );
  bar.name='Pair_'+i;
  bar.position.copy(a).add(b).multiplyScalar(0.5);
  bar.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()
  );
  root.add(bar);
}
root.name='DNA_Helix';
const times=[0,1.5,3,4.5,6];
const quats=times.flatMap(t=>new THREE.Quaternion()
  .setFromAxisAngle(new THREE.Vector3(0,1,0),t/6*Math.PI*2)
  .toArray());
animations.push(new THREE.AnimationClip('DNA Spin',6,[
  new THREE.QuaternionKeyframeTrack(root.uuid+'.quaternion',times,quats)
]));
log('Created DNA helix with '+root.children.length+' mesh objects.');
`;
export const EMPTY_SAMPLE = `// Write a JavaScript function body. Add meshes to root.
const mesh = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1, 2),
  new THREE.MeshStandardMaterial({color:0x80abc7,roughness:0.45})
);
mesh.name = 'My mesh';
root.add(mesh);
`;
