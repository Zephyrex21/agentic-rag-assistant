import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useThemeColors } from './useThemeColors';

const PARTICLE_COUNT = 72;
const GROUP_COUNT = 12; // ~6 particles/group - small enough that a "lock"
// converges cleanly rather than reading as visual clutter.

/**
 * A soft radial-gradient sprite generated on an offscreen canvas - the
 * standard, well-established way to get round glowing points out of
 * THREE.PointsMaterial (which otherwise renders hard-edged squares)
 * without writing a custom fragment shader.
 */
function makeDotTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.65)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/** Smooth parallel contours instead of a triangulated wireframe.
 * Normal alpha blending keeps the light theme from washing out. */
function Terrain({ accent, highlight, bg, reduceMotion, isDark }: {
  accent: THREE.Color; highlight: THREE.Color; bg: THREE.Color; reduceMotion: boolean; isDark: boolean;
}) {
  const ref = useRef<THREE.LineSegments>(null);
  const rows = 25, segments = 88;
  const positions = useMemo(() => new Float32Array(rows * segments * 6), []);
  const colors = useMemo(() => new Float32Array(rows * segments * 6), []);
  useFrame(({ clock }) => {
    const geometry = ref.current?.geometry;
    if (!geometry) return;
    const t = reduceMotion ? 0 : clock.elapsedTime * 0.42;
    let offset = 0;
    for (let row = 0; row < rows; row++) {
      const z = -1 - row * 1.45;
      for (let segment = 0; segment < segments; segment++) {
        for (let edge = 0; edge < 2; edge++) {
          const x = ((segment + edge) / segments - 0.5) * 68;
          const wave = Math.sin(x * 0.17 + z * 0.16 + t) * 0.62 +
            Math.cos(x * 0.09 - z * 0.24 - t * 0.72) * 0.48;
          const crest = (wave + 1.1) / 2.2;
          const mix = (isDark ? 0.24 : 0.22) + crest * (isDark ? 0.42 : 0.26);
          const tint = Math.max(0, crest - 0.82) * 0.7;
          positions[offset] = x;
          positions[offset + 1] = -2.9 + wave;
          positions[offset + 2] = z;
          colors[offset] = bg.r + (accent.r - bg.r) * mix + (highlight.r - accent.r) * tint;
          colors[offset + 1] = bg.g + (accent.g - bg.g) * mix + (highlight.g - accent.g) * tint;
          colors[offset + 2] = bg.b + (accent.b - bg.b) * mix + (highlight.b - accent.b) * tint;
          offset += 3;
        }
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  });
  return <lineSegments ref={ref} frustumCulled={false}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      <bufferAttribute attach="attributes-color" args={[colors, 3]} />
    </bufferGeometry>
    <lineBasicMaterial vertexColors transparent opacity={isDark ? 0.72 : 0.7} depthWrite={false} toneMapped={false} />
  </lineSegments>;
}

/** The document-chunk particle field, plus the recurring "signal lock"
 * cycle: every few seconds a random small group brightens then fades back
 * to idle - an ambient, ongoing visualization of retrieval finding signal
 * in noise. Deliberately just the dots pulsing, no connecting lines - an
 * earlier version fanned thin beams out from each group's centroid, but
 * that read as a busy "line-cross" pattern rather than a clean pulse. */
function ParticleField({
  accent,
  highlight,
  bg,
  reduceMotion,
  isDark,
}: {
  accent: THREE.Color;
  highlight: THREE.Color;
  bg: THREE.Color;
  reduceMotion: boolean;
  isDark: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const dotTexture = useMemo(() => makeDotTexture(), []);
  useEffect(() => () => dotTexture.dispose(), [dotTexture]);

  const { positions, groups } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 3 + Math.random() * 9;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.25) * 6 + 1.2;
      positions[i * 3 + 2] = -2 - Math.random() * 11;
    }

    const order = Array.from({ length: PARTICLE_COUNT }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const groups: number[][] = Array.from({ length: GROUP_COUNT }, () => []);
    order.forEach((idx, n) => groups[n % GROUP_COUNT].push(idx));

    return { positions, groups };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const colorAttr = useMemo(() => new Float32Array(PARTICLE_COUNT * 3), []);
  const groupActivity = useRef<Float32Array>(new Float32Array(GROUP_COUNT));
  const groupColorRefs = useMemo(() => Array.from({ length: GROUP_COUNT }, () => accent.clone()), [accent]);
  const cycle = useRef({
    activeGroup: -1,
    phase: 'idle' as 'idle' | 'rising' | 'holding' | 'falling',
    phaseStart: 0,
    nextTrigger: 1.5,
  });

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const c = cycle.current;

    if (!reduceMotion) {
      if (c.phase === 'idle' && t >= c.nextTrigger) {
        c.activeGroup = Math.floor(Math.random() * GROUP_COUNT);
        c.phase = 'rising';
        c.phaseStart = t;
      } else if (c.phase === 'rising' && t - c.phaseStart > 0.7) {
        c.phase = 'holding';
        c.phaseStart = t;
      } else if (c.phase === 'holding' && t - c.phaseStart > 1.0) {
        c.phase = 'falling';
        c.phaseStart = t;
      } else if (c.phase === 'falling' && t - c.phaseStart > 1.1) {
        c.phase = 'idle';
        c.activeGroup = -1;
        c.nextTrigger = t + 2.5 + Math.random() * 3.5;
      }
    }

    const target = c.phase === 'rising' || c.phase === 'holding' ? 1 : 0;
    for (let g = 0; g < GROUP_COUNT; g++) {
      const goal = g === c.activeGroup ? target : 0;
      groupActivity.current[g] += (goal - groupActivity.current[g]) * 0.07;
      // Verification-amber tint during the "holding" beat specifically -
      // echoes the same cyan-then-amber sequence citations use elsewhere.
      const towardHighlight = g === c.activeGroup && c.phase === 'holding' ? 0.45 : 0;
      groupColorRefs[g].copy(accent).lerp(highlight, towardHighlight);
    }

    // Slow ambient drift for the whole field - alive even between locks.
    if (pointsRef.current) {
      pointsRef.current.rotation.y = reduceMotion ? 0 : Math.sin(t * 0.03) * 0.09;
      pointsRef.current.rotation.x = reduceMotion ? 0 : Math.cos(t * 0.025) * 0.03;
    }

    groups.forEach((idxs, g) => {
      const a = groupActivity.current[g];
      // Pulse by color rather than forcing high luminance or bloom.
      const boost = 1;
      idxs.forEach((idx) => {
        // Theme-aware dimming keeps the points readable without glare.
        const idleMix = isDark ? 0.6 : 0.72;
        const peakMix = 0.25;
        const mixed = idleMix + a * peakMix;
        colorAttr[idx * 3] = (bg.r + (groupColorRefs[g].r - bg.r) * mixed) * boost;
        colorAttr[idx * 3 + 1] = (bg.g + (groupColorRefs[g].g - bg.g) * mixed) * boost;
        colorAttr[idx * 3 + 2] = (bg.b + (groupColorRefs[g].b - bg.b) * mixed) * boost;
      });
    });

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.attributes.color as THREE.BufferAttribute | undefined;
      if (attr) attr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colorAttr, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.085}
        map={dotTexture}
        vertexColors
        transparent
        opacity={isDark ? 0.7 : 0.48}
        depthWrite={false}
        blending={THREE.NormalBlending}
        toneMapped={false}
        sizeAttenuation
      />
    </points>
  );
}

/** Subtle camera drift toward the cursor - the same depth cue the old 2D
 * orb had, just genuinely three-dimensional now. */
function CameraRig({ reduceMotion }: { reduceMotion: boolean }) {
  useFrame((state) => {
    if (reduceMotion) return;
    const { pointer, camera } = state;
    camera.position.x += (pointer.x * 1.1 - camera.position.x) * 0.02;
    camera.position.y += (1.2 - pointer.y * 0.5 - camera.position.y) * 0.02;
    camera.lookAt(0, 0.4, -6);
  });
  return null;
}

export function SignalFieldScene({ reduceMotion, paused }: { reduceMotion: boolean; paused: boolean }) {
  const { accent, highlight, bg, isDark } = useThemeColors();

  return (
    <Canvas
      dpr={[1, 1.25]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      camera={{ position: [0, 1.2, 6], fov: 45, near: 0.1, far: 60 }}
      frameloop={paused ? 'never' : 'always'}
    >
      {/* Fog near/far distance matters a lot here - the terrain mesh's
          center sits roughly 14 units from the camera (see Terrain's
          position below), so a fog range that ends much before that would
          fade the far/middle portion of the grid to nothing, leaving only
          the near edge (bottom of screen) visible - exactly the "mesh only
          visible at the bottom" bug this range is sized to avoid. */}
      <fog attach="fog" args={[bg, 8, 30]} />
      <Terrain accent={accent} highlight={highlight} bg={bg} reduceMotion={reduceMotion} isDark={isDark} />
      <ParticleField accent={accent} highlight={highlight} bg={bg} reduceMotion={reduceMotion} isDark={isDark} />
      <CameraRig reduceMotion={reduceMotion} />
    </Canvas>
  );
}
