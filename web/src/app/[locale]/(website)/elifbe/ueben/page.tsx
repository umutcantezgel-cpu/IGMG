import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Lernwegrueckweg } from '@/components/mein-bereich/Lernwegrueckweg';
import { Buehne } from '@/components/website/elifbe/Buehne';
import { Fortschrittswand } from '@/components/website/elifbe/Fortschrittswand';
import { mitteStil } from '@/components/website/elifbe/lage';
import { glypheVon } from '@/components/website/elifbe/Schreibweg';
import { UebenStart } from '@/components/website/elifbe/UebenStart';
import { type LektionsRunde, RUNDE, type SpurGlyphe, type UebenDaten, type UebenTexte } from '@/components/website/elifbe/uebenTypen';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { UrkundenBand } from '@/components/website/urkunde/UrkundenBand';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { BUCHSTABEN, buchstabeFuer, formen, zeichen } from '@/lib/elifbe/alphabet';
import { buchstabenDer, LEKTIONEN } from '@/lib/elifbe/lektionen';
import { lektionsvorrat } from '@/lib/elifbe/lektionsvorrat';
import { silbeFuer, silbentafel } from '@/lib/elifbe/silben';
import { UEBUNGS_ARTEN } from '@/lib/elifbe/uebung';
import { schreibweg } from '@/lib/elifbe/zuege';
import { metadatenFuer } from '@/lib/seo/metadaten';

export const ensureStatic = 'navigation';

/** Buchstaben zum Nachspuren: je Grundform einer mit wenigen, klaren Zügen. */
const SPUR = ['elif', 'be', 'te', 'dal', 'ra', 'ze', 'lam', 'nun', 'vav', 'mim'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('elifbe.ueben');
  return metadatenFuer({ pfad: '/elifbe/ueben', titel: t('titel'), beschreibung: t('untertitel') });
}

/**
 * Üben (Lazy-Insel ≤ 10 kB gz nach Klick): alle Zeichen entstehen hier auf dem Server aus Codepunkten und gehen als
 * Daten an die Insel; die Insel wählt, mischt und bewertet nur. Fortschritt bleibt im Browser.
 */
export default async function UebenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('elifbe');
  const silbenLektion = LEKTIONEN.find((l) => l.schluessel === 'harakat') ?? LEKTIONEN[0]!;
  const daten: UebenDaten = {
    buchstaben: BUCHSTABEN.map((b) => ({
      slug: b.slug,
      name: b.elifbe,
      zeichen: zeichen(b),
      formen: (({ anfang, mitte, ende }) => ({ anfang, mitte, ende }))(formen(b)),
      verbindet: b.verbindetRechts,
      verbindetLinks: b.verbindetLinks,
      aehnlich: b.aehnlich,
    })),
    silben: silbentafel(buchstabenDer(silbenLektion), silbenLektion.arten).flatMap(({ silben }) =>
      silben.flatMap((s) => (s ? [{ text: s.text, umschrift: s.umschrift[sprache], buchstabe: s.buchstabe }] : [])),
    ),
    spurBuchstaben: [...SPUR],
    spur: SPUR.flatMap((slug): SpurGlyphe[] => {
      const b = buchstabeFuer(slug);
      const g = glypheVon(slug);
      if (!b || !g) return [];
      const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = g.box;
      // Ausschnitt: Glyphe mit Rand, quadratisch, damit das Zeichenfeld groß bleibt
      const seite = Math.max(x2 - x1, y2 - y1) + 260;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      return [
        {
          slug,
          name: b.elifbe,
          viewBox: [mx - seite / 2, my - seite / 2, seite, seite].map(Math.round).join(' '),
          box: g.box,
          rumpf: g.rumpf,
          punkte: g.punkte,
          zuege: schreibweg(b).zuege.map((z) => ({ d: z.d, breite: z.breite })),
        },
      ];
    }),
    lektionen: LEKTIONEN.flatMap((l): LektionsRunde[] => {
      const silben = lektionsvorrat(l, sprache);
      const naechste = LEKTIONEN[l.nr];
      if (!silben.length) return [];
      return [
        {
          slug: l.slug,
          zeile: t('ueben.lektionZeile', { nr: l.nr, titel: t(`lektionen.${l.schluessel}.titel`) }),
          silben,
          danach: naechste
            ? {
                href: pfadFuer({ pathname: '/elifbe/lektion/[lektion]', params: { lektion: naechste.slug } }, sprache),
                knopf: t('ueben.weiterLektion', { nr: naechste.nr }),
                titel: t(`lektionen.${naechste.schluessel}.titel`),
                zeichen: silbeFuer('be', naechste.arten[0]!)?.text,
              }
            : { href: pfadFuer({ pathname: '/elifbe', hash: 'elifbe-weg' }, sprache), knopf: t('ueben.alleLektionen') },
        },
      ];
    }),
  };
  const tu = (k: string, w?: Record<string, string | number>) => t(`ueben.${k}`, w);
  const roh = (k: string) => t.raw(`ueben.${k}`) as string;
  const texte: UebenTexte = {
    wahl: tu('wahl'),
    alle: tu('alle'),
    alleText: tu('alleText'),
    frageErkennen: tu('frageErkennen'),
    frageZuordnen: tu('frageZuordnen'),
    frageLesen: tu('frageLesen'),
    frageNachspuren: roh('frageNachspuren'),
    richtig: tu('richtig'),
    falsch: roh('falsch'),
    spurNochmal: tu('spurNochmal'),
    spurEins: roh('spurEins'),
    spurUeberspringen: tu('spurUeberspringen'),
    spurGeschafft: roh('spurGeschafft'),
    weiter: tu('weiter'),
    fertigTitel: tu('fertigTitel'),
    nochEineRunde: tu('nochEineRunde'),
    andereUebung: tu('andereUebung'),
    aufgabe: roh('aufgabe'),
    sterne: tu('sterne'),
    laden: tu('laden'),
    zeichenfeld: roh('zeichenfeld'),
    arten: Object.fromEntries(UEBUNGS_ARTEN.map((a) => [a, { titel: tu(a), text: tu(`${a}Text`) }])) as UebenTexte['arten'],
    formen: { anfang: t('formen.anfang'), mitte: t('formen.mitte'), ende: t('formen.ende') },
    fertig: Array.from({ length: RUNDE + 1 }, (_, richtig) => tu('fertigText', { richtig, anzahl: RUNDE })),
    blatt: {
      zeile: roh('blatt.zeile'),
      leer: tu('blatt.leer'),
      zeichnen: tu('blatt.zeichnen'),
      ansehen: tu('blatt.ansehen'),
      voll: tu('blatt.voll'),
      erklaerung: tu('blatt.erklaerung'),
      sichern: tu('blatt.sichern'),
      drucken: tu('blatt.drucken'),
      neu: tu('blatt.neu'),
      neuFrage: tu('blatt.neuFrage'),
      neuJa: tu('blatt.neuJa'),
      neuNein: tu('blatt.neuNein'),
      bild: roh('blatt.bild'),
      fehler: tu('blatt.fehler'),
      dateiname: tu('blatt.dateiname'),
      runde: Array.from({ length: 41 }, (_, anzahl) => tu('blatt.runde', { anzahl })),
    },
  };
  return (
    <Seitenrahmen
      bereich="bildung"
      seite="elifbe"
      sprachZiel="/elifbe/ueben"
      pfad={[{ label: t('pfadLernen'), ziel: '/lernen' }, { label: t('titel'), ziel: '/elifbe' }, { label: t('pfadUeben') }]}
    >
      <Buehne
        kennung={t('kennung')}
        titel={t('ueben.titel')}
        text={t('ueben.untertitel')}
        bild={
          <Fortschrittswand
            buchstaben={BUCHSTABEN.map((b) => ({ slug: b.slug, zeichen: zeichen(b), lage: mitteStil(b.slug) }))}
            texte={{ geuebt: roh('geuebt'), vergessen: tu('vergessen') }}
          />
        }
      />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pt-abschnitt-klein pb-abschnitt md:px-8">
        <noscript>
          <p className="border-y-2 border-tinte py-5 text-20">{t('ueben.ohneSkript')}</p>
        </noscript>
        <div id="uebung" className="scroll-mt-6">
          {/* Sprungziele für „Jetzt üben“ einer Lektion: Der Browser rollt schon vor dem Skript hierher */}
          {daten.lektionen.map((l) => (
            <span key={l.slug} id={`lektion-${l.slug}`} className="block scroll-mt-6" />
          ))}
          <Lernwegrueckweg href={pfadFuer('/mein-bereich', sprache)} text={(await getTranslations('lernweg'))('titel')} />
          <UebenStart daten={daten} texte={texte} />
        </div>
        <p className="text-16 text-tinte-2">{t('ueben.datenschutz')}</p>
      </div>
      <UrkundenBand />
    </Seitenrahmen>
  );
}
