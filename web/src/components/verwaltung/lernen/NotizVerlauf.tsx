'use client';

import { LoaderCircle, StickyNote } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { feldKlein } from '@/components/verwaltung/lernen/stil';
import { datumLang, uhrzeit } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import { NOTIZ_MAX, notizSchema } from '@/lib/validierung/schuelertabelle';
import { fuegeNotizHinzu } from '@/server/actions/schuelertabelle';

export type NotizEintrag = { id: string; text: string; erstelltAm: string; autorName: string | null };

const zeitpunkt = (iso: string) => {
  const d = new Date(iso);
  return `${datumLang(d, 'de')}, ${uhrzeit(d, 'de')}`;
};

/**
 * Notizen der Verwaltung zu einer Schülerin oder einem Schüler (ADR 0054), neueste zuerst, mit Datum und Autor. Mit
 * `lernende.bearbeiten` kommt unten eine neue dazu (verschlüsselt gespeichert, Audit `lernende.notiz`).
 */
export function NotizVerlauf({ id, start, darfSchreiben }: { id: string; start: NotizEintrag[]; darfSchreiben: boolean }) {
  const t = useTranslations('verwaltung.schuelertabelle');
  const [notizen, setNotizen] = useState(start);
  const [text, setText] = useState('');
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [gespeichert, setGespeichert] = useState(false);
  const feld = useRef<HTMLTextAreaElement>(null);
  const kennung = useId();
  const absenden = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (laeuft) return;
    setGespeichert(false);
    const p = notizSchema.safeParse({ id, text });
    if (!p.success) {
      // Erst Fehler und aria-invalid ins DOM, dann fokussieren – so liest der Bildschirmleser den Fehler mit
      flushSync(() => setFehler(p.error.issues[0]?.message ?? 'pruefen'));
      feld.current?.focus();
      return;
    }
    // Alte Meldung weg: eine gleichlautende (z. B. „Verbindung unterbrochen“) erscheint neu und wird erneut angesagt
    setFehler(null);
    setLaeuft(true);
    try {
      const r = await fuegeNotizHinzu({ id, text: p.data.text });
      if (r.ok) {
        setNotizen((alt) => [{ id: r.notiz.id, text: r.notiz.text, erstelltAm: r.notiz.erstelltAm, autorName: r.notiz.autorName }, ...alt]);
        setText('');
        setFehler(null);
        setGespeichert(true);
      } else {
        setFehler(r.fehler === 'pruefen' ? (r.grund ?? 'pruefen') : r.fehler);
      }
    } catch {
      setFehler('unbekannt');
    }
    setLaeuft(false);
  };
  const fehlerText =
    fehler && ['pflicht', 'zuLang', 'ungueltig', 'nichtGefunden', 'unbekannt'].includes(fehler)
      ? t(`fehler.${fehler as 'pflicht'}`)
      : fehler
        ? t('fehler.pruefen')
        : null;
  return (
    <div className="flex flex-col gap-4">
      {notizen.length ? (
        <ol className="flex flex-col gap-3">
          {notizen.map((n, i) => (
            <li
              key={n.id}
              className={cn('flex flex-col gap-1 rounded-md border border-linie bg-papier p-4', i === 0 && gespeichert && 'tritt-auf')}
            >
              <span className="flex flex-wrap items-center gap-2 text-16 text-tinte-2">
                <StickyNote aria-hidden className="size-4 shrink-0" />
                {t('detail.notizVon', { datum: zeitpunkt(n.erstelltAm), autor: n.autorName ?? t('detail.unbekannt') })}
              </span>
              <p className="break-words whitespace-pre-wrap">{n.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-tinte-2">{t('detail.keineNotizen')}</p>
      )}
      <p role="status" className="text-16 font-bold text-gruen-800">
        {gespeichert ? t('notiz.gespeichert') : null}
      </p>
      {darfSchreiben ? (
        <form onSubmit={absenden} noValidate className="flex flex-col gap-2 border-t border-linie pt-4">
          <label htmlFor={`${kennung}-text`} className="font-bold">
            {t('notiz.feld')}
          </label>
          <textarea
            ref={feld}
            id={`${kennung}-text`}
            rows={3}
            maxLength={NOTIZ_MAX}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            aria-invalid={fehlerText ? true : undefined}
            aria-describedby={`${kennung}-hinweis${fehlerText ? ` ${kennung}-fehler` : ''}`}
            className={cn(feldKlein, 'min-h-28 py-2')}
          />
          <p id={`${kennung}-hinweis`} className="text-16 text-tinte-2">
            {t('notiz.hinweis')} {t('notiz.zeichen', { anzahl: text.length })}
          </p>
          {fehlerText ? (
            <p id={`${kennung}-fehler`} role="alert" className="text-16 font-bold text-fehler">
              {fehlerText}
            </p>
          ) : null}
          <Button type="submit" variant="secondary" className="self-start" disabled={laeuft}>
            {laeuft ? <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" /> : <StickyNote aria-hidden />}
            {t('notiz.speichern')}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
