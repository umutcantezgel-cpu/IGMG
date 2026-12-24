import '@/app/gestaltung/lernseiten.css';
import { ArrowRight } from 'lucide-react';
import { formatiere, intlSprache, type Ziffern } from '@/lib/lernapp/format';
import { type Oberflaeche, richtung } from '@/lib/lernapp/kurse';
import type { GeschaffteLektion, NochEinmalStand } from '@/lib/lernapp/oberflaeche/nocheinmal';
import { Startbalken } from './teppich/Startbalken';

export type NochEinmalTexte = {
  /** „Noch einmal üben“ */
  nochEinmal: string;
  /** „Lektion {n}“, wenn der Titel nicht zu haben ist */
  lektion: string;
  /** Vermerke des Wissenskurses, wie im Lernpfad */
  entwurf: string;
  geprueft: string;
};

/** Geschaffte Lektionen zum Nochmal-Üben: die erste als goldener Startbalken, die übrigen als ruhige Zeilen darunter. */
export function NochEinmal({
  stand: { lektionen, titelSprache },
  adresse,
  texte,
  ui,
  ziffern,
}: {
  stand: NochEinmalStand;
  /** Lernpfad des Kurses */
  adresse: string;
  texte: NochEinmalTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
}) {
  const weg = (l: GeschaffteLektion) => `${adresse}/ueben?l=${encodeURIComponent(l.schluessel)}`;
  const titel = (l: GeschaffteLektion) =>
    l.titel
      ? { text: l.titel, ...(titelSprache ? { sprache: titelSprache } : {}) }
      : { text: formatiere(texte.lektion, { n: l.nummer }, ui, ziffern) };
  // Ein Titel des Wissenskurses steht nie ohne seinen Vermerk
  const vermerk = ({ vermerk: v }: GeschaffteLektion) => {
    if (!v) return null;
    if (!v.geprueftAm) return texte.entwurf;
    const datum = new Intl.DateTimeFormat(intlSprache(ui, ziffern), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    return formatiere(texte.geprueft, { datum: datum.format(new Date(`${v.geprueftAm}T00:00:00Z`)) }, ui, ziffern);
  };
  const [erste, ...weitere] = lektionen;
  if (!erste) return null;
  const ersterVermerk = vermerk(erste);
  return (
    <div className="nocheinmal" data-noch-einmal={lektionen.length}>
      <Startbalken
        anfang={{
          lektion: weg(erste),
          nummer: 1,
          zeile: texte.nochEinmal,
          titel: titel(erste),
          einheit: ersterVermerk ? { text: ersterVermerk } : null,
        }}
        wege={
          weitere.length ? (
            <ul className="nocheinmal-liste">
              {weitere.map((l) => {
                const t = titel(l);
                const v = vermerk(l);
                return (
                  <li key={l.schluessel}>
                    <a href={weg(l)} className="druck">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span
                          lang={t.sprache}
                          dir={t.sprache ? richtung(t.sprache) : undefined}
                          className="text-18 leading-tight font-bold md:text-20"
                        >
                          {t.text}
                        </span>
                        {v ? <span className="text-16 leading-snug">{v}</span> : null}
                      </span>
                      <ArrowRight aria-hidden className="size-6 shrink-0 text-gold rtl:rotate-180" />
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : null
        }
      />
    </div>
  );
}
