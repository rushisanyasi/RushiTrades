/* Flat version of the hero chart: shown while the 3D film loads, and instead of it where 3D or motion is off */
(()=>{const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
(function(){
  const svg=document.getElementById('chart'),tags=document.getElementById('tags'),wrap=document.getElementById('chartwrap');
  const NS='http://www.w3.org/2000/svg';
  const N=64,W=1000,H=400;
  // seeded random
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  // target path (y in price units, 0..100, higher = higher price)
  const key=[[0,70],[8,74],[16,63],[24,60],[31,48],[37,44],[43,27],[46,22],[50,33],[55,52],[60,71],[63,84]];
  const tgt=i=>{for(let k=0;k<key.length-1;k++){const[a,ya]=key[k],[b,yb]=key[k+1];if(i>=a&&i<=b)return ya+(yb-ya)*(i-a)/(b-a)}return 84};
  const ZT=30,ZB=21,EN=29,SL=15,TP=82; // zone top/bottom, entry, stop, target
  const y=v=>H-(v-6)/(96-6)*H;
  const step=W/(N+1),cw=step*.52;
  let prev=tgt(0),fillIdx=-1;
  const cs=[];
  for(let i=0;i<N;i++){
    const o=prev,c=tgt(i)+(r()-.5)*7;
    let h=Math.max(o,c)+r()*3.2,l=Math.min(o,c)-r()*3.2;
    if(i===46){l=ZB+.6} // the sweep into the zone
    cs.push({o,c,h,l});prev=c;
    if(fillIdx<0&&l<=EN&&i>38)fillIdx=i;
  }
  const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e};
  const X0=innerWidth<640?step*22:0;svg.setAttribute('viewBox',`${X0} 0 ${W-X0} ${H}`);
  const g=el('g',{class:'cgrid'});[.25,.5,.75].forEach(f=>el('line',{x1:0,x2:W,y1:H*f,y2:H*f},g));
  const T0=RM?0:.5,DT=RM?0:.026;
  const zx=step*(38+1)-cw,zEnd=W;
  el('rect',{class:'zone',x:zx,y:y(ZT),width:zEnd-zx,height:y(ZB)-y(ZT),style:`animation-delay:${T0+DT*36}s`});
  const lv=(cls,v,d,x0)=>el('line',{class:'lvl '+cls,x1:x0,x2:W,y1:y(v),y2:y(v),style:`animation-delay:${d}s`});
  const tEn=T0+DT*fillIdx;
  lv('en',EN,T0+DT*38,zx);lv('sl',SL,T0+DT*39,zx);lv('tp',TP,T0+DT*40,zx);
  cs.forEach((k,i)=>{
    const x=step*(i+1),up=k.c>=k.o;
    const gg=el('g',{class:'cd '+(up?'u':'d')+(i===fillIdx?' hl':''),style:`animation-delay:${T0+DT*i}s`});
    el('line',{x1:x,x2:x,y1:y(k.h),y2:y(k.l)},gg);
    const top=y(Math.max(k.o,k.c)),bot=y(Math.min(k.o,k.c));
    el('rect',{x:x-cw/2,y:top,width:cw,height:Math.max(1.2,bot-top)},gg);
    k.x=x;
  });
  const fx=cs[fillIdx].x;
  el('circle',{class:'ring',cx:fx,cy:y(EN),r:7,style:`animation-delay:${tEn+.15}s`});
  el('circle',{class:'ldot',cx:fx,cy:y(EN),r:4,style:`animation-delay:${tEn}s`});
  // html labels (crisp text regardless of aspect ratio)
  const pct=v=>(y(v)/H*100)+'%';
  const tag=(cls,txt,v,d)=>{const t=document.createElement('span');t.className='ctag '+cls;t.textContent=txt;t.style.top=pct(v);t.style.animationDelay=d+'s';tags.appendChild(t)};
  tag('tp','Take profit',TP,T0+DT*40+.2);tag('en','Entry',EN,T0+DT*38+.2);tag('sl','Stop loss',SL,T0+DT*39+.2);
  const z=document.createElement('span');z.className='ztag';z.textContent='Demand zone';z.style.left=((zx-X0)/(W-X0)*100+.6)+'%';z.style.top=pct(ZT);z.style.animationDelay=(T0+DT*36+.2)+'s';tags.appendChild(z);
  // crosshair (desktop only)
  if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!RM){
    const xv=document.getElementById('xv'),xh=document.getElementById('xhh');
    let tx=0,ty=0,cx=0,cy=0,raf=0;
    const loop=()=>{cx+=(tx-cx)*.22;cy+=(ty-cy)*.22;xv.style.transform=`translateX(${cx}px)`;xh.style.transform=`translateY(${cy}px)`;raf=Math.abs(tx-cx)+Math.abs(ty-cy)>.3?requestAnimationFrame(loop):0};
    document.querySelector('.hero').addEventListener('pointermove',e=>{const b=wrap.getBoundingClientRect();if(e.clientY<b.top||e.clientY>b.bottom){wrap.classList.remove('hov');return}
      const snap=Math.round((X0+(e.clientX-b.left)/b.width*(W-X0))/step-1);const i=Math.max(0,Math.min(N-1,snap));tx=(cs[i].x-X0)/(W-X0)*b.width;ty=e.clientY-b.top;wrap.classList.add('hov');if(!raf)raf=requestAnimationFrame(loop)});
    document.querySelector('.hero').addEventListener('pointerleave',()=>wrap.classList.remove('hov'));
  }
})();
})();
