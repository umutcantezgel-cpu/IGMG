import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { schriftQuran } from '@/app/schriften-quran';
import { ERSTER_TAB } from '@/components/website/erster-tab';
import { pfadFuer } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { SichtbareAusgabe } from '@/lib/quran/ausgaben';
import { ladeRezitationen } from '@/server/queries/quran';
import type { LeserTexte } from './leser-typen';
import { Buch } from './Mushaf';
import { QuranLeser } from './QuranLeser';
import './quran.css';
import './quran-satz.css';
import './quran-nacht.css';

/**
 * Gespeicherte Ansicht vor dem ersten Zeichnen anwenden (kein Springen nach der Hydrierung): liest die Einstellungen
 * aus dem Gerät und setzt nur bekannte Werte an den Leser. Ohne Speicher bleibt die Vorgabe, ohne Übersetzung der Lesemodus.
 */
const EINSTELLUNGEN_VORAB = `(function(){try{var c=document.currentScript.parentElement,s=JSON.parse(localStorage.getItem('igmg-quran-einstellungen')||'{}');if(c.dataset.seiten==='2'&&/^(beide|arabisch|uebersetzung)$/.test(s.modus))c.dataset.modus=s.modus;if(/^(an|aus)$/.test(s.tajwid))c.dataset.tajwid=s.tajwid;if(/^[1-5]$/.test(String(s.groesse)))c.dataset.groesse=String(s.groesse)}catch(e){}})()`;

/**
 * Rahmen der Leseansichten (Sure, Cüz): Leser-Container mit Einstellungen als data-Attributen, Koranschrift (nur hier
 * vorgeladen), die Insel `QuranLeser` mit Texten und Adressen vom Server und darunter das aufgeschlagene Buch (`Mushaf.tsx`).
 * `data-seiten`: 2 = mit Übersetzung (breit eine Doppelseite), 1 = nur der arabische Text. Hinweise zur Übersetzung
 * stehen hier, damit der Ausgabewechsel sie umschalten kann.
 */
export async function LeserRahmen({
  sure,
  cuz,
  verse,
  ersterVers = 1,
  ausgaben,
  ausgabe,
  gelesen,
  ort,
  children,
}: {
  sure: number | null;
  cuz: number | null;
  /** Zahl der Verse auf der Seite und Nummer des ersten */
  verse: number;
  ersterVers?: number;
  ausgaben: SichtbareAusgabe[];
  ausgabe: SichtbareAusgabe | null;
  /** Anteil des Korans vor dieser Stelle (0 … 1), siehe `gelesenerAnteil` */
  gelesen: number;
  /** Nummer der Sure bzw. des Cüz für den Stern in der Leiste (Telefon) */
  ort?: string;
  children: ReactNode;
}) {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('quranSeite');
  const q = ((await getMessages()) as unknown as { quranSeite: Record<string, unknown> }).quranSeite as unknown as LeserTexte & {
    quelle: { uebersetzung: string };
  };
  const texte: LeserTexte = {
    leser: q.leser,
    familien: q.familien,
    regelnamen: q.regelnamen,
    muster: q.muster,
    wortkarte: q.wortkarte,
    tajwidLeiste: q.tajwidLeiste,
    player: q.player,
    offline: q.offline,
    quelleUebersetzung: q.quelle.uebersetzung,
  };
  const rezitationen = (await ladeRezitationen()).map((r) => ({
    id: r.id,
    name: r.name[sprache] ?? r.name.de,
    rezitator: r.rezitator,
    lizenz: r.lizenz,
  }));
  return (
    <div
      className={`leser ${schriftQuran.variable}`}
      data-modus="beide"
      data-tajwid="an"
      data-groesse="2"
      data-seiten={ausgabe ? '2' : '1'}
      style={ort ? ({ '--ort': JSON.stringify(ort) } as CSSProperties) : undefined}
      suppressHydrationWarning
    >
      {/* feste Skripte ohne Nutzereingaben: gespeicherte Ansicht vor dem ersten Zeichnen, erster Tab ohne Dokumentsuche (Z-08) */}
      <script dangerouslySetInnerHTML={{ __html: `${EINSTELLUNGEN_VORAB};${ERSTER_TAB}` }} />
      <QuranLeser
        sprache={sprache}
        sure={sure}
        cuz={cuz}
        verse={verse}
        ersterVers={ersterVers}
        texte={texte}
        ausgaben={ausgaben.map((a) => ({
          id: a.id,
          sprache: a.sprache,
          titel: a.titel,
          uebersetzer: a.uebersetzer,
          ausstehend: a.ausstehend,
        }))}
        ausgabe={ausgabe?.id ?? null}
        rezitationen={rezitationen}
        pfade={{
          woerter: '/api/quran/__s__/woerter',
          uebersetzung: '/api/quran/__s__/uebersetzung/__a__',
          zeiten: '/api/quran/__s__/zeiten/__r__',
          tajwid: pfadFuer('/quran/tajwid', sprache),
        }}
      />
      <Buch gelesen={gelesen}>
        <p
          data-hinweis-ausstehend
          data-nur-uebersetzung
          hidden={!ausgabe?.ausstehend}
          className="buch-hinweis bg-warnung-toenung text-warnung"
        >
          {t('leser.hinweisAusstehend')}
        </p>
        <p data-keine-uebersetzung data-nur-uebersetzung hidden={Boolean(ausgabe)} className="buch-hinweis bg-sand text-tinte-2">
          {t('leser.keineUebersetzung')}
        </p>
        {children}
      </Buch>
    </div>
  );
}
