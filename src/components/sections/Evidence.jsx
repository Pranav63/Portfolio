'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import { XIcon as X } from '@phosphor-icons/react/dist/ssr/X';

// Screenshots open in a native dialog. Where view transitions exist, the
// picture itself grows into the dialog and shrinks back.
export default function Evidence({ proofs }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(null);
  const [zoomed, setZoomed] = useState(false);

  const change = (proof, thumbnail) => {
    const update = () => {
      thumbnail.style.viewTransitionName = proof ? '' : 'proof';
      flushSync(() => { setOpen(proof); setZoomed(false); });
      if (proof) dialog.current.showModal();
      else dialog.current.close();
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
    if (proof) thumbnail.style.viewTransitionName = 'proof';
    return document.startViewTransition(update).finished.finally(() => { thumbnail.style.viewTransitionName = ''; });
  };
  const close = () => open && change(null, document.querySelector(`[data-proof="${open.src}"]`));

  return (
    <section className="evidence shell" aria-label="More screenshots">
      {proofs.map(proof => (
        <figure key={proof.src}>
          <button type="button" aria-label={'Open full-size image: ' + proof.alt} onClick={event => change(proof, event.currentTarget.firstChild)}>
            <Image data-proof={proof.src} src={proof.src} alt={proof.alt} width={proof.width} height={proof.height} sizes="(max-width: 1480px) 92vw, 1340px" />
          </button>
          <figcaption>{proof.caption}</figcaption>
        </figure>
      ))}
      <dialog ref={dialog} className="viewer" aria-label={open?.caption} onCancel={event => { event.preventDefault(); close(); }} onClick={event => event.target === event.currentTarget && close()}>
        {open && (
          <>
            <div className="viewer-bar">
              <p>{open.caption}</p>
              <button type="button" className="button button--quiet button--small" aria-pressed={zoomed} onClick={() => setZoomed(value => !value)}>{zoomed ? 'Fit to screen' : 'Actual size'}</button>
              <button type="button" className="viewer-close" aria-label="Close" onClick={close} autoFocus><X weight="bold" aria-hidden="true" /></button>
            </div>
            <div className="viewer-media" data-zoomed={zoomed} data-lenis-prevent>
              <Image src={open.src} alt={open.alt} width={open.width} height={open.height} sizes="100vw" style={zoomed ? { width: open.width } : undefined} />
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
