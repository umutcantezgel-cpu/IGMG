import { ArrowRight, CircleCheck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { Text, textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';

const SEKUNDAER =
  'inline-flex min-h-14 items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) druck hover:bg-gruen-800 hover:text-weiss';
const TEXTLINK =
  'inline-flex min-h-12 items-center gap-2 text-20 font-bold text-gruen-800 underline decoration-tuerkis-hell decoration-2 underline-offset-6';

/**
 * „Unsere neue Moschee – eröffnet“ (Vorführpfad Station 1, AUFTRAG 3.9): ruhiger Abschnitt ohne Bewegung unter dem
 * Bogen. Name, Beschreibung und Fertigstellungsjahr kommen aus dem Seiteninhalt „projekte“, den die Gemeinde pflegt
 * (MN-08). Sätze der Beschreibung, in denen noch ein Platzhalter der Gemeinde steht (Ort, Eröffnungsdatum), erscheinen
 * nicht; bleibt nichts übrig, steht ein allgemeiner Satz aus den Sprachdateien. Statt eines Fotos steht die Bildfläche
 * mit dem Markenmotiv, bis die Gemeinde eines liefert: keine generierten Moscheebilder, keine Kuppel- oder Halbmondgrafik.
 * Erscheint nur, solange das Projekt „fertiggestellt“ ist; sonst erzählt /projekte den Stand.
 */
export async function UnsereMoschee({ sprache }: { sprache: Locale }) {
  const [inhalt, t, tp] = await Promise.all([ladeSeiteninhalt('projekte'), getTranslations('start'), getTranslations('projekte')]);
  const p = inhalt.projekt;
  if (p.status !== 'fertiggestellt') return null;
  const name = textMitSprache(p.name, sprache);
  const beschreibung = textMitSprache(p.beschreibung, sprache, { platzhalter: true });
  return (
    <section aria-labelledby="moschee-titel" className="overflow-clip bg-sand">
      <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt md:px-8 lg:grid-cols-12">
        <div className="relative mx-auto w-full max-w-110 lg:col-span-5 lg:max-w-none">
          <div className="aspect-4/5 bg-gold bogenform p-1.5">
            <Bildplatzhalter
              beschriftung={tp('3d.text', { name: name.text })}
              kennung="fatih-moschee"
              ton="tuerkis"
              lang={name.lang}
              className="size-full bogenform"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-20 font-bold text-gruen-800">
            <Text feld={p.name} sprache={sprache} />
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-gruen-950 px-3 py-0.5 text-16 text-weiss">
              <CircleCheck aria-hidden className="size-4 shrink-0" />
              {tp('status.fertiggestellt')}
              {p.fertigstellung === null ? null : <span className="font-normal"> · {p.fertigstellung}</span>}
            </span>
          </p>
          <h2 id="moschee-titel" className="text-display-1 font-bold text-balance">
            {t('moschee.titel')}
          </h2>
          {/* Beschreibung der Gemeinde ohne Sätze mit Platzhalter; solange nichts übrig bleibt, ein allgemeiner Satz */}
          <p lang={beschreibung.text ? beschreibung.lang : undefined} className="max-w-text text-24 leading-snug text-pretty text-tinte-2">
            {beschreibung.text || t('moschee.text')}
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-2">
            <Link href="/projekte" className={SEKUNDAER}>
              <span>{t('moschee.projekt')}</span>
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <Link href="/ueber-uns" className={TEXTLINK}>
              <span>{t('moschee.geschichte')}</span>
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
