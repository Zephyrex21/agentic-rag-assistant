import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Layers3, Search, ShieldCheck, GitCompareArrows, FileText } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { Pose } from './orbScene';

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
    let disposed = false;
    let frame = 0;
    let lastSize = 0;
    const pose: Pose = { time: 0, x: 0, y: 0, rank: Number(stage === 1),
      compare: Number(stage === 2), synthesize: Number(stage === 3), verify: Number(stage === 4) };

    // Each stage is rendered once at its native size. The idle motion is a
    // compositor transform in CSS, not shadow-heavy full-frame canvas work.
    // Load the rasterizer separately so the headline can paint immediately.
    const renderer = import('./orbScene');
    const paint = () => {
      const size = el.clientWidth;
      if (!size || lastSize === size || document.hidden) return;
      lastSize = size;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        void renderer.then(({ drawScene }) => {
          if (disposed || document.hidden) return;
          const pixels = Math.min(900, Math.round(size * Math.min(size < 440 ? 1 : 1.35, window.devicePixelRatio || 1)));
          el.width = el.height = pixels;
          ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
          drawScene(ctx, size, theme === 'dark', pose);
        });
      });
    };
    const resume = () => { if (!document.hidden) { lastSize = 0; paint(); } };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(paint);
    if (ro) ro.observe(el);
    else window.addEventListener('resize', paint);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting) paint();
    });
    observer?.observe(el);
    document.addEventListener('visibilitychange', resume);
    paint();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      ro?.disconnect();
      observer?.disconnect();
      window.removeEventListener('resize', paint);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [stage, theme]);

  const next = (stage + 1) % stages.length;
  return (
    <figure className="signal-scene" aria-label="How retrieval works">
      <button type="button" className="scene-art" onClick={() => setStage(next)}
        onPointerMove={event => {
          if (still || event.pointerType !== 'mouse') return;
          const bounds = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty('--scene-x', `${(event.clientX - bounds.left - bounds.width / 2) / Math.max(bounds.width, 1) * 12}px`);
          event.currentTarget.style.setProperty('--scene-y', `${(event.clientY - bounds.top - bounds.height / 2) / Math.max(bounds.height, 1) * 12}px`);
        }} onPointerLeave={event => { event.currentTarget.style.removeProperty('--scene-x'); event.currentTarget.style.removeProperty('--scene-y'); }}
        aria-label={`Show next step: ${stages[next].title}`}>
        <canvas className="scene-canvas block size-full touch-pan-y" data-motion={inView && !still} ref={canvas} aria-hidden="true" />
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

