'use client';

import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger, SplitText, hasMotion, useGSAP } from '@/lib/gsap';

// Page-wide motion. Sections opt in with attributes, so they stay server-rendered:
//   data-split   headline lines rise out of a mask
//   data-settle  a picture settles to full size as it scrolls in
export default function Motion() {
  useGSAP(() => {
    if (!hasMotion()) return undefined;

    const lenis = new Lenis({ lerp: 0.115, anchors: true });
    const frame = time => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(frame);
    gsap.ticker.lagSmoothing(0);
    // Dialogs lock the page; Lenis has to let go of the wheel at the same time.
    const lock = () => (document.querySelector('dialog[open]') ? lenis.stop() : lenis.start());
    const dialogs = new MutationObserver(lock);
    dialogs.observe(document.body, { subtree: true, attributeFilter: ['open'] });

    document.fonts.ready.then(() => {
      gsap.utils.toArray('[data-split]').forEach(element => {
        SplitText.create(element, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'split-line',
          autoSplit: true,
          onSplit: self => gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.15,
            ease: 'expo.out',
            stagger: 0.09,
            scrollTrigger: { trigger: element, start: 'top 88%', once: true },
          }),
        });
      });
      ScrollTrigger.refresh();
    });

    gsap.utils.toArray('[data-settle]').forEach(element => {
      gsap.from(element, {
        scale: 0.9,
        y: 70,
        ease: 'none',
        scrollTrigger: { trigger: element, start: 'top bottom', end: 'top 35%', scrub: 0.6 },
      });
    });

    return () => {
      dialogs.disconnect();
      gsap.ticker.remove(frame);
      lenis.destroy();
    };
  });
  return null;
}
