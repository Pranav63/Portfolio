import { notFound } from 'next/navigation';
import Navigation from '@/components/ui/Navigation';
import Footer from '@/components/ui/Footer';
import { ARTICLES } from '@/data/writing';
import { PROJECTS } from '@/data/portfolio';

export const dynamicParams = false;
export function generateStaticParams() { return ARTICLES.map(article => ({ slug: article.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = ARTICLES.find(item => item.slug === slug);
  if (!article) return {};
  const title = article.title + ' | Pranav Arora';
  const url = '/writing/' + article.slug;
  const image = { url: url + '/opengraph-image', width: 1200, height: 630, alt: article.title };
  return { title, description: article.summary, alternates: { canonical: url }, openGraph: { title, description: article.summary, type: 'article', url, authors: ['Pranav Arora'], images: [image] }, twitter: { card: 'summary_large_image', title, description: article.summary, images: [image.url] } };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const article = ARTICLES.find(item => item.slug === slug);
  if (!article) notFound();
  const project = PROJECTS.find(item => item.id === article.project);
  return (
    <>
      <Navigation />
      <main id="main" className="article">
        <article>
          <header>
            <a className="back" href="/writing">All writing</a>
            <h1>{article.title}</h1>
            <p className="article-summary">{article.summary}</p>
            <p className="article-meta">Pranav Arora, {article.readTime}</p>
          </header>
          {article.sections.map(section => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
          <footer>
            <h2>The project behind this note</h2>
            <a className="button" href={'/work/' + project.id}>{project.title}</a>
            {article.source && <a className="button button--quiet" href={article.source} target="_blank" rel="noreferrer">Source on GitHub</a>}
          </footer>
        </article>
      </main>
      <Footer />
    </>
  );
}
