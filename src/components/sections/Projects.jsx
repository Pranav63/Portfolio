'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image, { getImageProps } from 'next/image';
import { ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { PROJECTS } from '@/data/portfolio';
import { CASE_STUDIES } from '@/data/caseStudies';
import useScene, { STACKED } from '@/lib/useScene';
import SceneBoundary from '@/components/visuals/SceneBoundary';

const LaptopScene = dynamic(() => import('@/components/visuals/LaptopScene'), { ssr: false });

const LEAD = PROJECTS.slice(0, 5);
const SCREENS = LEAD.map(({ proofs: [cover] }) => getImageProps({ src: cover.src, alt: '', width: 1920, height: 1200 }).props.src);

// Where the scene holds still, in stage progress: under the title, then once per project.
const HOLDS = [[0.04, 0.08], [0.155, 0.25], [0.34, 0.44], [0.53, 0.625], [0.715, 0.815], [0.905, 1]];
// Copy shows just inside the holds, so text and laptop agree; -1 is the title.
const chapterAt = p => { const at = HOLDS.findIndex(([from, to]) => p >= from - 0.02 && p < to + 0.015); return at < 0 ? (p < 0.1 ? -1 : null) : at - 1; };

export default function Projects() {
  const section = useRef(null);
  const corners = useRef(null);
  const handover = useRef(null);
  const [chapter, setChapter] = useState(-1);
  const { enabled, near, visible, progress, fail, seek } = useScene(section, p => setChapter(chapterAt(p)));

  // The laptop is WebGL, so an empty box takes the screen's place and name for
  // the page transition: the case-study cover then grows out of the laptop.
  const handOver = id => {
    const rect = enabled && corners.current?.();
    if (!rect) return;
    Object.assign(handover.current.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px', viewTransitionName: 'project-' + id });
  };

  return (
    <section id="projects" className="work" ref={section} data-live={enabled} aria-label="Selected work">
      <div className="work-stage">
        {enabled && near && (
          <div className="work-canvas" aria-hidden="true">
            <SceneBoundary onFailure={fail}>
              <LaptopScene progress={progress} holds={HOLDS} visible={visible} compact={innerWidth < 861 || matchMedia(STACKED).matches} screens={SCREENS} corners={corners} onFailure={fail} />
            </SceneBoundary>
          </div>
        )}
        <div ref={handover} className="work-handover" aria-hidden="true" />
        <header className="work-title" data-active={chapter === -1}>
          <h2>Selected work</h2>
          <p>Each case study covers what I measured, and what is still missing.</p>
        </header>
        {LEAD.map((project, index) => {
          const detail = CASE_STUDIES[project.id];
          const [name, kind] = project.title.split(': ');
          const [cover] = project.proofs;
          return (
            <article key={project.id} className="work-item" data-side={index % 2 ? 'right' : 'left'} data-active={chapter === index} onFocus={() => enabled && chapter !== index && seek((HOLDS[index + 1][0] + HOLDS[index + 1][1]) / 2)}>
              <Image className="work-still" src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(max-width: 860px) 92vw, 640px" />
              <div className="work-copy">
                <h3>{name}</h3>
                {kind && <p className="work-kind">{kind}</p>}
                <p className="work-lead">{project.subtitle}.</p>
                <p className="work-note">{detail.preview}.</p>
                <div className="work-actions">
                  <a className="button" href={'/work/' + project.id} onClick={() => handOver(project.id)} aria-label={'Read the ' + name + ' case study'}>Case study</a>
                  {project.live && <a className="button button--quiet" href={project.live} target="_blank" rel="noreferrer">{project.liveLabel ?? 'Live demo'} <ArrowUpRight aria-hidden="true" weight="bold" /></a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
