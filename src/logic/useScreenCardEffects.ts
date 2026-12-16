import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { RefObject } from 'react';

gsap.registerPlugin(useGSAP);

export function useScreenCardEffects(
  containerRef: RefObject<HTMLElement | HTMLDivElement | null>,
  deps: unknown[] = []
): void {
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;
      if (document.documentElement.classList.contains('low-data-mode')) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const rawTargets = Array.from(
          root.querySelectorAll<HTMLElement>(
            ':scope > .rounded-2xl, :scope > section, :scope > form, :scope > .grid > .rounded-2xl, :scope > .space-y-6 > .rounded-2xl, :scope > .space-y-4 > .rounded-2xl, :scope .pr-card-anim'
          )
        );

        const seen = new Set<HTMLElement>();
        const targets: HTMLElement[] = [];
        for (const el of rawTargets) {
          if (!seen.has(el)) {
            seen.add(el);
            targets.push(el);
          }
        }

        if (targets.length === 0) return;

        gsap.fromTo(
          targets,
          {
            y: 16,
            scale: 0.986,
            opacity: 0,
          },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.44,
            stagger: { amount: Math.min(0.28, targets.length * 0.045), from: 'start' },
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: deps }
  );
}
