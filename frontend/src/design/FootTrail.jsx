import React, { useEffect, useRef } from 'react';

export default function FootTrail() {
  const ref = useRef(null);
  useEffect(() => {
    if (!window.ResizeObserver || !window.IntersectionObserver || !window.matchMedia) return;
    const canvas = ref.current;
    const footer = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const interactive = matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let visible = false, phase = 0, last = 0;
    let points = [], frame, width, height;
    let x = 0, y = 0, tx = 0, ty = 0, strength = 0, target = 0;
    function draw(time) {
      frame = null;
      if (!visible || !width) return;
      if (motion.matches && last) phase += Math.min(time-last,64)*.00048;
      last = time;
      const amplitude = motion.matches ? height*.044 : 0;
      const sin = Math.sin(phase), cos = Math.cos(phase);
      const slowSin = Math.sin(phase*.61), slowCos = Math.cos(phase*.61);
      x += (tx-x)*.14;
      y += (ty-y)*.14;
      strength += (target-strength)*.12;
      if (Math.abs(target-strength)<.002) strength = target;
      ctx.clearRect(0,0,width,height);
      ctx.fillStyle = '#12231e';
      for (const [a,b,r,opacity,depth,s,c,t,d] of points) {
        const wave = amplitude*((s*cos-c*sin)+.45*(t*slowCos+d*slowSin));
        const dx = a-x, dy = b+wave-y;
        const influence = strength * Math.max(0,1-(dx*dx+dy*dy)/24000)**2;
        ctx.globalAlpha = Math.min(1,opacity + influence*.32);
        ctx.beginPath();
        ctx.arc(a + dx*influence*.1 + (x/width-.5)*strength*depth*12,
          b + wave - influence*(9+depth*8),r*(1+influence*.35),0,Math.PI*2);
        ctx.fill();
      }
      if (motion.matches || strength!==target || (target && Math.hypot(tx-x,ty-y)>.25)) request();
    }
    function request() { frame ??= requestAnimationFrame(draw); }
    function build() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio,2);
      canvas.width = width*scale;
      canvas.height = height*scale;
      ctx.setTransform(scale,0,0,scale,0,0);
      points = [];
      const step = width<600 ? 4 : 5.7;
      for (let row=0;row<54;row++) {
        const z = row/53;
        const pitch = step*(.72+.6*z);
        for(let i=-Math.ceil(width/pitch/2)-3;i<=Math.ceil(width/pitch/2)+3;i++){
          const a = width/2 + i*pitch;
          const u = a/width;
          const peak = (c,s)=>Math.exp(-(((u-c)/s)**2));
          const ridge = .39*peak(.14+.18*z,.13) + .64*peak(.78-.24*z,.14)
            + .32*peak(1.04-.05*z,.12) + .12*Math.sin(14*u+7*z)+.045*Math.cos(32*u-6*z);
          const b = height*(.69+.56*z-ridge*(1-.23*z)+.08*Math.sin(z*10+u*5));
          const main = 9*u+4*z, secondary = 15*u-3*z;
          if(b<height*1.12+2) points.push([a,b,.65+.72*z,.21+.59*z,z,
            Math.sin(main),Math.cos(main),Math.sin(secondary),Math.cos(secondary)]);
        }
      }
      request();
    }
    function leave(){ target=0; request(); }
    function move(e){
      if (!interactive.matches || e.pointerType==='touch') return;
      const box = canvas.getBoundingClientRect();
      if(e.clientY<box.top) return leave();
      tx=e.clientX-box.left; ty=e.clientY-box.top;
      if(!strength){ x=tx; y=ty; }
      target=1; request();
    }
    const observer=new ResizeObserver(build);
    observer.observe(canvas);
    const visibility = new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting;
      last = 0;
      if (visible) request();
    });
    visibility.observe(canvas);
    function updateMotion(){
      if (!motion.matches) strength=target=0;
      last=0;
      request();
    }
    motion.addEventListener('change',updateMotion);
    footer.addEventListener('pointermove',move);
    footer.addEventListener('pointerleave',leave);
    interactive.addEventListener('change',leave);
    return ()=>{
      observer.disconnect();
      visibility.disconnect();
      motion.removeEventListener('change',updateMotion);
      cancelAnimationFrame(frame);
      footer.removeEventListener('pointermove',move);
      footer.removeEventListener('pointerleave',leave);
      interactive.removeEventListener('change',leave);
    };
  },[]);
  return <canvas className="foot-trail" aria-hidden="true" ref={ref}/>;
}
