import { COMPANY_LOGOS, EDUCATION, EXPERIENCE } from '@/data/portfolio';

export default function Experience() {
  return (
    <section id="experience" className="experience shell" aria-labelledby="experience-title">
      <h2 id="experience-title" className="section-title" data-split>Where I&apos;ve done the work</h2>
      {EXPERIENCE.map(item => {
        const logo = COMPANY_LOGOS[item.company];
        return (
          <article key={item.company} className="job">
            <header>
              <img src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} style={{ '--logo-h': logo.optical }} loading="lazy" decoding="async" />
              <h3>{item.title}</h3>
              <p>{item.period}</p>
              <p>{item.location}</p>
            </header>
            <ul>{item.achievements.map(achievement => <li key={achievement}>{achievement}</li>)}</ul>
          </article>
        );
      })}
      <div className="education">
        <h2>Education</h2>
        <ul>{EDUCATION.map(item => <li key={item.degree}><h3>{item.degree}</h3><p>{item.school}</p><p>{item.period}</p></li>)}</ul>
      </div>
    </section>
  );
}
