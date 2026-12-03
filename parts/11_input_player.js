// ================= INPUT (keyboard only) =================
const keys={};let started=false,paused=true,menuOpen=false,adsToggle=false;
const pressed=new Set();
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','Slash'].includes(e.code))e.preventDefault();
  if(menuKey(e))return;
  keys[e.code]=true;if(e.repeat)return;pressed.add(e.code);
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
document.addEventListener('gesturestart',e=>e.preventDefault());
const took=c=>{if(pressed.has(c)){pressed.delete(c);return true;}return false;};
function handlePresses(){
  if(took('Escape')||took('KeyP')){pauseGame();return;}
  if(took('Slash')){pauseGame();openControls(()=>pauseGame(true));return;}
  if(took('KeyT')){openSandbox();return;}
  if(P.dead>0){pressed.clear();return;}
  if(took('KeyE')){if(P.car)exitCar();else{const sh=nearShop();if(sh)openShop(sh);else{const c=nearestCar();if(c)enterCar(c);}}}
  if(took('KeyR'))toggleRadio();
  if(took('KeyJ'))startJob();
  if(took('KeyH')&&P.car){sfx('crash');for(const p of peds)if(!p.dead&&Math.hypot(p.x-P.x,p.z-P.z)<12)p.flee=3;}
  if(took('KeyL')){adsToggle=!adsToggle;}
  if(took('KeyC')||took('Tab'))cycleWeapon(1);
  if(took('KeyX'))cycleWeapon(-1);
  for(let i=1;i<=8;i++)if(took('Digit'+i)&&P.weapons[ORDER[i-1]])selectWeapon(ORDER[i-1]);
  if(took('KeyV'))reload();
  if(took('KeyG'))throwGrenade();
  if(took('Space')&&!P.car&&P.onGround){P.vy=6.4;P.onGround=false;}
  pressed.clear();
}
// ================= PLAYER ON FOOT =================
function updatePlayer(dt){
  if(P.dead>0){P.dead-=dt;if(P.dead<=0)respawn();return;}
  P.hurtCd-=dt;P.shootCd-=dt;if(P.hurtFlash>0)P.hurtFlash-=dt;
  if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0)finishReload();}
  const FIRE=!!keys.KeyF||!!keys.KeyK;
  if(P.car){
    P.x=P.car.x;P.z=P.car.z;if(P.car.wreck){P.car=null;}
    P.ads=false;P.lock=null;
    if(P.car&&FIRE){if(P.car.type==='tank')fireTankShell(P.car);else if(WEAPONS[P.cur].driveby||P.cur==='pistol'){P.lock=findLock();if(P.shootCd<=0&&P.reloadT<=0)shoot();}}
    if(!FIRE)P.semi=false;
    if(P.car){const mph=Math.abs(P.car.v)*2.237;if(mph>60)progress('speed',Math.round(mph),true);}
    return;
  }
  const w=WEAPONS[P.cur];
  P.ads=(!!keys.KeyQ||adsToggle)&&!w.melee;
  if(P.ads&&!P.wasAds){cam.pitch=Math.min(cam.pitch,0.06);hint('ads');}P.wasAds=P.ads;
  // lock-on only while firing from the hip
  if(FIRE&&!P.ads&&!w.melee){if(!P.lock||P.lock.dead||(P.lock!==W.heli&&Math.hypot(P.lock.x-P.x,P.lock.z-P.z)>65))P.lock=findLock();}else if(!FIRE)P.lock=null;
  if(P.lock&&P.lock!==W.heli&&P.lock.dead)P.lock=null;
  if(P.lock){const t=P.lock,yaw=Math.atan2(-(t.x-P.x),-(t.z-P.z));cam.yaw+=angDiff(cam.yaw,yaw)*Math.min(1,dt*9);cam.lastLook=T;}
  const fx_=-Math.sin(cam.yaw),fz_=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw);
  let mx=0,mz=0;
  if(keys.KeyW){mx+=fx_;mz+=fz_;}if(keys.KeyS){mx-=fx_;mz-=fz_;}
  if(keys.KeyD){mx+=rx;mz+=rz;}if(keys.KeyA){mx-=rx;mz-=rz;}
  const l=Math.hypot(mx,mz);
  const aiming=P.ads||FIRE&&!w.melee;
  const spd=(P.ads?2.6:aiming?3.6:(keys.ShiftLeft||keys.ShiftRight)?9.4:5.4);
  if(l>0){mx/=l;mz/=l;P.x+=mx*spd*dt;P.z+=mz*spd*dt;}
  if(aiming)P.h+=angDiff(P.h,cam.yaw+Math.PI)*Math.min(1,dt*16);else if(l>0)P.h+=angDiff(P.h,Math.atan2(mx,mz))*Math.min(1,dt*14);
  P.vy-=20*dt;P.y+=P.vy*dt;
  const rh=rampHeightAt(P.x,P.z);const floor=rh?rh.y:0;
  if(P.y<=floor){P.y=floor;P.vy=0;P.onGround=true;}
  let r=collideBuildings(P.x,P.z,0.5);P.x=r.x;P.z=r.z;
  for(const c of cars){
    if(Math.abs(c.x-P.x)>5||Math.abs(c.z-P.z)>5)continue;
    const f=c.fwd();
    for(const off of [1.4,-1.4,0]){
      const cx=c.x+f[0]*off,cz=c.z+f[1]*off;const dx=P.x-cx,dz=P.z-cz,d=Math.hypot(dx,dz);const rad=(c.type==='tank'?2:1.3)+0.45;
      if(d<rad&&d>1e-4){P.x+=dx/d*(rad-d);P.z+=dz/d*(rad-d);
        if(Math.abs(c.v)>4&&P.hurtCd<=0&&!c.wreck){P.hurtCd=0.5;hurtPlayer(Math.abs(c.v)*2.2);P.vy=4;P.onGround=false;sfx('crash');}}
    }
  }
  P.x=clamp(P.x,-62,SPAN+62);P.z=clamp(P.z,-62,SPAN+62);
  const m=P.mesh;m.position.set(P.x,P.y,P.z);m.rotation.set(0,P.h,0);
  const sw=l>0?Math.sin(T*spd*1.9)*0.8:0;
  m.userData.legs[0].rotation.x=sw;m.userData.legs[1].rotation.x=-sw;
  if(aiming&&!w.melee){m.userData.arms[1].rotation.x=-1.5;m.userData.arms[0].rotation.x=-1.4;m.userData.arms[0].rotation.z=-0.35;}
  else if(P.punchT>0){P.punchT-=dt;m.userData.arms[1].rotation.x=-1.6;}
  else{m.userData.arms[0].rotation.x=-sw;m.userData.arms[1].rotation.x=sw;m.userData.arms[0].rotation.z=0;}
  P.gunHolder.position.set(0.4,aiming?1.35:1.0,aiming?0.45:0.15);P.gunHolder.rotation.x=aiming?0:0.9;
  if(FIRE&&P.shootCd<=0&&P.reloadT<=0)shoot();
  if(!FIRE){P.semi=false;P.spin=0;}
  // pickups
  for(let i=cashes.length-1;i>=0;i--){
    const c=cashes[i];c.m.rotation.y+=dt*3;c.m.position.y=1.1+Math.sin(T*3+c.ph)*0.2;
    if(Math.abs(c.x-P.x)<2.4&&Math.abs(c.z-P.z)<2.4){P.cash+=c.val;sfx('cash');popHud('+$'+c.val,'#7dffb0');scene.remove(c.m);cashes.splice(i,1);progress('cash',1);
      setTimeout(()=>{const k=rint(0,N),s=pick([-1,1]);if(Math.random()<0.5)spawnCash(k*B+s*SW,rand(-30,SPAN+30),rint(20,150));else spawnCash(rand(-30,SPAN+30),k*B+s*SW,rint(20,150));},45000);}
  }
  for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.life-=dt;p.m.rotation.y+=dt*3;
    if(Math.hypot(p.x-P.x,p.z-P.z)<1.6){if(p.kind==='ammo'){const own=ORDER.filter(w=>P.weapons[w]&&WEAPONS[w].clip);const w=pick(own.length?own:['pistol']);give(w,WEAPONS[w].pack||30);popHud('+AMMO '+WEAPONS[w].name,'#ffd23f');}
      else if(p.kind==='health'){P.health=100;}else P.armor=100;sfx('pickup');scene.remove(p.m);pickups.splice(i,1);continue;}
    if(p.life<=0){scene.remove(p.m);pickups.splice(i,1);}}
  // busted: cops right next to you while you're slow
  if(W.stars>0){let near=false;for(const c of cars){if(c.cop&&!c.wreck&&c.driver==='cop'&&Math.hypot(c.x-P.x,c.z-P.z)<6){near=true;break;}}
    for(const p of peds)if(p.cop&&!p.dead&&p.free&&Math.hypot(p.x-P.x,p.z-P.z)<2.2){near=true;break;}
    P.bust=near&&l===0?P.bust+dt:Math.max(0,P.bust-dt*0.7);if(P.bust>3){playerDie('BUSTED');P.bust=0;}}
  else P.bust=0;
}
// ================= CAMERA =================
function updateCamera(dt){
  let tx,ty,tz,dist,side=0,fov;
  const lookX=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),lookY=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  const sk=P.ads?(WEAPONS[P.cur].scope?0.25:0.45):1;
  if(lookX||lookY){cam.yaw-=lookX*2.1*dt*sk;cam.pitch=clamp(cam.pitch+lookY*1.4*dt*sk,-0.35,1.25);cam.lastLook=T;}
  cam.adsK=lerp(cam.adsK,P.ads?1:0,Math.min(1,dt*12));
  if(P.car){
    const c=P.car;tx=c.x;ty=1.7+c.y+(c.type==='tank'?1.2:0);tz=c.z;
    dist=c.type==='tank'?13:10.5;
    if(T-cam.lastLook>0.6&&c.type!=='tank'){const target=c.h+Math.PI+(c.v<-3?Math.PI:0);cam.yaw+=angDiff(cam.yaw,target)*Math.min(1,dt*(Math.abs(c.v)>1?4.5:1.5));cam.pitch=lerp(cam.pitch,0.24,Math.min(1,dt*2));}
    fov=62+Math.min(Math.abs(c.v),46)*0.55;
  }else{
    tx=P.x;ty=1.7+P.y;tz=P.z;
    if(T-cam.lastLook>1.6&&!P.ads&&(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD)&&!P.lock){cam.yaw+=angDiff(cam.yaw,P.h+Math.PI)*Math.min(1,dt*1.2);}
    dist=lerp(6.5,2.4,cam.adsK);side=lerp(0,0.95,cam.adsK);ty-=0.1*cam.adsK;
    fov=P.ads&&WEAPONS[P.cur].scope?18:lerp(62,44,cam.adsK);
  }
  cam.dist=lerp(cam.dist,dist,Math.min(1,dt*5));cam.fov=lerp(cam.fov,fov,Math.min(1,dt*(P.ads?14:4)));
  const scoped=P.ads&&WEAPONS[P.cur].scope&&cam.adsK>0.8;
  const cp=Math.cos(cam.pitch);
  const rx=Math.cos(cam.yaw)*side,rz=-Math.sin(cam.yaw)*side;
  const ox=Math.sin(cam.yaw)*cp*cam.dist,oy=Math.sin(cam.pitch)*cam.dist+0.6*(1-cam.adsK),oz=Math.cos(cam.yaw)*cp*cam.dist;
  let f=1;
  for(let k=1;k<=12;k++){const q=k/12;if(pointInBuilding(tx+rx+ox*q,ty+oy*q,tz+rz+oz*q,0.5)){f=Math.max((k-1)/12,0.1);break;}}
  if(scoped){P.mesh.visible=false;}
  else{camera.position.set(tx+rx+ox*f,Math.max(0.6,ty+oy*f),tz+rz+oz*f);if(!P.car&&P.dead<=0)P.mesh.visible=true;}
  if(cam.shake>0){camera.position.x+=rand(-1,1)*cam.shake*0.4;camera.position.y+=rand(-1,1)*cam.shake*0.4;cam.shake=Math.max(0,cam.shake-dt*2);}
  if(scoped){camera.position.set(tx,ty+0.05,tz);camera.lookAt(tx-Math.sin(cam.yaw)*cp*40,ty+0.05-Math.sin(cam.pitch)*40,tz-Math.cos(cam.yaw)*cp*40);}
  else camera.lookAt(tx+rx,ty+0.3,tz+rz);
  if(cam.kick>0.0005){camera.rotateX(cam.kick);cam.kick*=Math.exp(-dt*14);}
  const asp=camera.aspect,fk=asp<1.45?Math.min(1.4,Math.sqrt(1.45/asp)):1;
  camera.fov=cam.fov*fk;camera.updateProjectionMatrix();
  sun.position.set(tx+sunDir.x*140,sunDir.y*140+80,tz+sunDir.z*140);sun.target.position.set(tx,0,tz);
  window.__sky.position.copy(camera.position);
  sunDisc.position.copy(camera.position).addScaledVector(sunDir,1200);sunDisc.lookAt(camera.position);
  sunGlow.position.copy(camera.position).addScaledVector(sunDir,1195);sunGlow.lookAt(camera.position);
  $('scope').style.display=scoped?'block':'none';
}
