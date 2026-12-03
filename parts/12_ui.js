// ================= HUD HELPERS =================
const starEls=[];for(let i=0;i<5;i++){const s=document.createElement('span');s.textContent='★';$('stars').appendChild(s);starEls.push(s);}
let toastTimer=0;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2600);}
let bannerT=0;function banner(t,s,col){const b=$('banner');$('bannerT').textContent=t;$('bannerT').style.color=col||'#fff';$('bannerS').textContent=s||'';b.classList.add('show');bannerT=3.2;}
function popHud(t,col){const f=$('feed');const d=document.createElement('div');d.textContent=t;d.style.color=col||'#fff';f.prepend(d);setTimeout(()=>d.classList.add('out'),1800);setTimeout(()=>d.remove(),2400);while(f.children.length>5)f.lastChild.remove();}
const _pv=new THREE.Vector3();
function popText(t,x,y,z,col){_pv.set(x,y,z).project(camera);if(_pv.z>1)return;const d=document.createElement('div');d.className='pop';d.textContent=t;d.style.color=col;d.style.left=((_pv.x+1)/2*100)+'%';d.style.top=((1-_pv.y)/2*100)+'%';document.body.appendChild(d);setTimeout(()=>d.remove(),900);}
// ================= MENUS (keyboard) =================
let menu=null;
function openMenu(title,items,onBack,opts){
  menu={title,items,onBack,sel:0,opts:opts||{}};menuOpen=true;for(const k in keys)keys[k]=false;
  while(menu.items[menu.sel]&&menu.items[menu.sel].disabled&&menu.sel<menu.items.length-1)menu.sel++;
  renderMenu();$('menu').classList.add('show');$('menu').classList.toggle('titlem',!!menu.opts.big);
}
function closeMenu(){menu=null;menuOpen=false;$('menu').classList.remove('show');}
function renderMenu(){
  if(!menu)return;const m=menu;
  $('menuT').textContent=m.title;$('menuS').innerHTML=m.opts.sub||'';
  $('menuL').innerHTML=m.items.map((it,i)=>`<div class="mi${i===m.sel?' sel':''}${it.disabled?' dis':''}"><span>${it.label}</span><b>${it.right||''}</b></div>`).join('');
  $('menuH').innerHTML=m.opts.hint||'<kbd>↑</kbd><kbd>↓</kbd> choose &nbsp; <kbd>ENTER</kbd> select &nbsp; <kbd>ESC</kbd> back';
  const s=$('menuL').children[m.sel];if(s)s.scrollIntoView({block:'nearest'});
}
function menuKey(e){
  if(!menu)return false;const m=menu,c=e.code;e.preventDefault();
  if(c==='ArrowDown'||c==='KeyS'){do{m.sel=(m.sel+1)%m.items.length;}while(m.items[m.sel].disabled&&m.items.some(i=>!i.disabled));sfx('blip');}
  else if(c==='ArrowUp'||c==='KeyW'){do{m.sel=(m.sel-1+m.items.length)%m.items.length;}while(m.items[m.sel].disabled&&m.items.some(i=>!i.disabled));sfx('blip');}
  else if((c==='ArrowLeft'||c==='KeyA')&&m.opts.left)m.opts.left();
  else if((c==='ArrowRight'||c==='KeyD')&&m.opts.right)m.opts.right();
  else if(c==='Enter'||c==='Space'||c==='KeyE'){const it=m.items[m.sel];if(it&&!it.disabled&&it.action)it.action();}
  else if(c==='Escape'||c==='Backspace'||c==='KeyP'){if(m.onBack)m.onBack();}
  renderMenu();return true;
}
// ================= SHOPS =================
function nearShop(){for(const s of SHOPS)if(Math.hypot(s.x-P.x,s.z-P.z)<2.6)return s;return null;}
function buy(price,fn){if(P.cash<price){toast('Not enough cash');sfx('fail');return false;}P.cash-=price;fn();sfx('cash');saveGame();return true;}
function openShop(sh){
  if(sh.kind==='guns')return gunShop();if(sh.kind==='dealer')return openDealer();
  if(sh.kind==='food'){openMenu('BURGER SHACK',[
    {label:'Neon Burger — full health',right:'$25',action:()=>buy(25,()=>{P.health=100;toast('Full health');})},
    {label:'Surf & Turf — health + armor',right:P.rank>=3?'$400':'RANK 3',disabled:P.rank<3,action:()=>buy(400,()=>{P.health=100;P.armor=100;toast('Health and armor full');})},
    {label:'Leave',action:()=>{closeMenu();resumeGame();}}],()=>{closeMenu();resumeGame();});pauseSim();return;}
  if(sh.kind==='safe'){saveGame();P.health=100;P.spawnX=sh.x;P.spawnZ=sh.z;toast('Game saved · you will respawn here');sfx('pickup');return;}
  if(sh.kind==='body'){toast('Drive a car into the green ring at Neon Body Works');return;}
}
function gunShop(){
  const items=[];
  items.push({label:'Body Armor',right:P.armor>=100?'FULL':'$500',disabled:P.armor>=100,action:()=>buy(500,()=>{P.armor=100;})&&gunShop()});
  items.push({label:'Grenades ×5 (have '+grenades+')',right:'$800',action:()=>buy(800,()=>{grenades+=5;})&&gunShop()});
  for(const w of ORDER){const d=WEAPONS[w];if(w==='fists')continue;
    if(P.rank<d.rank)items.push({label:d.name,right:'RANK '+d.rank,disabled:true});
    else if(!P.weapons[w])items.push({label:d.name,right:'$'+d.price.toLocaleString(),action:()=>buy(d.price,()=>{give(w,d.pack+d.clip);selectWeapon(w);})&&gunShop()});
    else items.push({label:d.name+' ammo ×'+d.pack+' ('+(P.weapons[w].clip+P.weapons[w].ammo)+')',right:'$'+d.ammoPrice,action:()=>buy(d.ammoPrice,()=>give(w,d.pack))&&gunShop()});}
  items.push({label:'Leave',action:()=>{closeMenu();resumeGame();}});
  const sel=menu&&menu.title==='COAST GUNS'?menu.sel:0;
  openMenu('COAST GUNS',items,()=>{closeMenu();resumeGame();},{sub:'Cash <b>$'+P.cash.toLocaleString()+'</b> · Rank '+P.rank});menu.sel=Math.min(sel,items.length-1);while(menu.items[menu.sel].disabled)menu.sel=(menu.sel+1)%menu.items.length;renderMenu();pauseSim();
}
const DEALER=[['sedan','Bravura sedan',4000,1],['van','Courier van',5000,1],['sport','Vortex GT',15000,1],['cop','Police cruiser',25000,3],['tank','Battle tank',60000,5],['gold','Golden Vortex',100000,10]];
function openDealer(){
  const sh=SHOPS.find(s=>s.kind==='dealer');
  const items=DEALER.map(([t,n,price,rk])=>({label:n,right:P.rank<rk?'RANK '+rk:'$'+price.toLocaleString(),disabled:P.rank<rk,action:()=>buy(price,()=>{
    const type=t==='cop'?'sedan':t==='gold'?'sport':t;const c=spawnCar(type,t==='gold'?'#ffd23f':pick(CAR_COLORS),sh.x+(sh.kind?0:0),sh.j*B-4.2,Math.PI/2,t==='cop');
    c.x=sh.x;c.z=sh.j*B+4.2;c.h=-Math.PI/2;c.maxV=t==='gold'?58:CAR_MAXV[t==='cop'?'cop':type];if(t==='gold'){c.maxHp=c.hp=400;}c.mine=true;
    garage.push(t);closeMenu();resumeGame();if(P.car)exitCar();enterCar(c);banner('SOLD!','Your new '+n+' is all yours','#7dffb0');})}));
  items.push({label:'Leave',action:()=>{closeMenu();resumeGame();}});
  openMenu('SUNSET MOTORS',items,()=>{closeMenu();resumeGame();},{sub:'Cash <b>$'+P.cash.toLocaleString()+'</b> · Rank '+P.rank});pauseSim();
}
function updateBodyShop(){
  if(!P.car)return;const sh=SHOPS.find(s=>s.kind==='body');if(!sh||Math.hypot(P.car.x-sh.x,P.car.z-sh.z)>5)return;
  if(Math.abs(P.car.v)>4){setPrompt('Stop in the ring to respray');return;}
  setPrompt('<b>E</b> Repair &amp; respray — $200'+(W.stars?' (lose the cops)':''));
  if(pressed.has('KeyE')){pressed.delete('KeyE');buy(200,()=>{const c=P.car;c.hp=c.maxHp;c.mesh.traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material!==glassMat&&o.material!==tireMat&&!o.material.isMeshBasicMaterial&&o.scale.y<1.3&&o.scale.x>1.5){o.material=mat(pick(CAR_COLORS));}});
    if(W.stars>0){setStars(0);toast('Fresh paint — the cops lost you');}else toast('Repaired and resprayed');});}
}
let promptHtml='';function setPrompt(h){promptHtml=h;}
// ================= SANDBOX =================
function openSandbox(){
  const tog=(k,n)=>({label:n,right:cheat[k]?'ON':'OFF',action:()=>{cheat[k]=!cheat[k];if(k==='never'&&cheat[k])setStars(0);openSandbox();}});
  openMenu('SANDBOX',[tog('god','God mode'),tog('ammo','Infinite ammo'),tog('never','Never wanted'),
    {label:'All weapons + ammo',action:()=>{for(const w of ORDER)if(w!=='fists')give(w,(WEAPONS[w].pack||10)*3);grenades+=10;toast('Every weapon unlocked');}},
    {label:'Spawn battle tank',action:()=>{spawnHere('tank');}},{label:'Spawn Vortex GT',action:()=>{spawnHere('sport');}},
    {label:'Wanted +1 star',action:()=>{setStars(W.stars+1);}},{label:'Clear wanted',action:()=>{setStars(0);}},
    {label:'+$50,000',action:()=>{P.cash+=50000;sfx('cash');}},
    {label:'Back to game',action:()=>{closeMenu();resumeGame();}}],()=>{closeMenu();resumeGame();},{sub:'Cheats are just for fun — challenges still count'});
  pauseSim();
}
function spawnHere(t){const h=P.car?P.car.h:cam.yaw+Math.PI;const c=spawnCar(t,'#ff2d6f',P.x+Math.sin(h)*7,P.z+Math.cos(h)*7,h);c.maxV=CAR_MAXV[t];c.mine=true;closeMenu();resumeGame();toast((CAR_NAMES[t]||t)+' delivered');}
// ================= CONTROLS / PAUSE / TITLE =================
const CONTROLS=[['W A S D','Move · drive'],['Arrow keys','Camera'],['F','Shoot (auto lock-on) · tank cannon'],['Q','Hold to aim down sights'],['L','Toggle aim down sights'],['E','Get in / out · shops · respray'],['Space','Jump · handbrake drift'],['Shift','Sprint'],['C / X · 1–8 · Tab','Switch weapon'],['V','Reload'],['G','Throw grenade'],['J','Start a job (chain them!)'],['R','Radio'],['H','Horn'],['T','Sandbox menu'],['Esc / P','Pause'],['/','Controls']];
function openControls(back){openMenu('CONTROLS',CONTROLS.map(([k,d])=>({label:'<kbd>'+k+'</kbd>',right:d,disabled:true})).concat([{label:'Back',action:back}]),back,{hint:'<kbd>ESC</kbd> back'});menu.sel=menu.items.length-1;renderMenu();}
function pauseSim(){paused=true;}
function resumeGame(){paused=false;}
function pauseGame(reopen){
  if(!started)return;paused=true;if(AC&&engGain)engGain.gain.setTargetAtTime(0,AC.currentTime,0.05);
  const st=P.stats;
  openMenu('PAUSED',[{label:'Resume',action:()=>{closeMenu();resumeGame();}},{label:'Controls',action:()=>openControls(()=>pauseGame(true))},{label:'Save game',action:()=>{saveGame();toast('Saved');}},{label:'Sandbox',action:()=>openSandbox()}],()=>{closeMenu();resumeGame();},
    {sub:`Rank <b>${P.rank}</b> · Packages <b>${st.pkgs}/${PKG_COUNT}</b> · Jobs <b>${st.jobs}</b> · Cops <b>${st.cops}</b> · Stunts <b>${st.stunts}</b> · Rampages <b>${st.rampages}</b> · Best air <b>${(st.best||0).toFixed(1)}s</b>`});
}
// ================= MINIMAP & HUD =================
const mini=$('mini'),mg=mini.getContext('2d');
function blip(x,z,col,ch){mg.save();mg.translate(x,z);mg.rotate(-cam.yaw);mg.fillStyle=col;mg.beginPath();mg.arc(0,0,9,0,7);mg.fill();mg.strokeStyle='#000';mg.lineWidth=2;mg.stroke();if(ch){mg.fillStyle='#000';mg.font='bold 12px sans-serif';mg.textAlign='center';mg.textBaseline='middle';mg.fillText(ch,0,1);}mg.restore();}
function drawMini(){
  const Wd=mini.width,H=mini.height,s=P.car?0.75:1.0;
  const px=P.car?P.car.x:P.x,pz=P.car?P.car.z:P.z;
  mg.clearRect(0,0,Wd,H);mg.save();mg.beginPath();mg.arc(Wd/2,H/2,Wd/2-3,0,7);mg.clip();
  mg.fillStyle='#1d7fa0';mg.fillRect(0,0,Wd,H);mg.translate(Wd/2,H/2);mg.rotate(cam.yaw);mg.scale(s,s);mg.translate(-px,-pz);
  mg.drawImage(miniSrc,WORLD0,WORLD0,WSIZE,WSIZE);
  for(const sh of SHOPS)blip(sh.x,sh.z,sh.info.blip,sh.info.icon);
  for(const r of rampageSpots)if(r.sp.visible)blip(r.x,r.z,'#ff2d4f','☠');
  if(job){mg.fillStyle='#ffd23f';mg.beginPath();mg.arc(job.x,job.z,12,0,7);mg.fill();}
  for(const c of cars){if(c.cop&&!c.wreck){mg.fillStyle=(Math.floor(T*6)%2)?'#ff3344':'#3b6bff';mg.fillRect(c.x-4,c.z-4,8,8);}else if(c.mine&&!c.wreck&&c!==P.car){mg.fillStyle='#ff4fa3';mg.fillRect(c.x-3,c.z-3,6,6);}}
  if(W.heli){mg.fillStyle='#ff3344';mg.beginPath();mg.arc(W.heli.x,W.heli.z,7,0,7);mg.fill();}
  mg.restore();
  if(job){const a=Math.atan2(job.x-px,job.z-pz)+cam.yaw,d=Math.hypot(job.x-px,job.z-pz)*s;if(d>Wd/2-14){mg.fillStyle='#ffd23f';mg.beginPath();mg.arc(Wd/2-Math.sin(a)*(Wd/2-16),H/2-Math.cos(a)*(H/2-16),8,0,7);mg.fill();}}
  mg.fillStyle='#fff';mg.strokeStyle='#ff2d8f';mg.lineWidth=3;mg.beginPath();mg.moveTo(Wd/2,H/2-13);mg.lineTo(Wd/2+9,H/2+10);mg.lineTo(Wd/2,H/2+5);mg.lineTo(Wd/2-9,H/2+10);mg.closePath();mg.fill();mg.stroke();
}
let miniT=0;
function updateHUD(dt){
  $('cash').textContent='$ '+P.cash.toLocaleString();
  $('hp').style.width=clamp(P.health,0,100)+'%';$('ar').style.width=clamp(P.armor,0,100)+'%';
  $('rank').innerHTML='RANK <b>'+P.rank+'</b>';$('xp').style.width=(P.xp/rankXP(P.rank)*100)+'%';
  const w=WEAPONS[P.cur],s=P.weapons[P.cur];
  $('wpn').innerHTML=P.car&&P.car.type==='tank'?'TANK CANNON':w.name.toUpperCase()+(w.clip?`<br><b>${cheat.ammo?'∞':s.clip+' / '+s.ammo}</b>`:'')+(P.reloadT>0?' <i>RELOADING</i>':'')+(grenades?`<small> · 💣${grenades}</small>`:'');
  const sp=$('speed');
  if(P.car){sp.style.display='block';sp.innerHTML=Math.round(Math.abs(P.car.v)*2.237)+'<small> MPH</small><div class="cbar"><i style="width:'+clamp(P.car.hp/P.car.maxHp*100,0,100)+'%"></i></div>';}
  else sp.style.display='none';
  let pr=promptHtml;promptHtml='';
  if(!pr&&P.dead<=0){
    if(!P.car){const sh=nearShop();if(sh)pr='<b>E</b> '+(sh.kind==='safe'?'Save &amp; set spawn':sh.kind==='body'?sh.info.name:'Enter '+sh.info.name);else{const c=nearestCar();if(c)pr='<b>E</b> '+(c.display?'Browse cars':c.driver==='ai'?'Carjack':c.driver==='cop'?'Steal cop car':'Get in');}}
  }
  $('prompt').innerHTML=pr;$('prompt').style.opacity=pr?1:0;
  const ob=$('objective');
  if(rampage){ob.style.display='block';ob.innerHTML=`<b>RAMPAGE</b> ${rampage.have}/${rampage.goal} ${rampage.kind==='cars'?'cars':'cops'} · ${Math.ceil(rampage.t)}s`;}
  else if(job){const dd=Math.round(Math.hypot((P.car?P.car.x:P.x)-job.x,(P.car?P.car.z:P.z)-job.z));const t=Math.max(0,Math.ceil(job.t));ob.style.display='block';ob.innerHTML='<b>'+job.name.toUpperCase()+'</b> '+dd+' m · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' · $'+job.pay.toLocaleString()+(P.jobChain?' · chain '+P.jobChain:'');}
  else ob.style.display='none';
  const showCross=!P.car&&P.dead<=0&&(P.ads||keys.KeyF);
  $('cross').style.display=showCross&&$('scope').style.display!=='block'?'block':'none';$('cross').className='hud'+(P.ads?' ads':'');
  if(P.lock&&!P.car){_pv.set(P.lock.x,(P.lock===W.heli?P.lock.y:1.2),P.lock.z).project(camera);const L=$('lockon');L.style.display='block';L.style.left=((_pv.x+1)/2*100)+'%';L.style.top=((1-_pv.y)/2*100)+'%';}else $('lockon').style.display='none';
  $('siren').style.opacity=(W.stars>0&&P.dead<=0)?0.45:0;
  $('hurt').style.opacity=P.hurtFlash>0?P.hurtFlash*1.5:(P.health<30?0.35:0);
  if(hmT>0){hmT-=dt;if(hmT<=0)$('hitmark').className='';}
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').classList.remove('show');}
  miniT-=dt;if(miniT<=0){miniT=IS_IPAD?1/20:0;drawMini();}
}
