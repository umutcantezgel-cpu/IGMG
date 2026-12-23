'use client';

import '@/app/gestaltung/blickfenster.css';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';

const GERUEST = '<!doctype html><html><head></head><body data-blick></body></html>';

/** Schriften, Tag oder Nacht und alle Gestaltungsdateien der Verwaltungsseite gelten auch im Fenster */
function spiegle(nach: Document) {
  const wurzel = document.documentElement;
  const ziel = nach.documentElement;
  ziel.className = wurzel.className;
  for (const name of ziel.getAttributeNames()) if (name.startsWith('data-')) ziel.removeAttribute(name);
  for (const name of wurzel.getAttributeNames())
    if (name.startsWith('data-') && name !== 'data-uebergang') ziel.setAttribute(name, wurzel.getAttribute(name) ?? '');
}
/** Neue Gestaltungsdateien laden erst, dann gehen die alten: Das Fenster steht nie ungestaltet da */
async function spiegleBlaetter(nach: Document) {
  const alt = [...nach.head.childNodes];
  const neu = [...document.head.querySelectorAll('link[rel="stylesheet"], style')].map((k) => nach.importNode(k, true));
  const geladen = neu
    .filter((k) => k.nodeName === 'LINK')
    .map(
      (k) =>
        new Promise((fertig) => {
          k.addEventListener('load', fertig, { once: true });
          k.addEventListener('error', fertig, { once: true });
        }),
    );
  nach.head.append(...neu);
  await Promise.all(geladen);
  alt.forEach((k) => k.remove());
}

/**
 * Ein Fenster mit eigener Breite: Was darin steht, ist gesetzt wie auf einem Telefon, auch wenn der Bildschirm der Verwaltung breit
 * ist (Umbrüche fragen die Breite des Rahmens). Der Inhalt bleibt Teil dieses React-Baums und geht beim Tippen mit.
 */
export function Blickfenster({ titel, rumpfRef, children }: { titel: string; rumpfRef: Ref<HTMLElement>; children: ReactNode }) {
  const rahmen = useRef<HTMLIFrameElement>(null);
  const [rumpf, setRumpf] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const el = rahmen.current;
    if (!el) return;
    let lebt = true;
    let dok: Document | null = null;
    const starte = () => {
      const neu = el.contentDocument;
      if (!neu?.body?.hasAttribute('data-blick') || neu === dok) return;
      dok = neu;
      neu.documentElement.style.scrollbarWidth = 'thin';
      spiegle(neu);
      void spiegleBlaetter(neu).then(() => {
        if (lebt && dok === neu) setRumpf(neu.body);
      });
    };
    starte();
    el.addEventListener('load', starte);
    const wurzel = new MutationObserver(() => dok && spiegle(dok));
    wurzel.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-nacht', 'data-licht'] });
    const kopf = new MutationObserver((aenderungen) => {
      const blatt = (k: Node) => k.nodeName === 'STYLE' || (k.nodeName === 'LINK' && (k as HTMLLinkElement).rel === 'stylesheet');
      if (dok && aenderungen.some((a) => [...a.addedNodes, ...a.removedNodes].some(blatt))) void spiegleBlaetter(dok);
    });
    kopf.observe(document.head, { childList: true });
    return () => {
      lebt = false;
      el.removeEventListener('load', starte);
      wurzel.disconnect();
      kopf.disconnect();
    };
  }, []);

  return (
    <>
      <iframe ref={rahmen} title={titel} srcDoc={GERUEST} className="blickfenster-rahmen" />
      {rumpf ? createPortal(<main ref={rumpfRef}>{children}</main>, rumpf) : null}
    </>
  );
}
