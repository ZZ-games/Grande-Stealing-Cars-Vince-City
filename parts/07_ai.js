// ================= AI DRIVING (original) =================
function reAnchor(c){
  const f=c.fwd();let dx=0,dz=0;
  if(Math.abs(f[0])>Math.abs(f[1]))dx=Math.sign(f[0]);else dz=Math.sign(f[1]);
  let ni,nj;
  if(dx!==0){nj=Math.round(c.z/B);ni=dx>0?Math.ceil(c.x/B):Math.floor(c.x/B);}else{ni=Math.round(c.x/B);nj=dz>0?Math.ceil(c.z/B):Math.floor(c.z/B);}
  ni=clamp(ni,0,N);nj=clamp(nj,0,N);c.ai={ni,nj,dx,dz};
}
function driveAI(c,dt){
  const a=c.ai;const cop=c.cop;
  let targetV=c.maxV;let desiredH=c.h;
  let direct=false;
  if(cop){
    const pxx=P.car?P.car.x:P.x,pzz=P.car?P.car.z:P.z;
    const d=Math.hypot(pxx-c.x,pzz-c.z);
    if(c.rev>0){
      c.rev-=dt;targetV=-9;desiredH=Math.atan2(pxx-c.x,pzz-c.z)+Math.PI*0.7;direct=true;
    }else if(d<42){
      direct=true;desiredH=Math.atan2(pxx-c.x,pzz-c.z);targetV=d<9?c.maxV*0.5:c.maxV;
      if(c.mode!=='direct')c.mode='direct';
      if(Math.abs(c.v)<2.2){c.stuck+=dt;if(c.stuck>1.3){c.rev=1.1;c.stuck=0;}}else c.stuck=0;
    }else if(c.mode==='direct'){c.mode='grid';reAnchor(c);}
  }
  if(!direct){
    const tx=a.ni*B,tz=a.nj*B;
    const along=(tx-c.x)*a.dx+(tz-c.z)*a.dz;
    if(along<0.4){
      const vd=validDirs(a.ni,a.nj,a.dx,a.dz);
      let nd=pick(vd);
      if(cop&&vd.length>1&&Math.random()<0.88){
        const pxx=P.car?P.car.x:P.x,pzz=P.car?P.car.z:P.z;let bd=1e9;
        for(const d of vd){const dd=Math.hypot((a.ni+d[0])*B-pxx,(a.nj+d[1])*B-pzz);if(dd<bd){bd=dd;nd=d;}}
      }
      a.dx=nd[0];a.dz=nd[1];a.ni+=nd[0];a.nj+=nd[1];
    }
    const lo=laneOff(a.dx,a.dz);
    const lx=a.dx!==0?c.x+a.dx*9:a.ni*B+lo[0];
    const lz=a.dx!==0?a.nj*B+lo[1]:c.z+a.dz*9;
    desiredH=Math.atan2(lx-c.x,lz-c.z);
    if(!cop){
      const f=c.fwd(),rx=-f[1],rz=f[0];
      const look=7+Math.abs(c.v)*0.8;
      const chk=(ox,oz,rad)=>{const rx0=ox-c.x,rz0=oz-c.z;const fd=rx0*f[0]+rz0*f[1];const lat=Math.abs(rx0*rx+rz0*rz);if(fd>0&&fd<look&&lat<rad){targetV=Math.min(targetV,fd<5.2?0:c.maxV*(fd-5)/look);}};
      for(const o of cars){if(o===c||o.wreck)continue;if(Math.abs(o.x-c.x)>look+4||Math.abs(o.z-c.z)>look+4)continue;
        if(o.driver===null&&Math.hypot(o.x-c.x,o.z-c.z)>0&&Math.abs((o.x-c.x)*rx+(o.z-c.z)*rz)>3.0)continue;chk(o.x,o.z,2.6);}
      for(const p of peds){if(!p.dead)chk(p.x,p.z,2.2);}
      if(!P.car)chk(P.x,P.z,2.2);
    }
  }
  const dh=angDiff(c.h,desiredH);
  const turn=clamp(dh,-1,1)*Math.min(1,0.6+Math.abs(c.v)*0.05)*(direct?2.6:3.2);
  if(Math.abs(c.v)>0.3||targetV<0)c.h+=clamp(turn*dt*Math.sign(c.v||1),-2*dt,2*dt)*1.0;
  if(Math.abs(dh)>0.5&&!direct)targetV=Math.min(targetV,9);
  const acc=targetV>c.v?13:30;
  c.v+=clamp(targetV-c.v,-acc*dt,acc*dt);
}