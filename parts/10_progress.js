// ================= CHEATS (sandbox menu) =================
const cheat={god:false,ammo:false,never:false};
// ================= XP & RANK =================
const rankXP=r=>Math.round(100*Math.pow(r,1.6));
const RANK_UNLOCKS={2:'Pump Shotgun in Coast Guns',3:'Body Armor refills at Burger Shack',4:'Sniper Rifle in Coast Guns',5:'Battle Tank at Sunset Motors',6:'Rocket Launcher in Coast Guns',8:'Minigun in Coast Guns',10:'Golden Vortex at Sunset Motors'};
function addXP(n,label){
  P.xp+=n;if(label)popHud(label+' +'+n+' XP','#b98cff');
  while(P.xp>=rankXP(P.rank)){P.xp-=rankXP(P.rank);P.rank++;const cash=1000*P.rank;P.cash+=cash;
    banner('RANK '+P.rank,'+$'+cash.toLocaleString()+(RANK_UNLOCKS[P.rank]?' · Unlocked: '+RANK_UNLOCKS[P.rank]:''),'#b98cff');sfx('level');saveGame();}
}
// ================= CHALLENGES =================
const CH_POOL=[
  {k:'drift',t:'Bank {n} drift points',n:[1500,3000,5000],r:800},
  {k:'air',t:'Catch {n} big airs (ramps)',n:[2,3,5],r:900},
  {k:'near',t:'Get {n} near misses',n:[5,10,15],r:700},
  {k:'job',t:'Finish {n} jobs (press J)',n:[1,2,3],r:1000},
  {k:'cop',t:'Take out {n} cops',n:[3,6,10],r:1200},
  {k:'stars',t:'Survive 3+ stars for {n} s',n:[30,60,90],r:1500},
  {k:'pkg',t:'Find {n} hidden packages',n:[1,2,3],r:1200},
  {k:'speed',t:'Hit {n} MPH',n:[80,100,115],r:600},
  {k:'wreck',t:'Wreck {n} cars',n:[5,8,12],r:800},
  {k:'cash',t:'Grab {n} cash drops',n:[5,10,15],r:500},
];
let challenges=[];
function newChallenge(exclude){
  const pool=CH_POOL.filter(c=>!challenges.some(x=>x.k===c.k)&&c.k!==exclude);const d=pick(pool);const lvl=Math.min(2,Math.floor((P.rank-1)/3));
  return {k:d.k,t:d.t.replace('{n}',d.n[lvl].toLocaleString()),goal:d.n[lvl],have:0,r:d.r*(lvl+1)};
}
function progress(k,amt,abs){
  for(let i=0;i<challenges.length;i++){const c=challenges[i];if(c.k!==k)continue;c.have=abs?Math.max(c.have,amt):c.have+amt;
    if(c.have>=c.goal){P.cash+=c.r;banner('CHALLENGE COMPLETE',c.t+' · +$'+c.r.toLocaleString(),'#7dffb0');sfx('level');addXP(40);challenges[i]=newChallenge(c.k);saveGame();}}
  renderChallenges();
}
function renderChallenges(){$('chal').innerHTML='<b>CHALLENGES</b>'+challenges.map(c=>`<div><span>${c.t}</span><i style="width:${clamp(c.have/c.goal*100,0,100)}%"></i></div>`).join('');}
// ================= COMBO CASH-OUT =================
function updateCombo(dt){
  if(comboT>0){comboT-=dt;if(comboT<=0){if(comboBank>0){P.cash+=comboBank;popHud('COMBO CASHED +$'+comboBank.toLocaleString(),'#7dffb0');sfx('cash');}comboBank=0;comboMult=1;}}
  const el=$('combo');if(comboT>0&&comboBank>0){el.style.opacity=1;el.innerHTML=`$${comboBank.toLocaleString()} <b>×${comboMult}</b><i style="width:${comboT/6*100}%"></i>`;}else el.style.opacity=0;
}
// ================= JOBS (chain them for bigger pay) =================
let job=null;const jobMarker=new THREE.Mesh(new THREE.CylinderGeometry(5,5,140,24,1,true),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
jobMarker.visible=false;scene.add(jobMarker);
const JOB_KINDS=['Package run','Hot delivery','VIP ride','Pizza rush','Night drop'];
function startJob(){
  if(job){toast('Finish your job first — or press J again to cancel');job.cancelArm=(job.cancelArm||0)+1;if(job.cancelArm>=2)failJob('Job cancelled');return;}
  let x,z,d,tries=0;
  do{x=rint(0,N)*B;z=rint(0,N)*B;d=Math.hypot(x-P.x,z-P.z);tries++;}while((d<200||d>460)&&tries<40);
  const time=Math.round(d/(P.car?14:7)*1.15)+15,mult=1+Math.min(8,P.jobChain)*0.25;
  job={x,z,t:time,max:time,pay:Math.round((d*1.8/5*5+150)*mult/10)*10,name:pick(JOB_KINDS),mult};jobMarker.visible=true;jobMarker.position.set(x,70,z);
  banner(job.name.toUpperCase(),'Reach the yellow beam · $'+job.pay.toLocaleString()+(mult>1?' (chain ×'+mult.toFixed(2)+')':''),'#ffd23f');sfx('blip');
}
function failJob(msg){if(!job)return;job=null;jobMarker.visible=false;P.jobChain=0;if(msg){toast(msg);sfx('fail');}}
function updateJob(dt){
  if(!job)return;job.t-=dt;jobMarker.material.opacity=0.22+0.12*Math.sin(T*4);
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  if(Math.hypot(px-job.x,pz-job.z)<9){const bonus=Math.round(job.t/job.max*job.pay*0.5/10)*10;P.cash+=job.pay+bonus;P.jobChain++;P.stats.jobs++;
    banner('JOB COMPLETE','+$'+(job.pay+bonus).toLocaleString()+' · speed bonus $'+bonus+' · chain '+P.jobChain,'#7dffb0');sfx('level');addXP(20+P.jobChain*5);progress('job',1);job=null;jobMarker.visible=false;saveGame();return;}
  if(job.t<=0)failJob('Job failed — out of time. Chain reset.');
}
// ================= HIDDEN PACKAGES =================
function updatePackages(dt){
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  for(const p of packages){if(p.got)continue;p.m.rotation.y+=dt*2;p.m.position.y=1+Math.sin(T*2+p.id)*0.25;
    if(Math.abs(p.x-px)<2.2&&Math.abs(p.z-pz)<2.2){p.got=true;scene.remove(p.m);P.stats.pkgs++;const n=P.stats.pkgs;const cash=n%10===0?10000:1000;P.cash+=cash;
      banner('HIDDEN PACKAGE '+n+'/'+PKG_COUNT,'+$'+cash.toLocaleString()+(n%10===0?' · milestone bonus!':''),'#39ff88');sfx('pickup');addXP(30);progress('pkg',1);saveGame();}}
}
// ================= RAMPAGES =================
let rampage=null;
function updateRampages(dt){
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  for(const r of rampageSpots){r.cd-=dt;r.sp.visible=!rampage&&r.cd<=0;r.sp.position.y=1.6+Math.sin(T*3)*0.2;
    if(r.sp.visible&&!P.car&&Math.hypot(r.x-px,r.z-pz)<1.8){const kind=Math.random()<0.5?'cars':'cops';
      rampage={kind,goal:kind==='cars'?10:8,have:0,t:60,spot:r};r.cd=120;
      if(kind==='cops'){setStars(Math.max(W.stars,3));W.heat=STARS[2];}
      banner('RAMPAGE!',kind==='cars'?'Wreck 10 cars in 60 seconds':'Take out 8 cops in 60 seconds','#ff2d4f');sfx('level');
      if(!P.weapons.rpg&&kind==='cars'){give('rpg',6);selectWeapon('rpg');toast('Rampage loaner: Rocket Launcher');}}}
  if(rampage){rampage.t-=dt;if(rampage.t<=0)endRampage(false);}
}
function rampageCar(c){if(rampage&&rampage.kind==='cars'){rampage.have++;if(rampage.have>=rampage.goal)endRampage(true);}progress('wreck',1);}
function rampageKill(p){if(p.cop)progress('cop',1);if(rampage&&rampage.kind==='cops'&&p.cop){rampage.have++;if(rampage.have>=rampage.goal)endRampage(true);}}
function endRampage(ok){if(!rampage)return;if(ok){P.cash+=5000;P.stats.rampages++;banner('RAMPAGE PASSED','+$5,000','#7dffb0');sfx('level');addXP(80);saveGame();}else{banner('RAMPAGE FAILED','','#ff2d4f');sfx('fail');}rampage=null;}
// ================= SAVE =================
function saveGame(){try{localStorage.setItem('neoncoast3',JSON.stringify({v:1,cash:P.cash,xp:P.xp,rank:P.rank,armor:P.armor,weapons:P.weapons,grenades,stats:P.stats,pkgs:packages.filter(p=>p.got).map(p=>p.id),ramps:ramps.filter(r=>r.done).map(r=>r.id),garage:garage}));}catch(e){}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem('neoncoast3')||'null');return d&&d.v===1?d:null;}catch(e){return null;}}
let garage=[];
function applySave(d){P.cash=d.cash;P.xp=d.xp;P.rank=d.rank;P.armor=d.armor||0;P.weapons=d.weapons;grenades=d.grenades||0;P.stats=Object.assign(P.stats,d.stats||{});garage=d.garage||[];
  for(const id of d.pkgs||[]){const p=packages[id];if(p&&!p.got){p.got=true;scene.remove(p.m);}}
  for(const id of d.ramps||[]){if(ramps[id])ramps[id].done=true;}
  const best=['rifle','smg','pistol','fists'].find(w=>P.weapons[w]);P.cur='';selectWeapon(best);}
// ================= LEARN-AS-YOU-PLAY HINTS =================
let hintSeen={};try{hintSeen=JSON.parse(localStorage.getItem('nc3_hints')||'{}');}catch(e){}
const hintQ=[];let hintCur=null,hintT=0,hintGap=0,playT=0,walked=0,carT=0;
const kb=s=>s.split(' ').map(x=>`<kbd>${x}</kbd>`).join(' ');
const HINTS={
  move:()=>`${kb('W A S D')} to walk · hold ${kb('SHIFT')} to sprint`,
  camera:()=>`${kb('← →')} ${kb('↑ ↓')} swing the camera`,
  car:()=>`Press ${kb('E')} to get in the car`,
  drive:()=>`${kb('W')} gas · ${kb('S')} brake · ${kb('A D')} steer`,
  drift:()=>`Hold ${kb('SPACE')} while turning fast to DRIFT for cash`,
  ramp:()=>`Hit the orange ramps fast for AIR bonuses`,
  exitcar:()=>`Press ${kb('E')} to get out`,
  shoot:()=>`Hold ${kb('F')} to shoot — it locks on to the closest target`,
  ads:()=>`Hold ${kb('Q')} to aim down sights · arrows fine-aim`,
  weapons:()=>`${kb('C')} ${kb('X')} or ${kb('1')}–${kb('8')} switch guns · ${kb('G')} grenade · ${kb('V')} reload`,
  wanted:()=>`Cops! Break line of sight to lose stars, or respray at Neon Body Works`,
  job:()=>`Press ${kb('J')} for a job — chain jobs for bigger pay`,
  shop:()=>`Press ${kb('E')} to shop`,
  tank:()=>`Tank: ${kb('F')} fires the cannon · turret follows the camera`,
  pkg:()=>`Green glowing boxes are hidden packages — 30 to find`,
  controls:()=>`Forgot a key? ${kb('/')} or ${kb('ESC')} → Controls`,
};
function hint(id){if(hintSeen[id]||hintQ.includes(id)||hintCur===id)return;hintQ.push(id);}
function updateHints(dt){
  playT+=dt;if(playT>1.5)hint('move');
  if(!P.car){if(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)walked+=dt;if(walked>6)hint('camera');
    if(cars.some(c=>!c.wreck&&!c.display&&Math.hypot(c.x-P.x,c.z-P.z)<6))hint('car');
    if(P.cur!=='fists'&&playT>14)hint('shoot');if(hintSeen.shoot&&playT>30)hint('ads');if(hintSeen.ads&&playT>50)hint('weapons');}
  else{carT+=dt;hint(P.car.type==='tank'?'tank':'drive');if(carT>6&&Math.abs(P.car.v)>15)hint('drift');if(carT>18)hint('ramp');if(carT>30)hint('exitcar');}
  if(playT>40&&!job)hint('job');if(playT>70)hint('pkg');if(playT>100)hint('controls');
  const el=$('tutor');
  if(hintCur){hintT-=dt;if((hintCur==='car'&&P.car)||(hintCur==='drive'&&!P.car)||(hintCur==='exitcar'&&!P.car))hintT=Math.min(hintT,0.01);if(hintT<=0){el.classList.remove('show');hintCur=null;hintGap=0.8;}}
  else if(hintGap>0)hintGap-=dt;
  else if(hintQ.length){hintCur=hintQ.shift();el.innerHTML=HINTS[hintCur]();el.classList.add('show');hintT=5.5;hintSeen[hintCur]=1;try{localStorage.setItem('nc3_hints',JSON.stringify(hintSeen));}catch(e){}}
}
