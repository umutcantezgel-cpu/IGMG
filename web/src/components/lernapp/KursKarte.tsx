import { ArrowRight } from 'lucide-react';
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
 * Deutsch“) steht als Plakette. Das Gitter läuft zur Textseite hin aus und ist in `rtl` gespiegelt.
 */
export function KursKarte({
  adresse,
  titel,
  text,
  stufen,
  eigenname,
  hinweis,
  glasur = 'gruen',
}: {
  adresse: string;
  titel: string;
  text: string;
  stufen: string;
  eigenname?: { text: string; lang: string; dir: 'ltr' | 'rtl' };
  hinweis?: { text: string; lang?: string };
  glasur?: KursGlasur;
}) {
  const g = GLASUR[glasur];
  return (
    <li
      className={`group relative isolate flex min-h-64 druck flex-col gap-2 overflow-clip rounded-lg p-6 text-weiss focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-gruen-950 md:min-h-80 md:p-8 ${g.flaeche}`}
    >
      <div aria-hidden className="absolute inset-0 -z-10 rtl:-scale-x-100">
        <Gitter
          art={g.art}
          groesse={g.groesse}
          winkel={g.winkel}
          strich={1.4}
          className="absolute inset-0 size-full platte-auslauf text-gold opacity-60 transition-opacity duration-(--dauer-wechsel) group-hover:opacity-100 motion-reduce:transition-none"
        />
      </div>
      {eigenname ? (
        <p lang={eigenname.lang} dir={eigenname.dir} className="self-start text-24 font-bold text-weiss">
          {eigenname.text}
        </p>
      ) : null}
      <h3 className="mt-auto text-36 leading-none font-bold text-balance md:text-48">
        <a href={adresse} className="text-weiss no-underline outline-none after:absolute after:inset-0 hover:text-weiss">
          {titel}
        </a>
      </h3>
      <p className="max-w-text text-18 text-pretty">{text}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <span className="font-bold">{stufen}</span>
        {hinweis ? (
          <span lang={hinweis.lang} className="rounded-pill bg-weiss px-3 py-1 text-16 font-bold text-tinte">
            {hinweis.text}
          </span>
        ) : null}
        <ArrowRight aria-hidden className="ms-auto size-8 shrink-0 rtl:rotate-180" />
      </div>
    </li>
  );
}
