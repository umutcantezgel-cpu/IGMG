import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Himmel } from '@/components/website/ornament/Himmel';
import { Link } from '@/i18n/link';
import { lesbar } from '@/lib/ornament/lichtschrift';
import { Lichtschrift } from './Lichtschrift';

/** Eine Zeile auf breiten Schirmen, umbrochen am Telefon */
const FASSUNGEN = [
  { breite: 1600, hoehe: 300, klasse: 'max-md:hidden' },
  { breite: 700, hoehe: 440, klasse: 'md:hidden' },
] as const;

/**
 * Nachtband mit Lichtschrift (Mahya, ADR 0055): ein Gruß an Seilen über die ganze Breite, darunter der Weg zur eigenen
 * Grußkarte. Beim Heranrollen gehen die Lampen nacheinander an.
 */
export async function Lichterband({ text, anker }: { text: string; anker: string }) {
  const t = await getTranslations('grusskarte');
  const schrift = lesbar(text);
  return (
    <section
      data-licht="yatsi"
      aria-labelledby="lichterband-titel"
      className="lichterband relative isolate overflow-clip bg-(image:--licht-himmel) text-licht-text print:hidden"
    >
      <Himmel
        id="lichterband"
        reihen={[6, 7, 8]}
        kante="var(--color-sand)"
        auslauf="himmel-auslauf"
        className="top-auto -z-10 h-48 md:h-72 [&_.buehne-schein]:hidden"
      />
      {FASSUNGEN.map((f) => (
        <svg
          key={f.breite}
          viewBox={`0 0 ${f.breite} ${f.hoehe}`}
          role="img"
          aria-label={t('band.bild', { text })}
          className={`${f.klasse} mt-4 block h-auto w-full md:mt-8`}
        >
          <Lichtschrift text={schrift} kasten={{ x: 60, y: 20, breite: f.breite - 120, hoehe: f.hoehe - 30 }} rand={70} />
        </svg>
      ))}
      <div className="mx-auto grid max-w-(--container-inhalt) items-end gap-x-14 gap-y-5 px-4 pt-6 pb-40 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8 md:pt-12 md:pb-52">
        <h2 id="lichterband-titel" className="text-display-1 font-bold text-balance">
          {t('band.titel')}
        </h2>
        <div className="flex flex-col items-start gap-6">
          <p className="text-20 leading-einleitung text-licht-text-2">{t('band.text')}</p>
          <Link
            href={{ pathname: '/grusskarte', hash: anker }}
            className="inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-licht-knopf px-7 text-20 font-bold text-licht-knopf-text no-underline outline-licht-text transition-colors duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-tinte"
          >
            {t('band.knopf')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
