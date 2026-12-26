'use client';

import { useEffect, useState } from 'react';
import { CircleHalfIcon as CircleHalf } from '@phosphor-icons/react/dist/ssr/CircleHalf';
import { MoonIcon as Moon } from '@phosphor-icons/react/dist/ssr/Moon';
import { SunIcon as Sun } from '@phosphor-icons/react/dist/ssr/Sun';
import { ACCENTS, onTheme, readTheme, setTheme } from '@/lib/theme';

const MODES = [['light', 'Light', Sun], ['auto', 'Auto', CircleHalf], ['dark', 'Dark', Moon]];

export default function ThemeMenu() {
  const [theme, setState] = useState({ mode: 'auto', accent: 'blue' });
  useEffect(() => { const read = () => setState(readTheme()); read(); return onTheme(read); }, []);

  return (
    <>
      <button className="theme-button" type="button" popoverTarget="theme" aria-label="Change how the site looks"><CircleHalf aria-hidden="true" weight="fill" /></button>
      <div className="theme-panel" id="theme" popover="auto">
        <fieldset className="theme-modes">
          <legend className="sr-only">Appearance</legend>
          {MODES.map(([mode, label, Icon]) => (
            <label key={mode}>
              <input className="sr-only" type="radio" name="theme-mode" checked={theme.mode === mode} onChange={event => setTheme({ mode }, event.target.parentElement)} />
              <Icon aria-hidden="true" /><span>{label}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="theme-accents">
          <legend className="sr-only">Colour</legend>
          {ACCENTS.map(accent => (
            <label key={accent} data-accent={accent}>
              <input className="sr-only" type="radio" name="theme-accent" aria-label={accent} checked={theme.accent === accent} onChange={event => setTheme({ accent }, event.target.parentElement)} />
            </label>
          ))}
        </fieldset>
      </div>
    </>
  );
}
