import { ArrowUp, LogIn } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import type { CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import { Marke } from '@/components/verwaltung/anmeldung/Marke';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Himmel } from '@/components/website/ornament/Himmel';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { AUFNAHMEN, RUNDGANG_GRUPPEN, aufnahmeAdresse, type GruppenId, type SchirmId } from './aufnahmen';
import '@/app/gestaltung/vorfuehrung.css';

/** Glasur des Kapitels: Grund, Schrift, Akzent */
const GLASUR: Record<GruppenId, { grund: string; text: string; akzent: string }> = {
  einstieg: { grund: 'gruen-950', text: 'weiss', akzent: 'gold' },
  inhalte: { grund: 'salbei', text: 'weiss', akzent: 'lampe' },
  gebet: { grund: 'zypresse', text: 'weiss', akzent: 'gold' },
  unterricht: { grund: 'minze', text: 'tinte', akzent: 'gruen-950' },
  kommunikation: { grund: 'lampe', text: 'tinte', akzent: 'koralle' },
  betrieb: { grund: 'gruen-800', text: 'weiss', akzent: 'gold' },
  mitglieder: { grund: 'salbei', text: 'weiss', akzent: 'lampe' },
  lehrkraft: { grund: 'gold', text: 'tinte', akzent: 'gruen-950' },
};

/**
 * Rundgang der Vorführung ohne Datenbank (ADR 0019, 0051, 0055; Auftrag des Nutzers vom 23.11.2026: „es ist eine
 * Testversion – mach, dass man das Design einfach alles begutachten kann“): jeder Bildschirm hinter der Anmeldung als
 * Aufnahme aus der Testumgebung – Verwaltung, „Mein Bereich“ und Unterricht, je für Computer und Handy. Die Aufnahmen
 * zeigen Beispieldaten; das steht oben auf der Seite. Mit verbundener Datenbank erscheint der Rundgang nicht
 * (`verwaltung/layout.tsx`).
 *
 * Aufbau: acht Kapitel in ihrer Glasur, je Kapitel ein Gang, den man seitwärts entlanggeht; das Verzeichnis links springt
 * zu jedem Bild. Ohne Client-JavaScript: Rollen mit Einrasten, Pfeile an den Seiten, wo der Browser `::scroll-button`
 * kennt. Jede Aufnahme hat ihre eigene Laufleiste; der Link im Rahmen öffnet die Datei in voller Größe und macht den
 * Rahmen mit der Tastatur erreichbar. Bilder laden erst in der Nähe des sichtbaren Bereichs.
 */
export async function Rundgang() {
  const t = await getTranslations('verwaltung.rundgang');
  const tv = await getTranslations('verwaltung');
  const anzahl = RUNDGANG_GRUPPEN.reduce((n, g) => n + g.schirme.length, 0);
  // Vorführung mit Testzugang (ADR 0052): Der Rundgang ist dort die Zugabe zum Ansehen, ausprobiert wird mit dem Testzugang
  const testzugang = vorfuehrung();
  return (
    <>
      <a
        href="#inhalt"
        className="sr-only z-(--ebene-sprung) rounded-md bg-weiss px-4 py-3 font-bold focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {tv('shell.zumInhalt')}
      </a>
      <div id="anfang" className="relative isolate overflow-clip bg-licht-1 text-licht-text">
        <div aria-hidden className="absolute inset-0 -z-10 buehne-himmel">
          <Himmel id="rundgang" auslauf="himmel-auslauf-links" kante="var(--color-papier)" />
        </div>
        <header className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 pt-6 md:px-8">
          <Marke bereich={tv('titel')} />
          <NextLink
            href="/"
            prefetch={false}
            className="inline-flex min-h-12 items-center font-bold text-licht-text outline-licht-text hover:text-licht-text"
          >
            {tv('shell.zurWebsite')}
          </NextLink>
        </header>
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-10 pb-32 md:px-8 md:pt-20 md:pb-40">
          <h1 className="max-w-4xl text-display-1 leading-none font-bold text-balance lg:text-[6rem]">{t('titel')}</h1>
          <p className="mt-6 max-w-text text-20 leading-einleitung text-pretty text-licht-text-2 md:text-24 md:leading-snug">
            {t(testzugang ? 'einleitungTestzugang' : 'einleitung')}
          </p>
          {testzugang ? (
            <p className="mt-8">
              <Button asChild className="bg-licht-knopf text-licht-knopf-text hover:bg-licht-knopf hover:text-licht-knopf-text">
                <NextLink href="/verwaltung/anmelden" prefetch={false}>
                  <LogIn aria-hidden />
                  {t('zumTestzugang')}
                </NextLink>
              </Button>
            </p>
          ) : null}
        </div>
      </div>
      <main id="inhalt" tabIndex={-1} className="focus:outline-none">
        <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-6 px-4 pt-4 pb-12 md:px-8 md:pb-16 lg:grid-cols-2 lg:items-end">
          <p className="font-display text-30 leading-tight font-bold text-balance md:text-48">
            {t('umfang', { schirme: anzahl, bereiche: RUNDGANG_GRUPPEN.length })}
          </p>
          <div className="flex flex-col gap-4">
            <p className="text-18 text-pretty text-tinte-2">{t('bedienung')}</p>
            <Meldung art="info">{t(testzugang ? 'hinweisTestzugang' : 'hinweis')}</Meldung>
          </div>
        </div>
        <nav aria-label={t('bereiche')} data-dunkel className="sticky top-0 z-(--ebene-kopf) bg-tinte text-weiss">
          <ul className="flex overflow-x-auto">
            {RUNDGANG_GRUPPEN.map((g) => (
              <li key={g.id} className="shrink-0 grow">
                <a
                  href={`#${g.id}`}
                  style={{ '--grund': `var(--color-${g.id === 'einstieg' ? 'weiss' : GLASUR[g.id].grund})` } as CSSProperties}
                  className="flex min-h-13 items-center gap-2 px-3 text-16 font-bold whitespace-nowrap text-weiss no-underline -outline-offset-4 outline-weiss hover:bg-gruen-800 hover:text-weiss"
                >
                  <span aria-hidden className="size-4 shrink-0 bg-(--grund) sternform" />
                  {t(`gruppen.${g.id}.titel`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {RUNDGANG_GRUPPEN.map((g, nr) => {
          const glasur = GLASUR[g.id];
          return (
            <section
              key={g.id}
              id={g.id}
              aria-labelledby={`${g.id}-titel`}
              data-taglicht={glasur.text === 'tinte' || undefined}
              className="rundgang-kapitel"
              style={
                {
                  '--grund': `var(--color-${glasur.grund})`,
                  '--schrift': `var(--color-${glasur.text})`,
                  '--akzent': `var(--color-${glasur.akzent})`,
                } as CSSProperties
              }
            >
              <div className="rundgang-seite">
                <p aria-hidden className="font-display text-ziffer leading-none font-bold text-(--akzent) tabular-nums">
                  {nr + 1}
                </p>
                <h2 id={`${g.id}-titel`} className="mt-3 text-display-2 font-bold text-balance lg:text-36">
                  {t(`gruppen.${g.id}.titel`)}
                </h2>
                <p className="mt-3 text-18 text-pretty">{t(`gruppen.${g.id}.text`)}</p>
                <nav aria-label={t('inhalt')} className="mt-6 max-lg:hidden">
                  <ol className="border-t-2 border-(--akzent)">
                    {g.schirme.map((id) => (
                      <li key={id}>
                        <a
                          href={`#${id}`}
                          className="flex min-h-10 items-center py-1 text-16 leading-snug font-bold text-(--schrift) no-underline outline-(--schrift) hover:text-(--schrift) hover:underline"
                        >
                          {t(`schirme.${id}.titel`)}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
                <a
                  href="#anfang"
                  className="mt-6 inline-flex min-h-12 items-center gap-2 text-16 font-bold text-(--schrift) outline-(--schrift) hover:text-(--schrift) max-lg:hidden"
                >
                  <ArrowUp aria-hidden className="size-5" />
                  {t('nachOben')}
                </a>
              </div>
              <div className="rundgang-gang">
                {g.schirme.map((id, i) => (
                  <Schirm
                    key={id}
                    id={id}
                    nr={`${i + 1}/${g.schirme.length}`}
                    titel={t(`schirme.${id}.titel`)}
                    text={t(`schirme.${id}.text`)}
                    texte={{
                      computer: t('computer'),
                      telefon: t('telefon'),
                      bild: (geraet) => t('bild', { titel: t(`schirme.${id}.titel`), geraet }),
                      oeffnen: (geraet) => t('oeffnen', { titel: t(`schirme.${id}.titel`), geraet }),
                    }}
                  />
                ))}
              </div>
            </section>
          );
        })}
        <a
          href="#anfang"
          className="flex min-h-18 items-center justify-center gap-3 bg-tinte font-display text-20 font-bold text-weiss no-underline -outline-offset-4 outline-weiss hover:text-weiss"
        >
          <ArrowUp aria-hidden className="size-6" />
          {t('nachOben')}
        </a>
      </main>
    </>
  );
}

type SchirmTexte = { computer: string; telefon: string; bild: (geraet: string) => string; oeffnen: (geraet: string) => string };

/** Ein Bild im Gang: das Fenster am Computer, davor das Handy, darunter Titel und ein Satz Nutzen. */
function Schirm({ id, nr, titel, text, texte }: { id: SchirmId; nr: string; titel: string; text: string; texte: SchirmTexte }) {
  const geraete = [
    { art: 'desktop', name: texte.computer, klasse: 'rundgang-fenster' },
    { art: 'telefon', name: texte.telefon, klasse: 'rundgang-handy' },
  ] as const;
  return (
    <article id={id} aria-labelledby={`${id}-titel`} className="rundgang-schirm">
      <div className="rundgang-geraete">
        {geraete.map((g) => {
          const a = AUFNAHMEN[id][g.art];
          return (
            <div key={g.art} className={g.klasse}>
              <a href={aufnahmeAdresse(id, g.art)} aria-label={texte.oeffnen(g.name)} className="block -outline-offset-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- feste Datei aus public/, kein Client-JavaScript */}
                <img
                  src={aufnahmeAdresse(id, g.art)}
                  alt={texte.bild(g.name)}
                  width={a.breite}
                  height={a.hoehe}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full"
                />
              </a>
            </div>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-6">
        <h3 id={`${id}-titel`} className="font-display text-24 leading-tight font-bold md:text-30">
          {titel}
        </h3>
        <p aria-hidden className="font-display text-20 font-bold text-(--akzent) tabular-nums">
          {nr}
        </p>
        <p className="mt-2 max-w-text text-18 text-pretty">{text}</p>
      </div>
    </article>
  );
}
