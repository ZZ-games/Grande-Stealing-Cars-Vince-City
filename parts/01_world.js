// seeded world so the city (and your collected packages) are the same every visit
const _mathRandom=Math.random;let _seed=20261203;Math.random=()=>((_seed=(_seed*16807)%2147483647)/2147483647);
// ================= CONSTANTS =================
const B=70, N=8, SPAN=B*N, RW=18, SW=11.5, M=70;
const rand=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function angDiff(a,b){let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;}
const $=id=>document.getElementById(id);
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
let T=0;

// ================= RENDERER / SCENE =================
const canvas=$('c');
const IS_IPAD=navigator.maxTouchPoints>1||/iPad|iPhone/.test(navigator.userAgent);
const renderer=new THREE.WebGLRenderer({canvas,antialias:!IS_IPAD,powerPreference:'high-performance'});
let PIX=Math.min(window.devicePixelRatio||1,IS_IPAD?1.3:1.75),dynScale=1;
renderer.setPixelRatio(PIX);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const FOG=0xf2a58f;
scene.fog=new THREE.Fog(FOG,140,600);
const camera=new THREE.PerspectiveCamera(62,1,0.3,3000);
function resize(){const vv=window.visualViewport,w=Math.round(vv?vv.width:innerWidth),h=Math.round(vv?vv.height:innerHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);if(window.visualViewport)visualViewport.addEventListener('resize',resize);resize();

// sky
(function(){
  const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#1d1050');gr.addColorStop(0.18,'#5a2a8c');gr.addColorStop(0.32,'#d94a8c');gr.addColorStop(0.44,'#ff9a6b');gr.addColorStop(0.5,'#ffd08a');gr.addColorStop(1,'#ffd08a');
  g.fillStyle=gr;g.fillRect(0,0,4,256);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,24,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-3;scene.add(sky);window.__sky=sky;
})();
const sunDir=new THREE.Vector3(-0.7,0.2,-0.55).normalize();
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(110,40),new THREE.MeshBasicMaterial({color:0xfff3b8,fog:false,depthWrite:false}));
const sunGlow=new THREE.Mesh(new THREE.CircleGeometry(320,40),new THREE.MeshBasicMaterial({color:0xff9a6b,fog:false,transparent:true,opacity:0.35,depthWrite:false}));
sunDisc.renderOrder=-2;sunGlow.renderOrder=-2.5;scene.add(sunDisc,sunGlow);

scene.add(new THREE.HemisphereLight(0xffc7d8,0x4a3a6a,1.35));
const sun=new THREE.DirectionalLight(0xffb98a,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(IS_IPAD?1024:2048,IS_IPAD?1024:2048);
Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:400});
sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.4;
scene.add(sun,sun.target);

// water
const water=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),new THREE.MeshStandardMaterial({color:0x23a6c8,roughness:0.25,metalness:0.2,emissive:0x0a3a5a,emissiveIntensity:0.5}));
water.rotation.x=-Math.PI/2;water.position.set(SPAN/2,-0.4,SPAN/2);water.receiveShadow=true;scene.add(water);

// ================= CITY DATA =================
const blocks=[];for(let i=0;i<N;i++){blocks.push([]);for(let j=0;j<N;j++)blocks[i].push({type:'bld',boxes:[],lots:[]});}

// ---- window textures
function winCanvases(seed){
  const S=128,cells=4;
  const a=document.createElement('canvas'),e=document.createElement('canvas');a.width=a.height=e.width=e.height=S;
  const ga=a.getContext('2d'),ge=e.getContext('2d');
  ga.fillStyle='#ffffff';ga.fillRect(0,0,S,S);ge.fillStyle='#000';ge.fillRect(0,0,S,S);
  const cs=S/cells;
  for(let r=0;r<cells;r++)for(let c=0;c<cells;c++){
    const lit=Math.random()<0.38;
    ga.fillStyle=lit?'#ffe7a3':'#27324d';ga.fillRect(c*cs+7,r*cs+7,cs-14,cs-12);
    if(lit){ge.fillStyle=pick(['#ffd98a','#ffe9b0','#ffc4e1','#bff3ff']);ge.fillRect(c*cs+7,r*cs+7,cs-14,cs-12);}
  }
  ga.fillStyle='rgba(0,0,0,0.10)';ga.fillRect(0,S-4,S,4);
  return [a,e];
}
const winSets=[];
for(let i=0;i<5;i++){
  const [a,e]=winCanvases(i);
  const ta=new THREE.CanvasTexture(a),te=new THREE.CanvasTexture(e);
  ta.colorSpace=THREE.SRGBColorSpace;te.colorSpace=THREE.SRGBColorSpace;
  ta.wrapS=ta.wrapT=te.wrapS=te.wrapT=THREE.RepeatWrapping;
  ta.anisotropy=4;te.anisotropy=4;
  winSets.push([ta,te]);
}
const WALL=['#f7b7c8','#9ee6e0','#fff1d6','#c9b8f0','#ffd1a1','#8ecae6','#f4a6a6','#e6e6f2','#b9f0c8','#ffe08a'];
const roofMat=new THREE.MeshStandardMaterial({color:0x6b6478,roughness:0.9});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function sideMat(set,color,rx,ry){
  const ta=set[0].clone(),te=set[1].clone();
  ta.needsUpdate=te.needsUpdate=true;
  ta.repeat.set(rx,ry);te.repeat.set(rx,ry);
  return new THREE.MeshStandardMaterial({color,map:ta,emissive:0xffffff,emissiveMap:te,emissiveIntensity:0.95,roughness:0.75,metalness:0.05});
}
const neonMats=[0xff3da6,0x2ef2ff,0xffd23f,0x9d5cff].map(c=>new THREE.MeshBasicMaterial({color:c}));
function addBuilding(bi,bj,x0,z0,w,d,h,hex){
  const set=pick(winSets);
  const col=new THREE.Color(hex);
  const mx=sideMat(set,col,Math.max(1,Math.round(d/10)),Math.max(1,Math.round(h/14)));
  const mz=sideMat(set,col,Math.max(1,Math.round(w/10)),Math.max(1,Math.round(h/14)));
  const m=new THREE.Mesh(boxGeo,[mx,mx,roofMat,roofMat,mz,mz]);
  m.scale.set(w,h,d);m.position.set(x0+w/2,h/2,z0+d/2);
  m.castShadow=true;m.receiveShadow=true;scene.add(m);
  blocks[bi][bj].boxes.push({x0,x1:x0+w,z0,z1:z0+d,h});
  // rooftop bits
  if(h>25&&Math.random()<0.8){
    const rw=w*0.4,rd=d*0.4,rh=rint(3,7);
    const r=new THREE.Mesh(boxGeo,roofMat);r.scale.set(rw,rh,rd);r.position.set(x0+w/2+rand(-w*0.15,w*0.15),h+rh/2,z0+d/2+rand(-d*0.15,d*0.15));
    r.castShadow=true;scene.add(r);
  }
  if(h>45){
    const a=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,14,5),new THREE.MeshStandardMaterial({color:0x444455}));
    a.position.set(x0+w/2,h+7,z0+d/2);scene.add(a);
    const l=new THREE.Mesh(new THREE.SphereGeometry(0.5,8,6),new THREE.MeshBasicMaterial({color:0xff3344}));
    l.position.set(x0+w/2,h+14,z0+d/2);scene.add(l);
  }
  // neon sign
  if(h>14&&Math.random()<0.45){
    const sm=pick(neonMats);
    const side=rint(0,3);
    const sw=rand(4,8),sh=rand(1.2,2.2),sy=rand(7,Math.min(h-3,16));
    const s=new THREE.Mesh(boxGeo,sm);
    if(side===0){s.scale.set(sw,sh,0.4);s.position.set(x0+rand(sw/2+1,w-sw/2-1),sy,z0-0.2);}
    else if(side===1){s.scale.set(sw,sh,0.4);s.position.set(x0+rand(sw/2+1,w-sw/2-1),sy,z0+d+0.2);}
    else if(side===2){s.scale.set(0.4,sh,sw);s.position.set(x0-0.2,sy,z0+rand(sw/2+1,d-sw/2-1));}
    else {s.scale.set(0.4,sh,sw);s.position.set(x0+w+0.2,sy,z0+rand(sw/2+1,d-sw/2-1));}
    scene.add(s);
  }
}
const palmSpots=[];
// special blocks: shops & services (block i,j -> kind). Door faces the road on the block's north (z0) side.
const SHOP_BLOCKS={'4,4':'guns','3,4':'food','5,5':'dealer','2,5':'body','6,3':'safe','4,2':'guns2','1,2':'food2'};
const SHOPS=[];
function genCity(){
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const bx0=i*B+14,bz0=j*B+14,bs=B-28;
    const cx=i*B+B/2,cz=j*B+B/2;
    const dc=Math.hypot(cx-SPAN/2,cz-SPAN/2)/(SPAN/2);
    const bl=blocks[i][j];
    const startBlock=(i===3||i===4)&&(j===3||j===4);
    const sk=SHOP_BLOCKS[i+','+j];
    if(sk){
      const door={x:i*B+B/2,z:j*B+11};SHOPS.push({kind:sk.replace(/\d$/,''),i,j,x:door.x,z:door.z});
      if(sk==='dealer'){ // open car lot with a glass showroom at the back
        addBuilding(i,j,bx0+4,bz0+bs*0.55,bs-8,bs*0.45,9,'#e6f7ff');bl.type='lot';
        bl.display=[];for(let k=0;k<4;k++)bl.display.push([bx0+6+k*(bs-12)/3,bz0+bs*0.3]);
      }else addBuilding(i,j,bx0,bz0,bs,bs,sk.startsWith('safe')?34:rand(12,16),sk.startsWith('food')?'#ffd1a1':sk.startsWith('guns')?'#c9b8f0':sk==='body'?'#b9f0c8':'#8ecae6');
      bl.shop=sk;continue;
    }
    if(Math.random()<0.1&&!startBlock){
      bl.type='park';
      for(let k=0;k<6;k++)palmSpots.push([bx0+rand(3,bs-3),bz0+rand(3,bs-3)]);
      continue;
    }
    const hf=()=>8+rand(0,22)+Math.max(0,1.05-dc)*rand(8,85);
    const col=()=>pick(WALL);
    const r=Math.random();
    if(r<0.35){
      const ins=rand(0,3);addBuilding(i,j,bx0+ins,bz0+ins,bs-ins*2,bs-ins*2,hf(),col());
    }else if(r<0.75){
      const g=2,a=rand(0.35,0.65)*(bs-g);
      if(Math.random()<0.5){addBuilding(i,j,bx0,bz0,a,bs,hf(),col());addBuilding(i,j,bx0+a+g,bz0,bs-a-g,bs,hf(),col());}
      else{addBuilding(i,j,bx0,bz0,bs,a,hf(),col());addBuilding(i,j,bx0,bz0+a+g,bs,bs-a-g,hf(),col());}
    }else{
      const g=3,h2=(bs-g)/2;
      for(let a=0;a<2;a++)for(let b=0;b<2;b++)addBuilding(i,j,bx0+a*(h2+g),bz0+b*(h2+g),h2,h2,hf()*0.8,col());
    }
  }
}
genCity();

// ---- ground texture
const WORLD0=-M, WSIZE=SPAN+2*M;
const groundCanvas=document.createElement('canvas');
const GS=4096;groundCanvas.width=groundCanvas.height=GS;
(function(){
  const g=groundCanvas.getContext('2d');
  const k=GS/WSIZE;
  const X=x=>(x-WORLD0)*k;
  const R=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(X(x),X(z),w*k,h*k);};
  const rr=(x0,z0,x1,z1,rad,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(X(x0),X(z0),(x1-x0)*k,(z1-z0)*k,rad*k);g.fill();};
  rr(WORLD0+6,WORLD0+6,SPAN+M-6,SPAN+M-6,60,'#f1d8a6');            // beach
  rr(WORLD0+8,WORLD0+8,SPAN+M-8,SPAN+M-8,58,'#e6c78d');
  rr(-48,-48,SPAN+48,SPAN+48,30,'#b8b3c6');                           // sidewalk / city base
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){                          // lots
    const bl=blocks[i][j];
    R(i*B+12.5,j*B+12.5,B-25,B-25,bl.type==='park'?'#4f9d5a':bl.type==='lot'?'#3a3a48':'#8f8aa2');
    if(bl.type==='lot'){for(let k=0;k<5;k++)R(i*B+16+k*(B-32)/4,j*B+16,0.4,16,'#ececf2');}
    if(bl.type==='park'){R(i*B+B/2-2,j*B+12.5,4,B-25,'#d9c7a0');R(i*B+12.5,j*B+B/2-2,B-25,4,'#d9c7a0');}
  }
  const asphalt='#2b2b36';
  for(let i=0;i<=N;i++){R(i*B-RW/2,-48,RW,SPAN+96,asphalt);R(-48,i*B-RW/2,SPAN+96,RW,asphalt);}
  // edge lines + center dashes
  for(let i=0;i<=N;i++){
    R(i*B-RW/2+0.7,-48,0.25,SPAN+96,'#d8d8e0');R(i*B+RW/2-0.95,-48,0.25,SPAN+96,'#d8d8e0');
    R(-48,i*B-RW/2+0.7,SPAN+96,0.25,'#d8d8e0');R(-48,i*B+RW/2-0.95,SPAN+96,0.25,'#d8d8e0');
    for(let t=-46;t<SPAN+46;t+=7){
      const nd=Math.abs(t-Math.round(t/B)*B);
      if(nd<RW/2+6)continue;
      R(i*B-0.2,t,0.4,3.5,'#ffd23f');R(t,i*B-0.2,3.5,0.4,'#ffd23f');
    }
  }
  // crosswalks
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
    const x=i*B,z=j*B;
    for(let s=-RW/2+1;s<RW/2-1;s+=1.8){
      R(x+s,z-RW/2-4.5,0.9,3.2,'#ececf2');R(x+s,z+RW/2+1.3,0.9,3.2,'#ececf2');
      R(x-RW/2-4.5,z+s,3.2,0.9,'#ececf2');R(x+RW/2+1.3,z+s,3.2,0.9,'#ececf2');
    }
  }
  // wet-sand edge
  g.strokeStyle='rgba(255,255,255,0.55)';g.lineWidth=2*k;g.beginPath();g.roundRect(X(WORLD0+5),X(WORLD0+5),(WSIZE-10)*k,(WSIZE-10)*k,60*k);g.stroke();
})();
const gTex=new THREE.CanvasTexture(groundCanvas);gTex.colorSpace=THREE.SRGBColorSpace;gTex.anisotropy=8;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WSIZE,WSIZE),new THREE.MeshStandardMaterial({map:gTex,transparent:true,roughness:0.95}));
ground.rotation.x=-Math.PI/2;ground.position.set(SPAN/2,0,SPAN/2);ground.receiveShadow=true;scene.add(ground);
// minimap source
const miniSrc=document.createElement('canvas');miniSrc.width=miniSrc.height=1400;
(function(){const g=miniSrc.getContext('2d');g.fillStyle='#1d7fa0';g.fillRect(0,0,1400,1400);g.drawImage(groundCanvas,0,0,1400,1400);
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(blocks[i][j].type==='bld'){g.fillStyle='rgba(60,50,90,0.55)';const k=1400/WSIZE;g.fillRect((i*B+14-WORLD0)*k,(j*B+14-WORLD0)*k,(B-28)*k,(B-28)*k);}}
})();

// ---- palms & lamps (instanced)
(function(){
  const spots=[];
  for(let i=0;i<=N;i++)for(let j=0;j<N;j++){
    for(const s of [-1,1]){
      for(let t=1;t<4;t++){
        if(Math.random()<0.55)spots.push([i*B+s*13.2,j*B+B*t/4+rand(-3,3)]);
        if(Math.random()<0.55)spots.push([j*B+B*t/4+rand(-3,3),i*B+s*13.2]);
      }
    }
  }
  for(let a=-30;a<SPAN+30;a+=22){spots.push([a,-38],[a,SPAN+38],[-38,a],[SPAN+38,a]);}
  for(const p of palmSpots)spots.push(p);
  const trunkG=new THREE.CylinderGeometry(0.2,0.32,7,6);trunkG.translate(0,3.5,0);
  const frondG=new THREE.BoxGeometry(0.7,0.07,3.6);frondG.translate(0,0,1.8);
  const trunkM=new THREE.InstancedMesh(trunkG,new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:1}),spots.length);
  const frondM=new THREE.InstancedMesh(frondG,new THREE.MeshStandardMaterial({color:0x2f9e55,roughness:0.9,side:THREE.DoubleSide}),spots.length*7);
  const o=new THREE.Object3D();let fi=0;
  spots.forEach((p,i)=>{
    const sc=rand(0.8,1.35),tilt=rand(-0.08,0.08),rot=rand(0,6.28);
    o.position.set(p[0],0,p[1]);o.rotation.set(tilt,rot,0);o.scale.set(sc,sc,sc);o.updateMatrix();trunkM.setMatrixAt(i,o.matrix);
    const top=new THREE.Vector3(0,7*sc,0).applyEuler(new THREE.Euler(tilt,rot,0)).add(new THREE.Vector3(p[0],0,p[1]));
    for(let f=0;f<7;f++){
      o.position.copy(top);o.rotation.set(0.5+rand(-0.1,0.15),rot+f*Math.PI*2/7+rand(-0.2,0.2),0,'YXZ');o.scale.set(sc,sc,sc);o.updateMatrix();frondM.setMatrixAt(fi++,o.matrix);
    }
  });
  trunkM.castShadow=frondM.castShadow=true;scene.add(trunkM,frondM);
  // lamps
  const lp=[];
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(const sx of [-1,1])for(const sz of [-1,1])lp.push([i*B+sx*12.2,j*B+sz*12.2]);
  const poleM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1,0.14,7,5),new THREE.MeshStandardMaterial({color:0x33334a}),lp.length);
  const bulbM=new THREE.InstancedMesh(new THREE.SphereGeometry(0.45,8,6),new THREE.MeshBasicMaterial({color:0xffe2a0}),lp.length);
  lp.forEach((p,i)=>{o.rotation.set(0,0,0);o.scale.set(1,1,1);o.position.set(p[0],3.5,p[1]);o.updateMatrix();poleM.setMatrixAt(i,o.matrix);o.position.set(p[0],7.1,p[1]);o.updateMatrix();bulbM.setMatrixAt(i,o.matrix);});
  scene.add(poleM,bulbM);
})();

// ================= COLLISION HELPERS =================
const _r={x:0,z:0,hit:false,nx:0,nz:0};
function collideBuildings(x,z,r){
  _r.hit=false;_r.nx=0;_r.nz=0;
  const i=Math.floor(x/B),j=Math.floor(z/B);
  for(let a=i-1;a<=i+1;a++){if(a<0||a>=N)continue;
    for(let b=j-1;b<=j+1;b++){if(b<0||b>=N)continue;
      const bx=blocks[a][b].boxes;
      for(let q=0;q<bx.length;q++){
        const o=bx[q];
        const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1);
        let dx=x-cx,dz=z-cz;const d2=dx*dx+dz*dz;
        if(d2<r*r){
          let nx,nz,pen;
          if(d2<1e-6){
            const dl=x-o.x0,dr=o.x1-x,dt=z-o.z0,db=o.z1-z,m=Math.min(dl,dr,dt,db);
            if(m===dl){nx=-1;nz=0;}else if(m===dr){nx=1;nz=0;}else if(m===dt){nx=0;nz=-1;}else{nx=0;nz=1;}
            pen=m+r;
          }else{const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;pen=r-d;}
          x+=nx*pen;z+=nz*pen;_r.hit=true;_r.nx+=nx;_r.nz+=nz;
        }
      }
    }
  }
  _r.x=x;_r.z=z;return _r;
}
function pointInBuilding(x,y,z,pad){
  const i=Math.floor(x/B),j=Math.floor(z/B);
  for(let a=i-1;a<=i+1;a++){if(a<0||a>=N)continue;for(let b=j-1;b<=j+1;b++){if(b<0||b>=N)continue;
    for(const o of blocks[a][b].boxes)if(x>o.x0-pad&&x<o.x1+pad&&z>o.z0-pad&&z<o.z1+pad&&y<o.h+pad)return true;}}
  return false;
}