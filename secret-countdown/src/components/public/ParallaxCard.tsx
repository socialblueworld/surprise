import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Transition,
  type TargetAndTransition,
  type ViewportOptions,
} from 'motion/react';

interface ParallaxCardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  tiltMax?: number;
  shiftMax?: number;
  glareOpacity?: number;
  ambientWindowTrack?: boolean;
  initial?: TargetAndTransition | boolean;
  animate?: TargetAndTransition;
  whileInView?: TargetAndTransition;
  viewport?: ViewportOptions;
  transition?: Transition;
}

export function ParallaxCard({
  children,
  className = '',
  style,
  tiltMax = 3.5,
  shiftMax = 5,
  glareOpacity = 0.08,
  ambientWindowTrack = true,
  initial,
  animate,
  whileInView,
  viewport,
  transition,
}: ParallaxCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const isHoveredRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const enabled = !shouldReduceMotion && !isCoarsePointer;

  // Normalized coordinates in [-1, 1] relative to card center (or viewport center for ambient)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  // Specular highlight position in [0, 100]%
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareAlpha = useMotionValue(0);

  const springConfig = { stiffness: 170, damping: 24, mass: 0.6 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothGlareX = useSpring(glareX, springConfig);
  const smoothGlareY = useSpring(glareY, springConfig);
  const smoothGlareAlpha = useSpring(glareAlpha, { stiffness: 200, damping: 28 });

  const rotateX = useTransform(smoothY, [-1, 1], [tiltMax, -tiltMax]);
  const rotateY = useTransform(smoothX, [-1, 1], [-tiltMax, tiltMax]);
  const translateX = useTransform(smoothX, [-1, 1], [-shiftMax, shiftMax]);
  const translateY = useTransform(smoothY, [-1, 1], [-shiftMax, shiftMax]);

  const glareBackground = useMotionTemplate`radial-gradient(420px circle at ${smoothGlareX}% ${smoothGlareY}%, rgba(255, 255, 255, ${smoothGlareAlpha}), transparent 65%)`;

  useEffect(() => {
    if (!enabled) {
      rawX.set(0);
      rawY.set(0);
      glareAlpha.set(0);
      return;
    }

    if (!ambientWindowTrack) return;

    const handleWindowPointerMove = (e: globalThis.PointerEvent) => {
      if (isHoveredRef.current) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const nx = Math.max(-1, Math.min(1, (e.clientX / vw) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (e.clientY / vh) * 2 - 1));
      // Gentle ambient depth across the scene when moving cursor elsewhere
      rawX.set(nx * 0.42);
      rawY.set(ny * 0.42);
    };

    const handleWindowBlur = () => {
      if (!isHoveredRef.current) {
        rawX.set(0);
        rawY.set(0);
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled, ambientWindowTrack, rawX, rawY, glareAlpha]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!enabled || !cardRef.current) return;
    isHoveredRef.current = true;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const nx = Math.max(-1, Math.min(1, px * 2 - 1));
    const ny = Math.max(-1, Math.min(1, py * 2 - 1));

    rawX.set(nx);
    rawY.set(ny);
    glareX.set(Math.max(0, Math.min(100, px * 100)));
    glareY.set(Math.max(0, Math.min(100, py * 100)));
    glareAlpha.set(glareOpacity);
  };

  const handlePointerLeave = () => {
    isHoveredRef.current = false;
    glareAlpha.set(0);
    if (!ambientWindowTrack) {
      rawX.set(0);
      rawY.set(0);
    }
  };

  return (
    <motion.div
      ref={cardRef}
      initial={initial}
      animate={animate}
      whileInView={whileInView}
      viewport={viewport}
      transition={transition}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
      style={{
        ...style,
        transformPerspective: 1100,
        rotateX: enabled ? rotateX : 0,
        rotateY: enabled ? rotateY : 0,
        x: enabled ? translateX : 0,
        y: enabled ? translateY : 0,
        transformStyle: 'preserve-3d',
        willChange: enabled ? 'transform' : undefined,
      }}
    >
      {enabled && glareOpacity > 0 && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-10"
          style={{ background: glareBackground }}
        />
      )}
      {children}
    </motion.div>
  );
}
