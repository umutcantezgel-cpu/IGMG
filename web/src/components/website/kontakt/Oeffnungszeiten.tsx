import '@/app/gestaltung/kontakt.css';
import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { JetztGeoeffnet } from '@/components/website/fuss/JetztGeoeffnet';
import { oeffnungszeitText } from '@/components/website/fuss/zeiten';
import { Holzfeld } from '@/components/website/ornament/Holzfeld';
import { Text } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import type { SeitenInhalt } from '@/server/queries/seiteninhalte';
import { TEXTLINK } from './stil';

/** „09:00–22:00“ füllt mit dem kleinen „Uhr“ dahinter genau eine Spalte (Breite der Spalte als Maß); am Telefon steht es neben den Tagen. */
const ZEITRAUM = 'zeit text-[length:min(1.875rem,9cqi)] leading-none! font-bold whitespace-nowrap md:text-[clamp(2rem,14cqi,6rem)]';

/** „09:00–22:00 Uhr“ → Uhrzeit groß, „Uhr“ klein; Texte ohne Uhrzeit am Ende bleiben ganz. */
function teile(text: string): [gross: string, klein: string] {
  const treffer = /^(.*\d{1,2}:\d{2})(\s*\S*)$/u.exec(text);
  return treffer ? [treffer[1], treffer[2]] : [text, ''];
}

/**
 * Öffnungszeiten als Tür (ADR 0055): Zweiflügelige Kündekâri-Tür im Kielbogen. Sie steht offen, wenn gerade geöffnet ist,
 * sonst ist sie zu – den Stand rechnet `JetztGeoeffnet` im Browser und trägt ihn als `data-offen`, die Tür folgt in
 * `gestaltung/kontakt.css`. Ohne Skript steht sie einen Spalt offen. Der Stand steht immer auch als Text daneben.
 * Am Telefon stehen hier nur die Zeiten: Tür und Stand hat der Besuchsweg direkt darüber schon gezeigt (Welle 21, B3).
 */
export async function Oeffnungszeiten({ kontakt }: { kontakt: SeitenInhalt<'kontakt'> }) {
  const sprache = (await getLocale()) as Locale;
  const [t, tk, tf] = await Promise.all([getTranslations('kontakt'), getTranslations('kopf'), getTranslations('fuss')]);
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
    <section aria-labelledby="kontakt-oeffnungszeiten" className="zeittuer relative isolate overflow-clip bg-zypresse text-weiss">
      <span aria-hidden className="zeittuer-boden max-md:hidden" />
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-16 gap-y-10 px-4 pt-abschnitt max-md:pt-10 max-md:pb-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-x-10 md:px-8 lg:gap-x-16">
        <div className="flex flex-col gap-3 self-center md:col-start-2 md:row-start-1 md:gap-5 md:pb-28 lg:pb-36">
          <h2 id="kontakt-oeffnungszeiten" className="text-24 leading-tight font-bold">
            {t('oeffnungszeiten.titel')}
          </h2>
          {zeitraeume.length ? (
            <p className="flex flex-wrap items-baseline gap-x-4 font-display text-display-1 leading-none! font-bold max-md:hidden">
              <span className="text-[0.5em] font-medium">{tf('jetzt')}</span>
              <strong className="[&_svg]:hidden">
                <JetztGeoeffnet zeitraeume={zeitraeume} geoeffnet={tf('geoeffnet')} geschlossen={tf('geschlossen')} />
              </strong>
            </p>
          ) : null}
          <dl className="flex flex-col md:mt-4">
            {zeiten.map((z, i) => {
              const [gross, klein] = teile(z.zeit);
              return (
                <div
                  key={i}
                  className="@container flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-2 border-current py-3 md:flex-col md:items-stretch md:pt-4 md:pb-6"
                >
                  <dt className="text-20 leading-tight font-medium md:text-24">{z.tage}</dt>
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
        </div>
        <div aria-hidden className="zeittuer-haus relative w-full max-md:hidden md:col-start-1 md:row-start-1">
          <span className="zeittuer-schein" />
          <div className="zeittuer-rahmen tor-kiel">
            <div className="zeittuer-raum tor-kiel">
              {/* Drinnen: Licht, ein zweiter Bogen und die Reihen des Teppichs */}
              <span className="zeittuer-nische tor-kiel" />
              <span className="zeittuer-teppich" />
              {(['links', 'rechts'] as const).map((seite) => (
                <span key={seite} data-seite={seite} className="zeittuer-fluegel">
                  <Holzfeld id={`zeittuer-${seite}`} groesse={250} className="absolute inset-0 size-full" />
                </span>
              ))}
            </div>
          </div>
          <span className="zeittuer-stufe" />
        </div>
      </div>
    </section>
  );
}
