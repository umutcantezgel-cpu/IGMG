import '@/app/gestaltung/handwerk.css';
import { ArrowRight } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import { Handwerk, TORFORM } from './handwerk/Handwerk';
import { KUERZEL_ALLE, KENNUNG, SLUG, STIL } from './stil';

/**
 * Hof der vier Tore (ADR 0055): die Organisationen nebeneinander, jede eine Wand in ihrer Farbe mit ihrem Tor auf einer
 * gemeinsamen Schwelle. Wer sich einem Tor nähert (Maus, Tastatur), macht es breiter, die anderen rücken zusammen; der Klick
 * führt hinein – das Tor trägt denselben Namen im Seitenwechsel wie das offene Tor im `OrgKopf`. Am Telefon stehen die Wände
 * untereinander, das Tor abwechselnd rechts und links. Vorbild: die Tore eines osmanischen Hofs (avlu).
 */
export async function Torhof() {
  const [t, tk, sprache] = await Promise.all([getTranslations('organisation'), getTranslations('karten'), getLocale()]);
  return (
    <ul aria-label={t('orgs.title')} data-tore="" className="torhof">
      {KUERZEL_ALLE.map((k) => (
        <li key={k} className={cn('torhof-wand group glanz relative isolate overflow-clip', STIL[k].voll)}>
          <div className="torhof-text relative flex flex-col items-start gap-2 md:gap-2.5">
            <p className="text-18 font-bold md:text-20">{tk(`org_${k}`)}</p>
            {/* Die Gruppen heißen türkisch; nur auf Englisch sind die Namen übersetzt und länger */}
            <h2
              lang={sprache === 'en' ? 'en' : 'tr'}
              className={cn(
                'font-bold text-balance',
                sprache === 'en' ? 'max-md:text-[length:min(1.75rem,7vw)]' : 'max-md:text-36',
                'leading-none md:text-24 md:leading-none lg:text-36 lg:leading-none xl:text-48 xl:leading-none',
              )}
            >
              <Link
                href={{ pathname: '/organisationen/[organisation]', params: { organisation: SLUG[k] } }}
                className="text-current no-underline outline-weiss after:absolute after:inset-0 after:z-10 hover:text-current focus-visible:outline-none focus-visible:after:outline-4 focus-visible:after:-outline-offset-8 focus-visible:after:outline-weiss"
              >
                {t(`${KENNUNG[k]}.title`)}
              </Link>
            </h2>
            <p className="text-18 leading-snug text-pretty lg:text-20">{t(`${KENNUNG[k]}.subtitle`)}</p>
            <ArrowRight
              aria-hidden
              className="size-9 stroke-[1.5] motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-3 md:absolute md:top-[clamp(1rem,1.6vw,2.75rem)] md:right-4"
            />
          </div>
          <span
            aria-hidden
            className={cn('torhof-tor relative block', TORFORM[k])}
            style={{ viewTransitionName: `tor-${k}`, viewTransitionClass: 'gruppentor' }}
          >
            <Handwerk org={k} id={`hof-${k}`} sofort />
          </span>
        </li>
      ))}
    </ul>
  );
}
