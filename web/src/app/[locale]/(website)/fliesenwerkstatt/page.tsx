import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Musterblatt } from '@/components/website/muster/Musterblatt';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { Entstehung } from '@/components/website/werkstatt/Entstehung';
import { Werkstatt, type WerkstattTexte } from '@/components/website/werkstatt/Werkstatt';
import { Bord } from '@/components/website/weiter/Bord';
import { Link } from '@/i18n/link';
import { BUCHSTABEN, type Sprache } from '@/lib/elifbe/alphabet';
import { type Klasse, KLASSEN, KLASSENBLATT, KLASSENRASTER, MOTIVE, type Motiv } from '@/lib/ornament/ausmalbuch';
import { GLASUREN, type Glasur } from '@/lib/ornament/werkstatt';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('werkstatt');
  return metadatenFuer({ pfad: '/fliesenwerkstatt', titel: t('titel'), beschreibung: t('metaBeschreibung') });
}

/**
 * Fliesenwerkstatt (ADR 0055): das Sternmuster der Website zum Selberlegen – für Kinder, Unterricht und alle, die Muster
 * mögen. Die eigene Wand geht weiter aufs Handy und ins Ausmalbuch. Statisch, ohne Konto; alles geschieht im Browser.
 */
export default async function FliesenwerkstattSeite() {
  const [t, tk, sprache] = await Promise.all([getTranslations('werkstatt'), getTranslations('kopf'), getLocale()]);
  const meter = (mm: number) => (mm / 1000).toLocaleString(sprache, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const texte: WerkstattTexte = {
    wand: t('wand'),
    bedienung: t('bedienung'),
    raster: t('raster'),
    zacken: t('zacken', { zahl: '{zahl}' }),
    farbe: t('farbe'),
    glasuren: Object.fromEntries(GLASUREN.map((g) => [g, t(`glasuren.${g}`)])) as Record<Glasur, string>,
    arten: { stern: t('arten.stern'), kern: t('arten.kern'), feld: t('arten.feld') },
    ort: t('ort', { art: '{art}', reihe: '{reihe}', platz: '{platz}', farbe: '{farbe}' }),
    weise: t('weise'),
    weisen: { spiegeln: t('weisen.spiegeln'), einzeln: t('weisen.einzeln'), tauschen: t('weisen.tauschen') },
    weisenText: { spiegeln: t('weisenText.spiegeln'), einzeln: t('weisenText.einzeln'), tauschen: t('weisenText.tauschen') },
    form: t('form'),
    spitz: t('spitz'),
    weit: t('weit'),
    wort: t('wort'),
    wortHinweis: t('wortHinweis'),
    neu: t('neu'),
    zurueck: t('zurueck'),
    leeren: t('leeren'),
    fertig: t('fertig'),
    bild: t('bild'),
    aufsHandy: t('aufsHandy'),
    zumAusmalbuch: t('zumAusmalbuch'),
    link: t('link'),
    linkKopiert: t('linkKopiert'),
    linkFehler: t('linkFehler'),
    ladeFehler: t('ladeFehler'),
    dateiname: t('dateiname'),
    handy: {
      geraet: t('handy.geraet'),
      geraete: { telefon: t('handy.geraete.telefon'), tablet: t('handy.geraete.tablet'), rechner: t('handy.geraete.rechner') },
      grund: t('handy.grund'),
      speichern: t('handy.speichern'),
      hinweis: t('handy.hinweis'),
      fehler: t('handy.fehler'),
      vorschau: t('handy.vorschau', { geraet: '{geraet}' }),
      dateiname: t('dateiname'),
    },
    ausmalbuch: {
      stufe: t('ausmalbuch.stufe'),
      stufen: { grob: t('ausmalbuch.stufen.grob'), mittel: t('ausmalbuch.stufen.mittel'), fein: t('ausmalbuch.stufen.fein') },
      alter: { grob: t('ausmalbuch.alter.grob'), mittel: t('ausmalbuch.alter.mittel'), fein: t('ausmalbuch.alter.fein') },
      blaetter: t('ausmalbuch.blaetter'),
      motive: Object.fromEntries(MOTIVE.map((m) => [m, t(`ausmalbuch.motive.${m}`)])) as Record<Motiv, string>,
      buchstabe: t('ausmalbuch.buchstabe', { name: '{name}' }),
      buchstaben: t('ausmalbuch.buchstaben'),
      buchstabenText: t('ausmalbuch.buchstabenText'),
      alle: t('ausmalbuch.alle', { zahl: '{zahl}' }),
      keine: t('ausmalbuch.keine'),
      namen: BUCHSTABEN.map((b) => ({ slug: b.slug, name: b.name[sprache as Sprache] })),
      gewaehltEins: t('ausmalbuch.gewaehltEins'),
      gewaehlt: t('ausmalbuch.gewaehlt', { zahl: '{zahl}' }),
      leer: t('ausmalbuch.leer'),
      drucken: t('ausmalbuch.drucken'),
      name: t('ausmalbuch.name'),
      marke: t('ausmalbuch.marke'),
      klasse: {
        titel: t('klasse.titel'),
        text: t('klasse.text'),
        zahl: t('klasse.zahl'),
        mass: Object.fromEntries(
          KLASSEN.map((k) => [
            k,
            t('klasse.mass', {
              breite: meter(KLASSENRASTER[k].spalten * KLASSENBLATT.b),
              hoehe: meter(KLASSENRASTER[k].reihen * KLASSENBLATT.h),
            }),
          ]),
        ) as Record<Klasse, string>,
        vorschau: t('klasse.vorschau', { zahl: '{zahl}', spalten: '{spalten}', reihen: '{reihen}' }),
        hinweis: t('klasse.hinweis'),
        schritte: [t('klasse.schritte.drucken'), t('klasse.schritte.malen'), t('klasse.schritte.kleben')],
        drucken: t('klasse.drucken', { zahl: '{zahl}' }),
        ort: t('klasse.ort', { reihe: '{reihe}', platz: '{platz}' }),
        schneiden: t('klasse.schneiden'),
        marke: t('ausmalbuch.marke'),
      },
    },
  };
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="fliesenwerkstatt"
      sprachZiel="/fliesenwerkstatt"
      pfad={[{ label: tk('bildung') }, { label: t('titel') }]}
    >
      <PageHeader
        wand="bildung"
        kennung={t('kennung')}
        titel={t('titel')}
        untertitel={t('untertitel')}
        bild={
          <figure className="flex flex-col gap-2 max-md:pt-2 md:gap-4">
            <Musterblatt
              id="kopfblatt"
              art="quadrat10"
              winkel={54}
              breite={300}
              bild={[520, 440]}
              grund="minze"
              farben={['zypresse', 'papier', 'gold']}
              className="aspect-5/2 rounded-lg md:aspect-13/11"
            />
            <figcaption className="text-16 leading-snug font-bold text-balance md:text-18">{t('lupe')}</figcaption>
          </figure>
        }
      />
      <Werkstatt
        texte={texte}
        kopfHandy={
          <div className="flex flex-col gap-5">
            <h2 id="werkstatt-handy" className="text-display-2 font-bold text-balance">
              {t('handy.titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty text-gruen-100">{t('handy.text')}</p>
          </div>
        }
        kopfAusmalbuch={
          <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <h2 id="werkstatt-ausmalbuch" className="text-display-1 font-bold text-balance">
              {t('ausmalbuch.titel')}
            </h2>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('ausmalbuch.text')}</p>
          </div>
        }
        wegBuchstaben={
          <Link
            href="/elifbe"
            className="inline-flex min-h-12 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-gruen-700"
          >
            {t('ausmalbuch.weg')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        }
      />
      <Entstehung />
      <Bord seiten={['muster', 'tesbih', 'astrolabium', 'moschee-entdecken']} />
    </Seitenrahmen>
  );
}
