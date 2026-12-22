import { ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { Locale } from '@/i18n/routing';
import { datumAnzeige, linkFuer, neuesteHutba } from '@/lib/dachverband/auswahl';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { waehle } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { DachverbandEintrag } from '@/lib/validierung/seiteninhalte/dachverband';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { EXTERN_LINK, sprachHinweis } from './DachverbandKarte';

/**
 * Karte „Freitagspredigt vom {Datum}“ (Plan Marktstart P3, E-044 Nr. 2): Die Überschrift ist immer datiert, nie „der
 * Woche“ – im Beispielmodus friert die Seite auf dem Stand des Baus ein. Gezeigt werden nur Titel, Datum und Links zur
 * Predigt und zur Übersicht aller Predigten bei der IGMG; kein Auszug, kein Zitat (G-06), keine Anfrage beim Aufruf
 * (K-14). Server-Komponente ohne Client-JavaScript (K-12).
 */
export async function HutbaKarte({
  eintrag,
  sprache,
  stufe = 'h3',
  id = 'hutba-titel',
  ton = 'hell',
  className,
}: {
  eintrag: DachverbandEintrag;
  sprache: Locale;
  stufe?: 'h2' | 'h3';
  id?: string;
  /** `gold`: Platte in Tezhip-Gold (Startseite) */
  ton?: 'hell' | 'gold';
  className?: string;
}) {
  const t = await getTranslations('dachverband');
  const texte = { aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') };
  const titel = waehle(eintrag.titel, sprache);
  const predigt = linkFuer(eintrag, sprache);
  const alle = netzwerkZiel('freitagspredigt', sprache);
  const predigtHinweis = sprachHinweis(texte, predigt.zielSprache, sprache);
  const alleHinweis = sprachHinweis(texte, alle.zielSprache, sprache);
  const lesen = t('hutba.lesen');
  const alleText = t('abschnitt.alleHutbas');
  const Ueberschrift = stufe;
  return (
    <article
      aria-labelledby={id}
      className={cn(
        'relative isolate flex flex-col gap-4 overflow-hidden rounded-lg p-6 md:p-10',
        ton === 'gold' ? 'bg-gold text-tinte' : 'bg-gruen-50',
        className,
      )}
    >
      {ton === 'gold' ? (
        <Gitter
          art="acht"
          groesse={120}
          winkel={67.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gold-tief opacity-45"
        />
      ) : null}
      <p className="text-16 font-bold">{t('hutba.kennung')}</p>
      <Ueberschrift id={id} className="text-36 leading-none font-bold text-balance">
        {t('hutba.titel', { datum: datumAnzeige(eintrag.datum, sprache) })}
      </Ueberschrift>
      <p className="flex flex-col gap-1">
        <span lang={titel.rueckfall ? 'de' : undefined} className="text-24 leading-snug font-bold text-pretty">
          {titel.text}
        </span>
        {titel.rueckfall ? <span className="text-16 text-tinte-2">{texte.aufDeutsch}</span> : null}
      </p>
      <p className="max-w-text text-18">{t('hutba.hinweis')}</p>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <a
          href={predigt.href}
          hrefLang={predigt.zielSprache}
          rel="noopener noreferrer"
          aria-label={`${predigtHinweis ? `${lesen} ${predigtHinweis}` : lesen}: ${titel.text}`}
          className={cn(EXTERN_LINK, ton === 'gold' && 'text-tinte decoration-tinte/50')}
        >
          <span>{lesen}</span>
          {predigtHinweis ? <span className="font-normal text-tinte-2">{predigtHinweis}</span> : null}
          <ExternalLink aria-hidden className="size-4 shrink-0" />
        </a>
        <a
          href={alle.href}
          hrefLang={alle.zielSprache}
          rel="noopener noreferrer"
          aria-label={`${alleHinweis ? `${alleText} ${alleHinweis}` : alleText}: ${t('externeSeite')}`}
          className={cn(EXTERN_LINK, ton === 'gold' && 'text-tinte decoration-tinte/50')}
        >
          <span>{alleText}</span>
          {alleHinweis ? <span className="font-normal text-tinte-2">{alleHinweis}</span> : null}
          <ExternalLink aria-hidden className="size-4 shrink-0" />
        </a>
      </div>
    </article>
  );
}

/**
 * Neueste sichtbare Freitagspredigt aus dem Seiteninhalt „dachverband“ (gecacht, Tag seiteninhalt:dachverband); ohne
 * Eintrag nichts. Für Seiten, die nur die Karte zeigen (/islamisches-wissen).
 */
export async function AktuelleHutba({ sprache, stufe = 'h2', className }: { sprache: Locale; stufe?: 'h2' | 'h3'; className?: string }) {
  const [inhalt, heute] = await Promise.all([ladeSeiteninhalt('dachverband'), heuteBerlin()]);
  const hutba = neuesteHutba(inhalt.eintraege, heute.datum);
  return hutba ? <HutbaKarte eintrag={hutba} sprache={sprache} stufe={stufe} className={className} /> : null;
}
