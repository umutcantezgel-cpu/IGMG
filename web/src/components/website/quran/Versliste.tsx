import type { CSSProperties } from 'react';
import { satzLaenge, type SatzVers, versListeHtml } from '@/lib/quran/satz';
import { mitPausen } from './pausen';
import { mitRandrosen, type Randrose } from './randrosen';

/**
 * Ab dieser Länge (Codepunkte) liegt eine Sure in Lagen zu zehn Versen, sonst in einer Liste. Fortlaufend gesetzt ist die ganze
 * Liste ein Absatz: An-Nisa brauchte dafür bei CPU 4× über eine Sekunde Layout, Al-Baqara ein Vielfaches. Als Lage lässt
 * `content-visibility` den Browser nur setzen, was im Fenster steht (quran-satz.css).
 */
const LAGEN_AB = 6_000;

/**
 * Platz einer Versrose in Zeichen, für die geschätzte Höhe ungesetzter Verse. Zu knapp geschätzt läge das Ende einer Sure
 * rechnerisch unter dem Kopf der nächsten; am Rechner ist die Schrift größer als ihr Spiegel breiter (`--je-zeichen`).
 */
const ROSE = 8;

type Props = {
  sure: number;
  verse: readonly SatzVers[];
  /** Anker mit Sure (`v2-142`), im Cüz */
  mitSure?: boolean;
  /** Wörter und Tajwid im HTML (sonst Nachsatz im Browser, siehe `VOLLSATZ_GRENZE`) */
  voll?: boolean;
  rosen: readonly Randrose[];
  /** Sprache der Seite für die Randrosen */
  sprache: string;
  /** Sprache der Übersetzung */
  lang: string;
  /** Name der Liste: eigener Text oder die Überschrift der Sure */
  label?: string;
  titelId?: string;
};

/** Verse einer Sure (oder eines Teils davon) als eine Liste, bei langen Suren als Folge von Listen zu zehn Versen (aşer). */
export function Versliste({ sure, verse, mitSure = false, voll = true, rosen, sprache, lang, label, titelId }: Props) {
  const gross = verse.length > 10 && satzLaenge(verse) > LAGEN_AB;
  const lagen = gross ? [...Map.groupBy(verse, (v) => Math.floor((v.nr - 1) / 10)).values()] : [verse];
  const listen = lagen.map((lage) => {
    const von = lage[0]?.nr ?? 1;
    const bis = lage.at(-1)?.nr ?? von;
    return (
      <ol
        key={von}
        aria-label={titelId ? undefined : `${label}${gross ? ` ${von}–${bis}` : ''}`}
        aria-labelledby={titelId}
        data-sure={sure}
        lang={lang}
        start={von}
        style={{ '--vor': von - 1, '--laenge': satzLaenge(lage) + ROSE * lage.length } as CSSProperties}
        className="verse"
        dangerouslySetInnerHTML={{
          __html: mitPausen(
            mitRandrosen(
              versListeHtml(sure, lage, mitSure, voll),
              rosen.filter((r) => r.vers >= von && r.vers <= bis),
              sprache,
            ),
          ),
        }}
      />
    );
  });
  return gross ? <div className="verse-lagen">{listen}</div> : listen;
}
