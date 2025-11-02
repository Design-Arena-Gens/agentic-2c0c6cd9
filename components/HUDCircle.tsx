"use client";

import { RefObject, useEffect, useRef } from 'react';

export function HUDCircle({ listening, speaking, levelRef }: { listening: boolean; speaking: boolean; levelRef: RefObject<number>; }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0; let t = 0;

    const draw = () => {
      const w = (canvas.width = 480);
      const h = (canvas.height = 480);
      ctx.clearRect(0, 0, w, h);

      const centerX = w / 2;
      const centerY = h / 2;
      const baseR = 150;

      // background ring
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseR + 40, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(17,243,255,0.15)';
      ctx.lineWidth = 6;
      ctx.stroke();

      const level = Math.min(1, Math.max(0, levelRef.current ?? 0));
      const pulse = listening ? 12 + level * 28 : speaking ? 20 + (Math.sin(t/8)+1)*12 : 10;

      // main ring
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseR + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(17,243,255,0.65)';
      ctx.lineWidth = 4;
      ctx.shadowBlur = 18;
      ctx.shadowColor = 'rgba(17,243,255,0.65)';
      ctx.stroke();
      ctx.shadowBlur = 0;

      // inner dots
      const dots = 64;
      for (let i = 0; i < dots; i++) {
        const ang = (i / dots) * Math.PI * 2 + t / 50;
        const r = baseR - 14 + Math.sin(i + t/14) * 6;
        const x = centerX + Math.cos(ang) * r;
        const y = centerY + Math.sin(ang) * r;
        const size = 2 + ((i % 8 === 0) ? 2 : 0) + (listening ? level*2 : speaking ? 1.5 : 0);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(155,92,255,0.85)' : 'rgba(17,243,255,0.85)';
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // center glow
      const grd = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, baseR);
      grd.addColorStop(0, 'rgba(17,243,255,0.12)');
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseR, 0, Math.PI * 2);
      ctx.fill();

      t += 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [listening, speaking, levelRef]);

  return (
    <div className="relative">
      <canvas ref={canvasRef} className="hud-ring rounded-full" style={{ width: 480, height: 480 }} />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-hud-ring text-3xl font-semibold tracking-wide">JARVIS</div>
          <div className="text-white/70 mt-1 text-sm">{listening ? 'Listening?' : (speaking ? 'Speaking?' : 'Say ?Hey Jarvis?')}</div>
        </div>
      </div>
    </div>
  );
}
