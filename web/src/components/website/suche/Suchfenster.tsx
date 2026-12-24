import { Search, X } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { sofortTexte } from './SucheFormular';
import { Sofortliste } from './Sofortliste';
import { SuchWege } from './SucheLeer';

/**
 * Suche aus dem Kopf (ADR 0055, Muster 6): Die Lupe rollt ein Fenster unter dem oberen Rand hervor – ein Feld so groß wie eine
 * Überschrift, darunter die häufigsten Anliegen und beim Tippen die Vorschläge. Das Fenster ist ein `popover`: Öffnen,
 * Schließen, Escape, Klick daneben und der Fokus zurück auf die Lupe kommen vom Browser. Auch ohne JavaScript öffnet es sich,
 * und das Formular führt auf /suche.
 */
export async function Suchfenster() {
  const [t, tk, sprache] = await Promise.all([
    getTranslations('suche'),
    getTranslations('kontakt.moechte'),
    getLocale() as Promise<Locale>,
  ]);
  return (
    <>
      <button
        type="button"
        popoverTarget="suchfenster"
        aria-keyshortcuts="Control+K Meta+K"
        className="inline-flex size-12 druck cursor-pointer items-center justify-center rounded-pill text-licht-text outline-licht-text transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
      >
        <Search aria-hidden className="size-6" />
        <span className="sr-only">{t('kopfLink')}</span>
      </button>
      <div id="suchfenster" popover="auto" role="dialog" aria-label={t('fenster')} className="suchfenster">
        <div className="suchbahn relative isolate overflow-clip bg-zypresse text-weiss shadow-s3">
          <Gitter
            art="quadrat10"
            groesse={360}
            winkel={54}
            strich={2}
            className="absolute inset-0 -z-10 size-full platte-auslauf text-minze opacity-25"
          />
          <div className="suchinhalt mx-auto flex max-w-(--container-inhalt) flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-10 md:pb-12">
            <form
              id="suchfenster-feld-formular"
              method="get"
              action={pfadFuer('/suche', sprache)}
              role="search"
              className="flex items-center gap-3 border-b-4 border-gold md:gap-5"
            >
              <Search aria-hidden className="size-8 shrink-0 md:size-10" />
              <label htmlFor="suchfenster-feld" className="sr-only">
                {t('feld')}
              </label>
              <input
                id="suchfenster-feld"
                type="search"
                name="q"
                required
                minLength={2}
                maxLength={100}
                autoComplete="off"
                enterKeyHint="search"
                placeholder={t('platzhalter')}
                className="suchzeile min-h-20 w-full min-w-0 flex-1 bg-transparent font-display text-36 font-bold tracking-titel text-weiss caret-gold outline-none placeholder:text-weiss/60 max-sm:placeholder:text-24 max-[24rem]:placeholder:text-20 md:min-h-28 md:text-48 lg:text-anzeige-64"
              />
              <button
                type="button"
                popoverTarget="suchfenster"
                popoverTargetAction="hide"
                aria-label={t('schliessen')}
                className="grid size-12 shrink-0 druck cursor-pointer place-items-center rounded-pill border border-weiss/50 text-weiss outline-weiss transition duration-(--dauer-rueckmeldung) hover:bg-weiss hover:text-zypresse"
              >
                <X aria-hidden className="size-6" />
              </button>
            </form>
            <div className="suchraum">
              <Sofortliste
                feld="suchfenster-feld"
                fenster="suchfenster"
                quelle={`/suchindex/${sprache}.json`}
                // Ohne Vorschlag folgen darunter wieder die häufigsten Anliegen
                texte={{ ...sofortTexte(t), keine: `${t('sofort.keine')} ${t('sofort.vielleicht')}` }}
              >
                <nav aria-labelledby="suchfenster-moechte" className="flex flex-col gap-4">
                  <p id="suchfenster-moechte" className="text-20 font-bold">
                    {tk('titel')}
                  </p>
                  <SuchWege dunkel />
                </nav>
              </Sofortliste>
            </div>
            <p className="text-16 text-weiss/85">
              {t('tippVers')} <span className="hidden lg:inline">{t('tipp')}</span>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
