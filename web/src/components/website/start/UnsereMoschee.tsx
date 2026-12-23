import { ArrowRight, CircleCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Revzen } from '@/components/website/ornament/Revzen';
import { Text, textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

const HAUPT =
  'inline-flex min-h-14 items-center gap-3 rounded-pill bg-gold px-7 text-20 font-bold text-tinte no-underline outline-weiss transition duration-(--dauer-rueckmeldung) druck hover:bg-weiss hover:text-tinte max-md:w-full max-md:justify-center';
const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 text-20 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gruen-100';

/**
 * „Unsere neue Moschee – eröffnet“ (Vorführpfad Station 1, AUFTRAG 3.9): Lichtraum mit osmanischem Glasfenster
 * (`Revzen`), dessen farbiges Licht beim Rollen über den Boden wandert. Name, Beschreibung und Fertigstellungsjahr kommen aus dem Seiteninhalt „projekte“, den die Gemeinde pflegt
 * (MN-08). Sätze der Beschreibung, in denen noch ein Platzhalter der Gemeinde steht (Ort, Eröffnungsdatum), erscheinen
 * nicht; bleibt nichts übrig, steht ein allgemeiner Satz aus den Sprachdateien. Statt eines Fotos steht das Fenster,
 * bis die Gemeinde eines liefert: keine generierten Moscheebilder, keine Kuppel- oder Halbmondgrafik.
 * Erscheint nur, solange das Projekt „fertiggestellt“ ist; sonst erzählt /projekte den Stand.
 */
export async function UnsereMoschee({ sprache }: { sprache: Locale }) {
  const [inhalt, t, tp] = await Promise.all([ladeSeiteninhalt('projekte'), getTranslations('start'), getTranslations('projekte')]);
  const p = inhalt.projekt;
  if (p.status !== 'fertiggestellt') return null;
  const beschreibung = textMitSprache(p.beschreibung, sprache, { platzhalter: true });
  return (
    <section aria-labelledby="moschee-titel" className="lichtraum relative isolate overflow-clip bg-gruen-950 text-weiss">
      {/* Boden: beginnt unter dem Fenster; das farbige Licht liegt unter der Fensterspalte */}
      <div
        aria-hidden
        data-dunkel
        className="absolute inset-x-0 bottom-0 -z-10 h-(--boden) bg-tinte [--boden:14rem] lg:[--boden:20.5rem] wand:[--boden:26rem]"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gold/60" />
      </div>
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-16 gap-y-10 px-4 pt-abschnitt md:px-8 md:max-lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:max-lg:gap-x-10 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 self-center md:order-2 lg:col-span-7">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-20 font-bold text-gold">
            <Text feld={p.name} sprache={sprache} />
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-weiss px-3 py-0.5 text-16 text-tinte">
              <CircleCheck aria-hidden className="size-4 shrink-0" />
              {tp('status.fertiggestellt')}
              {p.fertigstellung === null ? null : <span className="font-normal"> · {p.fertigstellung}</span>}
            </span>
          </p>
          <h2 id="moschee-titel" className="text-display-1 font-bold text-balance">
            {t('moschee.titel')}
          </h2>
          {/* Beschreibung der Gemeinde ohne Sätze mit Platzhalter; solange nichts übrig bleibt, ein allgemeiner Satz */}
          <p
            lang={beschreibung.text ? beschreibung.lang : undefined}
            className="max-w-text text-24 leading-snug text-pretty text-gruen-100"
          >
            {beschreibung.text || t('moschee.text')}
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-2">
            <Link href="/projekte" className={HAUPT}>
              <span>{t('moschee.projekt')}</span>
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <Link href="/ueber-uns" className={TEXTLINK}>
              <span>{t('moschee.geschichte')}</span>
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
        <div data-bildflaeche className="relative mx-auto w-full max-w-88 md:order-1 lg:col-span-5 lg:max-w-110 wand:max-w-140">
          <Revzen id="revzen" className="relative block h-auto w-full" />
          <div aria-hidden className="lichtraum-boden pointer-events-none absolute -inset-x-[14%] top-full h-60 lg:h-88">
            <Revzen id="revzen-licht" fleck className="lichtraum-fleck block h-auto w-full" />
          </div>
        </div>
        <div aria-hidden className="h-46 md:order-3 md:max-lg:col-span-2 lg:col-span-12 lg:h-72 wand:h-90" />
      </div>
    </section>
  );
}
