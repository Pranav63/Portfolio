import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

// The share card is the hero in miniature: pale ground, one large line of ink.
export function renderOgImage({ title = 'Pranav Arora', subtitle = 'I build AI agents, and the evaluations that decide whether they ship.', eyebrow = 'Applied AI Scientist, Inception42' } = {}) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f5f5f7', color: '#1a1b1f', padding: '72px 80px', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', fontSize: 28, color: '#5d5f67' }}>{eyebrow}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: title.length > 25 ? 76 : 168, letterSpacing: title.length > 25 ? -3 : -9, lineHeight: 1.05 }}>{title}</div>
          <div style={{ display: 'flex', fontSize: 34, lineHeight: 1.35, color: '#5d5f67', maxWidth: 920 }}>{subtitle}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
