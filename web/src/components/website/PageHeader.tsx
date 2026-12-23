import { Bild } from './Bild';
import type { CSSProperties, ReactNode } from 'react';
import { Bereichswand, type Wand } from './ornament/Bereichswand';
import { Seitenkopf } from './Seitenkopf';
import { Kopfbogen, Kopfkante } from './weiter/Kopfbogen';
import { aufSims, KOPFSZENEN } from './weiter/koepfe';

/**
 * Seitenkopf (design/PageHeader.dc.html): Kennung mit Stern, Titel (h1), Untertitel; optional Logo und
 * Akzentband (Organisationen, D-06). Fläche Sand oder Organisations-Tönung. Nur in Server-Komponenten verwenden –
 * Client-Komponenten nehmen `Seitenkopf` (ohne Bildkomponente). Die Zusatzangaben (`oben`, Titel- und Untertitel-
 * Sprache, Morph-Name des Titels) reicht er an `Seitenkopf` weiter.
 */
export function PageHeader({
  titel,
  untertitel,
  kennung,
  logo,
  logoAlt = '',
  akzent,
  flaeche,
  kennungFarbe,
  zierde,
  kinder,
  oben,
  bild,
  bildAbLg,
  kennungZeichen,
  titelId,
  titelLang,
  titelStil,
  untertitelLang,
  titelHinweis,
  titelZeichen,
  kante,
  wand,
  seite,
}: {
  titel: string;
  untertitel?: string;
  kennung?: string;
  logo?: string;
  logoAlt?: string;
  akzent?: string;
  flaeche?: string;
  kennungFarbe?: string;
  /** Grafik rechts neben dem Text (dekorativ) */
  zierde?: ReactNode;
  kinder?: ReactNode;
  /** Zeile vor der Kennung, z. B. Rückweg zur Liste */
  oben?: ReactNode;
  /** Kopfbild (H-C02), siehe `Seitenkopf` */
  bild?: ReactNode;
  /** Kopfbild nur ab lg, siehe `Seitenkopf` */
  bildAbLg?: boolean;
  /** Zeichen vor der Kennung (Vorgabe Achtstern), siehe `Seitenkopf` */
  kennungZeichen?: ReactNode;
  titelId?: string;
  titelLang?: string;
  titelStil?: CSSProperties;
  untertitelLang?: string;
  /** Kleine Zeile direkt über dem Titel, siehe `Seitenkopf` */
  titelHinweis?: string;
  /** Zeichen vor dem Titel in derselben Zeile, siehe `Seitenkopf` */
  titelZeichen?: ReactNode;
  /** Farbe der folgenden Fläche, siehe `Seitenkopf` */
  kante?: string;
  /** Wand des Bereichs (ADR 0055): Islam zehnzackig, Bildung zwölfzackig, Organisationen achtzackig */
  wand?: Wand;
  /** Schlüssel der Seite im Menü (`weiter/ziele.ts`): zeigt ihren Gegenstand im Bogen, wenn rechts nichts anderes steht */
  seite?: string;
}) {
  const mitBogen = seite !== undefined && seite in KOPFSZENEN && !bild && !zierde && !logo && !flaeche;
  return (
    <Seitenkopf
      titel={titel}
      untertitel={untertitel}
      kennung={kennung}
      kennungFarbe={kennungFarbe}
      flaeche={flaeche}
      kinder={kinder}
      zierde={zierde}
      oben={oben}
      bild={bild}
      bildAbLg={bildAbLg}
      kennungZeichen={kennungZeichen}
      titelId={titelId}
      titelLang={titelLang}
      titelStil={titelStil}
      untertitelLang={untertitelLang}
      titelHinweis={titelHinweis}
      titelZeichen={titelZeichen}
      kante={kante}
      bogen={mitBogen ? <Kopfbogen seite={seite} kante={Boolean(kante)} /> : undefined}
      // Auf einem Sims steht der Bogen über der Kante, sonst reicht er dahinter
      bogenKante={
        mitBogen && !aufSims(seite, Boolean(kante)) ? <Kopfkante wand={wand} farbe={kante ?? 'var(--color-papier)'} /> : undefined
      }
      himmel={
        wand && !flaeche ? (
          <Bereichswand
            wand={wand}
            id="seitenkopf"
            sonne={!bild && !zierde && !mitBogen}
            kante={kante ?? 'var(--color-papier)'}
            auslauf="himmel-auslauf-links"
            className={`-z-10 seitenkopf-sonne ${mitBogen ? 'opacity-55' : ''}`}
          />
        ) : undefined
      }
      vorn={
        logo ? (
          <span className={`flex shrink-0 rounded-lg border-2 bg-weiss p-2 ${akzent ?? ''}`}>
            <Bild src={logo} alt={logoAlt} width={40} height={40} className="size-10" />
          </span>
        ) : null
      }
      hinten={akzent ? <div aria-hidden className={`h-1.5 ${akzent.replace('border-', 'bg-')}`} /> : null}
    />
  );
}
