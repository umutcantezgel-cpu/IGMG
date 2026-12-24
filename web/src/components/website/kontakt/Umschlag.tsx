import '@/app/gestaltung/kontakt.css';
import { getLocale, getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Text } from '@/components/website/Text';
import { mitStrich } from '@/components/website/umbruch';
import type { Locale } from '@/i18n/routing';
import { angabe } from '@/lib/inhalt/platzhalter';
import { stern } from '@/lib/ornament/stern';
import { basisUrl } from '@/lib/seo/metadaten';
import { telefonHref } from '@/lib/telefon';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';

/** Eine Zeile der Anschrift: so groß, wie ihre Zeichenzahl auf das Papier passt (`--zeichen`), auf einer Schreiblinie. */
const ZEILE = 'block w-full min-h-12 border-b-2 border-tinte/25 font-display leading-tight font-bold wrap-anywhere text-tinte';
const GROSS = `${ZEILE} text-[clamp(1.25rem,calc(150cqi/var(--zeichen)),5rem)]`;
const zeichen = (text: string) => ({ '--zeichen': Math.max(text.length, 14) }) as CSSProperties;

const ohneWww = (host: string) => host.replace(/^www\./, '');
/** Diese Website, unter ihrer heutigen und ihrer vorgesehenen Adresse (Vorgabe im Seiteninhalt) */
const EIGENE = ['igmg-wetzlar.de', ohneWww(new URL(basisUrl()).host)];

/** Eine andere Website der Gemeinde. Die eigene steht nicht im Brief: Wer ihn liest, ist schon hier. */
function andereWebsite(wert: string | null): URL | null {
  const adresse = wert?.includes('://') ? wert : `https://${wert}`;
  if (!wert || !URL.canParse(adresse)) return null;
  const url = new URL(adresse);
  return url.protocol === 'https:' && !EIGENE.includes(ohneWww(url.host)) ? url : null;
}

/** Briefmarke mit der Fliese der Moschee, darüber der Stempel mit dem Ort. */
function Marke({ name }: { name: string }) {
  return (
    <div aria-hidden className="umschlag-marke relative shrink-0 justify-self-end gross:col-span-full">
      <div className="briefmarke h-35 w-28 bg-weiss p-2 md:h-56 md:w-49 md:p-2.5">
        <Fliese kennung={name} ton="koralle" ausschnitt={260} className="block size-full" />
      </div>
      <svg viewBox="0 0 330 150" className="absolute top-[28%] right-[42%] w-40 -rotate-12 text-gruen-950/90 md:w-72">
        <g fill="none" stroke="currentColor" strokeWidth={4}>
          <circle cx={255} cy={75} r={70} />
          <circle cx={255} cy={75} r={45} strokeWidth={2.5} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M4 ${31 + i * 22}q22-13 44 0t44 0t44 0t${i % 4 ? 44 : 58} 0`} />
          ))}
        </g>
        <path d={stern(8, 30, 22)} transform="translate(255 75)" fill="currentColor" />
        <path id="stempel-bahn" d="M255 129a54 54 0 1 1 .1 0" fill="none" />
        <text className="fill-current font-display text-18 font-bold">
          <textPath href="#stempel-bahn" startOffset="50%" textAnchor="middle" textLength={250}>
            WETZLAR ✦ 1978
          </textPath>
        </text>
      </svg>
    </div>
  );
}

/**
 * Anschrift der Gemeinde als Briefumschlag (ADR 0055): E-Mail, Telefon, Adresse und Notfallnummer stehen groß dort, wo sie auf
 * einem Brief stehen, dazu Marke und Stempel. Angaben, die noch Platzhalter „[…]“ sind (G-05), erscheinen nicht (`angabe`); fehlt die Anschrift, steht
 * auf ihrer Zeile, dass man sie per E-Mail erfragen kann.
 * „Zur Karte“ nur mit bestätigten Koordinaten (M-010) – ein Sprung, kein externer Dienst.
 */
export async function Umschlag({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tf] = await Promise.all([getTranslations('kontakt'), getTranslations('fuss')]);
  const telefon = angabe(kontakt.telefon);
  const telefonZiel = telefonHref(telefon);
  const website = andereWebsite(angabe(kontakt.website));
  const notfall = angabe(kontakt.notfallTelefon);
  const notfallZiel = telefonHref(notfall);
  const adresse = angabe(kontakt.adresse);
  return (
    <div className="relative z-10 mx-auto -mt-12 max-w-(--container-inhalt) px-4 md:-mt-10 md:px-8">
      <div data-taglicht className="umschlag">
        <div className="umschlag-papier @container relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-5 px-5 pt-5 pb-8 md:gap-x-10 md:gap-y-6 md:px-10 md:pt-8 md:pb-14">
          <section aria-labelledby="kontakt-daten" className="contents">
            <h2 id="kontakt-daten" className="text-20 font-bold md:text-24 gross:col-span-full">
              {t('kontaktdaten.titel')}
            </h2>
            <Marke name={tf('ort')} />
            <ul className="col-span-2 flex flex-col gap-2 md:-mt-10 md:gap-3">
              <li className={`${ZEILE} text-24 md:max-w-7/12 md:text-48`}>{tf('ort')}</li>
              {adresse ? null : (
                // Ein Brief ohne Anschrift: Die Zeile sagt offen, dass sie fehlt und wer sie nennt (Welle 21, B3)
                <li className="flex min-h-12 items-center border-b-2 border-tinte/25 py-1 text-18 leading-snug text-balance md:max-w-7/12 md:text-20">
                  {/* Ein Kasten um den Satz: im Flex-Behälter verschluckt sonst jedes Einzelteil sein Leerzeichen */}
                  <span>{mitStrich(t('adresse.fehlt'))}</span>
                </li>
              )}
              <li>
                <a
                  href={`mailto:${kontakt.email}`}
                  aria-label={t('kontaktdaten.emailLabel', { email: kontakt.email })}
                  className={`${GROSS} no-underline transition-colors duration-(--dauer-rueckmeldung) hover:border-koralle hover:text-koralle`}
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
                      className={`${GROSS} no-underline hover:border-koralle hover:text-koralle`}
                      style={zeichen(telefon)}
                    >
                      {telefon}
                    </a>
                  ) : (
                    <span className={GROSS} style={zeichen(telefon)}>
                      {telefon}
                    </span>
                  )}
                </li>
              ) : null}
              {website ? (
                <li>
                  <a
                    href={website.href}
                    rel="noopener noreferrer"
                    className={`${ZEILE} flex items-center text-20 no-underline hover:border-koralle hover:text-koralle md:max-w-1/2 md:text-24`}
                  >
                    {website.host}
                  </a>
                </li>
              ) : null}
            </ul>
          </section>
          {adresse || notfall ? (
            <div className="col-span-2 grid gap-x-16 gap-y-8 md:auto-cols-fr md:grid-flow-col">
              {adresse ? (
                <section aria-labelledby="kontakt-adresse" className="flex flex-col gap-2">
                  <h2 id="kontakt-adresse" className="text-20 font-bold md:text-24">
                    {t('adresse.titel')}
                  </h2>
                  <address className="flex flex-col font-display text-30 leading-tight font-bold text-balance not-italic md:text-36">
                    <span className="font-text text-20 leading-normal font-normal">{t('adresse.organisation')}</span>
                    <span>{adresse}</span>
                    <span className="font-text text-20 leading-normal font-normal">{t('adresse.land')}</span>
                  </address>
                  {kontakt.koordinaten ? (
                    <a
                      href="#karte"
                      aria-label={t('adresse.karteLabel', { adresse })}
                      className="inline-flex min-h-12 items-center text-20 font-bold text-tinte underline decoration-koralle decoration-2 underline-offset-6 hover:text-koralle"
                    >
                      {t('adresse.karte')}
                    </a>
                  ) : null}
                </section>
              ) : null}
              {notfall ? (
                <section aria-labelledby="kontakt-notfall" className="flex flex-col gap-2">
                  <h2 id="kontakt-notfall" className="text-20 font-bold md:text-24">
                    {t('notfall.titel')}
                  </h2>
                  <Text feld={kontakt.notfalltext} sprache={sprache} als="p" platzhalter className="max-w-text text-20 leading-normal" />
                  {notfallZiel ? (
                    <a
                      href={notfallZiel}
                      className="flex min-h-12 w-fit items-center font-display text-30 font-bold wrap-anywhere text-koralle underline decoration-2 underline-offset-6 md:text-36"
                    >
                      {notfall}
                    </a>
                  ) : (
                    <strong className="flex min-h-12 items-center font-display text-30 font-bold wrap-anywhere md:text-36">
                      {notfall}
                    </strong>
                  )}
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
