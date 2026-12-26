import Image from 'next/image';
import Navigation from '@/components/ui/Navigation';
import Footer from '@/components/ui/Footer';
import Experience from '@/components/sections/Experience';
import Skills from '@/components/sections/Skills';

const title = 'About & Experience | Pranav Arora';
const description = 'From analytics and manufacturing in Singapore to applied AI in Abu Dhabi. Career, education, and engineering practice.';
export const metadata = { title, description, alternates: { canonical: '/about' }, openGraph: { title, description, url: '/about' }, twitter: { title, description } };

export default function AboutPage() {
  return (
    <>
      <Navigation />
      <main id="main">
        <header className="about-head shell">
          <div>
            <h1 className="page-title"><span>From factory floors to applied AI</span></h1>
            <div className="about-story">
              <p>I started in analytics at Dentsu, worked on manufacturing systems at Micron, and built enterprise AI at Hewlett Packard Enterprise. Today I&apos;m an Applied AI Scientist at Inception42 in Abu Dhabi.</p>
              <p>That path shapes how I work: understand the operating problem, build a measurable experiment, and make the result usable by the people who depend on it.</p>
            </div>
          </div>
          <figure className="about-portrait"><Image src="/pranav-portrait.jpg" alt="Pranav Arora sitting on marble steps in front of arched windows and bougainvillea" width={1067} height={1600} sizes="(max-width: 860px) 90vw, 480px" priority /></figure>
        </header>
        <Experience />
        <Skills />
      </main>
      <Footer />
    </>
  );
}
