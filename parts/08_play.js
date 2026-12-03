// ================= PLAYER DRIVING =================
let driftScore=0,driftT=0,airT=0,nearMissCd=0,comboMult=1,comboT=0,comboBank=0;
function drivePlayer(c,dt){
  const maxV=(c.maxV||36)*(c.hp<c.maxHp*0.2?0.6:1);
  let thr=0;if(keys.KeyW)thr=1;if(keys.KeyS)thr=-1;
  let st=0;if(keys.KeyA)st+=1;if(keys.KeyD)st-=1;
  const hb=!!keys.Space;
  if(c.air){c.steer=lerp(c.steer,st*0.4,dt*8);return;}
  if(thr>0){if(c.v<-0.5)c.v+=40*dt;else c.v+=((c.type==='tank'?9:24)*(1-Math.pow(clamp(c.v/maxV,0,1),1.5))+2)*dt;}
  else if(thr<0){if(c.v>0.5)c.v-=42*dt;else c.v-=Math.max(0,(14*(1+c.v/12)))*dt;}
  else{c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),(4+Math.abs(c.v)*0.07)*dt);}
  if(hb){c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),(Math.abs(c.v)>18?9:30)*dt);}
  c.v=clamp(c.v,c.type==='tank'?-8:-11,maxV);
  const maxSt=(c.type==='tank'?0.9:0.62)/(1+Math.abs(c.v)*0.05);
  c.steer=lerp(c.steer,st*maxSt,Math.min(1,dt*(st?7:13)));
  const yaw=c.type==='tank'?st*1.4*(c.v<-0.5?-1:1):(c.v/2.8)*Math.tan(c.steer)*(hb?1.7:1);
  c.yawRate=lerp(c.yawRate||0,yaw,Math.min(1,dt*(hb?6:11)));
  c.h+=c.yawRate*dt;
  // drifting: handbrake at speed while turning builds a slide
  const sliding=hb&&Math.abs(c.v)>12&&Math.abs(st)>0;
  c.slip=lerp(c.slip,sliding?st*0.5:0,dt*(sliding?3:5));
  if(sliding&&Math.random()<dt*30)fx(c.x-Math.sin(c.h)*2,0.3,c.z-Math.cos(c.h)*2,rand(-0.5,0.5),rand(0.5,1),rand(-0.5,0.5),0.8,0.6,'#d8d8e0',2,0);
  if(Math.abs(c.slip)>0.15&&c.type!=='tank'){driftT+=dt;driftScore+=Math.abs(c.v)*dt*12;}
  else if(driftT>0){if(driftT>1.2)bankCombo(Math.round(driftScore),'DRIFT');driftT=0;driftScore=0;}
}
function bankCombo(pts,label){
  comboMult=comboT>0?Math.min(8,comboMult+1):1;comboT=6;const cash=Math.round(pts*comboMult/10)*1;comboBank+=cash;
  popHud(label+' +'+pts+(comboMult>1?' ×'+comboMult:''),'#2ef2ff');sfx('combo');
  if(label==='DRIFT')progress('drift',pts);else if(label==='NEAR MISS')progress('near',1);else if(label.indexOf('AIR')>=0)progress('air',1);addXP(Math.max(1,Math.round(pts/60)));
}
// ================= CAR UPDATE =================
function updateCar(c,dt){
  if(c.wreck){
    c.timer-=dt;c.smoke-=dt;
    if(c.smoke<=0){c.smoke=0.09;fx(c.x+rand(-1,1),1.5,c.z+rand(-1,1),rand(-0.5,0.5),rand(2,4),rand(-0.5,0.5),rand(1,1.8),rand(0.8,1.6),pick(['#2a2a30','#ff7a2b','#444']),1.8,0);}
    if(c.timer<=0&&Math.hypot(c.x-P.x,c.z-P.z)>30){removeCar(c);}
    return;
  }
  if(c.driver==='player')drivePlayer(c,dt);
  else if(c.driver==='ai'||c.driver==='cop')driveAI(c,dt);
  else{c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),7*dt);}
  const hs=c.h+(c.slip||0);
  c.x+=Math.sin(hs)*c.v*dt;c.z+=Math.cos(hs)*c.v*dt;
  // ramps & air
  if(c.air){c.vy-=22*dt;c.y+=c.vy*dt;if(c.driver==='player')airT+=dt;
    if(c.y<=0){c.y=0;c.air=false;c.vy=0;cam.shake=Math.max(cam.shake,0.3);sfx('crash');
      if(c.driver==='player'&&airT>0.6){const pts=Math.round(airT*airT*180);bankCombo(pts,airT>1.6?'HUGE AIR':'AIR');P.stats.stunts++;if(airT>P.stats.best){P.stats.best=airT;}}airT=0;}}
  else{const rh=rampHeightAt(c.x,c.z);
    if(rh&&c.v>3){c.y=rh.y;c.onRamp=rh;}
    // left the top edge of a ramp at speed -> launch (works at any frame rate)
    if(!rh&&c.onRamp&&c.onRamp.u>c.onRamp.r.len*0.55&&c.v>9){const R=c.onRamp;c.onRamp=null;c.y=R.r.height;{c.air=true;c.vy=c.v*R.r.height/R.r.len*1.15+2;if(c.driver==='player'&&!R.r.done){R.r.done=true;popHud('UNIQUE STUNT BONUS +$500','#ffd23f');P.cash+=500;sfx('pickup');addXP(20);saveGame();}}}
    else if(!rh){c.onRamp=null;c.y=Math.max(0,c.y-dt*6);}}
  // buildings: two circles
  const f=c.fwd();let hit=false,nx=0,nz=0;
  if(c.y<8)for(const off of [1.4,-1.4]){
    const cx=c.x+f[0]*off,cz=c.z+f[1]*off;
    const r=collideBuildings(cx,cz,c.type==='tank'?1.8:1.15);
    if(r.hit){c.x+=r.x-cx;c.z+=r.z-cz;hit=true;nx+=r.nx;nz+=r.nz;}
  }
  if(hit){
    const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
    const dotv=f[0]*nx+f[1]*nz;const into=-c.v*dotv;
    if(into>7){damageCar(c,(into-6)*2);sparkFx(c.x+f[0]*Math.sign(c.v)*2,0.8,c.z+f[1]*Math.sign(c.v)*2);if(c.driver==='player'){sfx('crash');if(into>14)hurtPlayer((into-14)*0.4);cam.shake=Math.min(1,into/20);}}
    c.v*=1-0.75*clamp(Math.abs(dotv),0,1);c.slip*=0.5;
    if(c.driver==='ai'&&Math.abs(c.v)<1){c.stuck+=dt;}
  }
  const lim=SPAN+60;
  if(c.x<-60||c.x>lim){c.x=clamp(c.x,-60,lim);c.v*=0.5;}if(c.z<-60||c.z>lim){c.z=clamp(c.z,-60,lim);c.v*=0.5;}
  const sp=c.v*dt/0.4;for(const w of c.mesh.userData.wheels)if(w.children[0])w.children[0].rotation.x+=sp;else w.rotation.x+=sp;
  if(c.cop&&c.mesh.userData.rm){const on=(Math.floor(T*6)%2===0);c.mesh.userData.rm.color.set(on?0xff2222:0x330000);c.mesh.userData.bm.color.set(on?0x000a33:0x2a66ff);}
  if(c.hp<c.maxHp*0.3&&c.hp>0){c.smoke-=dt;if(c.smoke<=0){c.smoke=0.12;fx(c.x+f[0]*1.8,1.1+c.y,c.z+f[1]*1.8,rand(-0.4,0.4),rand(1.5,3),rand(-0.4,0.4),rand(0.8,1.4),rand(0.6,1.1),c.hp<c.maxHp*0.12?'#ff7a2b':'#555',1.6,0);}
    if(c.hp<c.maxHp*0.12&&c.driver)c.hp-=dt*3;}
  // tank turret follows the camera, fire shells with F
  if(c.type==='tank'&&c.mesh.userData.turret){const tu=c.mesh.userData.turret;
    if(c.driver==='player'){const want=angDiff(c.h,cam.yaw+Math.PI);c.tur+=angDiff(c.tur,want)*Math.min(1,dt*4);}tu.rotation.y=c.tur;c.shellCd-=dt;}
  c.sync();
  if(c.air)c.mesh.rotation.x=-clamp(c.vy*0.03,-0.4,0.4);else c.mesh.rotation.x=c.y>0.1?-0.25:0;
}
function fireTankShell(c){
  if(c.shellCd>0)return;c.shellCd=cheat.ammo?0.5:1.1;const a=c.h+c.tur;const dx=Math.sin(a),dz=Math.cos(a);
  const x=c.x+dx*5.5,z=c.z+dz*5.5;spawnRocket(x,2.1,z,dx,0.01,dz,'shell');muzzleFlash(x,2.1,z,true);sfx('tank');cam.shake=Math.max(cam.shake,0.5);c.v-=2;noiseCrime();
}
// ================= CAR-CAR COLLISION =================
function carCollisions(){
  const n=cars.length;
  for(let i=0;i<n;i++){const a=cars[i];
    for(let j=i+1;j<n;j++){const b=cars[j];
      const dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>6||Math.abs(dz)>6)continue;
      if(Math.abs(a.y-b.y)>1.5)continue;
      const d2=dx*dx+dz*dz;const rr=a.r+b.r-0.2;if(d2>=rr*rr||d2<1e-6)continue;
      const d=Math.sqrt(d2),nx=dx/d,nz=dz/d,pen=rr-d;
      const aT=a.type==='tank',bT=b.type==='tank';
      const wa=a.wreck||bT?0.1:1,wb=b.wreck||aT?0.1:1,ws=wa+wb;
      a.x-=nx*pen*wa/ws;a.z-=nz*pen*wa/ws;b.x+=nx*pen*wb/ws;b.z+=nz*pen*wb/ws;
      const fa=a.fwd(),fb=b.fwd();const vax=fa[0]*a.v,vaz=fa[1]*a.v,vbx=fb[0]*b.v,vbz=fb[1]*b.v;
      const vn=(vax-vbx)*nx+(vaz-vbz)*nz;
      if(vn>0){
        const j2=vn*0.85;
        a.v=(vax-nx*j2*wa/ws)*fa[0]+(vaz-nz*j2*wa/ws)*fa[1];b.v=(vbx+nx*j2*wb/ws)*fb[0]+(vbz+nz*j2*wb/ws)*fb[1];
        if(vn>2){a.h+=clamp(angDiff(a.h,Math.atan2(vax-nx*j2,vaz-nz*j2)),-0.12,0.12)*0.5*(a.driver?0:1);b.h+=clamp(angDiff(b.h,Math.atan2(vbx+nx*j2,vbz+nz*j2)),-0.12,0.12)*0.5*(b.driver?0:1);}
        const pa=a.driver==='player',pb=b.driver==='player';
        if(aT||bT){const o=aT?b:a;if(vn>1.5)damageCar(o,vn*20,true,pa||pb);}
        if(vn>7){
          const dmg=(vn-6)*1.6;sparkFx((a.x+b.x)/2,0.9,(a.z+b.z)/2);
          damageCar(a,dmg);damageCar(b,dmg);
          if(pa||pb){sfx('crash');if(vn>14)hurtPlayer((vn-14)*0.4);const o=pa?b:a;
            if(o.driver==='ai'&&vn>9){ejectDriver(o);crime(0.6);}
            else if(o.driver==='cop')crime(2);}
        }
      }
    }
  }
}
// near misses: zipping past traffic at speed
function nearMisses(dt){
  nearMissCd-=dt;const c=P.car;if(!c||Math.abs(c.v)<22||nearMissCd>0)return;
  for(const o of cars){if(o===c||o.wreck||!o.driver||o.driver==='player')continue;const d=Math.hypot(o.x-c.x,o.z-c.z);
    if(d<4.6&&d>3.2){nearMissCd=0.8;bankCombo(Math.round(Math.abs(c.v)*8),'NEAR MISS');break;}}
}
// ================= ENTER / EXIT =================
function ejectDriver(c){
  const lo=[Math.cos(c.h),-Math.sin(c.h)];
  const p=randomPedSpawn();peds.push(p);p.axis='x';p.along=c.x+lo[0]*2.8;p.line=c.z+lo[1]*2.8;p.place();p.flee=6;p.speed=2;p.dir=lo[0]>0?1:-1;
  p.mesh.position.set(p.x,0,p.z);c.driver=null;c.ai=null;
}
function enterCar(c){
  if(c.wreck)return;
  if(c.display){openDealer();return;}
  if(c.driver==='ai'){ejectDriver(c);crime(1);toast('Carjacked!');}
  else if(c.driver==='cop'){ejectDriver(c);crime(2);toast('You stole a cop car!');}
  c.driver='player';c.ai=null;P.car=c;P.mesh.visible=false;sfx('crash');P.lock=null;
  if(window.__beam&&c===startCar){scene.remove(window.__beam);window.__beam=null;}
  cam.yaw=c.h+Math.PI;
}
function exitCar(){
  const c=P.car;if(!c)return;
  if(Math.abs(c.v)>14&&!c.air){hurtPlayer(Math.abs(c.v)*0.5);}
  const lx=Math.cos(c.h),lz=-Math.sin(c.h);
  P.x=c.x+lx*(c.type==='tank'?3.5:2.6);P.z=c.z+lz*(c.type==='tank'?3.5:2.6);P.h=c.h;P.y=0;
  const r=collideBuildings(P.x,P.z,0.5);P.x=r.x;P.z=r.z;
  c.driver=null;P.car=null;P.mesh.visible=true;cam.dist=6.5;
}
function nearestCar(){
  let best=null,bd=5.2;
  for(const c of cars){if(c.wreck)continue;const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<bd+(c.type==='tank'?1.5:0)){bd=d;best=c;}}
  return best;
}
