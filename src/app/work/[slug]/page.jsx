import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import Navigation from '@/components/ui/Navigation';
import Footer from '@/components/ui/Footer';
import Workflow from '@/components/sections/Workflow';
import Evidence from '@/components/sections/Evidence';
import QloraComparison from '@/components/sections/QloraComparison';
import { PROJECTS } from '@/data/portfolio';
import { CASE_STUDIES } from '@/data/caseStudies';

export const dynamicParams = false;
export function generateStaticParams() { return PROJECTS.map(project => ({ slug: project.id })); }

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = PROJECTS.find(item => item.id === slug);
  if (!project) return {};
  const title = project.title + ' | Pranav Arora';
  const url = '/work/' + project.id;
  return { title, description: project.description, alternates: { canonical: url }, openGraph: { title, description: project.description, type: 'article', url, images: [{ url: project.proofs[0].src, alt: project.proofs[0].alt }] }, twitter: { card: 'summary_large_image', title, description: project.description, images: [project.proofs[0].src] } };
}

export default async function WorkPage({ params }) {
  const { slug } = await params;
  const index = PROJECTS.findIndex(item => item.id === slug);
  if (index < 0) notFound();
  const project = PROJECTS[index];
  const detail = CASE_STUDIES[project.id];
  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const [cover, ...proofs] = project.proofs;
  const [name, kind] = project.title.split(': ');
  const [nextName] = next.title.split(': ');
  const nextCover = next.proofs[0];
  return (
    <>
      <Navigation />
      <main id="main" className="case">
        <header className="page-head shell">
          <h1 className="page-title"><span>{name}</span></h1>
          {kind && <p className="case-kind">{kind}</p>}
          <p>{project.subtitle}.</p>
          <div className="case-actions">
            {project.live && <a className="button" href={project.live} target="_blank" rel="noreferrer">{project.liveLabel ?? 'Live demo'} <ArrowUpRight aria-hidden="true" weight="bold" /></a>}
            {project.github && <a className={'button' + (project.live ? ' button--quiet' : '')} href={project.github} target="_blank" rel="noreferrer">Source on GitHub <ArrowUpRight aria-hidden="true" weight="bold" /></a>}
          </div>
        </header>

        <figure className="case-cover shell">
          <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(max-width: 1480px) 92vw, 1340px" priority style={{ viewTransitionName: 'project-' + project.id }} />
          <figcaption>{cover.caption}</figcaption>
        </figure>

        <section className="case-brief shell">
          <div><h2>The problem</h2><p>{detail.problem}</p></div>
          <div><h2>{detail.builtLabel ?? 'What I built'}</h2><p>{project.description}</p></div>
          <dl>
            <div><dt>Status</dt><dd>{detail.status}</dd></div>
            <div><dt>My part</dt><dd>{detail.contribution}</dd></div>
            <div><dt>Built with</dt><dd>{detail.stack.join(', ')}</dd></div>
          </dl>
        </section>

        <section className="results">
          <div className="shell">
            <h2 className="section-title" data-split>{detail.resultsLabel}</h2>
            <dl>{project.caseStudy.evidence.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
            <p>{detail.metricNote}</p>
          </div>
        </section>

        <Workflow steps={detail.flow} notes={detail.flowNotes} />
        {project.id === 'qlora' && <QloraComparison />}
        {proofs.length > 0 && <Evidence proofs={proofs} />}

        <section className="decisions shell">
          <h2 className="section-title" data-split>Decisions and why</h2>
          <ol>{project.caseStudy.decisions.map(item => <li key={item.title}><h3>{item.title}</h3><p>{item.rationale}</p></li>)}</ol>
        </section>

        <section className="limits shell">
          <h2>What comes next</h2>
          <p>{detail.next}</p>
        </section>

        <a className="next" href={'/work/' + next.id}>
          <div className="shell">
            <p>Next project</p>
            <h2>{nextName}</h2>
            <Image src={nextCover.src} alt="" width={nextCover.width} height={nextCover.height} sizes="(max-width: 860px) 92vw, 900px" style={{ viewTransitionName: 'project-' + next.id }} />
          </div>
        </a>
      </main>
      <Footer />
    </>
  );
}
