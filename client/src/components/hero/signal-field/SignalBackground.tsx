import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, type MotionValue } from 'framer-motion';
import { SceneErrorBoundary } from './SceneErrorBoundary';

const SignalFieldScene = lazy(() =>
  import('./SignalFieldScene').then((mod) => ({ default: mod.SignalFieldScene }))
);

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2')));
  } catch {
    return false;
  }
}

/** The original 2D gradient orb - kept as the fallback for reduced-motion,
 * no-WebGL, and any 3D scene failure (see SceneErrorBoundary), and as
 * what's shown while the 3D scene's chunk is still being fetched. */
function GradientOrbFallback({
  reduceMotion,
  orbX,
  orbY,
}: {
  reduceMotion: boolean;
  orbX: MotionValue<string> | number;
  orbY: MotionValue<string> | number;
}) {
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 h-[38rem] w-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.18] blur-[110px]"
      style={{
        background: 'radial-gradient(circle, var(--accent) 0%, var(--highlight) 55%, transparent 75%)',
        x: reduceMotion ? 0 : orbX,
        y: reduceMotion ? 0 : orbY,
      }}
      animate={reduceMotion ? {} : { scale: [1, 1.12, 1], opacity: [0.14, 0.22, 0.14] }}
      transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
    />
  );
}

/** Lightweight contour treatment for devices without WebGL, keeping the
 * signature visual without a canvas or a continuously repainted blur. */
function ContourFallback({ reduceMotion }: { reduceMotion: boolean }) {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <motion.div
      className="absolute -bottom-[24%] -left-[15%] h-[72%] w-[130%]"
      style={{
        background: 'repeating-radial-gradient(ellipse at 48% 106%, transparent 0 24px, color-mix(in srgb, var(--accent) 22%, transparent) 25px 26px, transparent 27px 44px)',
        maskImage: 'linear-gradient(to bottom, transparent 4%, black 46%, black 100%)',
      }}
      animate={reduceMotion ? {} : { x: ['-2%', '2%', '-2%'], y: ['0%', '-5%', '0%'], scale: [1, 1.03, 1] }}
      transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.div
      className="absolute -right-[25%] -top-[40%] size-[85%] rounded-full"
      style={{
        background: 'radial-gradient(ellipse, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)',
      }}
      animate={reduceMotion ? {} : { x: ['0%', '-6%', '0%'], y: ['0%', '5%', '0%'] }}
      transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
    />
  </div>;
}

/**
 * "The Array" - the Hero-only 3D background (see SignalFieldScene.tsx for
 * the actual scene). This wrapper is what makes it safe to ship: reduced-
 * motion and no-WebGL skip loading the 3D chunk entirely (falls back to
 * the plain 2D orb, no wasted fetch), any runtime failure degrades the
 * same way via SceneErrorBoundary, and the scene pauses its render loop
 * whenever the tab isn't visible.
 */
export function SignalBackground({
  reduceMotion,
  orbX,
  orbY,
}: {
  reduceMotion: boolean;
  orbX: MotionValue<string> | number;
  orbY: MotionValue<string> | number;
}) {
  const [webglOk, setWebglOk] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [inView, setInView] = useState(true);
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sceneRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(sceneRef.current);
    return () => observer.disconnect();
  }, [webglOk, reduceMotion]);

  useEffect(() => {
    if (!reduceMotion) setWebglOk(supportsWebGL());
  }, [reduceMotion]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const fallback = <GradientOrbFallback reduceMotion={reduceMotion} orbX={orbX} orbY={orbY} />;

  if (reduceMotion || !webglOk) {
    return <>{fallback}<ContourFallback reduceMotion={reduceMotion} /></>;
  }

  return (
    <div ref={sceneRef} className="absolute inset-0" aria-hidden="true">
    {fallback}
    <SceneErrorBoundary fallback={<ContourFallback reduceMotion={reduceMotion} />}>
      <Suspense fallback={<ContourFallback reduceMotion={reduceMotion} />}>
        <SignalFieldScene reduceMotion={reduceMotion} paused={hidden || !inView} />
      </Suspense>
    </SceneErrorBoundary>
    </div>
  );
}
