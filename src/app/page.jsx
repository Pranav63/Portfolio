import Navigation from '@/components/ui/Navigation';
import Hero from '@/components/sections/Hero';
import Employers from '@/components/sections/Employers';
import Story from '@/components/sections/Story';
import Projects from '@/components/sections/Projects';
import MoreWork from '@/components/sections/MoreWork';
import CityJourney from '@/components/sections/CityJourney';
import Writing from '@/components/sections/Writing';
import Contact from '@/components/sections/Contact';

export default function Home() {
  return (
    <>
      <Navigation />
      <main id="main">
        <Hero />
        <Story />
        <Projects />
        <MoreWork />
        <Employers />
        <CityJourney />
        <Writing />
        <Contact />
      </main>
    </>
  );
}
