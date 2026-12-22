import { ArrowDown, ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { JetztGeoeffnet } from '@/components/website/fuss/JetztGeoeffnet';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { Gitter } from '@/components/website/ornament/Gitter';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { telefonHref } from '@/lib/telefon';
import { cn } from '@/lib/utils';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { TEXTLINK } from './stil';

const RUBRIK = 'text-24 leading-tight font-bold';
/** Eine Angabe so groß, wie ihre Zeichenzahl in die Zeile passt (`--zeichen`), höchstens 104 px. */
const RIESIG =
  'w-fit max-w-full font-display text-[clamp(1.25rem,calc(168cqi/var(--zeichen)),6.5rem)] leading-tight font-bold wrap-anywhere text-weiss';
/** „09:00–22:00“ füllt mit dem kleinen „Uhr“ dahinter genau eine Spalte (Breite der Spalte als Maß). */
const ZEITRAUM = 'zeit text-[clamp(2rem,14cqi,6rem)] leading-none! font-bold whitespace-nowrap';
const zeichen = (text: string) => ({ '--zeichen': Math.max(text.length, 12) }) as CSSProperties;

/** „09:00–22:00 Uhr“ → Uhrzeit groß, „Uhr“ klein; Texte ohne Uhrzeit am Ende bleiben ganz. */
function teile(text: string): [gross: string, klein: string] {
  const treffer = /^(.*\d{1,2}:\d{2})(\s*\S*)$/u.exec(text);
  return treffer ? [treffer[1], treffer[2]] : [text, ''];
}

/**
 * E-Mail, Telefon, Öffnungszeiten, Notfall und Adresse als große Schrift auf Kobalt statt in Kärtchen (ADR 0055).
 * Angaben, die noch Platzhalter „[…]“ sind (G-05), erscheinen nicht (`angabe`): Telefon, Webadresse, Notfallkontakt und
 * Adresse gibt es nur mit Wert. „Zur Karte“ nur mit bestätigten Koordinaten (M-010) – ein Sprung, kein externer Dienst.
 */
export async function Erreichbar({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tf] = await Promise.all([getTranslations('kontakt'), getTranslations('kopf'), getTranslations('fuss')]);
  const telefon = angabe(kontakt.telefon);
  const telefonZiel = telefonHref(telefon);
  const website = angabe(kontakt.website);
  const notfall = angabe(kontakt.notfallTelefon);
  const notfallZiel = telefonHref(notfall);
  const adresse = angabe(kontakt.adresse);
  // Gepflegte Zeiten (dieselbe Quelle wie die Fußzeile); sonst die Texte des Entwurfs
  const zeiten = kontakt.oeffnungszeiten.length
    ? kontakt.oeffnungszeiten.map((z) => ({
        tage: <Text feld={z.tage} sprache={sprache} platzhalter />,
        zeit: oeffnungszeitText(z, sprache),
      }))
    : [
        { tage: t('oeffnungszeiten.taeglich'), zeit: t('oeffnungszeiten.taeglichZeit') },
        { tage: t('oeffnungszeiten.freitag'), zeit: t('oeffnungszeiten.freitagZeit') },
        { tage: t('oeffnungszeiten.buero'), zeit: t('oeffnungszeiten.bueroZeit') },
      ];
  const zeitraeume = kontakt.oeffnungszeiten.filter((z) => z.start && z.ende).map((z) => ({ tage: z.von, start: z.start, ende: z.ende }));

  return (
    <div className="relative isolate overflow-clip bg-kobalt text-weiss">
      <Gitter
        art="acht"
        groesse={260}
        winkel={67.5}
        strich={1}
        className="absolute inset-y-0 right-0 -z-10 h-full w-full text-tuerkis-hell opacity-20 lg:w-1/2"
      />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-abschnitt px-4 py-abschnitt md:px-8">
        <section aria-labelledby="kontakt-daten" className="@container flex flex-col gap-3">
          <h2 id="kontakt-daten" className={RUBRIK}>
            {t('kontaktdaten.titel')}
          </h2>
          <ul className="flex flex-col gap-3">
            <li>
              <a
                href={`mailto:${kontakt.email}`}
                aria-label={t('kontaktdaten.emailLabel', { email: kontakt.email })}
                className={`${RIESIG} block min-h-12 underline decoration-gold decoration-[0.06em] underline-offset-[0.14em] outline-weiss hover:text-weiss hover:decoration-weiss`}
                style={zeichen(kontakt.email)}
              >
                {kontakt.email}
              </a>
            </li>
            {telefon ? (
              <li>
                {telefonZiel ? (
                  <a
                    href={telefonZiel}
                    className={`${RIESIG} block min-h-12 no-underline outline-weiss hover:text-weiss hover:underline`}
                    style={zeichen(telefon)}
                  >
                    {telefon}
                  </a>
                ) : (
                  <span className={`${RIESIG} block`} style={zeichen(telefon)}>
                    {telefon}
                  </span>
                )}
              </li>
            ) : null}
            {website ? <li className="text-24 wrap-anywhere">{website}</li> : null}
          </ul>
        </section>

        <section aria-labelledby="kontakt-oeffnungszeiten" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1">
            <h2 id="kontakt-oeffnungszeiten" className={RUBRIK}>
              {t('oeffnungszeiten.titel')}
            </h2>
            {zeitraeume.length ? (
              <p className="flex items-center gap-2 text-20">
                {tf('jetzt')}
                <strong>
                  <JetztGeoeffnet zeitraeume={zeitraeume} geoeffnet={tf('geoeffnet')} geschlossen={tf('geschlossen')} />
                </strong>
              </p>
            ) : null}
          </div>
          <dl className={cn('grid gap-x-16 md:grid-cols-2', zeiten.length % 3 === 0 && 'lg:grid-cols-3')}>
            {zeiten.map((z, i) => {
              const [gross, klein] = teile(z.zeit);
              return (
                <div key={i} className="@container flex flex-col gap-2 border-t-2 border-current pt-4 pb-6">
                  <dt className="text-24 leading-tight font-medium md:text-30">{z.tage}</dt>
                  <dd className={/\d/u.test(gross) ? ZEITRAUM : 'text-30 leading-tight font-bold md:text-36'}>
                    {gross}
                    {klein ? <span className="text-[0.45em] font-medium">{klein}</span> : null}
                  </dd>
                </div>
              );
            })}
          </dl>
          <Link
            href="/gebetszeiten"
            aria-label={t('oeffnungszeiten.gebetszeitenLabel', { sichtbar: tk('gebetszeiten') })}
            className={TEXTLINK}
          >
            {tk('gebetszeiten')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </section>

        {notfall || adresse ? (
          <div className="grid gap-x-16 gap-y-10 md:auto-cols-fr md:grid-flow-col">
            {adresse ? (
              <section aria-labelledby="kontakt-adresse" className="flex flex-col gap-3">
                <h2 id="kontakt-adresse" className={RUBRIK}>
                  {t('adresse.titel')}
                </h2>
                <address className="flex flex-col font-display text-display-2 font-bold text-balance not-italic">
                  <span className="font-text text-20 leading-normal">{t('adresse.organisation')}</span>
                  <span>{adresse}</span>
                  <span className="font-text text-20 leading-normal font-normal">{t('adresse.land')}</span>
                </address>
                {kontakt.koordinaten ? (
                  <a href="#karte" aria-label={t('adresse.karteLabel', { adresse })} className={TEXTLINK}>
                    {t('adresse.karte')}
                    <ArrowDown aria-hidden className="size-5" />
                  </a>
                ) : null}
              </section>
            ) : null}
            {notfall ? (
              <section aria-labelledby="kontakt-notfall" className="flex flex-col gap-3">
                <h2 id="kontakt-notfall" className={RUBRIK}>
                  {t('notfall.titel')}
                </h2>
                <Text feld={kontakt.notfalltext} sprache={sprache} als="p" platzhalter className="max-w-text text-20 leading-normal" />
                {notfallZiel ? (
                  <a
                    href={notfallZiel}
                    className="flex min-h-12 w-fit items-center font-display text-display-2 font-bold wrap-anywhere text-weiss underline decoration-gold decoration-3 underline-offset-6 outline-weiss hover:text-weiss"
                  >
                    {notfall}
                  </a>
                ) : (
                  <strong className="flex min-h-12 items-center font-display text-display-2 font-bold wrap-anywhere">{notfall}</strong>
                )}
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
