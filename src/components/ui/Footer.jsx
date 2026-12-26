import { SOCIAL } from '@/data/portfolio';

export default function Footer() {
  return (
    <footer className="footer shell">
      <p>© {new Date().getFullYear()} Pranav Arora. Abu Dhabi.</p>
      <nav aria-label="Elsewhere">
        {SOCIAL.filter(item => item.icon !== 'mail').map(item => <a key={item.label} href={item.href} target="_blank" rel="noreferrer">{item.label}</a>)}
        <a href="/Pranav_Arora.pdf" target="_blank" rel="noreferrer">Résumé</a>
      </nav>
    </footer>
  );
}
