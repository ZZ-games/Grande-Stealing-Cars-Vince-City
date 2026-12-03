// ================= WANTED LEVEL =================
// heat -> stars. One crime can only push you up one star, so 5 stars takes a real fight.
const STARS=[1,4,12,28,55];
function crime(heat){
  if(cheat.never||P.dead>0)return;
  const cap=STARS[Math.min(4,W.stars)];
  W.heat=Math.min(100,W.heat+heat,Math.max(W.heat,cap));W.evade=0;
  const s=STARS.filter(t=>W.heat>=t).length;
  if(s>W.stars)setStars(s);
}
function setStars(n){
  n=clamp(n,0,5);const up=n>W.stars;W.stars=n;W.evade=0;if(n===0)W.heat=0;else W.heat=Math.max(W.heat,STARS[n-1]);
  starEls.forEach((s,i)=>s.classList.toggle('on',i<n));
  if(up){toast('★ WANTED LEVEL '+n);sfx('blip');hint('wanted');}
  if(n===0){for(const c of cars.slice())if(c.cop&&!c.wreck){c.driver=c.driver==='cop'?'ai':c.driver;}for(const p of peds)if(p.cop){p.angry=false;}
    if(W.heli){scene.remove(W.heli.mesh);W.heli=null;}}
}
function damageHeli(d,byPlayer){const h=W.heli;if(!h||h.crash)return;h.hp-=d;if(h.hp<=0){h.crash=true;h.vy=0;if(byPlayer){crime(6);addXP(60,'Chopper down');}}}
// ================= COPS =================
function updateCops(dt){
  if(P.dead>0)return;
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  if(W.stars>0){
    const want=[0,2,4,6,9,12][W.stars];let cnt=0;for(const c of cars)if(c.cop&&!c.wreck&&c.driver==='cop')cnt++;
    W.copT-=dt;if(cnt<want&&W.copT<=0){W.copT=[0,3,2.2,1.6,1.2,0.9][W.stars];spawnCop();}
    // officers bail out near you and shoot (2+ stars)
    for(const c of cars){if(!c.cop||c.wreck||c.driver!=='cop'||!c.officers)continue;
      const d=Math.hypot(c.x-px,c.z-pz);
      if(d<20&&Math.abs(c.v)<5&&W.stars>=2&&(!P.car||Math.abs(P.car.v)<8)){for(let k=0;k<c.officers;k++){const p=new Ped(c.x+Math.cos(c.h)*(k?-2.6:2.6),c.z-Math.sin(c.h)*(k?-2.6:2.6),'x',0,1,true);p.free=true;p.angry=true;peds.push(p);}c.officers=0;}
    }
    // helicopter from 4 stars
    if(W.stars>=4&&!W.heli){W.heli={mesh:makeHeliMesh(),x:px+150,z:pz,y:45,hp:420,cd:2,crash:false,vy:0,a:0};}
    // seen by police? (cop car or officer nearby)
    let seen=false;for(const c of cars)if(c.cop&&!c.wreck&&c.driver==='cop'&&Math.hypot(c.x-px,c.z-pz)<70){seen=true;break;}
    if(!seen)for(const p of peds)if(p.cop&&!p.dead&&p.angry&&Math.hypot(p.x-px,p.z-pz)<45){seen=true;break;}
    if(W.heli&&!W.heli.crash&&Math.hypot(W.heli.x-px,W.heli.z-pz)<70)seen=true;
    const need=8+W.stars*3;
    if(seen)W.evade=Math.max(0,W.evade-dt*2);else W.evade+=dt;
    if(W.evade>need){setStars(W.stars-1);W.evade=0;if(W.stars===0){toast('You lost the cops');addXP(10*1);}else toast('Wanted level dropped');}
    starEls.forEach((s,i)=>s.classList.toggle('flash',W.evade>1&&i<W.stars));
    // cops in cars shoot at 3+ stars
    for(const c of cars){if(!c.cop||c.wreck||c.driver!=='cop'||W.stars<3)continue;c.shootCd=(c.shootCd||rand(1,2))-dt;
      const d=Math.hypot(c.x-px,c.z-pz);if(d<35&&c.shootCd<=0){c.shootCd=rand(0.6,1.4)/(W.stars-1);copShoot(c.x,1.4,c.z,px,pz,6);}}
  }else{
    starEls.forEach(s=>s.classList.remove('flash'));
    for(const c of cars.slice()){if(c.cop&&!c.wreck&&Math.hypot(c.x-P.x,c.z-P.z)>110&&!c.mine)removeCar(c);}
    for(let i=peds.length-1;i>=0;i--){const p=peds[i];if(p.cop&&p.free&&Math.hypot(p.x-P.x,p.z-P.z)>90){scene.remove(p.mesh);peds.splice(i,1);}}
  }
  // heli flight
  const h=W.heli;
  if(h){
    if(h.crash){h.vy-=12*dt;h.y+=h.vy*dt;h.a+=dt*4;h.mesh.rotation.y+=dt*5;if(Math.random()<0.6)fx(h.x,h.y,h.z,rand(-1,1),rand(1,2),rand(-1,1),1.2,1.5,'#333',1.6,0);
      if(h.y<1){explosionFx(h.x,h.z);blastDamage(h.x,h.z,10,120,true,null);scene.remove(h.mesh);W.heli=null;}}
    else{h.a+=dt*0.5;const tx=px+Math.cos(h.a)*30,tz=pz+Math.sin(h.a)*30;h.x+=(tx-h.x)*Math.min(1,dt*0.6);h.z+=(tz-h.z)*Math.min(1,dt*0.6);h.y+=(32-h.y)*dt*0.5;
      h.cd-=dt;if(h.cd<=0&&W.stars>=4){h.cd=rand(0.15,0.25);if(Math.random()<0.12)h.cd=rand(1.5,2.5);copShoot(h.x,h.y-1.5,h.z,px,pz,5);}
      if(W.stars>=5&&Math.random()<dt*0.15)spawnProj('rpg',h.x,h.y-2,h.z,(px-h.x)*0.9,(1-h.y)*0.9,(pz-h.z)*0.9,true);}
    if(h&&h.mesh){h.mesh.position.set(h.x,h.y,h.z);h.mesh.userData.rotor.rotation.y+=dt*30;h.mesh.userData.rotor2.rotation.y+=dt*30;if(!h.crash)h.mesh.rotation.y=Math.atan2(px-h.x,pz-h.z);}
  }
  // siren audio
  let nd=1e9;for(const c of cars)if(c.cop&&!c.wreck){const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<nd)nd=d;}
  if(AC&&sirenOsc){sirenOsc.frequency.setTargetAtTime(Math.floor(T*2.4)%2?740:960,AC.currentTime,0.02);sirenGain.gain.setTargetAtTime(W.stars>0?clamp(1-nd/130,0,1)*0.03:0,AC.currentTime,0.1);}
  // traffic top-up
  W.trafT=(W.trafT||0)-dt;
  if(W.trafT<=0){W.trafT=1.2;let n=0;for(const c of cars)if(c.driver==='ai')n++;if(n<(IS_IPAD?22:30))spawnTraffic(false);}
}
function copShoot(sx,sy,sz,px,pz,spread){
  const tx=px+rand(-1,1)*spread*0.3,tz=pz+rand(-1,1)*spread*0.3;tracer(sx,sy,sz,tx,1.2,tz);sfx('pistol',0.35);
  const d=Math.hypot(px-sx,pz-sz);const hitChance=clamp(0.55-d/90,0.12,0.5)*(P.car?0.7:1)*(P.ads?1.1:1);
  if(Math.random()<hitChance){if(P.car)damageCar(P.car,6);else hurtPlayer(rand(3,6));}
}
// ================= PEDS =================
function updatePeds(dt){
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  for(let i=peds.length-1;i>=0;i--){
    const p=peds[i];
    if(p.dead){p.timer-=dt;if(p.timer<=0){scene.remove(p.mesh);peds.splice(i,1);if(!p.cop){const q=randomPedSpawn();if(Math.hypot(q.x-P.x,q.z-P.z)<60){q.along+=200;q.place();}peds.push(q);}}continue;}
    const m=p.mesh;
    if(p.cop&&(p.angry||W.stars>0)&&p.free){ // officer on foot: chase & shoot
      const dx=px-p.x,dz=pz-p.z,d=Math.hypot(dx,dz);p.h=Math.atan2(dx,dz);
      if(d>12){p.x+=dx/d*4.2*dt;p.z+=dz/d*4.2*dt;}
      const r=collideBuildings(p.x,p.z,0.45);p.x=r.x;p.z=r.z;
      p.shootCd-=dt;if(d<45&&p.shootCd<=0&&W.stars>=1&&P.dead<=0){p.shootCd=rand(0.8,1.6)/Math.max(1,W.stars-1);if(W.stars>=2||p.angry)copShoot(p.x+Math.sin(p.h)*0.6,1.35,p.z+Math.cos(p.h)*0.6,px,pz,7);}
      m.position.set(p.x,0,p.z);m.rotation.y=p.h;const sw=d>12?Math.sin(T*9+p.phase)*0.7:0;m.userData.legs[0].rotation.x=sw;m.userData.legs[1].rotation.x=-sw;m.userData.arms[0].rotation.x=-1.4;m.userData.arms[1].rotation.x=-1.2;
      continue;
    }
    if(p.free){p.free=false;p.axis='x';p.line=p.z;p.along=p.x;}
    p.cd-=dt;let sp=p.speed;if(p.flee>0){p.flee-=dt;sp=6.2;}
    const step=p.dir*sp*dt;p.along+=step;
    if(p.cd<=0&&p.flee<=0){const k=Math.round(p.along/B);
      for(const s of [-1,1]){const corner=k*B+s*SW;if(Math.abs(p.along-corner)<Math.abs(step)+0.05&&Math.random()<0.5){const oldLine=p.line;p.axis=p.axis==='x'?'z':'x';p.line=corner;p.along=oldLine;p.dir=Math.random()<0.5?1:-1;p.cd=2;break;}}}
    if(p.along<-48){p.along=-48;p.dir=1;}if(p.along>SPAN+48){p.along=SPAN+48;p.dir=-1;}
    p.place();m.position.set(p.x,0,p.z);
    m.rotation.y=p.axis==='x'?(p.dir>0?Math.PI/2:-Math.PI/2):(p.dir>0?0:Math.PI);
    const sw=Math.sin(T*sp*3.2+p.phase)*0.7;
    m.userData.legs[0].rotation.x=sw;m.userData.legs[1].rotation.x=-sw;m.userData.arms[0].rotation.x=-sw*0.8;m.userData.arms[1].rotation.x=sw*0.8;
    for(const c of cars){if(Math.abs(c.v)<3||c.wreck||c.y>2)continue;const dx=c.x-p.x,dz=c.z-p.z;if(Math.abs(dx)>3||Math.abs(dz)>3)continue;
      if(dx*dx+dz*dz<2.7){killPed(p,c.driver==='player',[Math.sin(c.h),Math.cos(c.h)]);break;}}
    if(P.car&&Math.abs(P.car.v)>14&&Math.hypot(p.x-P.car.x,p.z-P.car.z)<14&&p.flee<=0){p.flee=3;p.dir=(p.axis==='x'?p.x-P.car.x:p.z-P.car.z)>=0?1:-1;}
  }
}
// ================= DEATH =================
function playerDie(label){
  if(P.dead>0)return;
  P.dead=3.4;$('wasted').textContent=label;$('wasted').classList.add('show');sfx('fail');
  if(P.car){P.car.driver=null;P.car=null;P.mesh.visible=true;}
  P.mesh.rotation.x=-Math.PI/2;P.mesh.position.y=0.25;
  const fee=Math.min(P.cash,Math.round(P.cash*(label==='BUSTED'?0.06:0.04)+100));
  P.cash-=fee;toast(label==='BUSTED'?'Busted — fined $'+fee:'Hospital bill: $'+fee);
  if(label==='BUSTED')for(const w of ORDER)if(P.weapons[w])P.weapons[w].ammo=Math.floor(P.weapons[w].ammo*0.5);
  if(job)failJob('');if(rampage)endRampage(false);
}
function respawn(){
  P.dead=0;P.health=100;P.x=P.spawnX;P.z=P.spawnZ;P.y=0;P.vy=0;P.mesh.rotation.x=0;P.mesh.visible=true;$('wasted').classList.remove('show');
  setStars(0);for(const c of cars.slice())if(c.cop&&!c.wreck)removeCar(c);
  for(let i=peds.length-1;i>=0;i--)if(peds[i].cop&&peds[i].free){scene.remove(peds[i].mesh);peds.splice(i,1);}
  P.bust=0;cam.dist=6.5;P.lock=null;
}
