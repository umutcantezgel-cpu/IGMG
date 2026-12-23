'use client';

import type { JSONContent } from '@tiptap/core';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { klartext } from '@/lib/inhalt/tiptap';
import { NewsletterFuss, NewsletterInhalt } from '@/lib/mail/vorlagen/newsletter-inhalt';
import { MailBlatt } from '@/lib/mail/vorlagen/Rahmen';
import { vorschau } from '@/lib/mail/vorlagen/vorschautext';
import { THEMEN } from '@/lib/validierung/formulare/newsletter';
import { Sprachblick } from './Blicksprache';
import { BLICKSPRACHEN, FELDENDUNG, type Blicksprache, type Sprachfuellung } from './blicksprachen';
import { useFormwerte, type Feldwerte, type Formstand } from './useFormstand';

/** Fußzeile der Mail je Sprache (`newsletter.mail.ausgabe`), vom Server geholt */
export type BriefFuss = Record<Blicksprache, { fuss: string; abmelden: string }>;

/** Text aus dem versteckten Feld des Editors; ohne ein Wort darin gilt er als leer. */
function dokument(roh: string | undefined): JSONContent | null {
  if (!roh) return null;
  try {
    const doc = JSON.parse(roh) as JSONContent;
    return klartext(doc) ? doc : null;
  } catch {
    return null;
  }
}

/**
 * Die Ausgabe, wie sie ankommt: der Umschlag mit den Marken der gewählten Themen, die Zeile im Postfach und die geöffnete Mail. Die
 * Mail ist dasselbe `MailBlatt` wie beim Versand. Fehlt eine Übersetzung, steht wie beim Versand die deutsche Fassung da.
 */
export function BriefVorschau({
  formstand,
  anfang,
  marken,
  fuss,
  sprache,
  setze,
  stelle,
}: {
  formstand: Formstand;
  anfang: Feldwerte;
  marken: Record<(typeof THEMEN)[number], ReactNode>;
  fuss: BriefFuss;
  sprache: Blicksprache;
  setze: (sprache: Blicksprache) => void;
  /** Wo gerade geschrieben wird: Die Vorschau rollt mit, damit der Text beim Tippen zu sehen ist */
  stelle: 'kopf' | 'text';
}) {
  const mail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const blatt = mail.current?.closest('aside');
    const text = mail.current?.querySelector('.igmg-innen');
    if (!blatt || !text) return;
    const hin = blatt.scrollTop + text.getBoundingClientRect().top - blatt.getBoundingClientRect().top - 160;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    blatt.scrollTo({ top: stelle === 'text' ? hin : 0, behavior: ruhig ? 'instant' : 'smooth' });
  }, [stelle]);

  const t = useTranslations('verwaltung.newsletter');
  const w = useFormwerte(formstand, anfang);
  const { inhaltDe, inhaltTr, inhaltEn } = w;
  const inhalt = useMemo(
    () => ({ de: dokument(inhaltDe), tr: dokument(inhaltTr), en: dokument(inhaltEn) }),
    [inhaltDe, inhaltTr, inhaltEn],
  );
  const betreff = (s: Blicksprache) => w[`betreff${FELDENDUNG[s]}`]?.trim() ?? '';
  const fuellung = Object.fromEntries(
    BLICKSPRACHEN.map((s) => [s, betreff(s) && inhalt[s] ? 'voll' : betreff(s) || inhalt[s] ? 'teils' : 'leer']),
  ) as Sprachfuellung;
  // Regel des Versands (`lib/newsletter/mails.ts`): eine Sprache braucht Betreff und Text, sonst geht die deutsche Fassung hinaus
  const s: Blicksprache = sprache !== 'de' && fuellung[sprache] !== 'voll' ? 'de' : sprache;
  const doc = inhalt[s];
  const themen = THEMEN.filter((thema) => (w.themen ?? '').split('\n').includes(thema));
  const titel = betreff(s);
  return (
    <div className="flex flex-col gap-4">
      {/* Bleibt beim Mitrollen stehen: Die Sprache soll immer zu sehen und zu wechseln sein */}
      <div className="sticky top-0 z-1 -my-2 bg-papier py-2">
        <Sprachblick sprache={sprache} setze={setze} fuellung={fuellung} />
      </div>
      {s !== sprache ? (
        <p className="text-16 text-tinte-2">{t('brief.uebersetzungFehlt', { sprache: t(`brief.auf.${sprache}`) })}</p>
      ) : null}
      <div data-taglicht="" className="flex min-h-22 items-center justify-between gap-3 bg-minze px-4 py-2.5 text-tinte shadow-s2">
        <p className="flex min-w-0 flex-col text-16 leading-snug">
          <span>{t('brief.an')}</span>
          <span className="font-bold text-pretty hyphens-auto">
            {themen.length
              ? t('brief.anThemen', { anzahl: themen.length, themen: themen.map((thema) => t(`themen.${thema}`)).join(', ') })
              : t('brief.anAlle')}
          </span>
        </p>
        {themen.length ? (
          <div aria-hidden className="grid shrink-0 grid-cols-2 gap-1 self-start">
            {themen.map((thema, i) => (
              <span
                key={thema}
                className="w-14 drop-shadow-[0_1px_2px_rgb(0_0_0/0.3)] only:w-18 odd:last:col-start-2 motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:ease-(--ease-feder) motion-safe:starting:-translate-y-4 motion-safe:starting:opacity-0"
                style={{ rotate: `${[-2, 1.5, 1, -1.5][i]}deg` }}
              >
                <span className="sendemarke block bg-weiss p-1.5!">{marken[thema]}</span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="bg-weiss shadow-s2">
        {/* Die Zeile im Postfach: So viel vom Betreff passt auf ein Telefon */}
        <div className="flex items-center gap-3 p-3">
          <span aria-hidden className="size-10 shrink-0 bg-gruen-700 sternform" />
          <p lang={s} className="flex min-w-0 flex-col text-16 leading-snug">
            <span className="text-tinte-2">IGMG Wetzlar</span>
            <span className="truncate font-bold">{titel || t('brief.betreffFehlt')}</span>
            <span className="truncate text-tinte-2">{doc ? vorschau(klartext(doc)) : t('brief.textFehlt')}</span>
          </p>
        </div>
        {/* Maße der Mail auf schmalen Schirmen (Medienregel in `MailRahmen`); Listen bekommen ihre Punkte zurück */}
        <div
          ref={mail}
          lang={s}
          data-taglicht=""
          className="bg-weiss break-words hyphens-auto [&_.igmg-band_td[height]]:h-2! [&_.igmg-fuss]:px-6! [&_.igmg-innen]:p-6! [&_.igmg-kopf]:px-6! [&_ol]:list-decimal [&_table]:table-fixed [&_ul]:list-disc"
        >
          <MailBlatt
            titelTag="p"
            titel={titel || <span className="opacity-70">{t('brief.betreffFehlt')}</span>}
            kinder={doc ? <NewsletterInhalt inhalt={doc} mitLinks={false} /> : <p>{t('brief.textFehlt')}</p>}
            fuss={<NewsletterFuss text={fuss[sprache].fuss} abmelden={fuss[sprache].abmelden} />}
          />
        </div>
      </div>
    </div>
  );
}
