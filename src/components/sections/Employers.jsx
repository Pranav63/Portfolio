import { COMPANY_LOGOS } from '@/data/portfolio';

export default function Employers() {
  return (
    <section className="employers shell" aria-label="Companies I have worked at">
      <ul>
        {Object.entries(COMPANY_LOGOS).map(([company, logo]) => (
          <li key={company}><img src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} style={{ '--logo-h': logo.optical }} loading="lazy" decoding="async" /></li>
        ))}
      </ul>
    </section>
  );
}
