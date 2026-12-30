'use client';

import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface MagneticProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

export default function Magnetic({ children, strength = 0.3, className = '' }: MagneticProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;

      const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      let box: DOMRect | null = null;

      const enter = () => {
        box = el.getBoundingClientRect();
      };
      const move = (e: PointerEvent) => {
        if (!box) box = el.getBoundingClientRect();
        xTo((e.clientX - (box.left + box.width / 2)) * strength);
        yTo((e.clientY - (box.top + box.height / 2)) * strength);
      };
      const leave = () => {
        box = null;
        xTo(0);
        yTo(0);
      };

      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointerenter', enter);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: ref }
  );

  return (
    <span ref={ref} className={`inline-block will-change-transform ${className}`}>
      {children}
    </span>
  );
}
