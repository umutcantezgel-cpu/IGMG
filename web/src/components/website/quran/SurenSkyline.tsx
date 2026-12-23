import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { SureKurz } from '@/server/queries/quran';

/** Anteil der Pfeilerhöhe: Wurzel der Verszahl, damit auch die kurzen Suren sichtbar bleiben. */
const anteil = (verse: number, laengste: number) => Math.sqrt(verse / laengste);

/** Platz jeder Sure in einer Ordnung (0 = ganz rechts), nach ihrer Nummer im Koran */
function plaetze(suren: readonly SureKurz[], vergleich: (a: SureKurz, b: SureKurz) => number): Map<number, number> {
  return new Map([...suren].sort(vergleich).map((s, platz) => [s.nr, platz]));
}

/**
 * Suren-Skyline (Musterkatalog Nr. 7): der Bestand als Kopfbild. Jede Sure ist ein Pfeiler, die Höhe folgt der Verszahl,
 * die Farbe dem Offenbarungsort; die Reihe läuft wie der gedruckte Koran von rechts nach links. Alles gerechnet aus den
 * vorhandenen Daten. Bild und Abkürzung für den Zeiger: Für Tastatur und Screenreader trägt das Suren-Register darunter
 * alle Wege, deshalb ist die Reihe hier verborgen (die Aussage steht als Satz darunter). Am Telefon nur Bild.
 *
 * Drei Ordnungen (Welle 19, A2): wie im Koran, nach Länge, nach der Offenbarungsfolge der Quelle. Jeder Pfeiler kennt seine drei
 * Plätze (`--i`, `--l`, `--o`), `quran.css` schiebt ihn an den gewählten – ohne JavaScript.
 */
export async function SurenSkyline({ suren, sprache }: { suren: SureKurz[]; sprache: Locale }) {
  const t = await getTranslations('quranSeite');
  const nachLaenge = [...suren].sort((a, b) => b.verseAnzahl - a.verseAnzahl || a.nr - b.nr);
  const laengste = nachLaenge[0];
  const laenge = plaetze(suren, (a, b) => b.verseAnzahl - a.verseAnzahl || a.nr - b.nr);
  const offenbarung = suren.every((s) => s.folge !== null) ? plaetze(suren, (a, b) => (a.folge ?? 0) - (b.folge ?? 0)) : null;
  const ordnungen = [
    { wert: 'koran', text: t('uebersicht.skylineText') },
    {
      wert: 'laenge',
      text: t('uebersicht.ordnung.laengeText', {
        lang: laengste.umschrift,
        meiste: laengste.verseAnzahl,
        wenigste: nachLaenge.at(-1)?.verseAnzahl ?? 0,
      }),
    },
    ...(offenbarung ? [{ wert: 'offenbarung', text: t('uebersicht.ordnung.offenbarungText') } as const] : []),
  ] as const;
  const muster = pfadFuer({ pathname: '/quran/[sure]', params: { sure: '__s__' } }, sprache);
  return (
    <div className="surenordnung pointer-events-none relative max-md:-mt-10 md:-mt-64">
      <div className="relative">
        {/* Boden: deckt die Sternkante des Himmels ab, damit die Pfeiler in jedem Licht frei stehen */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-licht-1 from-45% to-transparent" />
        <div aria-hidden dir="rtl" className="relative mx-auto max-w-(--container-inhalt) px-4 md:px-8">
          <div className="skyline">
            {suren.map((s, i) => (
              <a
                key={s.nr}
                href={muster.replace('__s__', String(s.nr))}
                tabIndex={-1}
                data-ort={s.ort}
                style={
                  {
                    '--h': `${(anteil(s.verseAnzahl, laengste.verseAnzahl) * 100).toFixed(1)}%`,
                    '--i': i,
                    '--l': laenge.get(s.nr),
                    '--o': offenbarung?.get(s.nr),
                  } as CSSProperties
                }
              >
                <span dir="ltr">
                  {s.nr} {s.umschrift}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
      {/* Schon Papier: Die Pfeiler stehen auf seiner Kante */}
      <div className="pointer-events-auto bg-papier text-tinte">
        <div className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-end justify-between gap-x-10 gap-y-3 px-4 pt-4 md:px-8 md:pt-6">
          <fieldset className="min-w-0">
            <legend className="sr-only">{t('uebersicht.ordnung.titel')}</legend>
            <div className="flex flex-wrap gap-2 md:gap-3">
              {ordnungen.map(({ wert }) => (
                <label
                  key={wert}
                  className="inline-flex min-h-12 druck cursor-pointer items-center rounded-pill border-2 border-tinte bg-weiss px-4 text-16 font-bold transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand has-checked:border-zypresse has-checked:bg-zypresse has-checked:text-weiss has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinte md:px-5 md:text-18"
                >
                  <input type="radio" name="suren-ordnung" value={wert} defaultChecked={wert === 'koran'} className="sr-only" />
                  {t(`uebersicht.ordnung.${wert}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <ul className="flex shrink-0 flex-wrap gap-x-7 gap-y-1 text-18 max-md:text-16 md:min-h-12 md:items-center gross:shrink">
            {(['mekki', 'medeni'] as const).map((ort) => (
              <li key={ort} className="inline-flex items-center gap-2.5 font-bold">
                <span aria-hidden data-ort={ort} className="skyline-probe" />
                {t(`ort.${ort}`)}
              </li>
            ))}
          </ul>
          <div aria-live="polite" className="ordnung-saetze basis-full text-18 text-pretty text-tinte-2 max-md:text-16 max-md:leading-snug">
            {ordnungen.map(({ wert, text }) => (
              <p key={wert} data-ordnung={wert}>
                {text}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Dieselbe Zeichnung klein (Kopf der Leseseiten): wo im Koran steht dieser Abschnitt? Seine Pfeiler sind golden. */
export function SurenSkylineKlein({ suren, von, bis, className }: { suren: SureKurz[]; von: number; bis: number; className?: string }) {
  const laengste = Math.max(...suren.map((s) => s.verseAnzahl));
  const n = suren.length;
  const eigen = (s: SureKurz) => s.nr >= von && s.nr <= bis;
  const balken = (s: SureKurz) => {
    const h = Math.max(3, Math.round(anteil(s.verseAnzahl, laengste) * 40));
    return `M${(n - s.nr) * 10 + 1} 40v-${h}h8v${h}z`;
  };
  return (
    <svg viewBox={`0 0 ${n * 10} 40`} preserveAspectRatio="none" aria-hidden="true" className={className}>
      <path
        d={suren
          .filter((s) => !eigen(s))
          .map(balken)
          .join('')}
        fill="currentColor"
        fillOpacity={0.5}
      />
      {/* Eine Sure: ganzer Pfeiler, sonst wären kurze Suren nicht zu finden; mehrere: goldener Grund und ihre Pfeiler */}
      <path d={`M${(n - bis) * 10} 40v-40h${(bis - von + 1) * 10}v40z`} className="fill-gold" fillOpacity={von === bis ? 1 : 0.35} />
      {von === bis ? null : <path d={suren.filter(eigen).map(balken).join('')} className="fill-gold" />}
    </svg>
  );
}
