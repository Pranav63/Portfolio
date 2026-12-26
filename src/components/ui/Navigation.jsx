'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import ThemeMenu from './ThemeMenu';

const LINKS = [
  { label: 'Work', href: '/#projects', id: 'projects', match: '/work' },
  { label: 'About', href: '/about', id: 'about', match: '/about' },
  { label: 'Writing', href: '/writing', id: 'notes', match: '/writing' },
  { label: 'Contact', href: '/#contact', id: 'contact' },
];

export default function Navigation() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const menu = useRef(null);
  const [active, setActive] = useState(null);
  const [open, setOpen] = useState(false);

  // On the homepage the current link follows whichever section crosses the middle.
  useEffect(() => {
    if (!isHome) return undefined;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
        else setActive(current => (current === entry.target.id ? null : current));
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    ['projects', 'notes', 'contact'].forEach(id => { const section = document.getElementById(id); if (section) observer.observe(section); });
    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    const desktop = matchMedia('(min-width: 761px)');
    const close = () => desktop.matches && menu.current?.close();
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  const links = LINKS.map((link, i) => {
    const current = isHome ? active === link.id : Boolean(link.match) && pathname.startsWith(link.match);
    return <a key={link.id} href={link.href} style={{ '--i': i }} aria-current={current ? (isHome ? 'location' : 'page') : undefined} onClick={() => menu.current?.close()}>{link.label}</a>;
  });

  return (
    <header className="nav">
      <a className="nav-brand" href="/">Pranav Arora</a>
      <nav className="nav-links" aria-label="Primary">{links}</nav>
      <div className="nav-end">
        <ThemeMenu />
        <a className="nav-resume" href="/Pranav_Arora.pdf" target="_blank" rel="noreferrer">Résumé</a>
        <button className="nav-toggle" type="button" aria-haspopup="dialog" aria-expanded={open} aria-label="Open menu" onClick={() => { menu.current.showModal(); setOpen(true); }}><i /><i /></button>
      </div>
      <dialog className="nav-menu" ref={menu} aria-label="Menu" onClose={() => setOpen(false)}>
        <button className="nav-toggle" type="button" aria-label="Close menu" onClick={() => menu.current.close()}><i /><i /></button>
        <nav aria-label="Primary, mobile">{links}<a href="/Pranav_Arora.pdf" target="_blank" rel="noreferrer" style={{ '--i': 4 }}>Résumé</a></nav>
      </dialog>
    </header>
  );
}
