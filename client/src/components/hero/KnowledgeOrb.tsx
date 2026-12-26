import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

type Dot = { x: number; y: number; z: number; seed: number };
const dots: Dot[] = Array.from({ length: 780 }, (_, i) => {
  const y = 1 - (2 * (i + .5)) / 780;
  const r = Math.sqrt(1 - y*y);
  const phi = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(phi)*r, y, z: Math.sin(phi)*r, seed: (i * 17 % 97)/97 };
});

/** A lightweight rotating knowledge sphere, with actual perspective and
 * retrieval-like pulses. Canvas works without WebGL; no image/network asset. */
export function KnowledgeOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dark = theme === 'dark';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, frame = 0, visible = true;
    let mx = 0, my = 0, px = 0, py = 0;
    const colors = dark ? ['#73e2c4','#8c9bff','#60c4f3'] : ['#5146c9','#a751b3','#6a88d9'];
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      draw(performance.now());
    };
    function draw(now: number) {
      if (!width || !height || !ctx) return;
      const t = reduced.matches ? 0 : now * .00035;
      const cx = width/2, cy = height/2, radius = Math.min(width,height)*.335;
      px += (mx-px)*.045; py += (my-py)*.045;
      ctx.clearRect(0,0,width,height);
      // Ambient shell with restrained emissive edges.
      const glow = ctx.createRadialGradient(cx,cy,radius*.45,cx,cy,radius*1.3);
      glow.addColorStop(0, dark ? '#66d9ca05':'#5146c909');
      glow.addColorStop(.75, dark ? '#73e2c413':'#5146c91a');
      glow.addColorStop(1,'transparent');
      ctx.fillStyle = glow; ctx.fillRect(0,0,width,height);
      const ca = Math.cos(t+px*.28), sa = Math.sin(t+px*.28);
      const cb = Math.cos(.27+py*.2), sb = Math.sin(.27+py*.2);
      const projected = dots.map(d => {
        const wave = 1 + .04*Math.sin(d.y*10 + t*3 + d.x*4);
        const x = (d.x*ca + d.z*sa)*wave;
        const z0 = (-d.x*sa+d.z*ca)*wave;
        const y = d.y*cb-z0*sb, z = d.y*sb+z0*cb;
        const lens = 2.8/(2.8-z*.60);
        return { x:cx+x*radius*lens,y:cy+y*radius*lens,z,seed:d.seed };
      }).sort((a,b)=>a.z-b.z);
      // Three tilted orbital ellipses provide depth and a visual search path.
      for(let k=0;k<3;k++){
        ctx.save();ctx.translate(cx,cy);ctx.rotate(-.56+k*.58);
        ctx.strokeStyle=colors[k];ctx.lineWidth=1;ctx.globalAlpha=dark?.23:.18;
        ctx.beginPath();ctx.ellipse(0,0,radius*1.29,radius*(.36+k*.16),0,0,Math.PI*2);ctx.stroke();
        const angle=t*(1.4+k*.24)+k*2.1;
        ctx.globalAlpha=.85;ctx.fillStyle=colors[k];
        ctx.beginPath();ctx.arc(Math.cos(angle)*radius*1.29,Math.sin(angle)*radius*(.36+k*.16),3,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      for(const d of projected){
        const front=(d.z+1)/2;
        const pulse=Math.pow(Math.max(0,Math.sin(t*3.2+d.seed*6.28)),12);
        ctx.globalAlpha=(dark?.15:.18)+front*(dark?.64:.56)+pulse*.12;
        ctx.fillStyle=colors[Math.min(2,Math.floor(d.seed*3))];
        ctx.beginPath();ctx.arc(d.x,d.y,.65+front*1.25+pulse*.55,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    const loop = (time: number) => { frame=0; draw(time); if (visible&&!document.hidden&&!reduced.matches) frame=requestAnimationFrame(loop); };
    const sync = () => { if(frame)cancelAnimationFrame(frame);frame=0;draw(performance.now());if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop); };
    const onMove = (e: PointerEvent) => { const r=canvas.getBoundingClientRect();mx=(e.clientX-r.left)/Math.max(r.width,1)-.5;my=(e.clientY-r.top)/Math.max(r.height,1)-.5; };
    const onLeave = () => {mx=0;my=0;};
    const ro = new ResizeObserver(resize);ro.observe(canvas);
    const io = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});io.observe(canvas);
    canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerleave',onLeave);
    document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
    resize();sync();
    return ()=>{if(frame)cancelAnimationFrame(frame);ro.disconnect();io.disconnect();canvas.removeEventListener('pointermove',onMove);canvas.removeEventListener('pointerleave',onLeave);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);};
  },[theme]);
  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />;
}
