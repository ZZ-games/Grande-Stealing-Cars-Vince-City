// ================= MODELS =================
const matCache={};
const mat=(c,o)=>{const k=c+JSON.stringify(o||{});return matCache[k]||(matCache[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.5,metalness:0.3},o||{})));};
const glassMat=new THREE.MeshStandardMaterial({color:0x16222f,roughness:0.15,metalness:0.7});
const tireMat=new THREE.MeshStandardMaterial({color:0x111111,roughness:0.9});
const headMat=new THREE.MeshBasicMaterial({color:0xfff4c2});
const tailMat=new THREE.MeshBasicMaterial({color:0xff2233});
const wheelGeo=new THREE.CylinderGeometry(0.4,0.4,0.32,12);wheelGeo.rotateZ(Math.PI/2);
const CAR_COLORS=['#e63946','#f4a261','#2a9d8f','#264653','#e9c46a','#f2f2f2','#1d3557','#8d99ae','#ff5da2','#6ee7ff','#222222','#9b5de5'];
function makeCarMesh(type,color){
  const g=new THREE.Group();g.userData.wheels=[];
  let L=4.6,bh=0.75,ch=0.62,cz=-0.2,cl=0.52,W=2.0;
  if(type==='sport'){L=4.4;bh=0.6;ch=0.5;cl=0.44;cz=-0.3;}
  if(type==='van'){L=5.2;bh=1.2;ch=0.9;cl=0.8;cz=-0.4;W=2.1;}
  const body=new THREE.Mesh(boxGeo,mat(color));body.scale.set(W,bh,L);body.position.y=0.35+bh/2;
  const cabin=new THREE.Mesh(boxGeo,type==='van'?mat(color):glassMat);cabin.scale.set(W*0.88,ch,L*cl);cabin.position.set(0,0.35+bh+ch/2-0.02,L*cz*0.35);
  body.castShadow=cabin.castShadow=true;g.add(body,cabin);
  if(type==='van'){const gl=new THREE.Mesh(boxGeo,glassMat);gl.scale.set(W*0.9,0.45,0.1);gl.position.set(0,0.35+bh+0.35,L*cl*0.5+L*cz*0.35+0.02);g.add(gl);}
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const piv=new THREE.Group();piv.position.set(sx*(W/2-0.05),0.4,sz*L*0.32);
    const w=new THREE.Mesh(wheelGeo,tireMat);w.castShadow=true;piv.add(w);g.add(piv);g.userData.wheels.push(piv);
  }
  for(const sx of [-1,1]){
    const h=new THREE.Mesh(boxGeo,headMat);h.scale.set(0.45,0.2,0.1);h.position.set(sx*0.7,0.35+bh*0.7,L/2+0.02);g.add(h);
    const t=new THREE.Mesh(boxGeo,tailMat);t.scale.set(0.5,0.18,0.1);t.position.set(sx*0.7,0.35+bh*0.7,-L/2-0.02);g.add(t);
  }
  if(type==='sport'){const sp=new THREE.Mesh(boxGeo,mat('#111'));sp.scale.set(W*0.9,0.08,0.5);sp.position.set(0,0.35+bh+0.3,-L/2+0.2);g.add(sp);}
  g.userData.L=L;
  return g;
}
function makeCopMesh(){
  const g=makeCarMesh('sedan','#14141c');
  const door=new THREE.Mesh(boxGeo,mat('#f4f4f8'));door.scale.set(2.04,0.4,2.0);door.position.set(0,0.75,0.2);g.add(door);
  const bar=new THREE.Group();bar.position.set(0,1.78,-0.2);
  const rm=new THREE.MeshBasicMaterial({color:0xff2222}),bm=new THREE.MeshBasicMaterial({color:0x2255ff});
  const r=new THREE.Mesh(boxGeo,rm);r.scale.set(0.8,0.2,0.4);r.position.x=-0.45;
  const b=new THREE.Mesh(boxGeo,bm);b.scale.set(0.8,0.2,0.4);b.position.x=0.45;
  bar.add(r,b);g.add(bar);g.userData.rm=rm;g.userData.bm=bm;
  return g;
}
function makePedMesh(shirt,pants,skin,hair){
  const g=new THREE.Group();
  const sk=mat(skin,{metalness:0,roughness:0.8});
  const torso=new THREE.Mesh(boxGeo,mat(shirt,{metalness:0,roughness:0.8}));torso.scale.set(0.6,0.7,0.34);torso.position.y=1.15;
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),sk);head.position.y=1.7;
  const hr=new THREE.Mesh(new THREE.SphereGeometry(0.21,10,6,0,Math.PI*2,0,Math.PI*0.55),mat(hair,{metalness:0,roughness:1}));hr.position.y=1.72;
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const p=new THREE.Group();p.position.set(s*0.16,0.82,0);
    const l=new THREE.Mesh(boxGeo,mat(pants,{metalness:0,roughness:0.9}));l.scale.set(0.24,0.82,0.26);l.position.y=-0.41;p.add(l);g.add(p);legs.push(p);
    const a=new THREE.Group();a.position.set(s*0.4,1.42,0);
    const am=new THREE.Mesh(boxGeo,sk);am.scale.set(0.16,0.62,0.18);am.position.y=-0.3;a.add(am);g.add(a);arms.push(a);
  }
  g.add(torso,head,hr);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  g.userData.legs=legs;g.userData.arms=arms;
  return g;
}

// ================= PARTICLES =================
const parts=[];
const partGeo=new THREE.SphereGeometry(0.5,6,5);
for(let i=0;i<160;i++){const m=new THREE.Mesh(partGeo,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));m.visible=false;scene.add(m);parts.push({m,life:0,max:1,vx:0,vy:0,vz:0,size:1,grow:1,g:0});}
let partI=0;
function fx(x,y,z,vx,vy,vz,life,size,color,grow,g){
  const p=parts[partI++%parts.length];
  p.m.visible=true;p.m.position.set(x,y,z);p.vx=vx;p.vy=vy;p.vz=vz;p.life=p.max=life;p.size=size;p.grow=grow;p.g=g||0;p.m.material.color.set(color);p.m.material.opacity=1;p.m.scale.setScalar(size);
}
const flash=new THREE.PointLight(0xff9a40,0,70);scene.add(flash);
function explosionFx(x,z){
  for(let i=0;i<26;i++)fx(x,1,z,rand(-9,9),rand(2,12),rand(-9,9),rand(0.5,1.1),rand(0.8,1.8),pick(['#ffb347','#ff6a2b','#ffe08a']),1.5,-8);
  for(let i=0;i<16;i++)fx(x,1.5,z,rand(-4,4),rand(2,6),rand(-4,4),rand(1.2,2.4),rand(1.5,2.6),'#3a3a44',2.2,0);
  flash.position.set(x,4,z);flash.intensity=14;sfx('boom');
}
function sparkFx(x,y,z){for(let i=0;i<6;i++)fx(x,y,z,rand(-5,5),rand(1,5),rand(-5,5),rand(0.15,0.35),0.18,'#ffd36a',-0.5,-14);}
// ---- extra poly models: tank, guns, cop on foot, helicopter
function makeTankMesh(){
  const g=new THREE.Group();g.userData.wheels=[];
  const olive=mat('#4b5a32',{metalness:0.2,roughness:0.8}),dark=mat('#2a3020',{metalness:0.2,roughness:0.9});
  const hull=new THREE.Mesh(boxGeo,olive);hull.scale.set(3.2,1.1,6);hull.position.y=1.1;
  for(const sx of [-1,1]){const tr=new THREE.Mesh(boxGeo,dark);tr.scale.set(0.8,1.1,6.4);tr.position.set(sx*1.75,0.7,0);g.add(tr);
    for(let k=0;k<5;k++){const w=new THREE.Mesh(wheelGeo,tireMat);w.scale.set(1.2,1.2,1.2);w.position.set(sx*1.75,0.5,-2.4+k*1.2);g.add(w);g.userData.wheels.push(w);}}
  const tur=new THREE.Group();tur.position.set(0,1.9,-0.3);
  const top=new THREE.Mesh(boxGeo,olive);top.scale.set(2.2,0.9,2.8);tur.add(top);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.2,4.2,8),dark);barrel.rotation.x=Math.PI/2;barrel.position.set(0,0.1,3.3);tur.add(barrel);
  const hatch=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.25,10),dark);hatch.position.set(0.5,0.55,-0.5);tur.add(hatch);
  g.add(hull,tur);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData.turret=tur;g.userData.L=6.2;return g;
}
const GUN_LOOK={pistol:[0.12,0.18,0.42,'#22232a'],smg:[0.13,0.22,0.6,'#22232a'],shotgun:[0.12,0.16,1.0,'#5a3a22'],rifle:[0.12,0.2,0.95,'#1f2a1f'],sniper:[0.1,0.18,1.25,'#3a4a2a'],rpg:[0.22,0.22,1.25,'#3d4a2c'],minigun:[0.3,0.3,1.0,'#33343c']};
function makeGunMesh(id){
  const L=GUN_LOOK[id];const g=new THREE.Group();if(!L)return g;
  const body=new THREE.Mesh(boxGeo,mat(L[3],{metalness:0.6,roughness:0.4}));body.scale.set(L[0],L[1],L[2]);body.position.z=L[2]/2-0.1;g.add(body);
  const grip=new THREE.Mesh(boxGeo,mat('#111',{roughness:0.8}));grip.scale.set(L[0]*0.9,0.22,0.12);grip.position.set(0,-0.15,0.02);grip.rotation.x=0.3;g.add(grip);
  if(id!=='pistol'&&id!=='rpg'){const mag=new THREE.Mesh(boxGeo,mat('#111'));mag.scale.set(L[0]*0.8,0.24,0.1);mag.position.set(0,-0.16,0.25);g.add(mag);}
  if(id==='sniper'||id==='rifle'){const sc=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.4,8),mat('#111'));sc.rotation.x=Math.PI/2;sc.position.set(0,0.15,0.3);g.add(sc);}
  const acc=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:0xff3da6}));acc.scale.set(L[0]+0.01,0.03,L[2]*0.5);acc.position.set(0,0.02,L[2]*0.35);g.add(acc);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
function makeHeliMesh(){
  const g=new THREE.Group();const m=mat('#15161c',{metalness:0.5,roughness:0.4}),w=mat('#e8e8f0');
  const body=new THREE.Mesh(new THREE.SphereGeometry(1.6,12,10),m);body.scale.set(1,0.9,1.6);
  const stripe=new THREE.Mesh(boxGeo,w);stripe.scale.set(3.25,0.5,2.2);
  const tail=new THREE.Mesh(boxGeo,m);tail.scale.set(0.4,0.4,5);tail.position.set(0,0.3,-4.2);
  const rotor=new THREE.Mesh(boxGeo,m);rotor.scale.set(11,0.06,0.4);rotor.position.y=1.7;const rotor2=rotor.clone();rotor2.rotation.y=Math.PI/2;
  const spot=new THREE.Mesh(new THREE.ConeGeometry(8,50,16,1,true),new THREE.MeshBasicMaterial({color:0xfff6d0,transparent:true,opacity:0.08,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));spot.position.y=-25;
  g.add(body,stripe,tail,rotor,rotor2,spot);g.userData.rotor=rotor;g.userData.rotor2=rotor2;scene.add(g);return g;
}
