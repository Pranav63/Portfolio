import { CAPABILITIES } from '@/data/portfolio';

// Capability -> the project that shows it.
const EXAMPLES = {
  'Applied AI': ['ishara', 'See it in Ishara'],
  Evaluation: ['mizan', 'See it in Mizan'],
  Engineering: ['trading-agent', 'See it in the trading agent'],
  Platforms: ['rag-eval', 'See it in the RAG system'],
};

export default function Skills() {
  return (
    <section id="skills" className="skills">
      <div className="shell">
        <h2 className="section-title" data-split>What I work with</h2>
        <ul>
          {CAPABILITIES.map(([name, detail]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{detail}</p>
              <a className="link" href={'/work/' + EXAMPLES[name][0]}>{EXAMPLES[name][1]}</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
