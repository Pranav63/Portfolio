'use client';

import { useEffect, useRef } from 'react';

// Four path-traced shots, rendered ahead of time (scripts/journey) and played by scrolling.
// Neighbouring shots overlap, and the overlap is a crossfade.
const SHOTS = [['singapore', 0, 0.27], ['flight', 0.2, 0.55], ['abudhabi', 0.48, 0.8], ['dubai', 0.73, 1]];
const SETS = { wide: { count: 40, width: 1600, height: 900 }, tall: { count: 30, width: 780, height: 1560 } };
const KEEP = 9; // decoded frames held either side of the playhead
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export default function JourneyFilm({ progress, compact, visible, onReady }) {
  const canvas = useRef(null);
  const playing = useRef(visible);
  const wake = useRef(null);

  useEffect(() => { playing.current = visible; if (visible) wake.current?.(); }, [visible]);

  useEffect(() => {
    const kind = compact ? 'tall' : 'wide';
    const { count, width, height } = SETS[kind];
    const total = SHOTS.length * count;
    const files = new Array(total), frames = new Map(), decoding = new Set();
    const abort = new AbortController();
    const context = canvas.current.getContext('2d', { alpha: false });
    let raf = 0, last = 0, ready = false, at = progress.current, drawn = '';

    // Every sixteenth frame first, then the gaps, so any scroll position has something to show early.
    const steps = navigator.connection?.saveData ? [8, 4] : [16, 8, 4, 2, 1];
    const order = [...new Set(steps.flatMap(step => Array.from({ length: Math.ceil(total / step) }, (_, i) => i * step)))];
    const load = async () => {
      while (order.length && !abort.signal.aborted) {
        const i = order.shift();
        const url = `/journey/${kind}/${SHOTS[Math.floor(i / count)][0]}-${String(i % count).padStart(2, '0')}.avif`;
        try {
          const response = await fetch(url, { signal: abort.signal });
          if (response.ok) { files[i] = await response.blob(); wake.current(); }
        } catch { /* a missing frame falls back to its nearest neighbour */ }
      }
    };

    const decode = i => {
      if (frames.has(i) || decoding.has(i)) return;
      decoding.add(i);
      createImageBitmap(files[i]).then(bitmap => {
        if (abort.signal.aborted) return bitmap.close();
        frames.set(i, bitmap);
        drawn = '';
        wake.current();
      }, () => {}).finally(() => decoding.delete(i));
    };
    const nearest = (store, shot, frame) => {
      for (let d = 0; d < count; d++) for (const f of [frame - d, frame + d]) if (f >= 0 && f < count && store(shot * count + f)) return shot * count + f;
      return -1;
    };

    // The playhead heads for a whole frame, so a pause never rests on a blend of two.
    const layersAt = p => SHOTS.flatMap(([, from, to], shot) => {
      if (p < from || p > to) return [];
      const next = SHOTS[shot + 1]?.[1] ?? 2, previous = SHOTS[shot - 1]?.[2] ?? 0;
      return [{ shot, frame: clamp((p - from) / (to - from)) * (count - 1), alpha: shot && p < previous ? clamp((p - from) / (previous - from)) : 1, leaving: p > next ? (p - next) / (to - next) : 0 }];
    });

    const paint = (index, alpha, zoom) => {
      const bitmap = frames.get(index);
      if (!bitmap) return;
      const { width: w, height: h } = canvas.current;
      const scale = Math.max(w / width, h / height) * zoom;
      context.globalAlpha = alpha;
      context.drawImage(bitmap, (w - width * scale) / 2, (h - height * scale) / 2, width * scale, height * scale);
    };

    const tick = now => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const gap = progress.current - at;
      at = Math.abs(gap) < 0.0004 ? progress.current : at + gap * (1 - Math.exp(-dt * 8));
      const settled = at === progress.current;
      const layers = layersAt(at);

      const wanted = new Set();
      for (const { shot, frame } of layers) for (let f = Math.max(0, Math.floor(frame) - KEEP); f <= Math.min(count - 1, Math.ceil(frame) + KEEP); f++) if (files[shot * count + f]) wanted.add(shot * count + f);
      for (const { shot, frame } of layers) { const i = nearest(k => files[k], shot, Math.round(frame)); if (i >= 0) wanted.add(i); }
      for (const [i, bitmap] of frames) if (!wanted.has(i)) { bitmap.close(); frames.delete(i); }
      wanted.forEach(decode);

      const key = layers.map(l => [l.shot, settled ? Math.round(l.frame) : l.frame.toFixed(2), l.alpha.toFixed(2)]).join() + canvas.current.width;
      if (key !== drawn) {
        for (const { shot, frame, alpha, leaving } of layers) {
          const zoom = 1 + leaving * 0.06;
          const low = Math.floor(frame), mix = settled ? 0 : frame - low;
          const first = nearest(k => frames.has(k), shot, settled ? Math.round(frame) : low);
          if (first < 0) continue;
          paint(first, alpha, zoom);
          if (mix > 0.02 && first === shot * count + low) paint(first + 1, alpha * mix, zoom);
          if (!ready) { ready = true; onReady(); }
        }
        drawn = key;
      }
      if (playing.current) raf = requestAnimationFrame(tick);
    };
    wake.current = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const fit = () => {
      const { clientWidth, clientHeight } = canvas.current;
      const ratio = Math.min(devicePixelRatio, 2, Math.max(1, (width * 1.25) / clientWidth));
      canvas.current.width = Math.round(clientWidth * ratio);
      canvas.current.height = Math.round(clientHeight * ratio);
      drawn = '';
      wake.current();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(canvas.current);
    for (let i = 0; i < 6; i++) load();

    return () => {
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      frames.forEach(bitmap => bitmap.close());
    };
  }, [compact, onReady, progress]);

  return <canvas ref={canvas} />;
}
