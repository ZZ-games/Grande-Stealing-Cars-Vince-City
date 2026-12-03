// ================= WANTED STATE (shared) =================
const W={stars:0,heat:0,evade:0,heli:null,copT:0,lastSeenT:0};
// ================= WEAPONS =================
const WEAPONS={
  fists:{name:'Fists',melee:true,dmg:22,rate:0.45},
  pistol:{name:'Pistol',dmg:34,rate:0.26,clip:12,spread:0.018,range:90,sound:'pistol',price:500,ammoPrice:100,pack:60,rank:1,kick:0.03},
  smg:{name:'Micro SMG',dmg:17,rate:0.075,clip:30,auto:true,spread:0.04,range:70,sound:'smg',price:1500,ammoPrice:200,pack:150,rank:1,kick:0.012,driveby:true},
  shotgun:{name:'Pump Shotgun',dmg:15,pellets:8,rate:0.85,clip:6,spread:0.085,range:35,sound:'shotgun',price:2500,ammoPrice:250,pack:24,rank:2,kick:0.07},
  rifle:{name:'Carbine Rifle',dmg:28,rate:0.11,clip:30,auto:true,spread:0.026,range:130,sound:'rifle',price:4000,ammoPrice:300,pack:120,rank:1,kick:0.016},
  sniper:{name:'Sniper Rifle',dmg:220,rate:1.2,clip:5,spread:0.002,range:320,sound:'sniper',price:6000,ammoPrice:400,pack:20,rank:4,kick:0.08,scope:true},
  rpg:{name:'Rocket Launcher',rocket:true,rate:1.3,clip:1,sound:'rpg',price:9000,ammoPrice:800,pack:5,rank:6,kick:0.08},
  minigun:{name:'Minigun',dmg:16,rate:0.04,clip:300,auto:true,spin:true,spread:0.05,range:110,sound:'minigun',price:15000,ammoPrice:1000,pack:600,rank:8,kick:0.008},
};
const ORDER=['fists','pistol','smg','shotgun','rifle','sniper','rpg','minigun'];
let grenades=5;
function give(w,ammo){const d=WEAPONS[w];if(!P.weapons[w]){P.weapons[w]={clip:d.clip||0,ammo:0};ammo=Math.max(0,(ammo||0)-(d.clip||0));}P.weapons[w].ammo+=ammo||0;}
function selectWeapon(w){if(!P.weapons[w]||P.cur===w)return;P.cur=w;P.reloadT=0;if(P.gunMesh)P.gunHolder.remove(P.gunMesh);P.gunMesh=w==='fists'?null:makeGunMesh(w);if(P.gunMesh)P.gunHolder.add(P.gunMesh);if(started)sfx('reload');}
function cycleWeapon(d){const own=ORDER.filter(w=>P.weapons[w]);let i=own.indexOf(P.cur);i=(i+d+own.length)%own.length;selectWeapon(own[i]);}
function reload(){const d=WEAPONS[P.cur],s=P.weapons[P.cur];if(!d.clip||P.reloadT>0||!s||s.ammo<=0||s.clip>=d.clip)return;P.reloadT=P.cur==='shotgun'?1.6:P.cur==='minigun'?2.4:1.2;sfx('reload');}
function finishReload(){const d=WEAPONS[P.cur],s=P.weapons[P.cur];const n=Math.min(d.clip-s.clip,s.ammo);s.clip+=n;s.ammo-=n;}

// ---------- FX pools ----------
const tracers=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1,4),new THREE.MeshBasicMaterial({color:0xfff2a8,transparent:true}));m.visible=false;scene.add(m);tracers.push({m,t:0});}
let trI=0;const _up=new THREE.Vector3(0,1,0),_tv=new THREE.Vector3();
function tracer(sx,sy,sz,ex,ey,ez){const t=tracers[trI++%tracers.length];const dx=ex-sx,dy=ey-sy,dz=ez-sz,len=Math.hypot(dx,dy,dz);t.m.visible=true;t.t=0.05;t.m.position.set((sx+ex)/2,(sy+ey)/2,(sz+ez)/2);t.m.scale.set(1,len,1);t.m.quaternion.setFromUnitVectors(_up,_tv.set(dx,dy,dz).normalize());}
const starMat=new THREE.SpriteMaterial({map:canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,240,1)');gr.addColorStop(0.3,'rgba(255,210,120,.9)');gr.addColorStop(1,'rgba(255,120,20,0)');g.fillStyle=gr;g.beginPath();for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=i%2?18:(i%4?46:64);g.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r);}g.closePath();g.fill();}),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
const flashes=[];for(let i=0;i<5;i++){const s=new THREE.Sprite(starMat.clone());s.visible=false;scene.add(s);flashes.push({s,t:0});}let flI=0;
function muzzleFlash(x,y,z,big){const f=flashes[flI++%flashes.length];f.s.position.set(x,y,z);const sc=(big?1.5:0.8)*rand(0.8,1.2);f.s.scale.set(sc,sc,1);f.s.material.rotation=rand(0,6.3);f.t=0.05;f.s.visible=true;flash.position.set(x,y,z);flash.intensity=Math.max(flash.intensity,big?8:4);}
const shellGeo=new THREE.BoxGeometry(0.04,0.04,0.1),shellMat=new THREE.MeshStandardMaterial({color:0xd9a441,metalness:1,roughness:0.3});
const shells=[];for(let i=0;i<24;i++){const m=new THREE.Mesh(shellGeo,shellMat);m.visible=false;scene.add(m);shells.push({m,t:0,vx:0,vy:0,vz:0});}let shI=0;
function ejectShell(x,y,z,h){const s=shells[shI++%shells.length];s.m.position.set(x,y,z);s.m.visible=true;s.t=2;s.vx=Math.cos(h)*rand(1.5,2.5);s.vz=-Math.sin(h)*rand(1.5,2.5);s.vy=rand(2,3);}
function updateFxPools(dt){
  for(const t of tracers)if(t.t>0){t.t-=dt;if(t.t<=0)t.m.visible=false;}
  for(const f of flashes)if(f.t>0){f.t-=dt;f.s.material.opacity=Math.max(0,f.t/0.05);if(f.t<=0)f.s.visible=false;}
  for(const s of shells)if(s.t>0){s.t-=dt;s.vy-=14*dt;const p=s.m.position;p.x+=s.vx*dt;p.y+=s.vy*dt;p.z+=s.vz*dt;s.m.rotation.x+=dt*15;if(p.y<0.05){p.y=0.05;s.vy*=-0.3;s.vx*=0.5;s.vz*=0.5;}if(s.t<=0)s.m.visible=false;}
}
let hmT=0;
function hitMarker(kill){const h=$('hitmark');h.className=kill?'on kill':'on';hmT=kill?0.28:0.12;sfx(kill?'kill':'hit');}

// ---------- damage ----------
function damagePed(p,d,byPlayer,dir){
  if(p.dead)return;p.hp-=d;
  for(let i=0;i<3;i++)fx(p.x,1.2,p.z,rand(-2,2),rand(1,3),rand(-2,2),0.4,0.18,'#a01020',0.5,-8);
  if(p.hp<=0)killPed(p,byPlayer,dir);
  else if(byPlayer){if(p.cop){p.angry=true;crime(1.5);}else{p.flee=6;p.free=false;}}
}
function killPed(p,byPlayer,dir){
  if(p.dead)return;p.dead=true;p.timer=14;
  p.mesh.rotation.x=-Math.PI/2;p.mesh.position.y=0.25;
  if(dir){p.mesh.position.x+=dir[0]*0.8;p.mesh.position.z+=dir[1]*0.8;}
  if(byPlayer){
    if(p.cop){crime(4);P.stats.cops++;addXP(25,'Cop down');if(Math.random()<0.5)spawnPickup(p.x+1,p.z,'ammo');}
    else{crime(2);P.stats.kills++;}
    rampageKill(p);
  }
  spawnCash(p.x,p.z,rint(10,60));
}
function damageCar(c,d,blast,byPlayer){
  if(c.wreck)return;
  if(!blast&&c.type!=='tank')d*=c.driver==='player'?0.35:0.55;
  c.hp-=d;
  if(byPlayer&&c.cop)crime(1);
  if(c.hp<=0)explodeCar(c,byPlayer);
}
function explodeCar(c,byPlayer){
  c.wreck=true;c.hp=0;c.timer=22;c.v=0;
  explosionFx(c.x,c.z);cam.shake=Math.max(cam.shake,0.6);
  c.mesh.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&!o.material.isMeshBasicMaterial){o.material=o.material.clone();o.material.color.multiplyScalar(0.12);}});
  if(c.cop&&c.mesh.userData.rm){c.mesh.userData.rm.color.set(0x220000);c.mesh.userData.bm.color.set(0x000022);}
  c.y=0;c.mesh.position.y=0;
  if(c.driver==='player'){c.driver=null;P.car=null;P.mesh.visible=true;P.x=c.x+Math.cos(c.h)*3;P.z=c.z-Math.sin(c.h)*3;hurtPlayer(45);cam.dist=6.5;}
  else if(c.cop&&byPlayer){crime(5);addXP(30,'Cop car wrecked');}
  if(byPlayer){rampageCar(c);addXP(5);}
  c.driver=null;c.ai=null;
  blastDamage(c.x,c.z,8,60,byPlayer,c);
}
function blastDamage(x,z,r,dmg,byPlayer,skip){
  for(const o of cars){if(o===skip||o.wreck)continue;const d=Math.hypot(o.x-x,o.z-z);if(d<r*1.2)damageCar(o,(1-d/(r*1.2))*dmg*2,true,byPlayer);}
  for(const p of peds){if(!p.dead&&Math.hypot(p.x-x,p.z-z)<r)killPed(p,byPlayer,[(p.x-x)/r,(p.z-z)/r]);}
  if(W.heli){const d=Math.hypot(W.heli.x-x,W.heli.z-z);if(d<r*2&&W.heli.y<30)damageHeli(dmg,byPlayer);}
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z,pd=Math.hypot(px-x,pz-z);
  if(!P.car&&pd<r)hurtPlayer((1-pd/r)*dmg*0.8);
  if(Math.hypot(P.x-x,P.z-z)<60)cam.shake=Math.max(cam.shake,clamp(1-pd/60,0,1));
  for(const p of peds){if(!p.dead&&Math.hypot(p.x-x,p.z-z)<45){p.flee=6;}}
}
function hurtPlayer(d){if(P.dead>0||cheat.god)return;const a=Math.min(P.armor,d*0.7);P.armor-=a;P.health-=d-a;P.hurtFlash=0.4;if(P.health<=0)playerDie('WASTED');}

// ---------- aiming & firing ----------
const _ray=new THREE.Vector3(),_o=new THREE.Vector3();
function raySphere(o,d,cx,cy,cz,r){const ox=o.x-cx,oy=o.y-cy,oz=o.z-cz;const b=ox*d.x+oy*d.y+oz*d.z;const c=ox*ox+oy*oy+oz*oz-r*r;const h=b*b-c;if(h<0)return null;const t=-b-Math.sqrt(h);return t>0?t:null;}
function findLock(){ // closest threat in front of the camera
  const fx_=-Math.sin(cam.yaw),fz_=-Math.cos(cam.yaw);let best=null,bs=0;
  for(const p of peds){if(p.dead)continue;const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(d>60||d<0.5)continue;
    const f=(dx*fx_+dz*fz_)/d;if(f<0.55)continue;const threat=(p.cop&&W.stars>0)||p.angry?2:1;const s=f*threat/(1+d/35);if(s>bs){bs=s;best=p;}}
  if(W.heli){const dx=W.heli.x-P.x,dz=W.heli.z-P.z,d=Math.hypot(dx,dz);if(d<120&&(dx*fx_+dz*fz_)/d>0.7&&!best)best=W.heli;}
  return best;
}
function shoot(){
  const w=WEAPONS[P.cur],s=P.weapons[P.cur];
  if(w.melee){P.shootCd=w.rate;P.punchT=0.25;const fx_=Math.sin(P.h),fz_=Math.cos(P.h);
    for(const p of peds){if(p.dead)continue;const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);if(d<1.9&&(dx*fx_+dz*fz_)/d>0.3){damagePed(p,w.dmg,true,[fx_,fz_]);hitMarker(p.dead);sfx('crash');break;}}return;}
  if(s.clip<=0){if(s.ammo>0)reload();else{sfx('empty');P.shootCd=0.3;cycleWeapon(-1);}return;}
  if(!w.auto&&P.semi)return;
  if(w.spin){P.spin=(P.spin||0)+0.016;if(P.spin<0.35)return;}
  P.semi=!w.auto;P.shootCd=w.rate;if(!cheat.ammo)s.clip--;
  // direction
  if(P.lock&&!P.ads){const t=P.lock;_o.set(P.x,1.45+P.y,P.z);_ray.set(t.x-P.x,(t.y!=null&&t===W.heli?t.y:1.15)-1.45-P.y,t.z-P.z).normalize();}
  else if(P.ads){camera.getWorldDirection(_ray);_o.copy(camera.position);const toP=(P.x-_o.x)*_ray.x+(P.z-_o.z)*_ray.z;_o.addScaledVector(_ray,Math.max(0,toP)+0.3);}
  else{_ray.set(-Math.sin(cam.yaw),0.01,-Math.cos(cam.yaw)).normalize();_o.set(P.x,1.45+P.y+(P.car?0.3:0),P.z);}
  const acc=P.ads?0.3:(P.car?1.4:1);
  P.h=Math.atan2(_ray.x,_ray.z);
  const mx=P.x+Math.sin(P.h)*0.9,my=(P.car?1.6:1.3)+P.y,mz=P.z+Math.cos(P.h)*0.9;
  cam.kick=Math.min(0.1,cam.kick+(P.ads?w.kick*0.5:w.kick));cam.shake=Math.max(cam.shake,w.pellets?0.25:0.04);
  sfx(w.sound);muzzleFlash(mx,my,mz,w.pellets||w.scope||w.spin);
  if(w.rocket){spawnRocket(mx,my,mz,_ray.x,_ray.y,_ray.z,'rpg');noiseCrime();return;}
  ejectShell(mx-Math.sin(P.h)*0.4,my,mz-Math.cos(P.h)*0.4,P.h);
  const n=w.pellets||1;
  for(let k=0;k<n;k++){
    const sp=w.spread*acc;const dx=_ray.x+rand(-sp,sp),dy=_ray.y+rand(-sp,sp),dz=_ray.z+rand(-sp,sp);const l=Math.hypot(dx,dy,dz);
    const d={x:dx/l,y:dy/l,z:dz/l};
    let best=w.range,hitP=null,hitC=null,hitH=false,head=false;
    for(const p of peds){if(p.dead)continue;if(Math.abs(p.x-_o.x)>best+2&&Math.abs(p.z-_o.z)>best+2)continue;
      const th=raySphere(_o,d,p.x,1.72,p.z,0.26);if(th!==null&&th<best){best=th;hitP=p;hitC=null;head=true;}
      const t=raySphere(_o,d,p.x,1.05,p.z,0.62);if(t!==null&&t<best){best=t;hitP=p;hitC=null;head=false;}}
    for(const c of cars){if(c.wreck||c===P.car)continue;const t=raySphere(_o,d,c.x,1.0+c.y,c.z,c.type==='tank'?3:2.2);if(t!==null&&t<best){best=t;hitC=c;hitP=null;}}
    if(W.heli){const t=raySphere(_o,d,W.heli.x,W.heli.y,W.heli.z,3.2);if(t!==null&&t<best){best=t;hitH=true;hitP=hitC=null;}}
    for(let t=2;t<best;t+=1.5){const x=_o.x+d.x*t,y=_o.y+d.y*t,z=_o.z+d.z*t;if(y<0){best=t;hitP=hitC=null;hitH=false;break;}if(pointInBuilding(x,y,z,0)){best=t;hitP=hitC=null;hitH=false;break;}}
    const ex=_o.x+d.x*best,ey=_o.y+d.y*best,ez=_o.z+d.z*best;
    if(k<3)tracer(mx,my,mz,ex,ey,ez);
    if(hitP){const was=hitP.dead;damagePed(hitP,w.dmg*(head?2.5:1),true,[d.x,d.z]);hitMarker(!was&&hitP.dead);if(head&&hitP.dead)popText('HEADSHOT',ex,ey,ez,'#ffd23f');}
    else if(hitC){if(hitC.driver==='ai'&&Math.random()<0.3){ejectDriver(hitC);}damageCar(hitC,w.dmg*0.25,false,true);sparkFx(ex,ey,ez);hitMarker(false);}
    else if(hitH){damageHeli(w.dmg*0.6,true);sparkFx(ex,ey,ez);hitMarker(false);}
    else sparkFx(ex,ey,ez);
  }
  noiseCrime();
  if(s.clip<=0&&s.ammo>0)reload();
}
let lastNoise=0;
function noiseCrime(){
  for(const p of peds){if(!p.dead&&!p.cop&&Math.hypot(p.x-P.x,p.z-P.z)<30&&p.flee<=0){p.flee=5;p.dir=(p.axis==='x'?p.x-P.x:p.z-P.z)>=0?1:-1;}}
  if(T-lastNoise>2){lastNoise=T;
    let copNear=false;for(const c of cars)if(c.cop&&!c.wreck&&Math.hypot(c.x-P.x,c.z-P.z)<90){copNear=true;break;}
    for(const p of peds)if(p.cop&&!p.dead&&Math.hypot(p.x-P.x,p.z-P.z)<60){copNear=true;break;}
    if(copNear)crime(2);else if(peds.some(p=>!p.dead&&Math.hypot(p.x-P.x,p.z-P.z)<35))crime(0.6);}
}
function throwGrenade(){
  if(grenades<=0&&!cheat.ammo){toast('No grenades — buy some at Coast Guns');return;}
  if(!cheat.ammo)grenades--;const h=P.car?P.car.h:(P.lock?Math.atan2(P.lock.x-P.x,P.lock.z-P.z):cam.yaw+Math.PI);
  const sp=16;spawnProj('grenade',P.x+Math.sin(h),1.6+P.y,P.z+Math.cos(h),Math.sin(h)*sp,6,Math.cos(h)*sp);sfx('whoosh');
}
// ---------- projectiles ----------
const projs=[];
const rocketGeo=new THREE.CylinderGeometry(0.08,0.12,0.8,6).rotateX(Math.PI/2),rocketMat=new THREE.MeshStandardMaterial({color:0x4a5236});
const grenGeo=new THREE.SphereGeometry(0.15,8,6),grenMat=new THREE.MeshStandardMaterial({color:0x3d4a2c});
function spawnRocket(x,y,z,dx,dy,dz,kind){const sp=kind==='shell'?110:60;spawnProj(kind,x,y,z,dx*sp,dy*sp,dz*sp);}
function spawnProj(kind,x,y,z,vx,vy,vz,byCop){
  const m=new THREE.Mesh(kind==='grenade'?grenGeo:rocketGeo,kind==='grenade'?grenMat:rocketMat);m.position.set(x,y,z);m.lookAt(x+vx,y+vy,z+vz);scene.add(m);
  projs.push({kind,m,x,y,z,vx,vy,vz,life:kind==='grenade'?2.2:5,byCop});
}
function updateProjs(dt){
  for(let i=projs.length-1;i>=0;i--){
    const p=projs[i];p.life-=dt;let boom=p.life<=0&&p.kind==='grenade'||p.life<=0;
    if(p.kind==='grenade'){p.vy-=20*dt;}
    else if(Math.random()<0.8)fx(p.x,p.y,p.z,rand(-0.3,0.3),rand(0,0.5),rand(-0.3,0.3),0.5,0.35,'#cfcfd8',1.8,0);
    const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz=p.z+p.vz*dt;
    if(ny<0.15){if(p.kind==='grenade'){p.vy*=-0.4;p.vx*=0.6;p.vz*=0.6;p.y=0.15;}else boom=true;}
    else if(pointInBuilding(nx,ny,nz,0)){if(p.kind==='grenade'){p.vx*=-0.4;p.vz*=-0.4;}else boom=true;}
    else{p.x=nx;p.y=ny;p.z=nz;}
    if(p.kind!=='grenade'&&!boom){for(const c of cars){if(c.wreck||c===P.car)continue;if(Math.hypot(c.x-p.x,c.z-p.z)<(c.type==='tank'?3:2.3)&&p.y<2.5){boom=true;break;}}
      for(const q of peds){if(!q.dead&&Math.hypot(q.x-p.x,q.z-p.z)<0.9&&p.y<2.2){boom=true;break;}}
      if(W.heli&&Math.hypot(W.heli.x-p.x,W.heli.z-p.z)<3.5&&Math.abs(W.heli.y-p.y)<3)boom=true;
      if(p.byCop&&!P.car&&Math.hypot(P.x-p.x,P.z-p.z)<1&&p.y<2)boom=true;}
    p.m.position.set(p.x,p.y,p.z);
    if(boom){scene.remove(p.m);projs.splice(i,1);const big=p.kind==='shell'?1.4:1;explosionFx(p.x,p.z);blastDamage(p.x,p.z,7*big,90*big,!p.byCop,null);if(!p.byCop)noiseCrime();}
  }
}
