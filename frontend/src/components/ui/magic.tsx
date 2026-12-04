import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { motion, useSpring, useTransform } from 'motion/react';
import { cn } from '../../lib/utils';

/**
 * Aceternity-inspired Spotlight Card with cursor-following radial glow
 */
export function SpotlightCard({
  children,
  className,
  onClick,
  spotlightColor = 'rgba(99, 102, 241, 0.13)',
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  spotlightColor?: string;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 dark:border-slate-800/90 dark:bg-[#0D1324]',
        onClick && 'cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:-translate-y-0.5 hover:shadow-md',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 45%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * MagicUI-inspired Animated Border Beam overlay
 */
export function BorderBeam({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] p-[1.5px]',
        className
      )}
      style={{
        WebkitMask:
          'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
      }}
    >
      <div className="animate-beam-spin absolute -inset-[100%] bg-[conic-gradient(from_0deg,transparent_0_290deg,#6366f1_325deg,#38bdf8_345deg,transparent_360deg)]" />
    </div>
  );
}

/**
 * MagicUI-inspired Spring Number Ticker
 */
export function NumberTicker({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const spring = useSpring(value, { mass: 0.7, stiffness: 85, damping: 18 });
  const display = useTransform(spring, (current) => {
    const formatted = Number(current).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${prefix}${formatted}${suffix}`;
  });

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span className={cn('tabular-nums', className)}>{display}</motion.span>;
}

/**
 * MagicUI-inspired Infinite Pause-on-Hover Marquee
 */
export function LiveMarquee({
  items,
  className,
}: {
  items: React.ReactNode[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative flex w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white/80 py-2 px-3 backdrop-blur-xs dark:border-slate-800/80 dark:bg-slate-900/60',
        className
      )}
    >
      <div className="animate-marquee flex shrink-0 items-center gap-6 pr-6">
        {items.map((item, idx) => (
          <div key={`a-${idx}`} className="flex items-center gap-2 text-xs whitespace-nowrap">
            {item}
          </div>
        ))}
        {items.map((item, idx) => (
          <div key={`b-${idx}`} className="flex items-center gap-2 text-xs whitespace-nowrap">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * DESIGN.md Dark Slate AI Command Panel with animated BorderBeam
 */
export function AICommandPanel({
  title,
  badge = 'GEMINI AI INSIGHT',
  children,
  className,
  actions,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#1E1B4B] p-5 text-slate-100 shadow-lg border border-slate-800',
        className
      )}
    >
      <BorderBeam />
      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-indigo-300">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            {badge}
          </div>
          {actions}
        </div>
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <div className="text-xs text-slate-300 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
