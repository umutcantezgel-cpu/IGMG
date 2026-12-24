import '@/app/gestaltung/modell.css';
import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Portal } from '@/components/website/start/Portal';
import { Titeltext } from '@/components/website/Titeltext';
import { Link } from '@/i18n/link';
import { GEBETE } from '@/lib/gebetszeiten/typen';
import { TOENE, type Ton } from '@/lib/ornament/entwurf';
import { Modellwerkstatt } from './Modellwerkstatt';

/**
 * Kopf von `/webseite-fuer-moscheen` (ADR 0055, „Modellwerkstatt“): Statt von einer Website zu erzählen, entsteht sie hier aus dem Namen der
 * eigenen Moschee. Tor und Himmel sind die Bauteile der echten Startseite; Farbton und Tageszeit wechseln nur ihre Variablen.
 */
export async function Modell() {
  const [t, tm, tl, tk, ts] = await Promise.all([
    getTranslations('moscheeAnfrage'),
    getTranslations('moscheeAnfrage.modell'),
    getTranslations('leiste'),
    getTranslations('kopf'),
    getTranslations('start'),
  ]);
  return (
    <section className="modellhof">
      <Modellwerkstatt
        kopf={
          <>
            <Link
              href="/"
              className="-mb-1 inline-flex min-h-12 items-center gap-2 text-18 font-bold text-current underline decoration-2 underline-offset-6 hover:text-current hover:decoration-4"
            >
              <ArrowLeft aria-hidden className="size-5" />
              {t('nav.zurueck')}
            </Link>
            <h1 className="text-[length:min(var(--text-anzeige-64),13vw)] leading-[1.05] font-bold text-balance">
              <Titeltext>{t('seite.titel')}</Titeltext>
            </h1>
            <p className="max-w-text text-20 leading-einleitung text-pretty">{t('seite.untertitel')}</p>
          </>
        }
        tor={<Portal modell />}
        himmel={<Himmel id="modell" reihen={[1, 2, 3, 4, 5, 6, 7]} />}
        texte={{
          name: tm('name'),
          platz: t('platz.mosqueName'),
          ersatz: tm('ersatz'),
          farbe: tm('farbe'),
          toene: Object.fromEntries(TOENE.map(([k]) => [k, tm(`toene.${k}`)])) as Record<Ton, string>,
          himmel: tm('himmel'),
          gebete: Object.fromEntries(GEBETE.map((g) => [g, tl(g)])) as Record<(typeof GEBETE)[number], string>,
          anfragen: tm('anfragen'),
          teilen: tm('teilen'),
          kopiert: tm('kopiert'),
          fehler: tm('fehler'),
          unterschrift: tm.raw('unterschrift') as string,
          notiz: tm.raw('notiz') as string,
          entwurfZeile: tm.raw('entwurfZeile') as string,
          willkommen: ts('willkommen'),
          beitreten: ts('beitreten'),
          geraet: tm('geraet'),
          geraete: { rechner: tm('geraete.rechner'), tablet: tm('geraete.tablet'), telefon: tm('geraete.telefon') },
          ziehen: tm('ziehen'),
          punkte: [tk('gebetszeiten'), tk('veranstaltungen'), tk('quran'), tk('lernen')],
        }}
      />
    </section>
  );
}
