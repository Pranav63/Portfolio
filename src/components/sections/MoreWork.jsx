'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { PROJECTS } from '@/data/portfolio';
import comparisons from '@/data/qlora-comparisons.json';
import { codeSwitchRatio, isEnglish } from '@/lib/codeSwitch';
import { gsap, hasMotion, useGSAP } from '@/lib/gsap';

// One saved prompt, both recorded answers. Only the opening words are shown.
const SAMPLE = comparisons[1];
const ANSWERS = [
  { label: 'Base model', ratio: codeSwitchRatio(SAMPLE.base), words: SAMPLE.base.replace(/[#*\n]+/g, ' ').trim().split(/\s+/).slice(0, 34) },
  { label: 'Fine-tuned', ratio: codeSwitchRatio(SAMPLE.finetuned), words: SAMPLE.finetuned.trim().split(/\s+/).slice(0, 34) },
];
const EARLIER = PROJECTS.slice(-2);
const CANDIDATES = Array.from({ length: 20 }, (_, i) => i);
const KEPT = [3, 8, 14];

export default function MoreWork() {
  const root = useRef(null);
  const [answer, setAnswer] = useState(1);
  const shown = ANSWERS[answer];

  useGSAP(() => {
    if (!hasMotion()) return;
    // Twenty passages arrive; the reranker keeps three and the rest step back.
    gsap.timeline({ scrollTrigger: { trigger: '.rerank', start: 'top 78%', once: true } })
      .from('.rerank span', { y: 26, scaleY: 0.2, duration: 0.6, ease: 'power3.out', stagger: 0.022 })
      .fromTo('.rerank span:not([data-kept])', { height: 96 }, { height: 62, duration: 0.8, ease: 'power3.inOut' }, 0.75)
      .fromTo('.rerank span[data-kept]', { height: 96 }, { height: 124, duration: 0.8, ease: 'power3.inOut' }, 0.75);
    gsap.fromTo('.tile-crop img', { y: 0, yPercent: -13.5 }, { y: 0, yPercent: -17, ease: 'none', scrollTrigger: { trigger: '.tile-crop', scrub: true } });
  }, { scope: root });

  return (
    <section className="more shell" ref={root} aria-labelledby="more-title">
      <h2 id="more-title" data-split>Three smaller experiments</h2>
      <div className="tiles">
        <article className="tile tile--qlora">
          <h3><a href="/work/qlora">Teaching a 3B model to mix Arabic and English like a Gulf office does</a></h3>
          <div className="answer" key={answer}>
            <p lang="ar" dir="rtl">{shown.words.map((word, i) => <span key={i} style={{ '--i': i }} data-en={isEnglish(word) || undefined}>{word} </span>)}…</p>
          </div>
          <div className="answer-foot">
            <div className="segmented" role="group" aria-label="Choose which model's answer to show" data-value={answer}>
              {ANSWERS.map((item, i) => <button key={item.label} type="button" aria-pressed={answer === i} onClick={() => setAnswer(i)}>{item.label}</button>)}
            </div>
            <p aria-live="polite"><strong>{shown.ratio}%</strong> English terms in this saved answer</p>
          </div>
        </article>

        <article className="tile tile--rag">
          <div className="rerank" aria-hidden="true">{CANDIDATES.map(i => <span key={i} data-kept={KEPT.includes(i) || undefined} />)}</div>
          <h3><a href="/work/rag-eval">Search finds twenty passages. The answer uses three.</a></h3>
          <p>A question-answering system over 73 AI papers that scores its own answers.</p>
        </article>

        <article className="tile tile--trading">
          <div className="tile-crop"><Image src="/project-proofs/trading-dashboard.png" alt="Pending paper trades, each with a reject and an approve button" width={1600} height={1000} sizes="(max-width: 860px) 200vw, 1200px" /></div>
          <h3><a href="/work/trading-agent">A trading agent that has to ask first</a></h3>
          <p>It reads the news and drafts a paper trade. A person approves each one.</p>
        </article>
      </div>
      <ul className="earlier" aria-label="Earlier research">
        {EARLIER.map(project => <li key={project.id}><a href={'/work/' + project.id}><span><Image src={project.proofs[0].src} alt="" width={1600} height={1000} sizes="(max-width: 860px) 92vw, 640px" /></span><h3>{project.title.split(': ')[0]}</h3><p>{project.subtitle}.</p></a></li>)}
      </ul>
    </section>
  );
}
