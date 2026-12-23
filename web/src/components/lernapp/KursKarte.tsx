import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';

/** Glasur der Kurstafel: eine Farbe je Zielsprache bzw. Kurs, überall dieselbe. */
export type KursGlasur = 'koralle' | 'kobalt' | 'tuerkis' | 'gruen';
const GLASUR: Record<KursGlasur, { flaeche: string; art: 'acht' | 'zwoelf' | 'quadrat10' | 'feld54'; groesse: number; winkel: number }> = {
  koralle: { flaeche: 'bg-koralle', art: 'quadrat10', groesse: 220, winkel: 54 },
  kobalt: { flaeche: 'bg-kobalt', art: 'acht', groesse: 96, winkel: 67.5 },
  tuerkis: { flaeche: 'bg-tuerkis', art: 'zwoelf', groesse: 220, winkel: 60 },
  gruen: { flaeche: 'bg-gruen-950', art: 'feld54', groesse: 180, winkel: 60 },
};

/**
 * Tafel eines Kurses in der Kurswahl (ADR 0055): glasierte Fläche, der Titel groß als Link über die ganze Tafel, darunter
 * die Ausgangssprache bzw. eine kurze Beschreibung und die Stufen. `eigenname` zeigt die Zielsprache in ihrer eigenen
 * Sprache und Schrift (mit `lang` und `dir`; ein Block mit eigener Richtung ist isoliert). `hinweis` (z. B. „Inhalt auf
 * Deutsch“) steht als Plakette. Am Telefon steht das Zeichen groß angeschnitten hinter der Tafel. Das Gitter läuft zur Textseite hin aus und ist in `rtl` gespiegelt.
 */
export function KursKarte({
  adresse,
  titel,
  text,
  stufen,
  eigenname,
  hinweis,
  glasur = 'gruen',
  zeichen,
}: {
  adresse: string;
  titel: string;
  text: string;
  stufen: string;
  eigenname?: { text: string; lang: string; dir: 'ltr' | 'rtl' };
  hinweis?: { text: string; lang?: string };
  glasur?: KursGlasur;
  /** großes Zeichen des Kurses (Buchstabe oder Symbol), nur Schmuck */
  zeichen?: ReactNode;
}) {
  const g = GLASUR[glasur];
  return (
    <li
      className={`group relative isolate flex min-h-48 druck flex-col gap-1 overflow-clip p-5 text-weiss focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-gruen-950 in-[.wischreihe]:min-h-88 max-md:in-[.wischreihe]:focus-within:-outline-offset-6 max-md:in-[.wischreihe]:focus-within:outline-weiss md:min-h-96 md:gap-2 md:p-8 md:in-[.wischreihe]:min-h-96 ${g.flaeche}`}
    >
      <div aria-hidden className="absolute inset-0 -z-10 rtl:-scale-x-100">
        <Gitter
          art={g.art}
          groesse={g.groesse}
          winkel={g.winkel}
          strich={1.4}
          className="absolute inset-0 size-full platte-auslauf text-gold opacity-50 motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-110"
        />
      </div>
      <div aria-hidden className="flex items-start justify-between gap-4 max-md:absolute max-md:inset-0 max-md:-z-10 md:pb-6">
        <span className="kurs-zeichen flex items-center text-buehne leading-none text-gold md:min-h-36">{zeichen}</span>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-pill border-2 border-current motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45 max-md:absolute max-md:end-5 max-md:top-5 max-md:hidden max-md:in-[.wischreihe]:flex rtl:-scale-x-100">
          <ArrowUpRight className="size-6" />
        </span>
      </div>
      {eigenname ? (
        <p lang={eigenname.lang} dir={eigenname.dir} className="mt-auto self-start text-20 font-bold text-weiss">
          {eigenname.text}
        </p>
      ) : null}
      <h3 className={`text-36 leading-none font-bold text-balance md:text-display-2 ${eigenname ? '' : 'mt-auto'}`}>
        <a href={adresse} className="text-weiss no-underline outline-none after:absolute after:inset-0 hover:text-weiss">
          {titel}
        </a>
      </h3>
      <p className="max-w-text text-18 text-pretty max-md:pe-20 max-md:leading-snug max-md:in-[.wischreihe]:pe-0">{text}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 max-md:pe-24 max-md:in-[.wischreihe]:pe-0">
        <span className="font-bold">{stufen}</span>
        {hinweis ? (
          <span lang={hinweis.lang} className="rounded-pill bg-weiss px-3 py-1 text-16 font-bold text-tinte">
            {hinweis.text}
          </span>
        ) : null}
      </div>
    </li>
  );
}
