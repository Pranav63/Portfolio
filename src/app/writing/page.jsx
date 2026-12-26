import Navigation from '@/components/ui/Navigation';
import Footer from '@/components/ui/Footer';
import Writing from '@/components/sections/Writing';

const title = 'Writing | Pranav Arora';
const description = 'Notes on checking what AI models claim, designing around their mistakes, and measuring small experiments honestly.';
export const metadata = { title, description, alternates: { canonical: '/writing' }, openGraph: { title, description, url: '/writing' }, twitter: { title, description } };

export default function WritingPage() {
  return (
    <>
      <Navigation />
      <main id="main" className="writing-page">
        <header className="page-head shell">
          <h1 className="page-title"><span>Notes from building</span></h1>
          <p>Decisions, observations and open questions from my own AI projects. Each note links back to its evidence.</p>
        </header>
        <Writing heading={false} />
      </main>
      <Footer />
    </>
  );
}
