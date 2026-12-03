// ================= AUDIO =================
let AC=null,engOsc,engGain,sirenOsc,sirenGain,noiseBuf,radioOn=false,radioTimer=null,radioStep=0,masterGain;
function initAudio(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    masterGain=AC.createGain();masterGain.gain.value=0.9;masterGain.connect(AC.destination);
    engOsc=AC.createOscillator();engOsc.type='sawtooth';engGain=AC.createGain();engGain.gain.value=0;
    const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;engOsc.connect(f);f.connect(engGain);engGain.connect(masterGain);engOsc.start();
    sirenOsc=AC.createOscillator();sirenOsc.type='square';sirenGain=AC.createGain();sirenGain.gain.value=0;
    const sf=AC.createBiquadFilter();sf.type='lowpass';sf.frequency.value=1800;sirenOsc.connect(sf);sf.connect(sirenGain);sirenGain.connect(masterGain);sirenOsc.start();
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }catch(e){AC=null;}
}
function sfxBase(kind){
  if(!AC)return;
  try{
    const src=AC.createBufferSource();src.buffer=noiseBuf;const g=AC.createGain();const f=AC.createBiquadFilter();
    const t=AC.currentTime;
    if(kind==='shot'){f.type='highpass';f.frequency.value=900;g.gain.setValueAtTime(0.35,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.12);src.connect(f);f.connect(g);g.connect(masterGain);src.start(t,Math.random(),0.15);}
    else if(kind==='boom'){f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(80,t+1.2);g.gain.setValueAtTime(0.9,t);g.gain.exponentialRampToValueAtTime(0.001,t+1.3);src.connect(f);f.connect(g);g.connect(masterGain);src.start(t,0,1.4);}
    else if(kind==='crash'){f.type='bandpass';f.frequency.value=500;g.gain.setValueAtTime(0.4,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);src.connect(f);f.connect(g);g.connect(masterGain);src.start(t,Math.random(),0.3);}
    else if(kind==='cash'){const o=AC.createOscillator();o.type='triangle';o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(1320,t+0.07);g.gain.setValueAtTime(0.12,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.25);o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+0.3);}
  }catch(e){}
}
const BASS=[45,45,57,45,43,43,55,43,41,41,53,41,43,43,55,50];
const ARP=[69,72,76,72,67,71,74,71,65,69,72,69,67,71,74,79];
const mtof=m=>440*Math.pow(2,(m-69)/12);
function note(freq,type,vol,dur,cut){
  const t=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();
  o.type=type;o.frequency.value=freq;f.type='lowpass';f.frequency.value=cut;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  o.connect(f);f.connect(g);g.connect(masterGain);o.start(t);o.stop(t+dur+0.02);
}
function radioTick(){
  if(!AC||!radioOn)return;
  const s=radioStep%16;
  note(mtof(BASS[s]),'sawtooth',0.10,0.2,500);
  if(s%2===0||s%4===3)note(mtof(ARP[s]),'square',0.035,0.13,2600);
  if(s%4===0){const t=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(40,t+0.12);g.gain.setValueAtTime(0.35,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.16);o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+0.2);}
  if(s%4===2){const src=AC.createBufferSource();src.buffer=noiseBuf;const g=AC.createGain(),f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=6000;g.gain.setValueAtTime(0.08,AC.currentTime);g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+0.06);src.connect(f);f.connect(g);g.connect(masterGain);src.start(AC.currentTime,Math.random(),0.08);}
  radioStep++;
}
function toggleRadio(){
  initAudio();if(!AC)return;
  radioOn=!radioOn;
  if(radioOn){radioTimer=setInterval(radioTick,118);toast('📻 Neon FM — on');}else{clearInterval(radioTimer);toast('📻 Radio off');}
}
// layered one-shots for guns, hits, pickups, level-ups
function nz(dur,type,freq,vol,q,when){if(!AC)return;const t=AC.currentTime+(when||0);const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||0.7;const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(masterGain);s.start(t,Math.random(),dur+0.05);}
function tone(freq,type,dur,vol,glide,when){if(!AC)return;const t=AC.currentTime+(when||0);const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+dur+0.05);}
function sfx(kind,vol){
  if(!AC)return;vol=vol==null?1:vol;
  try{switch(kind){
    case 'pistol':nz(0.05,'highpass',2500,0.5*vol);tone(170,'square',0.07,0.22*vol,55);nz(0.3,'lowpass',900,0.15*vol,0.7,0.03);break;
    case 'smg':nz(0.04,'highpass',3000,0.38*vol);tone(140,'square',0.05,0.14*vol,60);nz(0.15,'lowpass',1100,0.1*vol,0.7,0.02);break;
    case 'rifle':nz(0.05,'highpass',2200,0.55*vol);tone(120,'sawtooth',0.09,0.25*vol,45);nz(0.45,'lowpass',700,0.2*vol,0.7,0.04);break;
    case 'shotgun':nz(0.08,'highpass',1500,0.65*vol);tone(80,'sawtooth',0.22,0.4*vol,35);nz(0.6,'lowpass',600,0.3*vol,0.7,0.05);break;
    case 'sniper':nz(0.08,'highpass',2000,0.8*vol);tone(70,'sawtooth',0.35,0.4*vol,28);nz(1.1,'lowpass',500,0.3*vol,0.6,0.06);break;
    case 'minigun':nz(0.03,'highpass',2600,0.3*vol);tone(110,'square',0.03,0.1*vol,70);break;
    case 'rpg':nz(0.6,'bandpass',600,0.55*vol,0.8);tone(200,'sawtooth',0.4,0.12*vol,80);break;
    case 'tank':nz(0.9,'lowpass',500,1.0*vol);tone(55,'sawtooth',0.5,0.5*vol,25);break;
    case 'hit':tone(1800,'sine',0.04,0.08);break;
    case 'kill':tone(1400,'sine',0.06,0.12);tone(2100,'sine',0.09,0.1,null,0.05);break;
    case 'reload':tone(900,'square',0.03,0.07);tone(600,'square',0.03,0.07,null,0.14);break;
    case 'empty':tone(1500,'square',0.02,0.05);break;
    case 'pickup':tone(660,'triangle',0.1,0.15);tone(990,'triangle',0.14,0.15,null,0.08);tone(1320,'triangle',0.2,0.12,null,0.16);break;
    case 'level':[523,659,784,1046,1318].forEach((f,i)=>tone(f,'triangle',0.35,0.16,null,i*0.09));break;
    case 'combo':tone(880+Math.random()*200,'sine',0.08,0.09);break;
    case 'fail':[392,330,262].forEach((f,i)=>tone(f,'sawtooth',0.4,0.1,null,i*0.16));break;
    case 'blip':tone(1200,'sine',0.07,0.08);break;
    case 'whoosh':nz(0.5,'bandpass',900,0.25,1.5);break;
    default:sfxBase(kind);
  }}catch(e){}
}
