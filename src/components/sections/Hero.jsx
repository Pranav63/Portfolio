'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { ArrowDownIcon as ArrowDown } from '@phosphor-icons/react/dist/ssr/ArrowDown';
import { gsap, SplitText, hasMotion, useGSAP } from '@/lib/gsap';

// Where the head sits inside the 2:3 portrait, as fractions of its width and height.
// home.css uses the same two numbers in .hero-figure.
const HEAD_X = 0.684;
const HEAD_TOP = 0.2456;

// The portrait geometry once the photograph fills the screen: it covers the
// viewport, keeps the head near the top, and leaves the left side for the text.
function worldRect() {
  const { innerWidth: vw, innerHeight: vh } = window;
  const width = Math.max(vw, vh * 0.86);
  const height = width * 1.5;
  return {
    width,
    left: gsap.utils.clamp(vw - width, 0, vw / 2 - HEAD_X * width),
    top: gsap.utils.clamp(vh - height, 0, vh * 0.12 - HEAD_TOP * height),
  };
}

export default function Hero() {
  const root = useRef(null);
  const figure = useRef(null);

  useGSAP(() => {
    if (!hasMotion()) return undefined;
    const from = () => figure.current;
    const text = SplitText.create('.hero-statement p', { type: 'words', aria: 'none' });
    gsap.set(text.words, { opacity: 0.22 });

    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
    });
    timeline
      .to('.hero-foot', { autoAlpha: 0, y: -24, duration: 0.12 }, 0)
      .to(figure.current, {
        x: () => worldRect().left - from().offsetLeft,
        y: () => worldRect().top - from().offsetTop,
        scale: () => worldRect().width / from().offsetWidth,
        duration: 0.5,
        ease: 'power1.inOut',
      }, 0)
      .fromTo('.hero-world', { clipPath: 'inset(45% 19% 43% 62% round 160px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.48, ease: 'power2.inOut' }, 0.02)
      .to('.hero-word--first', { xPercent: -16, duration: 0.4 }, 0)
      .to('.hero-word--last', { xPercent: 16, duration: 0.4 }, 0)
      .fromTo('.hero-shade', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.46)
      .fromTo('.hero-statement', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.5)
      .to(text.words, { opacity: 1, duration: 0.05, stagger: 0.36 / text.words.length }, 0.54)
      .to({}, { duration: 0.08 });

    if (!matchMedia('(pointer: fine)').matches) return undefined;
    const nameX = gsap.quickTo('.hero-name', 'x', { duration: 1.1, ease: 'power3' });
    const drift = gsap.quickTo('.hero-drift', 'x', { duration: 1.1, ease: 'power3' });
    const move = event => {
      const offset = event.clientX / innerWidth - 0.5;
      nameX(offset * 26);
      drift(offset * -12);
    };
    root.current.addEventListener('pointermove', move);
    const element = root.current;
    return () => element.removeEventListener('pointermove', move);
  }, { scope: root });

  return (
    <section id="hero" className="hero" ref={root}>
      <div className="hero-stage">
        <h1 className="hero-name">
          <span className="hero-word hero-word--first"><span>Pranav</span></span>{' '}
          <span className="hero-word hero-word--last"><span>Arora</span></span>
        </h1>
        <div className="hero-drift">
          <div className="hero-figure" ref={figure}>
            <div className="hero-world" aria-hidden="true">
              <Image src="/pranav-portrait.jpg" alt="" fill sizes="100vw" loading="eager" />
            </div>
            <Image className="hero-cutout" src="/pranav-portrait-cutout.webp" alt="Pranav Arora, smiling, in sunglasses and a black jacket embroidered with flowers" fill sizes="(max-width: 760px) 190vw, 110vw" priority />
          </div>
        </div>
        <div className="hero-foot">
          <p>Applied AI Scientist at Inception42 in Abu Dhabi. I build AI agents, and the evaluations that decide whether they ship.</p>
          <div className="hero-actions">
            <a className="button" href="#projects">See the work <ArrowDown aria-hidden="true" weight="bold" /></a>
            <a className="button button--quiet" href="/Pranav_Arora.pdf" target="_blank" rel="noreferrer">Résumé</a>
          </div>
        </div>
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-statement" id="about">
          <p>I&apos;ve spent six years moving machine learning out of notebooks and into places where people depend on it: ad budgets at Dentsu, wafer fabs at Micron, enterprise platforms at HPE. Now I build and evaluate agentic AI at Inception42.</p>
          <a className="link link--light" href="/about">Background and experience</a>
        </div>
      </div>
    </section>
  );
}
