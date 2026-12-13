import type { ReactNode } from 'react';
export function AnimatedSection({ children, className = '', variant = 'default', id }: { children: ReactNode; className?: string; variant?: 'default' | 'surface' | 'hero'; index?: number; id?: string }) {
  return <section id={id} className={`relative scroll-mt-20 ${variant === 'surface' ? 'bg-surface/50' : ''} ${className}`}>{children}</section>;
}
