// Light, dark or automatic, plus one accent colour. The choice is applied before
// first paint by the script in layout.jsx; the scenes listen for `themechange`.
export const ACCENTS = ['blue', 'violet', 'rose', 'amber', 'green'];

const root = () => document.documentElement;
export const isDark = () => root().dataset.theme === 'dark';
export const readTheme = () => ({ mode: root().dataset.mode ?? 'auto', accent: root().dataset.accent ?? 'blue' });

// The page's accent as [r, g, b], 0 to 1. base.css sets accent-color on <html>.
export const accentColor = () => (getComputedStyle(root()).accentColor.match(/[\d.]+/g) ?? [10, 95, 214]).slice(0, 3).map(value => value / 255);

// The light in the wafer scenes leans towards the accent. Blue is the wafer's own look.
export function sceneTint() {
  if (readTheme().accent === 'blue') return [1, 1, 1];
  const colour = accentColor(), top = Math.max(...colour);
  return colour.map(value => 0.55 + 0.75 * value / top);
}

export function onTheme(listener) {
  addEventListener('themechange', listener);
  return () => removeEventListener('themechange', listener);
}

// The new look spreads from the control that was used.
export function setTheme(change, origin) {
  const { mode, accent } = { ...readTheme(), ...change };
  const apply = () => {
    Object.assign(root().dataset, { mode, accent, theme: mode === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode });
    try { localStorage.setItem('theme', JSON.stringify({ mode, accent })); } catch { /* private windows may refuse */ }
    dispatchEvent(new Event('themechange'));
  };
  if (!document.startViewTransition || !root().classList.contains('motion')) return apply();
  const box = origin.getBoundingClientRect();
  root().style.setProperty('--from', `${box.left + box.width / 2}px ${box.top + box.height / 2}px`);
  root().classList.add('theming');
  return document.startViewTransition(apply).finished.finally(() => root().classList.remove('theming'));
}
