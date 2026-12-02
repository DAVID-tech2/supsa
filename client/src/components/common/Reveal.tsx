import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'fade';

interface RevealProps {
  children: React.ReactNode;
  direction?: RevealDirection;
  delayMs?: number;
  className?: string;
}

const HIDDEN_TRANSFORM: Record<RevealDirection, string> = {
  up: 'translate-y-6 opacity-0',
  down: '-translate-y-6 opacity-0',
  left: 'translate-x-6 opacity-0',
  right: '-translate-x-6 opacity-0',
  fade: 'opacity-0',
};

export const Reveal: React.FC<RevealProps> = ({
  children,
  direction = 'up',
  delayMs = 0,
  className = '',
}) => {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`transition-all duration-700 will-change-transform ${
        visible ? 'translate-x-0 translate-y-0 opacity-100' : HIDDEN_TRANSFORM[direction]
      } ${className}`}
    >
      {children}
    </div>
  );
};

