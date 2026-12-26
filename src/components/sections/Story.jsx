'use client';

import { useCallback, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import useScene, { STACKED } from '@/lib/useScene';
import SceneBoundary from '@/components/visuals/SceneBoundary';

const StoryScene = dynamic(() => import('@/components/visuals/StoryScene'), { ssr: false });

const CHAPTERS = [
  {
    id: 'chip', title: 'Same factory, more chips', place: 'Micron, 2022 to 2024',
    body: <>I trained a reinforcement learning agent to choose which wafer each machine should run next. <mark>Output rose 0.5%</mark>, worth <mark>$10M a year</mark>.</>,
  },
  {
    id: 'server', title: 'Ask the data in plain English', place: 'HPE, 2024 to 2026',
    body: <>My text-to-SQL platform answers <mark>more than 2,000 questions a week</mark>. A second agent watches Kubernetes clusters, and <mark>cut repair time by 70%</mark>.</>,
  },
  {
    id: 'phone', title: 'A chief of staff in your pocket', place: 'Inception42, 2026 to now',
    body: <>I work on the agent behind <mark>an AI chief of staff for iPhone</mark>, and on its release tests. It was built for H.E. Saif Saeed Ghobash, to report to <mark>H.H. the Crown Prince of Abu Dhabi</mark>.</>,
    note: 'Illustrated screen, no real product or data.',
  },
];
const chapterAt = p => (p < 0.13 ? null : p < 0.33 ? 0 : p < 0.42 ? null : p < 0.625 ? 1 : p < 0.855 ? null : 2);

// Picks up where the hero ends, inside one chip, and pulls back three times.
export default function Story() {
  const section = useRef(null);
  const [chapter, setChapter] = useState(null);
  const [ready, setReady] = useState(false);
  const { enabled, near, visible, progress, fail } = useScene(section, p => setChapter(chapterAt(p)));
  const onReady = useCallback(() => setReady(true), []);

  return (
    <section className="story" ref={section} data-ready={ready} aria-labelledby="story-title">
      <h2 id="story-title" className="sr-only">From chips to servers to phones</h2>
      <div className="story-stage">
        {enabled && near && (
          <div className="story-canvas" aria-hidden="true">
            <SceneBoundary onFailure={fail}>
              <StoryScene progress={progress} compact={matchMedia(STACKED).matches} visible={visible} onReady={onReady} onFailure={fail} />
            </SceneBoundary>
          </div>
        )}
        {CHAPTERS.map((item, i) => (
          <article key={item.id} className="story-item" data-id={item.id} data-active={chapter === i}>
            {/* Frames saved from the 3D scene, for visitors who do not get the scene itself. */}
            <Image className="story-still" src={`/story/${item.id}.webp`} alt="" width={1400} height={1050} sizes="(max-width: 760px) 92vw, 50vw" />
            <div className="story-copy">
              <h3>{item.title}</h3>
              <p className="story-place">{item.place}</p>
              <p>{item.body}</p>
              {item.note && <p className="story-note">{item.note}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
