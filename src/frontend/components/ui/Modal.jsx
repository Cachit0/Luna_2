import { useEffect, useRef } from 'react';

/** Modal dialog that closes on Escape, on an outside click, and with initial focus set inside. */
export function Modal({ title, onClose, children, labelledBy = 'modal-title' }) {
  const panelRef = useRef(null);

  // `onClose` usually arrives as an inline arrow, so it changes identity on
  // every render. Storing it in a ref lets the Escape listener subscribe
  // once without holding onto a stale version.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Mount only. If this effect re-ran on every render, every keystroke
  // would send focus back to the first field and it would be impossible to
  // type more than one character.
  useEffect(() => {
    // A form field is looked for first: `querySelector` including buttons
    // would return the header's ✕, which comes earlier in the DOM.
    const primerCampo = panelRef.current?.querySelector('input, textarea, select');
    (primerCampo ?? panelRef.current?.querySelector('button'))?.focus();
  }, []);

  return (
    <div
      className="overlay"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={panelRef}>
        <div className="row row--between">
          <h2 id={labelledBy} style={{ fontSize: 16 }}>{title}</h2>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
