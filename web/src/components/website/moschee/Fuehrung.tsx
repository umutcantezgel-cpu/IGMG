import '@/app/gestaltung/fuehrung.css';
import { Printer } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { GRUPPEN, type Gruppe } from '@/lib/besuch/ruhigeZeiten';
import { datumKurz } from '@/lib/i18n/format';
import { ladeRuhigeTage } from '@/server/queries/besuch';
import { STATIONEN } from './stationen';
import { Zusammenstellen } from './Zusammenstellen';

/** Der eine Abschnitt unter dem Raum: aus dem Schauen wird ein Besuch. Ohne Skript bleibt der Weg zur Anmeldung per Kontakt. */
export async function Fuehrung() {
  const sprache = (await getLocale()) as Locale;
  const [t, tf, { heute, tage }] = await Promise.all([getTranslations('raum'), getTranslations('raum.fuehrung'), ladeRuhigeTage()]);
  return (
    <section aria-labelledby="raum-blatt" className="minzbuehne overflow-clip text-tinte">
      <div className="mx-auto w-full max-w-(--container-inhalt) px-4 py-8 md:px-8 md:py-12">
        <h2 id="raum-blatt" className="text-36 leading-tight font-bold text-balance md:text-48">
          {tf('titel')}
        </h2>
        <Zusammenstellen
          dinge={STATIONEN.map(({ id }) => ({
            id,
            kurz: tf(`kurz.${id}`),
            name: t(`stationen.${id}.name`),
            wort: t(`stationen.${id}.wort`),
            aufgabe: tf(`heft.aufgaben.${id}`),
          }))}
          tage={tage}
          heute={heute}
          daten={Object.fromEntries(tage.map(({ datum }) => [datum, datumKurz(new Date(`${datum}T12:00:00Z`), sprache)]))}
          kontakt={pfadFuer({ pathname: '/kontakt', hash: 'nachricht' }, sprache)}
          heftknopf={
            <>
              <Printer aria-hidden className="size-5 shrink-0 max-md:hidden" />
              {tf('drucken')}
            </>
          }
          texte={{
            was: tf('was'),
            bis: tf('bis'),
            voll: tf('voll'),
            keins: tf('keins'),
            wer: tf('wer'),
            personen: tf('personen'),
            wann: tf('wann'),
            vorschlag: tf('vorschlag'),
            uhr: tf('uhr', { zeit: '{zeit}' }),
            zusage: tf('zusage'),
            wunschzeit: tf('wunschzeit'),
            anfrage: tf('anfrage'),
            blatt: tf('blatt'),
            fehler: tf('fehler'),
            gruppen: Object.fromEntries(GRUPPEN.map((g) => [g, tf(`gruppen.${g}`)])) as Record<Gruppe, string>,
            brief: {
              betreff: tf('brief.betreff'),
              anfang: tf('brief.anfang'),
              wer: tf('brief.wer'),
              person: tf('brief.person', { zahl: '{zahl}' }),
              personen: tf('brief.personen', { zahl: '{zahl}' }),
              wann: tf('brief.wann'),
              ohneZeit: tf('brief.ohneZeit'),
              was: tf('brief.was'),
              schluss: tf('brief.schluss'),
            },
            heft: {
              titel: tf('heft.titel'),
              name: tf('heft.name'),
              datum: tf('heft.datum'),
              bild: tf('heft.bild'),
              echt: tf('heft.echt'),
              fragen: tf('heft.fragen'),
              hinweis: tf('heft.hinweis'),
            },
          }}
        />
        <div className="fuehrung-ohne">
          <p className="max-w-text text-20 leading-einleitung text-pretty">{t('besuch.text')}</p>
          <Link
            href={{ pathname: '/kontakt', hash: 'kontakt-besuch' }}
            className="mt-6 inline-flex min-h-14 items-center rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline hover:bg-gruen-800 hover:text-weiss"
          >
            {t('besuch.ziel')}
          </Link>
        </div>
      </div>
    </section>
  );
}
