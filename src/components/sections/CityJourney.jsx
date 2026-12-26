'use client';

import { useCallback, useRef, useState } from 'react';
import Image from 'next/image';
import useScene, { STACKED } from '@/lib/useScene';
import JourneyFilm from '@/components/visuals/JourneyFilm';

const CHAPTERS = [
  {
    city: 'Singapore', years: '2019 to 2026',
    body: 'A master’s in AI at SMU, then six years of putting models to work.',
    stops: [['Dentsu', 'ad spend prediction'], ['Micron', 'reinforcement learning for scheduling'], ['HPE', 'text-to-SQL and multi-agent systems']],
  },
  { city: 'July 2026', years: 'Singapore to Abu Dhabi', body: 'Seven years in one city, then a move west.' },
  { city: 'Abu Dhabi', years: '2026 to now', body: 'Applied AI Scientist at Inception42. We turn government policy into machine-readable rules, build the agents that work with them, and test every release before it ships.' },
  { city: 'Dubai', years: 'Down the road', body: 'I built Ishara for the Dubai Chamber’s Create AI Agents Championship. It helps Deaf residents talk to staff at a counter, and books interpreters.', link: { href: '/work/ishara', label: 'See how Ishara works' } },
];
const chapterAt = p => (p < 0.19 ? 0 : p < 0.26 ? null : p < 0.46 ? 1 : p < 0.55 ? null : p < 0.72 ? 2 : p < 0.8 ? null : 3);

export default function CityJourney() {
  const section = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [dusk, setDusk] = useState(false);
  const [ready, setReady] = useState(false);
  const { enabled, near, visible, progress, seek } = useScene(section, p => { setChapter(chapterAt(p)); setDusk(p > 0.5); });
  const onReady = useCallback(() => setReady(true), []);

  return (
    <section id="journey" className="journey" ref={section} data-dusk={dusk} data-scrim={chapter === null ? 'none' : dusk ? 'dark' : 'light'} aria-labelledby="journey-title">
      <h2 id="journey-title" className="sr-only">From Singapore to Abu Dhabi</h2>
      <div className="journey-stage">
        {enabled && near && (
          <div className="journey-canvas" data-ready={ready} aria-hidden="true">
            <JourneyFilm progress={progress} compact={matchMedia(STACKED).matches} visible={visible} onReady={onReady} />
          </div>
        )}
        <ol className="journey-chapters">
          {CHAPTERS.map((item, i) => (
            <li key={item.city}>
            <article data-active={chapter === i} onFocus={() => enabled && chapter !== i && seek([0.08, 0.36, 0.64, 0.92][i])}>
              <h3>{item.city}</h3>
              <p className="journey-years">{item.years}</p>
              <p>{item.body}</p>
              {item.stops && <dl>{item.stops.map(([name, work]) => <div key={name}><dt>{name}</dt><dd>{work}</dd></div>)}</dl>}
              {item.link && <a className="link" href={item.link.href}>{item.link.label}</a>}
            </article>
            {/* Single frames from the film, for visitors who do not get the film itself. */}
            <Image className="journey-still" src={`/journey/still-${i + 1}.webp`} alt="" width={1600} height={900} sizes="(max-width: 760px) 92vw, 50vw" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
