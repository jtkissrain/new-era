import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    if (startVal === endVal) return;

    setFlash(endVal > startVal ? 'up' : 'down');
    const duration = 380;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
        prevRef.current = endVal;
      }
    };

    frameId = requestAnimationFrame(tick);
    const timer = setTimeout(() => setFlash(null), 550);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      prevRef.current = endVal;
    };
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('zh-CN');

  const flashClass =
    flash === 'up'
      ? 'text-emerald-300'
      : flash === 'down'
        ? 'text-rose-300'
        : '';

  return (
    <span className={`tabular-nums transition-colors duration-300 ${flashClass} ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
