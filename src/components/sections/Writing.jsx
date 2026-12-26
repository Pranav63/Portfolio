import { ARTICLES } from '@/data/writing';
import { PROJECTS } from '@/data/portfolio';

const projectName = id => PROJECTS.find(project => project.id === id).title.split(': ')[0];

export default function Writing({ heading = true }) {
  return (
    <section id="notes" className="writing shell" aria-label={heading ? undefined : 'Articles'} aria-labelledby={heading ? 'notes-title' : undefined}>
      {heading && <h2 id="notes-title" data-split>What building these taught me</h2>}
      <ul>
        {(heading ? ARTICLES.slice(0, 4) : ARTICLES).map(article => (
          <li key={article.slug}>
            <a href={'/writing/' + article.slug}>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <span>{projectName(article.project)}<br />{article.readTime}</span>
            </a>
          </li>
        ))}
      </ul>
      {heading && <a className="link" href="/writing">All {ARTICLES.length} notes</a>}
    </section>
  );
}
