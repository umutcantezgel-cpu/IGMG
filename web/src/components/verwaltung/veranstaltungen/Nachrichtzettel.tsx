'use client';

import '@/app/gestaltung/zeitzeile.css';
import { ClipboardPaste } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Nachricht } from '@/lib/termine/nachricht';

/** Texte einer Nachricht nach Feldern des Formulars. Fehlt der deutsche Titel, steht dort der türkische und bittet um Übersetzung. */
export type Textfeld = 'titelDe' | 'titelTr' | 'ortDe' | 'beschreibungDe' | 'beschreibungTr';
export function texteAus(n: Nachricht): Partial<Record<Textfeld, string>> {
  const alle: Record<Textfeld, string> = {
    titelDe: n.titel.de || n.titel.tr,
    titelTr: n.titel.tr,
    ortDe: n.ort,
    beschreibungDe: n.beschreibung.de,
    beschreibungTr: n.beschreibung.tr,
  };
  return Object.fromEntries(Object.entries(alle).filter(([, v]) => v));
}

/**
 * Zettel für eine Nachricht aus dem Chat (Welle 19, D4): einfügen, und darunter steht, was darin gefunden wurde – wörtlich, nichts ist
 * dazugeschrieben. Der Text verlässt das Gerät nicht; ins Formular kommt er erst mit „Übernehmen“.
 */
export function Nachrichtzettel({
  id,
  wert,
  setze,
  nachricht,
}: {
  id: string;
  wert: string;
  setze: (text: string) => void;
  nachricht: Nachricht | null;
}) {
  const t = useTranslations('verwaltung.zeitzeile.zettel');
  const feld = useRef<HTMLTextAreaElement>(null);
  const [gesperrt, setGesperrt] = useState(false);
  const weg = nachricht
    ? (['telefon', 'email', 'iban'] as const).flatMap((k) => (nachricht.weggelassen[k] ? [t(k, { anzahl: nachricht.weggelassen[k] })] : []))
    : [];
  const texte = nachricht ? texteAus(nachricht) : {};
  const zeilen: [Textfeld, string][] = [
    ['titelDe', t('titel')],
    ['titelTr', t('titelTr')],
    ['ortDe', t('ort')],
    ['beschreibungDe', t('beschreibung')],
    ['beschreibungTr', t('beschreibungTr')],
  ];

  const ausAblage = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) setze(text);
      setGesperrt(false);
    } catch {
      // Ohne Freigabe geht es von Hand: Feld anwählen und sagen, wie
      setGesperrt(true);
      feld.current?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="sr-only">
        {t('feld')}
      </label>
      <textarea
        ref={feld}
        id={id}
        value={wert}
        onChange={(e) => setze(e.target.value)}
        rows={5}
        maxLength={6000}
        spellCheck={false}
        aria-describedby={`${id}-hinweis`}
        className="wz-zettel min-h-36 w-full bg-weiss p-4 text-18 text-tinte"
      />
      <p id={`${id}-hinweis`} className="text-16 text-pretty text-minze">
        {gesperrt ? t('gesperrt') : t('hinweis')}
      </p>
      {wert.trim() ? null : (
        <Button type="button" variant="aufDunkel" onClick={ausAblage} className="druck self-start max-sm:w-full">
          <ClipboardPaste aria-hidden />
          {t('ausZwischenablage')}
        </Button>
      )}
      {nachricht ? (
        <div className="flex flex-col gap-3">
          <p className="font-display text-24 leading-tight font-bold">{t('gefunden')}</p>
          <dl className="wz-funde">
            {zeilen.map(([k, name]) =>
              texte[k] ? (
                <div key={k} data-fund={k}>
                  <dt>{name}</dt>
                  <dd lang={/Tr$/.test(k) || (k === 'titelDe' && !nachricht.titel.de) ? 'tr' : undefined} className="line-clamp-2">
                    {texte[k]}
                  </dd>
                </div>
              ) : null,
            )}
          </dl>
          {texte.titelDe ? null : <p className="wz-hinweis">{t('ohneTitel')}</p>}
          {weg.length ? <p className="wz-hinweis">{t('weggelassen', { liste: new Intl.ListFormat('de').format(weg) })}</p> : null}
          <p className="text-16 text-minze">{t('namen')}</p>
        </div>
      ) : null}
    </div>
  );
}
