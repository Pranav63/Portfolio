'use client';

import { useCallback, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getImageProps } from 'next/image';
import { ArrowDownIcon as ArrowDown } from '@phosphor-icons/react/dist/ssr/ArrowDown';
import { gsap, ScrollTrigger, SplitText, hasMotion, useGSAP } from '@/lib/gsap';
import useScene, { STACKED } from '@/lib/useScene';

const HeroScene = dynamic(() => import('@/components/visuals/HeroScene'), { ssr: false });

// Stills of the wafer, for the moment before the scene is ready and for visitors who do not get it.
const still = (src, width, height) => getImageProps({ src, width, height, alt: '', sizes: '100vw' }).props.srcSet;
const WIDE = still('/wafer-wide.webp', 2250, 1350), TALL = still('/wafer-tall.webp', 1350, 1950);

export default function Hero() {
  const root = useRef(null);
  const name = useRef(null);
  // Written by the timeline, read by the scene on every frame.
  const state = useRef({ zoom: 0, tilt: 0, lift: 0, alive: 1 });
  const [live, setLive] = useState(false);
  const { enabled, visible, fail } = useScene(root);
  const onReady = useCallback(() => setLive(true), []);
  const onFailure = useCallback(() => { setLive(false); fail(); }, [fail]);

  useGSAP(() => {
    if (!hasMotion()) return;
    const text = SplitText.create('.hero-statement p', { type: 'words', aria: 'none' });
    gsap.set(text.words, { opacity: 0.22 });

    // The camera rises over the wafer, reads the statement there, then dives into one chip.
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
    })
      .to('.hero-foot', { autoAlpha: 0, y: -24, duration: 0.08 }, 0)
      .to('.hero-name', { yPercent: -70, autoAlpha: 0, duration: 0.16, ease: 'power1.in' }, 0)
      .to(state.current, { lift: 1, duration: 0.16, ease: 'power1.in' }, 0)
      .to(state.current, { tilt: 1, duration: 0.46, ease: 'sine.inOut' }, 0)
      .to(state.current, { zoom: 0.36, duration: 0.36, ease: 'sine.in' }, 0)
      .to(state.current, { zoom: 0.46, duration: 0.42 }, 0.36)
      .to(state.current, { zoom: 1, duration: 0.2, ease: 'power2.inOut' }, 0.78)
      .fromTo('.hero-shade', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.28)
      .fromTo('.hero-statement', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.33)
      .to(text.words, { opacity: 1, duration: 0.04, stagger: 0.3 / text.words.length }, 0.37)
      .to('.hero-shade, .hero-statement', { autoAlpha: 0, duration: 0.06 }, 0.76)
      .to(state.current, { alive: 0, duration: 0.18 }, 0.78)
      .to({}, { duration: 0.02 });
    ScrollTrigger.create({
      trigger: root.current, start: 'top top', end: 'bottom bottom',
      onToggle: self => { root.current.dataset.done = !self.isActive && self.progress === 1; },
    });
  }, { scope: root });

  return (
    <section id="hero" className="hero" ref={root} data-live={live}>
      <div className="hero-stage">
        <picture className="hero-still">
          <source media={STACKED} srcSet={TALL} sizes="110vw" />
          <img srcSet={WIDE} sizes="100vw" src="/wafer-wide.webp" alt="" fetchPriority="high" />
        </picture>
        {enabled && (
          <div className="hero-canvas" aria-hidden="true">
            <HeroScene name={name} state={state.current} visible={visible} onReady={onReady} onFailure={onFailure} />
          </div>
        )}
        <h1 className="hero-name" ref={name}>
          <span className="hero-word"><span>Pranav</span></span>{' '}
          <span className="hero-word"><span>Arora</span></span>
        </h1>
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-foot">
          <p>Applied AI Scientist at Inception42 in Abu Dhabi. I build AI agents, and the evaluations that decide whether they ship.</p>
          <div className="hero-actions">
            <a className="button" href="#projects">See the work <ArrowDown aria-hidden="true" weight="bold" /></a>
            <a className="button button--quiet" href="/Pranav_Arora.pdf" target="_blank" rel="noreferrer">Résumé</a>
          </div>
        </div>
        <div className="hero-statement" id="about">
          <p>I&apos;ve spent six years moving machine learning out of notebooks and into places where people depend on it: ad budgets at Dentsu, wafer fabs at Micron, enterprise platforms at HPE. Now I build and evaluate agentic AI at Inception42.</p>
          <a className="link link--light" href="/about">Background and experience</a>
        </div>
      </div>
    </section>
  );
}
