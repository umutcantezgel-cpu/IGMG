import { ArrowRight, Images, LogIn } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import { Button } from '@/components/ui/button';
import { Marke } from '@/components/verwaltung/anmeldung/Marke';
import { Feld } from '@/components/verwaltung/Feld';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VORFUEHRUNG_PASSWORT, type VorfuehrungsKonto } from '@/lib/vorfuehrung/konten';
import { Tuergasse } from './Tuergasse';

/** Anmelden und Abmelden als gewöhnliches Formular und gewöhnliche Links (`src/app/api/vorfuehrung/`). */
const ANMELDEN = '/api/vorfuehrung/anmelden';
const ABMELDEN = '/api/vorfuehrung/abmelden';

const WEG = 'inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold';

/**
 * Anmeldeseite der Vorführung mit Testzugang (ADR 0052): links ein Login-Fenster – Benutzername, Passwort, Anmelden –, rechts
 * eine Gasse mit neun Türen (`Tuergasse`): je Benutzername ein eigener Bereich mit eigenen Rechten, ein Klick auf die Tür
 * meldet direkt an. Das Passwort ist für alle gleich und hängt als Schlüssel am Formular. Der Testzugang schützt nichts,
 * die Vorführung enthält nur Beispieldaten. Wer schon angemeldet ist, sieht das hier und kann den Benutzer wechseln. Ganz
 * ohne Client-JavaScript: ein gewöhnliches Formular und gewöhnliche Links auf `/api/vorfuehrung/anmelden`, die mit einer
 * Weiterleitung antworten; falsche Eingaben kommen mit `?fehler=1` zurück.
 */
export async function TestZugang({
  fehler,
  abgemeldet,
  angemeldet,
  weiter,
}: {
  fehler: boolean;
  abgemeldet: boolean;
  angemeldet: VorfuehrungsKonto | null;
  /** geprüftes Ziel nach der Anmeldung: die Seite, von der man kam */
  weiter: string | null;
}) {
  const t = await getTranslations('verwaltung.vorfuehrung');
  const tv = await getTranslations('verwaltung');
  return (
    <main id="inhalt" className="grid min-h-dvh bg-papier lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <section aria-labelledby="anmelden-titel" className="min-w-0">
        <div className="flex flex-col px-4 py-8 md:px-8 lg:sticky lg:top-0 lg:min-h-dvh lg:py-10 xl:px-12">
          <Marke bereich={tv('titel')} />
          <div className="mt-8 max-w-120 lg:my-auto lg:py-6">
            <h1 id="anmelden-titel" className="text-display-1 font-bold">
              {t('titel')}
            </h1>
            <p className="mt-3 text-18 text-pretty text-tinte-2">{t('untertitel')}</p>
            <div className="mt-5 flex flex-col gap-3 empty:hidden">
              {fehler ? (
                <Meldung art="fehler" id="testzugang-meldung">
                  {t('fehler')}
                </Meldung>
              ) : null}
              {abgemeldet ? <Meldung art="info">{t('abgemeldet')}</Meldung> : null}
              {angemeldet ? (
                <div className="border-y-2 border-tinte py-4">
                  <p className="text-20 font-bold">{t('angemeldet', { name: t(`konten.${angemeldet.schluessel}.name`) })}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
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
            <form method="post" action={ANMELDEN} className="mt-6 flex flex-col gap-5">
              {weiter ? <input type="hidden" name="weiter" value={weiter} /> : null}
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
            {/* Schlüsselanhänger: ein Passwort für alle neun Türen */}
            <p className="mt-8 flex items-center gap-4 bg-lampe py-3 pr-5 pl-4">
              <span aria-hidden className="size-9 shrink-0 bg-koralle sternform" />
              <span className="flex min-w-0 flex-col">
                <span className="text-16 text-tinte-2">{t('passwortAlle')}</span>
                <strong className="font-display text-30 leading-tight font-bold break-all">{VORFUEHRUNG_PASSWORT}</strong>
              </span>
            </p>
          </div>
          <div className="mt-6 max-w-120">
            <p className="text-16 text-pretty text-tinte-2">{t('hinweis')}</p>
            <div className="mt-1 flex flex-col">
              <NextLink href="/verwaltung/rundgang" prefetch={false} className={WEG}>
                <Images aria-hidden className="size-5 shrink-0" />
                {t('rundgang')}
              </NextLink>
              <NextLink href="/" prefetch={false} className={WEG}>
                {tv('shell.zurWebsite')}
              </NextLink>
            </div>
          </div>
        </div>
      </section>
      <Tuergasse anmelden={ANMELDEN} weiter={weiter} />
    </main>
  );
}
