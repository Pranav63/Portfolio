import { EnvelopeSimpleIcon } from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';
import { FileTextIcon } from '@phosphor-icons/react/dist/ssr/FileText';
import { GithubLogoIcon } from '@phosphor-icons/react/dist/ssr/GithubLogo';
import { LinkedinLogoIcon } from '@phosphor-icons/react/dist/ssr/LinkedinLogo';
import { SOCIAL } from '@/data/portfolio';

const ICONS = { github: GithubLogoIcon, linkedin: LinkedinLogoIcon, mail: EnvelopeSimpleIcon, resume: FileTextIcon };
const LINKS = [...SOCIAL, { label: 'Résumé', href: '/Pranav_Arora.pdf', icon: 'resume' }];

export default function Footer() {
  return (
    <footer className="footer shell">
      <p>© {new Date().getFullYear()} Pranav Arora. Abu Dhabi.</p>
      <nav aria-label="Elsewhere">
        {LINKS.map(({ label, href, icon }) => {
          const Icon = ICONS[icon];
          const external = icon !== 'mail' && { target: '_blank', rel: 'noreferrer' };
          return <a key={icon} href={href} aria-label={label} data-label={label} {...external}><Icon aria-hidden="true" size={24} /></a>;
        })}
      </nav>
    </footer>
  );
}
