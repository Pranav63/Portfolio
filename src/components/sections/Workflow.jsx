'use client';

import { useRef, useState } from 'react';
import { gsap, hasMotion, useGSAP } from '@/lib/gsap';

// Four steps on one line. Scrolling past fills the line; choosing a step
// explains it.
export default function Workflow({ steps, notes }) {
  const root = useRef(null);
  const [step, setStep] = useState(0);

  useGSAP(() => {
    if (!hasMotion()) return;
    gsap.from('.workflow-line i', {
      scaleX: 0,
      ease: 'none',
      scrollTrigger: { trigger: root.current, start: 'top 62%', end: 'top 12%', scrub: 0.5 },
    });
  }, { scope: root });

  return (
    <section className="workflow shell" ref={root} aria-labelledby="workflow-title">
      <h2 id="workflow-title" className="section-title" data-split>How it works</h2>
      <div className="workflow-line" aria-hidden="true"><i /></div>
      <ol>
        {steps.map((label, i) => (
          <li key={label} data-active={step === i}>
            <button type="button" aria-expanded={step === i} onClick={() => setStep(i)}>{label}</button>
            <div className="workflow-note"><p>{notes[i]}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
