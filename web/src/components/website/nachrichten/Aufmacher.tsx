import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Bildplatzhalter } from '@/components/website/Bildplatzhalter';
import { MedienBild, SIZES_AUFMACHER, SIZES_RASTER } from '@/components/website/MedienBild';
import { textMitSprache } from '@/components/website/Text';
import { Link } from '@/i18n/link';
import { datumLang } from '@/lib/i18n/format';
import type { Sprache } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { NachrichtDaten } from '@/server/queries/nachrichten';

async function angaben(n: NachrichtDaten, sprache: Sprache) {
  const t = await getTranslations('karten');
  return {
    titel: textMitSprache(n.titel, sprache),
    kurz: textMitSprache(n.kurztext, sprache, { platzhalter: true }),
    datum: datumLang(new Date(n.veroeffentlichtAm), sprache),
    kategorie: t(n.wichtig ? 'nkat_wichtig' : `nkat_${n.kategorie}`),
    foto: t('fotoBeitrag'),
  };
}
const LINK = 'text-current no-underline after:absolute after:inset-0 hover:text-current';

/** Aufmacher (Redesign, ADR 0055): Bild oder Fliese über die ganze Breite, darunter der Titel in Abschnittsgröße. */
export async function NachrichtAufmacher({ n, sprache }: { n: NachrichtDaten; sprache: Sprache }) {
  const a = await angaben(n, sprache);
  return (
    <article
      data-morph-karte={`n-${n.slug}`}
      className="group relative grid overflow-hidden rounded-lg bg-gruen-950 text-weiss lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
    >
      <div className="overflow-hidden">
        {n.bild ? (
          <MedienBild bild={n.bild} sprache={sprache} morph="bild" sizes={SIZES_AUFMACHER} className="aspect-16/10 size-full" />
        ) : (
          <Bildplatzhalter
            morph="bild"
            beschriftung={a.foto}
            kennung={n.slug}
            className="aspect-16/10 size-full motion-safe:transition-transform motion-safe:duration-(--dauer-moment) motion-safe:ease-eintritt motion-safe:group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-col justify-between gap-8 p-6 md:p-10">
        <p className="flex flex-wrap gap-x-4 text-18 text-gruen-100">
          <span className="font-bold text-gold">{a.kategorie}</span>
          <time dateTime={n.veroeffentlichtAm}>{a.datum}</time>
        </p>
        <div className="flex flex-col gap-4">
          <h3 lang={a.titel.lang} data-morph="titel" className="text-display-2 font-bold text-balance">
            <Link href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }} className={cn(LINK, 'outline-weiss')}>
              {a.titel.text}
            </Link>
          </h3>
          {a.kurz.text ? (
            <p lang={a.kurz.lang} className="max-w-text text-20 leading-einleitung text-pretty text-gruen-100">
              {a.kurz.text}
            </p>
          ) : null}
          <span
            aria-hidden
            className="mt-2 flex size-14 items-center justify-center rounded-pill bg-gold text-tinte motion-safe:transition motion-safe:duration-(--dauer-wechsel) motion-safe:group-hover:rotate-45"
          >
            <ArrowUpRight className="size-7" />
          </span>
        </div>
      </div>
    </article>
  );
}

/** Weiterer Beitrag in der Reihe: Fliese im Hochformat, Datum, Titel. */
export async function NachrichtKachel({ n, sprache }: { n: NachrichtDaten; sprache: Sprache }) {
  const a = await angaben(n, sprache);
  return (
    <article data-morph-karte={`n-${n.slug}`} className="group relative flex gap-4 md:flex-col">
      <div className="w-28 shrink-0 overflow-hidden rounded-lg md:w-full">
        {n.bild ? (
          <MedienBild bild={n.bild} sprache={sprache} morph="bild" sizes={SIZES_RASTER} className="aspect-4/3" />
        ) : (
          <Bildplatzhalter
            morph="bild"
            beschriftung={a.foto}
            kennung={n.slug}
            className="aspect-square motion-safe:transition-transform motion-safe:duration-(--dauer-auftritt) motion-safe:ease-eintritt motion-safe:group-hover:scale-108 md:aspect-4/3"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="flex flex-wrap gap-x-3 text-16 text-tinte-2">
          <span className={cn('font-bold', n.wichtig ? 'text-fehler' : 'text-gruen-800')}>{a.kategorie}</span>
          <time dateTime={n.veroeffentlichtAm}>{a.datum}</time>
        </p>
        <h3 lang={a.titel.lang} data-morph="titel" className="text-24 leading-tight font-bold text-balance">
          <Link
            href={{ pathname: '/nachrichten/[slug]', params: { slug: n.slug } }}
            className="text-tinte no-underline decoration-tuerkis-hell decoration-2 underline-offset-4 group-hover:text-gruen-800 group-hover:underline after:absolute after:inset-0"
          >
            {a.titel.text}
          </Link>
        </h3>
        {a.kurz.text ? <p className="text-18 text-pretty text-tinte-2 max-md:hidden">{a.kurz.text}</p> : null}
      </div>
    </article>
  );
}
