// ================= CITY DRESSING: storefront signs, awnings, shop signs, ramps, collectibles =================
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const STORE_NAMES=['TACOS','PAWN','LIQUOR','DINER','PIZZA','HOTEL','MOTEL','BAR','CLUB','ARCADE','TATTOO','SURF SHOP','NAILS','LAUNDRY','PHARMACY','DONUTS','SUSHI','RECORDS','GYM','CASINO','BOWLING','CAFE','VIDEO','PALM INN','CHECKS $','FISH MKT','ICE CREAM','BEACH WEAR','KARAOKE','PHONES','NOODLES','DISCO'];
const NEONS=['#ff3da6','#2ef2ff','#ffd23f','#9d5cff','#39ff88','#ff6a2b'];
const signTex=canvasTex(1024,1024,(g)=>{
  g.fillStyle='#000';g.fillRect(0,0,1024,1024);
  STORE_NAMES.forEach((n,i)=>{const cx=(i%4)*256,cy=Math.floor(i/4)*128,col=NEONS[i%NEONS.length];
    g.fillStyle='#120a24';g.fillRect(cx+4,cy+6,248,116);g.strokeStyle=col;g.lineWidth=5;g.shadowColor=col;g.shadowBlur=14;g.strokeRect(cx+10,cy+12,236,104);
    g.fillStyle='#fff';g.font='bold '+(n.length>8?38:50)+'px Impact,Arial Black,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,cx+128,cy+66);g.shadowBlur=0;});
});
const signMat=new THREE.MeshBasicMaterial({map:signTex});
function quadGeo(quads){ // quads: {x,y,z,w,h,ax:'x'|'z',flip,u0,v0,u1,v1}
  const pos=[],uv=[],idx=[];let n=0;
  for(const q of quads){
    const hw=q.w/2,hh=q.h/2;let c;
    if(q.ax==='z'){const s=q.flip?-1:1;c=[[q.x-hw*s,q.y-hh,q.z],[q.x+hw*s,q.y-hh,q.z],[q.x+hw*s,q.y+hh,q.z],[q.x-hw*s,q.y+hh,q.z]];}
    else{const s=q.flip?-1:1;c=[[q.x,q.y-hh,q.z+hw*s],[q.x,q.y-hh,q.z-hw*s],[q.x,q.y+hh,q.z-hw*s],[q.x,q.y+hh,q.z+hw*s]];}
    for(const v of c)pos.push(...v);uv.push(q.u0,q.v0,q.u1,q.v0,q.u1,q.v1,q.u0,q.v1);idx.push(n,n+1,n+2,n,n+2,n+3);n+=4;
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
(function dressCity(){
  const quads=[],awn=[];
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const bl=blocks[i][j];if(bl.type!=='bld'||bl.shop)continue;
    for(const o of bl.boxes){
      if(o.h<8)continue;
      // each face that looks at a street
      const faces=[];
      if(o.z0<=j*B+15)faces.push({ax:'z',z:o.z0-0.12,x:(o.x0+o.x1)/2,len:o.x1-o.x0,flip:false,n:[0,-1]});
      if(o.z1>=(j+1)*B-15)faces.push({ax:'z',z:o.z1+0.12,x:(o.x0+o.x1)/2,len:o.x1-o.x0,flip:true,n:[0,1]});
      if(o.x0<=i*B+15)faces.push({ax:'x',x:o.x0-0.12,z:(o.z0+o.z1)/2,len:o.z1-o.z0,flip:true,n:[-1,0]});
      if(o.x1>=(i+1)*B-15)faces.push({ax:'x',x:o.x1+0.12,z:(o.z0+o.z1)/2,len:o.z1-o.z0,flip:false,n:[1,0]});
      for(const f of faces){
        const nShops=Math.max(1,Math.floor(f.len/14));
        for(let k=0;k<nShops;k++){
          if(Math.random()<0.25)continue;
          const t=(k+0.5)/nShops-0.5, w=Math.min(8,f.len/nShops-2), id=rint(0,STORE_NAMES.length-1);
          const u0=(id%4)/4,v1=1-Math.floor(id/4)/8,u1=u0+0.25,v0=v1-0.125;
          const cx=f.ax==='z'?f.x+t*f.len:f.x,cz=f.ax==='z'?f.z:f.z+t*f.len;
          quads.push({ax:f.ax,x:cx,y:4.6,z:cz,w,h:w/2,flip:f.flip,u0,v0,u1,v1});
          awn.push({x:cx+f.n[0]*1.1,z:cz+f.n[1]*1.1,ax:f.ax,w:w+1,col:pick(['#ff3da6','#2ef2ff','#ffd23f','#ffffff','#39ff88','#ff8c42'])});
        }
      }
    }
  }
  const sm=new THREE.Mesh(quadGeo(quads),signMat);scene.add(sm);
  const ag=new THREE.BoxGeometry(1,0.25,2.2);const am=new THREE.InstancedMesh(ag,new THREE.MeshStandardMaterial({roughness:0.6}),awn.length);
  const o=new THREE.Object3D(),cc=new THREE.Color();
  awn.forEach((a,k)=>{o.position.set(a.x,2.9,a.z);o.rotation.set(0,a.ax==='z'?0:Math.PI/2,0);o.scale.set(a.w,1,1);o.updateMatrix();am.setMatrixAt(k,o.matrix);am.setColorAt(k,cc.set(a.col));});
  am.castShadow=true;scene.add(am);
})();
// big signs for the shops you can use
const SHOP_INFO={guns:{name:'COAST GUNS',col:'#ff3da6',icon:'G',blip:'#ffc21a'},food:{name:'BURGER SHACK',col:'#ffd23f',icon:'F',blip:'#ff8c42'},dealer:{name:'SUNSET MOTORS',col:'#2ef2ff',icon:'D',blip:'#7dffb0'},body:{name:'NEON BODY WORKS',col:'#39ff88',icon:'B',blip:'#39ff88'},safe:{name:'OCEAN VIEW APTS',col:'#9d5cff',icon:'S',blip:'#b98cff'}};
for(const sh of SHOPS){
  const inf=SHOP_INFO[sh.kind];
  const t=canvasTex(1024,256,(g,w,h)=>{g.fillStyle='#0d0620';g.fillRect(0,0,w,h);g.strokeStyle=inf.col;g.lineWidth=12;g.shadowColor=inf.col;g.shadowBlur=30;g.strokeRect(14,14,w-28,h-28);g.fillStyle='#fff';g.font='bold 120px Impact,Arial Black,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(inf.name,w/2,h/2+6);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(22,5.5),new THREE.MeshBasicMaterial({map:t}));
  const zFace=sh.kind==='dealer'?sh.j*B+14+(B-28)*0.55-0.15:sh.j*B+14-0.15;
  m.position.set(sh.x,sh.kind==='dealer'?11.5:9,zFace);m.rotation.y=Math.PI;scene.add(m);
  // glowing door ring
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.3,1.7,32),new THREE.MeshBasicMaterial({color:inf.col,transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.set(sh.x,0.06,sh.z);scene.add(ring);sh.ring=ring;sh.info=inf;
  if(sh.kind==='dealer'){sh.z=sh.j*B+14+(B-28)*0.55-2;ring.position.z=sh.z;}
}
// ================= STUNT RAMPS =================
const ramps=[];
function addRamp(x,z,h,len=9,height=2.6,wid=5){
  const g=new THREE.BufferGeometry();const hw=wid/2;
  const v=[-hw,0,0, hw,0,0, hw,height,len, -hw,height,len, -hw,0,len, hw,0,len];
  const idx=[0,1,2,0,2,3, 1,5,2, 0,3,4, 4,3,2,4,2,5, 0,4,5,0,5,1];
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xffb347,roughness:0.6,side:THREE.DoubleSide}));
  m.position.set(x,0,z);m.rotation.y=h;m.castShadow=m.receiveShadow=true;scene.add(m);
  const stripe=new THREE.Mesh(new THREE.PlaneGeometry(wid*0.9,0.5),new THREE.MeshBasicMaterial({color:0xff2d8f,side:THREE.DoubleSide}));
  stripe.position.set(0,height*0.5+0.02,len*0.5);m.add(stripe);stripe.rotation.x=-Math.PI/2-Math.atan2(height,len);stripe.position.y=height*0.5+0.06;
  ramps.push({x,z,h,len,height,wid,done:false,id:ramps.length});
}
for(let i=0;i<N;i++)for(let j=0;j<N;j++){const bl=blocks[i][j];if(bl.type==='park'){const cx=i*B+B/2,cz=j*B+B/2;addRamp(cx-20,cz-3,Math.PI/2,10,3);}}
// beach ramps around the coast
for(const [x,z,h] of [[-30,120,0],[-30,400,Math.PI],[SPAN+30,200,0],[SPAN+30,470,Math.PI],[150,-30,Math.PI/2],[420,-30,-Math.PI/2],[260,SPAN+30,Math.PI/2],[60,SPAN+30,-Math.PI/2]])addRamp(x,z,h,11,3.4,6);
// a couple on wide boulevards' medians would block traffic, so the big one sits at the pier
addRamp(SPAN/2-60,-30,Math.PI/2,14,5,7);
function rampHeightAt(x,z){
  for(const r of ramps){const dx=x-r.x,dz=z-r.z;if(Math.abs(dx)>r.len+3||Math.abs(dz)>r.len+3)continue;
    const s=Math.sin(r.h),c=Math.cos(r.h);const u=dx*s+dz*c,w=dx*c-dz*s;
    if(u>=0&&u<=r.len&&Math.abs(w)<=r.wid/2)return {y:u/r.len*r.height,r,u};}
  return null;
}
// ================= HIDDEN PACKAGES & RAMPAGES =================
const PKG_COUNT=30,packages=[];
const pkgMat=new THREE.MeshStandardMaterial({color:0x39ff88,emissive:0x16a050,emissiveIntensity:1.4,roughness:0.4});
const pkgGeo=new THREE.BoxGeometry(0.9,0.6,0.9);
(function(){
  const spots=[];
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const bl=blocks[i][j];
    if(bl.type==='park')spots.push([i*B+rand(18,B-18),j*B+rand(18,B-18)]);
    // alleys between split buildings
    const bx=bl.boxes;for(let a=0;a<bx.length;a++)for(let b=a+1;b<bx.length;b++){const A=bx[a],Bb=bx[b];
      if(Math.abs(A.x1-Bb.x0)<4&&Math.abs(A.x1-Bb.x0)>1.5)spots.push([(A.x1+Bb.x0)/2,(Math.max(A.z0,Bb.z0)+Math.min(A.z1,Bb.z1))/2]);
      if(Math.abs(A.z1-Bb.z0)<4&&Math.abs(A.z1-Bb.z0)>1.5)spots.push([(Math.max(A.x0,Bb.x0)+Math.min(A.x1,Bb.x1))/2,(A.z1+Bb.z0)/2]);}
  }
  for(let k=0;k<10;k++)spots.push(pick([[rand(-60,SPAN+60),rand(-62,-52)],[rand(-60,SPAN+60),rand(SPAN+52,SPAN+62)],[rand(-62,-52),rand(-60,SPAN+60)],[rand(SPAN+52,SPAN+62),rand(-60,SPAN+60)]]));
  for(let k=0;k<PKG_COUNT&&spots.length;k++){const p=spots.splice(rint(0,spots.length-1),1)[0];const m=new THREE.Mesh(pkgGeo,pkgMat);m.position.set(p[0],1,p[1]);m.castShadow=true;scene.add(m);packages.push({x:p[0],z:p[1],m,got:false,id:k});}
})();
const rampageSpots=[];
(function(){
  const skullTex=canvasTex(128,128,(g)=>{g.fillStyle='#ff2d4f';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.fillStyle='#fff';g.font='bold 80px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('☠',64,70);});
  for(let k=0;k<6;k++){const i=rint(0,N),j=rint(0,N-1),x=i*B+pick([-1,1])*SW,z=j*B+rand(20,B-20);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:skullTex,depthWrite:false}));sp.scale.set(1.6,1.6,1);sp.position.set(x,1.6,z);scene.add(sp);rampageSpots.push({x,z,sp,cd:0});}
})();
Math.random=_mathRandom; // back to real randomness for gameplay
