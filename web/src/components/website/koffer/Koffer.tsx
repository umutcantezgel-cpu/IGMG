import '@/app/gestaltung/koffer.css';
import { ArrowRight, Printer, Trash2 } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { Ding } from '../ornament/Dinge';
import { Frage } from './Frage';
import { FRAGEN, KOFFER_VORAB } from './fragen';
import { Heft } from './Heft';
import { Kofferstand } from './Kofferstand';

/**
 * Der Koffer mit den zehn Fragen (Welle 24): Die Seite ist der offene Koffer. Im Deckel stehen Titel und Anleitung, im Fach liegen
 * zehn Dinge als Umriss, in der Tasche steckt das Heft. Jedes Ding öffnet eine Frage (`Frage`); was erzählt ist, bekommt Farbe
 * (`data-da` am Koffer, `koffer.css`). Am Rechner liegt der Koffer aufgeklappt wie ein Buch, am Telefon steht der Deckel oben.
 */
export async function Koffer() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('koffer');
  return (
    <div className="koffer-tisch">
      <div className="koffer" data-da="" suppressHydrationWarning>
        <div className="koffer-deckel text-weiss">
          <h1 className="text-36 leading-[1.08] font-bold text-balance md:text-48 lg:text-display-1">{t('titel')}</h1>
          <p className="max-w-text text-18 leading-snug text-pretty text-gruen-100 md:text-20">
            {t('untertitel')} {t('farbe')}
          </p>
        </div>
        <ul aria-label={t('dinge')} className="koffer-fach">
          {FRAGEN.map(({ id, ding }) => (
            <li key={id}>
              <button type="button" data-ding={id} aria-haspopup="dialog" {...{ command: 'show-modal', commandfor: `frage-${id}` }}>
                <Ding name={ding} />
                <span>{t(`fragen.${id}.name`)}</span>
                <span className="koffer-erzaehlt sr-only">, {t('erzaehlt')}</span>
              </button>
            </li>
          ))}
        </ul>
        <Kofferstand
          kontakt={pfadFuer({ pathname: '/kontakt', hash: 'nachricht' }, sprache)}
          fragen={FRAGEN.map(({ id }) => ({
            id,
            name: t(`fragen.${id}.name`),
            frage: t(`fragen.${id}.${sprache === 'tr' ? 'gross' : 'klein'}`),
          }))}
          texte={{
            hinweis: t('druckhinweis'),
            geraet: t('geraet'),
            loeschenFrage: t('loeschenFrage'),
            loeschenJa: t('loeschenJa'),
            loeschenNein: t('loeschenNein'),
            geloescht: t('geloescht'),
            schliessen: t('schliessen'),
            gabe: {
              titel: t('gabe.titel'),
              text: t('gabe.text'),
              erlaubnis: t('gabe.erlaubnis'),
              erlaubnisFehlt: t('gabe.erlaubnisFehlt'),
              leer: t('gabe.leer'),
              lang: t('gabe.lang'),
              weiter: t('gabe.weiter'),
              fehler: t('gabe.fehler'),
            },
            brief: { betreff: t('brief.betreff'), anfang: t('brief.anfang') },
          }}
          drucken={
            <>
              <Printer aria-hidden className="size-6 shrink-0" />
              {t('drucken')}
            </>
          }
          geben={
            <>
              {t('geben')}
              <ArrowRight aria-hidden className="size-5 shrink-0" />
            </>
          }
          loeschen={
            <>
              <Trash2 aria-hidden className="size-5 shrink-0" />
              {t('loeschen')}
            </>
          }
        />
        {(['ol', 'or', 'ul', 'ur'] as const).map((e) => (
          <span key={e} aria-hidden data-ecke={e} className="koffer-ecke" />
        ))}
        <span aria-hidden className="koffer-griff" />
        <script dangerouslySetInnerHTML={{ __html: KOFFER_VORAB }} />
      </div>
      {FRAGEN.map((f) => (
        <Frage key={f.id} frage={f} sprache={sprache} />
      ))}
      <Heft />
    </div>
  );
}
