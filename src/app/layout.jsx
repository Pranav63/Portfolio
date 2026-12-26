import { Geist } from 'next/font/google';
import Motion from '@/components/ui/Motion';
import '@/styles/base.css';
import '@/styles/home.css';
import '@/styles/pages.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });

const SITE_URL = 'https://pranavarora.vercel.app';
const TITLE = 'Pranav Arora | Applied AI Scientist';
const DESCRIPTION =
  'Applied AI Scientist at Inception42, a G42 company, researching, evaluating and deploying agentic AI systems from Abu Dhabi.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'profile',
    siteName: 'Pranav Arora',
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport = {
  colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f5f5f7' }, { media: '(prefers-color-scheme: dark)', color: '#0b0c10' }],
};

// Person schema so a search result carries the role and employer, not just the title tag.
const PERSON_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Pranav Arora',
  jobTitle: 'Applied AI Scientist',
  url: SITE_URL,
  worksFor: { '@type': 'Organization', name: 'Inception42, a G42 company' },
  address: { '@type': 'PostalAddress', addressLocality: 'Abu Dhabi', addressCountry: 'AE' },
  sameAs: ['https://github.com/Pranav63', 'https://www.linkedin.com/in/pranavarora63/'],
};

// Decided before first paint so the page never changes height after loading:
// `motion` turns on scroll-driven layouts, `stage` additionally turns on the WebGL ones.
// Without either class every section is a complete, static page.
// The saved appearance is applied here too, so the page never flashes the wrong one.
const CAPABILITIES = `(function(d){
  var saved = {}, dark = matchMedia('(prefers-color-scheme: dark)');
  try { saved = JSON.parse(localStorage.getItem('theme')) || {}; } catch (e) {}
  d.dataset.mode = saved.mode || 'auto'; d.dataset.accent = saved.accent || 'blue';
  function resolve() { d.dataset.theme = d.dataset.mode === 'auto' ? (dark.matches ? 'dark' : 'light') : d.dataset.mode; }
  resolve(); dark.addEventListener('change', function () { resolve(); dispatchEvent(new Event('themechange')); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  d.classList.add('motion');
  if (innerHeight < 560 || navigator.hardwareConcurrency <= 2 || navigator.deviceMemory < 4) return;
  try { if (document.createElement('canvas').getContext('webgl2')) d.classList.add('stage'); } catch (e) {}
})(document.documentElement)`;

// Same-origin pages are fetched on hover, so full-page view transitions start at once.
const PREFETCH = { prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/*.pdf' } }] }, eagerness: 'moderate' }] };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: CAPABILITIES }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON_SCHEMA) }} />
        <script type="speculationrules" dangerouslySetInnerHTML={{ __html: JSON.stringify(PREFETCH) }} />
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
        <Motion />
      </body>
    </html>
  );
}
