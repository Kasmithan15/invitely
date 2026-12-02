import { useEffect, useRef, useState } from 'react';

/* Canvas "wipe to reveal" used by Scratch Reveal and Misty Mirror.
   paint(ctx, w, h) draws the cover; dragging erases it with a soft brush.
   When enough is cleared (threshold) the cover fades away and onDone runs. */
export default function useWipe({ paint, brush = 30, threshold = 0.45, onDone, round = false, startDone = false, deps = [] }) {
  const canvas = useRef(null);
  const [done, setDone] = useState(startDone);
  const state = useRef({ down: false, last: null, checks: 0 });

  useEffect(() => {
    const c = canvas.current;
    if (!c) return undefined;
    const draw = () => {
      const r = c.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      paint(ctx, r.width, r.height);
    };
    draw();
    const ro = new ResizeObserver(() => { if (!done) draw(); });
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const cleared = () => {
    const c = canvas.current;
    const ctx = c.getContext('2d');
    const { width, height } = c;
    const data = ctx.getImageData(0, 0, width, height).data;
    let clear = 0;
    let total = 0;
    const step = Math.max(4, Math.round(Math.min(width, height) / 60));
    const cx = width / 2;
    const cy = height / 2;
    const r2 = (Math.min(width, height) / 2) ** 2;
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        if (round && (x - cx) ** 2 + (y - cy) ** 2 > r2) continue; // only the visible circle counts
        total += 1;
        if (data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] < 40) clear += 1;
      }
    }
    return total ? clear / total : 1;
  };

  const stroke = (from, to) => {
    const ctx = canvas.current.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (brush / 4)));
    for (let i = 0; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      const g = ctx.createRadialGradient(x, y, 0, x, y, brush);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.6, 'rgba(0,0,0,.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, brush, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const finish = () => {
    if (done) return;
    setDone(true);
    onDone?.();
  };

  const handlers = {
    onPointerDown: (e) => {
      if (done) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      state.current.down = true;
      const p = point(e);
      state.current.last = p;
      stroke(p, p);
    },
    onPointerMove: (e) => {
      if (!state.current.down || done) return;
      const p = point(e);
      stroke(state.current.last, p);
      state.current.last = p;
      state.current.checks += 1;
      if (state.current.checks % 8 === 0 && cleared() > threshold) finish();
    },
    onPointerUp: () => {
      state.current.down = false;
      if (!done && cleared() > threshold) finish();
    },
  };

  return { canvas, done, reveal: finish, handlers };
}
