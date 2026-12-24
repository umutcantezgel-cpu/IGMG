import { ExternalLink } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Tafel } from '@/components/website/Tafel';
import type { Locale } from '@/i18n/routing';
import { datumAnzeige, frischeHutba, linkFuer } from '@/lib/dachverband/auswahl';
import { netzwerkZiel } from '@/lib/dachverband/netzwerk';
import { waehle } from '@/lib/i18n/inhalt';
import { cn } from '@/lib/utils';
import type { DachverbandEintrag } from '@/lib/validierung/seiteninhalte/dachverband';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeSeiteninhalt } from '@/server/queries/seiteninhalte';
import { sprachHinweis } from './DachverbandKarte';

/** Links im tiefgrünen Gürtel der Tafel, Klickziel 48 px */
const GUERTEL_LINK =
  'inline-flex min-h-12 flex-wrap items-center justify-center gap-x-2 font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold';

/**
 * Karte „Freitagspredigt vom {Datum}“ (Plan Marktstart P3, E-044 Nr. 2): Die Überschrift ist immer datiert, nie „der
 * Woche“ – im Beispielmodus friert die Seite auf dem Stand des Baus ein. Gezeigt werden nur Titel, Datum und Links zur
 * Predigt und zur Übersicht aller Predigten bei der IGMG; kein Auszug, kein Zitat (G-06), keine Anfrage beim Aufruf
 * (K-14). Server-Komponente ohne Client-JavaScript (K-12). Als Schrifttafel (Levha, ADR 0055): der Titel der Predigt in der
 * Federschrift im Feld, die beiden Wege im Gürtel. Ohne Predigt dieser Woche (`frischeHutba`) bleibt eine kleinere Tafel hängen und führt
 * zu allen Predigten, ohne Datum und ohne alten Titel.
 */
export async function HutbaKarte({
  eintrag,
  sprache,
  stufe = 'h3',
  id = 'hutba-titel',
  knapp = false,
  className,
}: {
  eintrag: DachverbandEintrag | null;
  sprache: Locale;
  stufe?: 'h2' | 'h3';
  id?: string;
  /** Startseite: ohne Kennung und Hinweis, der Abschnitt daneben sagt es schon */
  knapp?: boolean;
  className?: string;
}) {
  const t = await getTranslations('dachverband');
  const texte = { aufDeutsch: t('aufDeutsch'), aufTuerkisch: t('aufTuerkisch') };
  const titel = eintrag ? waehle(eintrag.titel, sprache) : { text: t('hutba.jedenFreitag'), rueckfall: false };
  const predigt = eintrag ? linkFuer(eintrag, sprache) : null;
  const alle = netzwerkZiel('freitagspredigt', sprache);
  const predigtHinweis = predigt ? sprachHinweis(texte, predigt.zielSprache, sprache) : null;
  const alleHinweis = sprachHinweis(texte, alle.zielSprache, sprache);
  const lesen = t('hutba.lesen');
  const alleText = t('abschnitt.alleHutbas');
  const Ueberschrift = stufe;
  // Ohne Predigt dieser Woche ist die große Zeile selbst die Überschrift
  const Zeile = eintrag ? 'p' : stufe;
  // Trägt sie keine Predigt, ist die Tafel auch kleiner: nur die Zeile und der Weg (Welle 25)
  const klein = knapp || !eintrag;
  return (
    <article aria-labelledby={id} className={cn('@container', className)}>
      <Tafel
        className={klein ? '[&>div]:py-6 md:[&>div]:py-7 lg:[&>figcaption]:py-1.5' : undefined}
        guertel={
          <>
            {predigt ? (
              <a
                href={predigt.href}
                hrefLang={predigt.zielSprache}
                rel="noopener noreferrer"
                aria-label={`${predigtHinweis ? `${lesen} ${predigtHinweis}` : lesen}: ${titel.text}`}
                className={GUERTEL_LINK}
              >
                <span>{lesen}</span>
                {predigtHinweis ? <span className="font-normal text-gruen-100">{predigtHinweis}</span> : null}
                <ExternalLink aria-hidden className="size-4 shrink-0" />
              </a>
            ) : null}
            <a
              href={alle.href}
              hrefLang={alle.zielSprache}
              rel="noopener noreferrer"
              aria-label={`${alleHinweis ? `${alleText} ${alleHinweis}` : alleText}: ${t('externeSeite')}`}
              className={GUERTEL_LINK}
            >
              <span>{alleText}</span>
              {alleHinweis ? <span className="font-normal text-gruen-100">{alleHinweis}</span> : null}
              <ExternalLink aria-hidden className="size-4 shrink-0" />
            </a>
          </>
        }
      >
        <div className="flex flex-col items-center gap-4 text-center">
          {klein ? null : <p className="text-16 font-bold text-tinte-2">{t('hutba.kennung')}</p>}
          {eintrag ? (
            <Ueberschrift id={id} className="text-20 leading-snug font-bold text-balance">
              {t('hutba.titel', { datum: datumAnzeige(eintrag.datum, sprache) })}
            </Ueberschrift>
          ) : null}
          <Zeile id={eintrag ? undefined : id} className="flex flex-col gap-1">
            {/* Der Titel der Predigt ist das Bild der Tafel; lange Titel laufen über mehrere Zeilen */}
            <span
              lang={titel.rueckfall ? 'de' : undefined}
              className={cn(
                'font-feder text-balance text-gruen-950',
                klein ? 'text-[clamp(1.75rem,6.2cqi,2.75rem)] leading-tight' : 'text-[clamp(1.75rem,7.5cqi,3.5rem)] leading-tight',
              )}
            >
              {titel.text}
            </span>
            {titel.rueckfall ? <span className="text-16 text-tinte-2">{texte.aufDeutsch}</span> : null}
          </Zeile>
          {klein ? null : <p className="max-w-text text-18 leading-snug text-pretty text-tinte-2">{t('hutba.hinweis')}</p>}
        </div>
      </Tafel>
    </article>
  );
}

/**
 * Freitagspredigt dieser Woche aus dem Seiteninhalt „dachverband“ (gecacht, Tag seiteninhalt:dachverband), sonst der Weg zu allen. Für Seiten, die nur die Karte zeigen (/islamisches-wissen).
 */
export async function AktuelleHutba({ sprache, stufe = 'h2', className }: { sprache: Locale; stufe?: 'h2' | 'h3'; className?: string }) {
  const [inhalt, heute] = await Promise.all([ladeSeiteninhalt('dachverband'), heuteBerlin()]);
  return <HutbaKarte eintrag={frischeHutba(inhalt.eintraege, heute.datum)} sprache={sprache} stufe={stufe} className={className} />;
}
