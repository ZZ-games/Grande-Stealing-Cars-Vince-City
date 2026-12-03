// ================= ENTITIES =================
const cars=[],peds=[],cashes=[];
const CAR_HP={sedan:170,sport:150,van:210,cop:230,tank:3000};
const CAR_MAXV={sedan:30,sport:46,van:26,cop:40,tank:16};
const CAR_NAMES={sedan:'Bravura',sport:'Vortex GT',van:'Courier Van',cop:'Police Cruiser',tank:'Battle Tank'};
class Car{
  constructor(type,color,x,z,h,cop){
    this.type=type;this.cop=!!cop;
    this.mesh=type==='tank'?makeTankMesh():cop?makeCopMesh():makeCarMesh(type,color);
    this.x=x;this.z=z;this.h=h;this.v=0;this.maxHp=CAR_HP[cop?'cop':type]||170;this.hp=this.maxHp;this.driver=null;this.r=type==='tank'?3:2.2;
    this.ai=null;this.wreck=false;this.timer=0;this.smoke=0;this.stuck=0;this.rev=0;this.mode='grid';this.maxV=16;this.dead=0;
    this.y=0;this.vy=0;this.air=false;this.color=color;this.steer=0;this.slip=0;this.tur=0;this.shellCd=0;
    scene.add(this.mesh);this.sync();
  }
  sync(){this.mesh.position.set(this.x,this.y,this.z);this.mesh.rotation.y=this.h;
    const ws=this.mesh.userData.wheels;if(ws&&this.type!=='tank'){ws[0].rotation.y=ws[2].rotation.y=0;ws[1].rotation.y=ws[3].rotation.y=this.steer;}}
  fwd(){return [Math.sin(this.h),Math.cos(this.h)];}
}
function spawnCar(type,color,x,z,h,cop){const c=new Car(type,color,x,z,h,cop);cars.push(c);return c;}
function removeCar(c){scene.remove(c.mesh);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);}

class Ped{
  constructor(x,z,axis,line,dir,cop){
    this.cop=!!cop;
    this.mesh=cop?makePedMesh('#1b2a6b','#14141c',pick(['#f1c27d','#c68642','#8d5524','#e0ac69']),'#111'):makePedMesh(pick(['#ff6b9d','#2ef2ff','#ffd23f','#9d5cff','#f4f4f8','#ff8c42','#3ddc97','#e63946']),pick(['#2b2d42','#3a506b','#5c4d7d','#d9c7a0','#222']),pick(['#f1c27d','#e0ac69','#c68642','#8d5524','#ffdbac']),pick(['#2b1b0e','#6b4423','#e8c36a','#111','#a33']));
    if(cop){const hat=new THREE.Mesh(boxGeo,mat('#14141c'));hat.scale.set(0.46,0.12,0.46);hat.position.y=1.9;this.mesh.add(hat);const gun=makeGunMesh('pistol');gun.position.set(0.4,1.1,0.3);this.mesh.add(gun);}
    this.axis=axis;this.line=line;this.dir=dir;this.along=axis==='x'?x:z;this.x=x;this.z=z;this.hp=cop?60:30;
    this.speed=rand(1.3,2.1);this.flee=0;this.dead=false;this.cd=0;this.timer=0;this.phase=rand(0,6);this.fleeFrom=0;this.free=false;this.shootCd=rand(0.5,1.5);this.h=0;
    scene.add(this.mesh);this.place();
  }
  place(){if(this.free)return;if(this.axis==='x'){this.x=this.along;this.z=this.line;}else{this.x=this.line;this.z=this.along;}}
}
function randomPedSpawn(){
  const axis=Math.random()<0.5?'x':'z';
  const line=rint(0,N)*B+pick([-1,1])*SW;
  const along=rand(-30,SPAN+30);
  return new Ped(axis==='x'?along:line,axis==='x'?line:along,axis,line,Math.random()<0.5?1:-1);
}
const cashTex=canvasTex(88,64,(g)=>{g.fillStyle='#1c9c58';g.fillRect(0,0,88,64);g.strokeStyle='#b5ffd2';g.lineWidth=4;g.strokeRect(4,4,80,56);g.fillStyle='#d9ffe6';g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',44,34);});
const cashMat=new THREE.MeshBasicMaterial({map:cashTex,side:THREE.DoubleSide}),cashGeo=new THREE.PlaneGeometry(1.1,0.8);
function spawnCash(x,z,val){const m=new THREE.Mesh(cashGeo,cashMat);m.position.set(x,1.1,z);scene.add(m);cashes.push({m,x,z,val,ph:Math.random()*6});}
// weapon / health pickups dropped by cops
const pickups=[];
function spawnPickup(x,z,kind,data){
  const col=kind==='health'?0xff3355:kind==='armor'?0x5aa7ff:0xffd23f;
  const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.45),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.6}));m.position.set(x,1,z);scene.add(m);
  pickups.push({m,x,z,kind,data,life:40});
}

// ================= PLAYER =================
const P={x:4*B+SW,z:4*B+26,y:0,vy:0,h:Math.PI,health:100,armor:100,cash:20000,car:null,hurtCd:0,shootCd:0,bust:0,dead:0,onGround:true,spawnX:4*B+SW,spawnZ:4*B+26,
  weapons:{fists:{clip:0,ammo:0}},cur:'fists',reloadT:0,ads:false,lock:null,xp:0,rank:1,stats:{jobs:0,kills:0,cops:0,stunts:0,pkgs:0,rampages:0,best:0},jobChain:0};
P.mesh=makePedMesh('#18c4b8','#ff4fa3','#e0ac69','#1a1a24');
P.gunHolder=new THREE.Group();P.gunHolder.position.set(0.32,1.22,0.28);P.mesh.add(P.gunHolder);P.gunMesh=null;
scene.add(P.mesh);
const cam={yaw:Math.PI/2,pitch:0.28,dist:6.5,lastLook:-9,fov:62,adsK:0,shake:0,kick:0};
let startCar=null;

// ================= WORLD POPULATION =================
function laneOff(dx,dz){return [dz*4.2,-dx*4.2];}
function validDirs(ni,nj,rdx,rdz){
  const out=[];
  for(const d of DIRS){if(ni+d[0]<0||ni+d[0]>N||nj+d[1]<0||nj+d[1]>N)continue;if(d[0]===-rdx&&d[1]===-rdz&&rdx+rdz!==0)continue;out.push(d);}
  return out;
}
function spawnTraffic(nearPlayer){
  let i,j,d,x,z,tries=0;
  do{
    i=rint(0,N);j=rint(0,N);const vd=validDirs(i,j,0,0);d=pick(vd);
    const t=rand(16,B-16);const lo=laneOff(d[0],d[1]);
    x=i*B+d[0]*t+lo[0];z=j*B+d[1]*t+lo[1];tries++;
    const dp=Math.hypot(x-P.x,z-P.z);
    if(dp>(nearPlayer?40:130)&&!cars.some(c=>Math.hypot(c.x-x,c.z-z)<9))break;
  }while(tries<30);
  const type=pick(['sedan','sedan','sedan','sport','van']);
  const c=spawnCar(type,pick(CAR_COLORS),x,z,Math.atan2(d[0],d[1]));
  c.driver='ai';c.ai={ni:i+d[0],nj:j+d[1],dx:d[0],dz:d[1]};c.maxV=rand(11,18);c.v=c.maxV;
  return c;
}
function spawnParked(){
  for(let tries=0;tries<30;tries++){
    const axis=Math.random()<0.5?'x':'z',k=rint(0,N),seg=rint(0,N-1),t=seg*B+rand(18,B-18),s=Math.random()<0.5?1:-1;
    let x,z,h;
    if(axis==='x'){x=t;z=k*B-s*7.4;h=Math.atan2(s,0);}else{x=k*B+s*7.4;z=t;h=Math.atan2(0,s);}
    if(cars.some(c=>Math.hypot(c.x-x,c.z-z)<6))continue;
    const c=spawnCar(pick(['sedan','sedan','sport','van']),pick(CAR_COLORS),x,z,h);c.maxV=CAR_MAXV[c.type];return c;
  }
}
function spawnCop(){
  for(let tries=0;tries<30;tries++){
    const i=rint(0,N),j=rint(0,N),d=pick(validDirs(i,j,0,0)),t=rand(16,B-16),lo=laneOff(d[0],d[1]);
    const x=i*B+d[0]*t+lo[0],z=j*B+d[1]*t+lo[1];const dp=Math.hypot(x-P.x,z-P.z);
    if(dp<90||dp>200)continue;
    const c=spawnCar('sedan','#14141c',x,z,Math.atan2(d[0],d[1]),true);
    c.driver='cop';c.ai={ni:i+d[0],nj:j+d[1],dx:d[0],dz:d[1]};c.maxV=24+W.stars*3;c.v=12;c.officers=W.stars>=2?2:1;return c;
  }
}
function initWorld(){
  startCar=spawnCar('sport','#ff2d6f',4*B+7.5,4*B+26,0);startCar.maxV=46;startCar.mine=true;
  for(let i=0;i<(IS_IPAD?34:46);i++)spawnParked();
  for(let i=0;i<(IS_IPAD?22:30);i++)spawnTraffic(false);
  for(let i=0;i<(IS_IPAD?50:70);i++)peds.push(randomPedSpawn());
  for(let i=0;i<46;i++)spawnCash(0,0,rint(20,150));
  for(const c of cashes){const k=rint(0,N);if(Math.random()<0.5){c.x=k*B+pick([-1,1])*SW;c.z=rand(-30,SPAN+30);}else{c.z=k*B+pick([-1,1])*SW;c.x=rand(-30,SPAN+30);}c.m.position.set(c.x,1.1,c.z);}
  // dealer showroom cars
  for(const sh of SHOPS)if(sh.kind==='dealer'){const bl=blocks[sh.i][sh.j];const types=['sport','van','tank','sedan'];
    bl.display.forEach((p,k)=>{const c=spawnCar(types[k],pick(['#ff2d6f','#2ef2ff','#ffd23f','#9b5de5']),p[0],p[1],Math.PI*0.85);c.display=true;});}
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,60,16,1,true),new THREE.MeshBasicMaterial({color:0x2ef2ff,transparent:true,opacity:0.22,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  beam.position.set(startCar.x,30,startCar.z);scene.add(beam);window.__beam=beam;
}
