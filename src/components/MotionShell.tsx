import { LazyMotion, domAnimation, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { useReducedMotion } from './UI';

export default function MotionShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return <LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
  </LazyMotion>;
}
