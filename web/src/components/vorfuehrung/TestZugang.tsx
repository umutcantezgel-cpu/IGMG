import { ArrowRight, Images, LogIn } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Image from 'next/image';
import NextLink from 'next/link';
import { AnmeldeBuehne, TAFEL } from '@/components/konto/AnmeldeBuehne';
import { Button } from '@/components/ui/button';
import { Feld } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VORFUEHRUNG_KONTEN, VORFUEHRUNG_PASSWORT, type VorfuehrungsKonto } from '@/lib/vorfuehrung/konten';

/** Anmelden und Abmelden als gewöhnliches Formular und gewöhnliche Links (`src/app/api/vorfuehrung/`). */
const ANMELDEN = '/api/vorfuehrung/anmelden';
const ABMELDEN = '/api/vorfuehrung/abmelden';

const WEG =
  'inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-4 outline-licht-text hover:text-licht-text';

const BEREICHE = [
  { bereich: 'verwaltung', titel: 'gruppeVerwaltung' },
  { bereich: 'mein-bereich', titel: 'gruppeMeinBereich' },
] as const;

/**
 * Anmeldeseite der Vorführung mit Testzugang (ADR 0052): ein Login-Fenster – Benutzername, Passwort, Anmelden. Je nach
 * Benutzername öffnet sich ein eigener Bereich mit eigenen Rechten (sechs Rollen der Verwaltung, drei Kontoarten in „Mein
 * Bereich“). Daneben die Liste der Benutzernamen mit dem, was sie sehen und dürfen, und je einem Knopf zum direkten
 * Anmelden; das Passwort ist für alle gleich und steht dabei. Der Testzugang schützt nichts, die Vorführung enthält nur
 * Beispieldaten. Wer schon angemeldet ist, sieht das hier und kann den Benutzer wechseln. Ganz ohne Client-JavaScript:
 * ein gewöhnliches Formular und gewöhnliche Links auf `/api/vorfuehrung/anmelden`, die mit einer Weiterleitung antworten;
 * falsche Eingaben kommen mit `?fehler=1` zurück.
 */
export async function TestZugang({
  fehler,
  abgemeldet,
  angemeldet,
}: {
  fehler: boolean;
  abgemeldet: boolean;
  angemeldet: VorfuehrungsKonto | null;
}) {
  const t = await getTranslations('verwaltung.vorfuehrung');
  const tv = await getTranslations('verwaltung');
  return (
    <AnmeldeBuehne voll>
      <main id="inhalt" className="mx-auto w-full max-w-(--container-inhalt) px-4 py-8 md:px-8 md:py-12">
        <div className="mb-8 flex items-center gap-4 md:mb-12">
          <Image src="/bilder/logos/logo-igmg-wetzlar.png" alt="" width={40} height={40} className="size-10 rounded-sm" />
          <p className="font-display text-24 font-bold">IGMG Wetzlar</p>
        </div>
        <div className="flex flex-col gap-8 verwaltung:flex-row verwaltung:items-start verwaltung:gap-10">
          <section aria-labelledby="anmelden-titel" className="w-full shrink-0 verwaltung:sticky verwaltung:top-8 verwaltung:w-112">
            <div className={TAFEL}>
              <h1 id="anmelden-titel" className="text-display-2 font-bold">
                {t('titel')}
              </h1>
              <p className="mt-3 text-pretty text-tinte-2">{t('untertitel')}</p>
              <div className="mt-5 flex flex-col gap-3">
                {fehler ? (
                  <Meldung art="fehler" id="testzugang-meldung">
                    {t('fehler')}
                  </Meldung>
                ) : null}
                {abgemeldet ? <Meldung art="info">{t('abgemeldet')}</Meldung> : null}
                {angemeldet ? (
                  <div className="rounded-md border border-gruen-700 bg-gruen-50 px-4 py-3">
                    <p className="font-bold text-gruen-800">{t('angemeldet', { name: t(`konten.${angemeldet.schluessel}.name`) })}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Button asChild size="sm">
                        <NextLink href={angemeldet.ziel} prefetch={false}>
                          {t('weiter')}
                          <ArrowRight aria-hidden />
                        </NextLink>
                      </Button>
                      <Button asChild variant="link" size="sm">
                        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Route Handler (GET), keine Seite: volle Anfrage nötig */}
                        <a href={ABMELDEN}>{t('abmelden')}</a>
                      </Button>
                    </div>
                    <p className="mt-2 text-16 text-tinte-2">{t('wechseln')}</p>
                  </div>
                ) : null}
              </div>
              <form method="post" action={ANMELDEN} className="mt-5 flex flex-col gap-5">
                <Feld
                  id="testzugang-benutzername"
                  name="benutzername"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  label={t('benutzername')}
                />
                <Feld
                  id="testzugang-passwort"
                  name="passwort"
                  type="password"
                  autoComplete="current-password"
                  required
                  label={t('passwort')}
                />
                <Button type="submit" className="w-full">
                  <LogIn aria-hidden />
                  {t('anmelden')}
                </Button>
              </form>
            </div>
            <p className="mt-5 max-w-text text-18 text-pretty">{t('hinweis')}</p>
            <div className="mt-2 flex flex-col">
              <NextLink href="/verwaltung/rundgang" prefetch={false} className={WEG}>
                <Images aria-hidden className="size-5 shrink-0" />
                {t('rundgang')}
              </NextLink>
              <NextLink href="/" prefetch={false} className={WEG}>
                {tv('shell.zurWebsite')}
              </NextLink>
            </div>
          </section>

          <section aria-labelledby="zugaenge-titel" className={`flex-1 ${TAFEL}`}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <h2 id="zugaenge-titel" className="text-display-2 font-bold">
                {t('zugaenge')}
              </h2>
              <p className="flex flex-col">
                <span className="text-16 text-tinte-2">{t('passwortAlle')}</span>
                <strong className="font-display text-30 leading-tight font-bold break-all">
                  {VORFUEHRUNG_PASSWORT}
                </strong>
              </p>
            </div>
            {BEREICHE.map((b) => (
              <div key={b.bereich} className="mt-8">
                <h3 className="text-18 font-bold text-tinte-2">{t(b.titel)}</h3>
                <ul className="mt-2 border-b-2 border-tinte">
                  {VORFUEHRUNG_KONTEN.filter((k) => k.bereich === b.bereich).map((k) => {
                    const name = t(`konten.${k.schluessel}.name`);
                    return (
                      <li
                        key={k.schluessel}
                        className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-t-2 border-tinte py-4 transition-colors duration-(--dauer-rueckmeldung) hover:bg-sand md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)_auto] md:gap-x-8"
                      >
                        <strong className="col-start-1 row-start-1 font-display text-24 leading-tight font-bold break-all md:text-30">
                          {k.benutzername}
                        </strong>
                        <p className="text-16 text-pretty text-tinte-2 max-md:col-span-2 max-md:row-start-2">
                          <span className="block text-18 font-bold text-tinte">{name}</span>
                          {t(`konten.${k.schluessel}.text`)}
                        </p>
                        <a
                          href={`${ANMELDEN}?als=${k.schluessel}`}
                          aria-label={t('anmeldenAls', { name })}
                          title={t('direkt')}
                          className="flex size-12 items-center justify-center rounded-pill bg-gruen-700 text-weiss after:absolute after:inset-0 hover:bg-gruen-800 hover:text-weiss motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-eintritt motion-safe:group-hover:translate-x-1 max-md:col-start-2 max-md:row-start-1"
                        >
                          <ArrowRight aria-hidden className="size-6" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        </div>
      </main>
    </AnmeldeBuehne>
  );
}
