import '@/app/gestaltung/handwerk.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/link';
import { cn } from '@/lib/utils';
import type { VeranstaltungsDaten } from '@/server/queries/veranstaltungen';
import { Bild } from '../Bild';
import { Handwerk, TORFORM } from './handwerk/Handwerk';
import { OrgEtikett } from './OrgEtikett';
import { KENNUNG, KUERZEL_ALLE, type Kuerzel, SLUG, STIL } from './stil';

/**
 * Kopf einer Organisationsseite (ADR 0055): vier Tore in einer Reihe, jedes mit eigener Bogenform und eigenem Handwerk. Das
 * eigene steht weit offen, die drei anderen sind schmal und führen hinüber – beim Wechsel öffnet sich das nächste. Links
 * der Name riesig auf der vollen Farbe der Organisation. Vorbild: Hofarkaden, deren Tore jede Werkstatt anders schmückte.
 */
export async function OrgKopf({
  org,
  kennung,
  titel,
  untertitel,
  logoAlt,
  termin,
}: {
  org: Kuerzel;
  kennung: string;
  titel: string;
  untertitel: string;
  logoAlt: string;
  /** Der nächste Termin; ohne ihn fehlt das Etikett */
  termin?: VeranstaltungsDaten;
}) {
  const s = STIL[org];
  const [t, tm] = await Promise.all([getTranslations('organisation'), getTranslations('muster')]);
  return (
    <section className={cn('relative isolate overflow-clip', s.voll)}>
      {/* Telefon: Name, Satz, nächster Termin, dann gleich die Tore; die Legende steht darunter */}
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-10 px-4 pt-12 max-md:flex max-md:flex-col max-md:gap-0 max-md:pt-6 md:px-8 md:pt-16 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
        <div className="flex min-w-0 flex-col items-start gap-5 max-md:contents lg:justify-center lg:pb-16">
          <p className="flex items-center gap-4 font-display text-30 leading-none font-bold max-md:gap-3 max-md:text-24">
            <span className="rounded-md bg-weiss p-2 max-md:p-1">
              <Bild src={s.logo} alt={logoAlt} width={56} height={56} className="size-14 max-md:size-9" preload />
            </span>
            {kennung}
          </p>
          <h1 className="text-[clamp(2.75rem,1.5rem+5.2vw,6.5rem)] leading-none font-bold text-balance break-words max-md:mt-4">{titel}</h1>
          <p className="max-w-text text-24 leading-snug font-medium text-pretty max-md:mt-3 max-md:text-20 md:text-30">{untertitel}</p>
          {termin ? <OrgEtikett termin={termin} /> : null}
          {/* Legende zum Tor: Name des Handwerks in der Heimatsprache, ein Satz dazu, Weg zu allen Mustern */}
          <div className="mt-4 flex max-w-text flex-col gap-1 border-l-4 border-gold pl-5 text-18 max-md:order-last max-md:my-6 md:mt-8">
            <p className="font-bold">
              <span lang="tr">{t(`handwerk.${org}.name`)}</span>, {t(`handwerk.${org}.art`)}
            </p>
            <p className="leading-normal text-pretty">{t(`handwerk.${org}.text`)}</p>
            <Link
              href="/muster"
              className="inline-flex min-h-12 items-center gap-2 self-start font-bold text-weiss underline decoration-2 underline-offset-6 outline-weiss hover:text-weiss hover:decoration-4"
            >
              {tm('titel')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>
        <nav
          aria-label={t('orgs.title')}
          data-tore=""
          className="tore flex h-80 items-end gap-2 max-md:mt-6 max-md:h-108 md:h-120 md:gap-3 lg:h-168"
        >
          {KUERZEL_ALLE.map((k) =>
            k === org ? (
              <span
                key={k}
                aria-hidden
                style={{ viewTransitionName: `tor-${k}`, viewTransitionClass: 'gruppentor' }}
                className={cn('tor-offen relative block h-full min-w-0 flex-1', TORFORM[k])}
              >
                <Handwerk org={k} id={`kopf-${k}`} sofort />
              </span>
            ) : (
              <Link
                key={k}
                href={{ pathname: '/organisationen/[organisation]', params: { organisation: SLUG[k] } }}
                aria-label={`${KENNUNG[k]}: ${t(`${KENNUNG[k]}.title`)}`}
                style={{ viewTransitionName: `tor-${k}`, viewTransitionClass: 'gruppentor' }}
                className="group relative block h-3/5 w-12 shrink-0 font-display text-weiss no-underline outline-weiss hover:text-weiss focus-visible:-outline-offset-4 md:w-20 lg:w-22"
              >
                <span
                  className={cn(
                    'absolute inset-0 block motion-safe:transition-transform motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:-translate-y-6',
                    TORFORM[k],
                  )}
                >
                  <Handwerk org={k} id={`kopf-${k}`} sofort />
                </span>
                <span
                  className={cn(
                    'absolute inset-x-0 bottom-0 flex min-h-12 items-center justify-center text-18 leading-none font-bold md:min-h-16 md:text-24',
                    STIL[k].voll,
                  )}
                >
                  {KENNUNG[k]}
                </span>
              </Link>
            ),
          )}
        </nav>
      </div>
      <span aria-hidden className="block h-3 bg-papier md:h-4" />
    </section>
  );
}
