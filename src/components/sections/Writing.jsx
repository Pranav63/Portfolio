import { ARTICLES } from '@/data/writing';

export default function Writing({ heading = true }) {
  return (
    <section id="notes" className="writing shell" aria-label={heading ? undefined : 'Articles'} aria-labelledby={heading ? 'notes-title' : undefined}>
      {heading && <h2 id="notes-title" data-split>What the experiments taught me</h2>}
      <ul>
        {ARTICLES.map(article => (
          <li key={article.slug}>
            <a href={'/writing/' + article.slug}>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <span>{article.readTime}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
