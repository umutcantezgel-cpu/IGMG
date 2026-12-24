import { ArrowRight, Download } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';

/** Fassungen aus `scripts/film`: quer für große Bildschirme, hoch fürs Telefon (und zum Weiterschicken). */
const FASSUNGEN = [
  { art: 'quer', breite: 1280, hoehe: 720, klasse: 'aspect-video max-md:hidden' },
  { art: 'hoch', breite: 720, hoehe: 1280, klasse: 'mx-auto aspect-9/16 max-h-[80svh] max-w-full md:hidden' },
] as const;

const VERWEIS =
  'inline-flex min-h-12 items-center gap-3 text-20 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6 hover:decoration-gruen-800';

/**
 * Der Film zur Website: dreißig Sekunden ohne Ton, ganz aus ihrer eigenen Gestaltung gerechnet. Er lädt erst beim Abspielen
 * (`preload="none"`), bis dahin steht das Schlussbild als Vorschau: Unten, wo die Bedienleiste liegt, trägt es keinen Text. Der Text daneben erzählt, was zu sehen ist (WCAG 1.2.1).
 */
export async function Film() {
  const [sprache, t] = await Promise.all([getLocale(), getTranslations('moscheeAnfrage.schau')]);
  return (
    <section aria-labelledby="schau-film" className="bg-papier text-tinte">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 py-abschnitt md:gap-12 md:px-8">
        <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h2 id="schau-film" className="text-display-2 font-bold text-balance">
            {t('filmTitel')}
          </h2>
          <p id="schau-film-text" className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">
            {t('filmText')}
          </p>
        </div>
        {FASSUNGEN.map(({ art, breite, hoehe, klasse }) => (
          <video
            key={art}
            src={`/film/${art}-${sprache}.mp4`}
            width={breite}
            height={hoehe}
            poster={`/film/${art}-${sprache}.webp`}
            controls
            playsInline
            preload="none"
            aria-labelledby="schau-film"
            aria-describedby="schau-film-text"
            className={cn('block h-auto rounded-lg', art === 'quer' && 'w-full', klasse)}
          />
        ))}
        <div className="flex flex-wrap gap-x-10 gap-y-2">
          <a href={`/film/hoch-${sprache}.mp4`} download={`igmg-wetzlar-film-${sprache}.mp4`} className={VERWEIS}>
            <Download aria-hidden className="size-5" />
            {t('filmLaden')}
          </a>
          <Link href="/gestaltung" className={VERWEIS}>
            {t('filmGestaltung')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
