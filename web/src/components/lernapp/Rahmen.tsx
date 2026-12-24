import { ChartNoAxesColumnIncreasing, House, Library, Settings } from 'lucide-react';
import type { ReactNode } from 'react';
import { FussSchmal } from '@/components/website/fuss/Schmal';
import { Header } from '@/components/website/Header';
import { LichtDerZeit } from '@/components/website/LichtDerZeit';
import type { SprachEintrag } from '@/components/website/kopf/Sprachwahl';
import { funktionAn } from '@/lib/funktionen';
import { lernAdresse } from '@/lib/lernapp/adressen';
import { istKursSlug, kursInOberflaeche, OBERFLAECHEN, richtung, type Oberflaeche } from '@/lib/lernapp/kurse';
import { lernTexte } from '@/lib/lernapp/texte';
import { LernStern } from './Zeichen';

export type Bereich = 'start' | 'fortschritt' | 'wortschatz' | 'einstellungen';

/** Bereiche der Leiste „Lernen“; `spiegeln`: gerichtetes Zeichen (steigende Säulen), in `rtl` gespiegelt (KERN 4.0 §7). */
const NAV = [
  { bereich: 'start', pfad: '', Zeichen: House, spiegeln: false },
  { bereich: 'fortschritt', pfad: 'fortschritt', Zeichen: ChartNoAxesColumnIncreasing, spiegeln: true },
  { bereich: 'wortschatz', pfad: 'wortschatz', Zeichen: Library, spiegeln: false },
  { bereich: 'einstellungen', pfad: 'einstellungen', Zeichen: Settings, spiegeln: false },
] as const;

/**
 * Rahmen jeder Seite im Lernbereich – derselbe wie auf der Website (eine Website, ein Rahmen): Sprunglink, Kopfzeile der
 * Website (Logo, Hauptmenü, Suche, Sprachwahl, Anmelden; „Bildung“ ist markiert), darunter die Leiste „Lernen“ mit den
 * vier Bereichen, Hauptinhalt, Hinweisband des Lernbereichs und der schmale Fuß (`fuss/Schmal.tsx`). So führt von jeder Seite ein
 * Klick zurück auf die Website und von jeder Website-Seite einer in den Lernbereich.
 *
 * Kopf und Fuß der Website stehen in der passenden Website-Sprache (`src/i18n/request.ts`: tr bleibt tr, de und ar
 * bekommen Deutsch). In der arabischen Oberfläche sind sie als deutsch und von links nach rechts ausgezeichnet
 * (`data-website-rahmen`, Schriften in `globals.css`), der Lernbereich dazwischen bleibt arabisch und `rtl`.
 * Die Sprachwahl im Kopf nennt die Oberflächensprachen des Lernbereichs; `pfad` ist der Rest nach `/lern-app/<ui>` –
 * eine Seite, die es in einer Sprache nicht gibt (Koran-Arabisch in `ar`), führt dort zum Start. Links des Lernbereichs
 * sind einfache `<a>` (ganze Seiten, die der Service Worker vorhält). Anmelden erscheint nur mit dem Schalter `konten`,
 * „Gruppe“ nur mit `lernapp_gruppen`.
 */
export async function Rahmen({
  ui,
  bereich,
  pfad,
  children,
}: {
  ui: Oberflaeche;
  bereich: Bereich | null;
  pfad: string;
  children: ReactNode;
}) {
  const t = lernTexte(ui);
  const [konten, gruppen] = await Promise.all([funktionAn('konten'), funktionAn('lernapp_gruppen')]);
  const kurs = pfad.split('/')[0];
  const sprachZiel = (s: Oberflaeche) => (istKursSlug(kurs) && !kursInOberflaeche(kurs, s) ? lernAdresse(s) : lernAdresse(s, pfad));
  const sprachen: SprachEintrag[] = OBERFLAECHEN.map((s) => ({
    code: s,
    kurz: s.toUpperCase(),
    name: lernTexte(s)('sprache.eigenname'),
    href: sprachZiel(s),
  }));
  const weitere = [
    // Gruppe (Zuweisungen, Gruppenziel, Bestenliste) nur mit dem Schalter `lernapp_gruppen` (Personendaten, L7-02)
    ...(gruppen ? [{ adresse: lernAdresse(ui, 'gruppe'), text: t('rahmen.gruppe') }] : []),
    { adresse: lernAdresse(ui, 'quellen'), text: t('rahmen.quellen') },
    ...(konten ? [{ adresse: lernAdresse(ui, 'anmelden'), text: t('rahmen.anmelden') }] : []),
  ];
  // Website-Bausteine in der arabischen Oberfläche: deutsch, von links nach rechts
  const website = ui === 'ar' ? ({ lang: 'de', dir: 'ltr' } as const) : {};
  return (
    <>
      <LichtDerZeit />
      <a
        href="#inhalt"
        className="sr-only z-(--ebene-sprung) rounded-md bg-weiss px-4 py-3 font-bold focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t('rahmen.zumInhalt')}
      </a>
      {/* Ohne eigenen Kasten: Der Kopf haftet beim Hochrollen an der ganzen Seite (`kopf/Kopfband.tsx`) */}
      <div data-website-rahmen className="contents" {...website}>
        <Header
          aktiv="bildung"
          aktuell="lern-app"
          sprachZiel="/"
          lernbereich={{ sprache: ui, sprachen, anmeldenHref: konten ? lernAdresse(ui, 'anmelden') : undefined }}
        />
      </div>
      <nav aria-label={t('rahmen.navigation')} data-lernleiste className="border-t border-licht-text/25 bg-licht-1 text-licht-text">
        <div className="mx-auto flex max-w-(--container-inhalt) items-center gap-x-3 px-2 md:px-8 lg:gap-x-6">
          <a
            href={lernAdresse(ui)}
            className="hidden min-h-14 shrink-0 items-center gap-2 font-display text-20 font-bold text-licht-text no-underline outline-licht-text hover:text-licht-text md:inline-flex lg:text-24"
          >
            <LernStern className="size-7 shrink-0 text-licht-glanz" />
            {t('rahmen.bereich')}
          </a>
          {/* Telefon: drei beschriftete Reiter und das Zahnrad (ohne sichtbaren Text – vier Wörter passen nicht in 390 px) */}
          <ul className="grid w-full raster-lernleiste md:flex md:w-auto md:flex-1 md:gap-1">
            {NAV.map(({ bereich: b, pfad: p, Zeichen, spiegeln }) => {
              const hier = bereich === b;
              const zahnrad = b === 'einstellungen';
              return (
                <li key={b} className={zahnrad ? 'md:ms-auto' : undefined}>
                  <a
                    href={lernAdresse(ui, p)}
                    aria-current={hier ? 'page' : undefined}
                    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-b-3 text-16 font-bold no-underline -outline-offset-4 outline-licht-text md:my-1.5 md:min-h-11 md:flex-row md:gap-2 md:rounded-pill md:border-b-0 md:px-4 ${zahnrad ? 'min-w-14 px-3 md:max-lg:px-0 gross:min-w-12 gross:px-0' : 'px-1'} ${hier ? 'border-licht-text text-licht-text hover:text-licht-text md:bg-licht-text md:text-licht-1 md:hover:text-licht-1' : 'border-transparent text-licht-text hover:text-licht-text md:hover:bg-licht-text/15'}`}
                  >
                    <Zeichen
                      aria-hidden
                      className={`shrink-0 ${zahnrad ? 'size-6 lg:size-5' : 'size-5'} ${spiegeln ? 'rtl:-scale-x-100' : ''}`}
                    />
                    <span className={zahnrad ? 'sr-only lg:not-sr-only' : 'max-w-full truncate max-md:text-[min(1em,4.1vw)]'}>
                      {t(`rahmen.${b}`)}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
      <main id="inhalt" tabIndex={-1} className="raster-lernseite pb-abschnitt focus:outline-none">
        {children}
      </main>
      <section aria-label={t('rahmen.hinweisband')} data-hinweisband className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
        <div className="flex flex-col gap-4 border-t-2 border-tinte py-6">
          <p className="max-w-einleitung text-16 text-tinte-2">{t('rahmen.geraet')}</p>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <nav aria-label={t('rahmen.sprachwahl')}>
              <ul className="flex flex-wrap gap-x-2 gap-y-1">
                {OBERFLAECHEN.map((s) => (
                  <li key={s}>
                    <a
                      href={sprachZiel(s)}
                      hrefLang={s}
                      lang={s}
                      dir={richtung(s)}
                      aria-current={s === ui ? 'page' : undefined}
                      className={`inline-flex min-h-11 items-center rounded-pill px-3 font-bold no-underline hover:bg-gruen-100 ${s === ui ? 'bg-gruen-950 text-weiss hover:bg-gruen-950 hover:text-weiss' : ''}`}
                    >
                      {lernTexte(s)('sprache.eigenname')}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label={t('rahmen.fussNavigation')}>
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
                {weitere.map((l) => (
                  <li key={l.adresse}>
                    <a href={l.adresse} className="inline-flex min-h-11 items-center text-16 underline-offset-4 hover:underline">
                      {l.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </section>
      <div data-website-rahmen {...website}>
        <FussSchmal />
      </div>
    </>
  );
}
