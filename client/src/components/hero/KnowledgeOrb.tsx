import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Layers3, Search, ShieldCheck, GitCompareArrows, FileText } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { drawScene, type Pose } from './orbScene';

const stages = [
  { title: 'Search', icon: Search, detail: 'Find passages by keyword and meaning.' },
  { title: 'Rank', icon: Layers3, detail: 'Bring the most relevant passages to the top.' },
  { title: 'Compare', icon: GitCompareArrows, detail: 'Align evidence and identify differences across documents.' },
  { title: 'Synthesize', icon: FileText, detail: 'Combine relevant findings into a cited answer.' },
  { title: 'Verify', icon: ShieldCheck, detail: 'Check claims against the cited passages.' },
];

export function KnowledgeOrb() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const [stage, setStage] = useState(0);
  const [inView, setInView] = useState(true);
  const reduced = useReducedMotion();
  const still = !!reduced;
  const pose = useRef<Pose>({ time: 0, x: 0, y: 0, rank: 0, compare: 0, synthesize: 0, verify: 0 });

  // Each manual selection restarts the stage timer. Offscreen or hidden
  // pages do no unnecessary animation work. Reduced motion remains manual.
  useEffect(() => {
    if (still || !inView) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => setStage((s) => (s + 1) % stages.length), 4600);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [stage, still, inView]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!ctx || !el) return;
    const current = pose.current;
    const rank = Number(stage === 1);
    const compare = Number(stage === 2);
    const synthesize = Number(stage === 3);
    const verify = Number(stage === 4);
    let x = 0, y = 0, frame = 0, last = 0, size = 0;
    let visible = true;
    const paint = () => {
      if (size > 0) drawScene(ctx, size, theme === 'dark', current);
    };
    const tick = (now: number) => {
      if (!visible || document.hidden || still) return;
      frame = requestAnimationFrame(tick);
      const elapsed = now - last;
      // Limit raster work on high refresh displays and smaller devices.
      if (elapsed < (size < 440 ? 32 : 23)) return;
      last = now;
      const dt = Math.min(elapsed, 60) / 1000;
      const ease = 1 - Math.exp(-dt * 5.6);
      current.time += dt * (theme === 'dark' ? .84 : .7);
      current.x += (x - current.x) * ease;
      current.y += (y - current.y) * ease;
      current.rank += (rank - current.rank) * ease;
      current.compare += (compare - current.compare) * ease;
      current.synthesize += (synthesize - current.synthesize) * ease;
      current.verify += (verify - current.verify) * ease;
      paint();
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (still) {
        current.rank = rank;
        current.compare = compare;
        current.synthesize = synthesize;
        current.verify = verify;
      }
      paint();
      if (visible && !document.hidden && !still) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      size = el.clientWidth;
      const pixels = Math.min(1152, Math.round(size * Math.min(2, window.devicePixelRatio || 1)));
      el.width = el.height = pixels;
      if (size) ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
      paint();
    };
    const move = (e: PointerEvent) => {
      const bounds = el.getBoundingClientRect();
      const limit = (n: number) => Math.min(.55, Math.max(-.55, n));
      x = limit((e.clientX - bounds.left) / bounds.width - .5);
      y = limit((e.clientY - bounds.top) / bounds.height - .5);
    };
    const reset = () => { x = y = 0; };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      setInView(visible);
      sync();
    });
    if (ro) ro.observe(el);
    else window.addEventListener('resize', resize);
    observer?.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointercancel', reset);
    document.addEventListener('visibilitychange', sync);
    resize();
    sync();
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      observer?.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
      el.removeEventListener('pointercancel', reset);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [stage, still, theme]);

  const next = (stage + 1) % stages.length;
  return (
    <figure className="signal-scene" aria-label="How retrieval works">
      <button type="button" className="scene-art" onClick={() => setStage(next)}
        aria-label={`Show next step: ${stages[next].title}`}>
        <canvas className="block size-full touch-pan-y" ref={canvas} aria-hidden="true" />
      </button>
      <div className="relative flex items-center justify-center">
        <div className="stage-switch" role="group" aria-label="Retrieval stage">
          {stages.map(({ title, icon: Icon }, i) => (
            <button type="button" key={title} aria-pressed={stage === i}
              onClick={() => setStage(i)}>
              <Icon size={15} aria-hidden="true" />{title}
            </button>
          ))}
        </div>

      </div>
      <figcaption className="mt-3 text-center text-[13px] text-ink-muted">
        <span key={stage} className="demo-reveal block">{stages[stage].detail}</span>
      </figcaption>
    </figure>
  );
}

