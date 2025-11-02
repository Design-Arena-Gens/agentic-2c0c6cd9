"use client";

import { RefObject, useEffect, useRef } from 'react';

export function Waveform({ levelRef, speaking }: { levelRef: RefObject<number>; speaking: boolean; }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0; let t = 0;

    const draw = () => {
      const w = (canvas.width = canvas.clientWidth * devicePixelRatio);
      const h = (canvas.height = 80 * devicePixelRatio);
      ctx.clearRect(0, 0, w, h);

      const level = Math.min(1, Math.max(0, levelRef.current ?? 0));
      const amp = speaking ? 0.45 : 0.22 + level * 0.55;

      ctx.beginPath();
      ctx.moveTo(0, h/2);
      for (let x = 0; x < w; x++) {
        const y = h/2 + Math.sin((x + t) * 0.02) * amp * h/4 * Math.sin((x + t) * 0.004);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(17,243,255,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();

      t += 2;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [levelRef, speaking]);

  return <canvas ref={ref} className="w-full h-20" />;
}
