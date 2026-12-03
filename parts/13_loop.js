// ================= LOOP =================
let last=performance.now(),fpsAcc=0,fpsN=0;
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min(0.05,(now-last)/1000);last=now;
  fpsAcc+=dt;fpsN++;if(fpsAcc>1){const fps=fpsN/fpsAcc;fpsAcc=0;fpsN=0;
    // dynamic resolution keeps iPad smooth
    if(started&&!paused){if(fps<30&&dynScale>0.6){dynScale-=0.08;renderer.setPixelRatio(PIX*dynScale);resize();}else if(fps>54&&dynScale<1){dynScale=Math.min(1,dynScale+0.04);renderer.setPixelRatio(PIX*dynScale);resize();}}}
  if(started&&!paused&&!menuOpen){
    T+=dt;
    handlePresses();
    for(const c of cars)updateCar(c,dt);
    carCollisions();nearMisses(dt);
    updatePlayer(dt);updatePeds(dt);updateCops(dt);updateJob(dt);updateProjs(dt);
    updatePackages(dt);updateRampages(dt);updateCombo(dt);updateBodyShop();updateHints(dt);
    if(W.stars>=3)progress('stars',dt);
    for(const p of parts){if(p.life<=0)continue;p.life-=dt;if(p.life<=0){p.m.visible=false;continue;}
      p.vy+=p.g*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(0.05,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;
      const t=1-p.life/p.max;p.m.scale.setScalar(Math.max(0.02,p.size*(1+p.grow*t)));p.m.material.opacity=Math.max(0,1-t);}
    flash.intensity=Math.max(0,flash.intensity-dt*28);
    updateFxPools(dt);
    for(const sh of SHOPS){sh.ring.material.opacity=0.55+0.35*Math.sin(T*4);}
    if(window.__beam){window.__beam.rotation.y+=dt;}
    if(AC&&engOsc){const v=P.car?Math.abs(P.car.v):0;engOsc.frequency.setTargetAtTime((P.car&&P.car.type==='tank'?25:38)+v*3.4,AC.currentTime,0.05);engGain.gain.setTargetAtTime(P.car?0.06+0.05*Math.min(1,v/30):0,AC.currentTime,0.1);}
    water.material.color.setHSL(0.53+Math.sin(T*0.3)*0.01,0.7,0.45);
  }
  if(started){updateCamera(paused||menuOpen?0:dt);updateHUD(dt);}
  else{const t=now/1000*0.05;camera.position.set(SPAN/2+Math.cos(t)*420,150,SPAN/2+Math.sin(t)*420);camera.lookAt(SPAN/2,20,SPAN/2);window.__sky.position.copy(camera.position);
    sunDisc.position.copy(camera.position).addScaledVector(sunDir,1200);sunDisc.lookAt(camera.position);sunGlow.position.copy(camera.position).addScaledVector(sunDir,1195);sunGlow.lookAt(camera.position);
    sun.position.set(SPAN/2+sunDir.x*300,sunDir.y*300+120,SPAN/2+sunDir.z*300);sun.target.position.set(SPAN/2,0,SPAN/2);}
  renderer.render(scene,camera);
}
// ================= BOOT =================
function newGame(){
  try{localStorage.removeItem('neoncoast3');}catch(e){}
  P.cash=20000;P.armor=100;P.xp=0;P.rank=1;give('pistol',96);give('smg',240);give('rifle',210);grenades=5;P.cur='';selectWeapon('rifle');
  banner('NEON COAST','$20,000 · three guns · a Vortex GT at the curb','#ff4fa3');
}
function startGame(save){
  closeMenu();$('title').classList.remove('show');document.body.classList.add('ingame');
  initAudio();if(AC&&AC.state==='suspended')AC.resume();
  challenges=[newChallenge(),newChallenge(),newChallenge()];
  if(save){applySave(save);toast('Welcome back to Neon Coast');}else newGame();
  renderChallenges();started=true;paused=false;cam.yaw=0;cam.pitch=0.22;P.h=Math.PI;cam.dist=6.5;
}
function titleMenu(){
  const save=loadGame();
  const items=[];if(save)items.push({label:'CONTINUE',right:'Rank '+save.rank+' · $'+save.cash.toLocaleString(),action:()=>startGame(save)});
  items.push({label:'NEW GAME',action:()=>startGame(null)},{label:'CONTROLS',action:()=>openControls(titleMenu)});
  openMenu('',items,null,{hint:'<kbd>↑</kbd><kbd>↓</kbd> choose &nbsp; <kbd>ENTER</kbd> start',big:true});
}
async function boot(){
  initWorld();
  // warm up: compile shaders and draw the start area from every side behind the loading screen
  try{renderer.compile(scene,camera);}catch(e){}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;camera.position.set(P.x+Math.sin(a)*10,5,P.z+Math.cos(a)*10);camera.lookAt(P.x,1,P.z);renderer.render(scene,camera);await new Promise(r=>setTimeout(r,20));}
  const wait=(window.__lsStart?3800-(performance.now()-window.__lsStart):0);if(wait>0)await new Promise(r=>setTimeout(r,wait));
  if(window.__lsStop)window.__lsStop();$('loading').style.display='none';$('title').classList.add('show');
  titleMenu();requestAnimationFrame(frame);
}
window.__game={P,cars,peds,cam,W,SHOPS,packages,ramps,get started(){return started;},get paused(){return paused;},startGame,setStars,crime,give,selectWeapon,keys,get menu(){return menu;},get job(){return job;},spawnHere,addXP,progress,get challenges(){return challenges;}};
boot();
