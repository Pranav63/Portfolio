import { useCallback, useRef, useState } from 'react';
import { ScrollTrigger, hasStage, useGSAP } from '@/lib/gsap';

// Portrait and narrow screens stack the copy above or below the scene (same rule as home.css).
export const STACKED = '(max-width: 760px), (max-aspect-ratio: 1)';

// Drives a sticky WebGL stage: `progress` (0-1) is a ref so scrolling never
// re-renders React, `near` mounts the canvas ahead of time, `visible` pauses it.
export default function useScene(section, onProgress) {
  const progress = useRef(0);
  const [state, setState] = useState({ enabled: false, near: false, visible: false });

  useGSAP(() => {
    if (!hasStage()) return undefined;
    setState(current => ({ ...current, enabled: true }));
    ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: self => { progress.current = self.progress; onProgress?.(self.progress); },
      onRefresh: self => { progress.current = self.progress; onProgress?.(self.progress); },
    });
    const observe = (key, rootMargin) => {
      const observer = new IntersectionObserver(([entry]) => {
        if (key === 'near' && !entry.isIntersecting) return;
        setState(current => ({ ...current, [key]: entry.isIntersecting }));
      }, { rootMargin });
      observer.observe(section.current);
      return () => observer.disconnect();
    };
    const stops = [observe('near', '120% 0px'), observe('visible', '0px')];
    return () => stops.forEach(stop => stop());
  }, { scope: section });

  // A lost or failed context drops the page back to its static layout.
  const fail = useCallback(() => {
    document.documentElement.classList.remove('stage');
    setState({ enabled: false, near: false, visible: false });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  // Keyboard focus landing on a chapter that is not showing scrolls to it.
  const seek = useCallback(at => requestAnimationFrame(() => {
    const { offsetTop, offsetHeight } = section.current;
    window.scrollTo({ top: offsetTop + at * (offsetHeight - innerHeight), behavior: 'instant' });
  }), [section]);

  return { ...state, progress, fail, seek };
}
