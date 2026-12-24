import { cn } from '@/lib/utils';
import { besen, stuhl } from './dinge/arbeit';
import { brunnen, gebetskette, gebetsraum, kanzel, laterne, saeulen, teppich, tuer } from './dinge/gebet';
import { fahrkarte, foto, kofferOffen, notizbuch, schluessel, telefon, werkzeug } from './dinge/erinnerung';
import type { Zeichnung } from './dinge/form';
import { datteln, kessel, koffer, sadakastein, tee, weg, zelt } from './dinge/gemeinschaft';
import { brief, buch, handschrift, kalender, kompass, plan, regal, tafel, uhr } from './dinge/wissen';
import { Gitter } from './Gitter';

/** Zeichnung und der Grund, auf dem alle ihre Farben stehen */
type Ding = readonly [bild: Zeichnung, grund: string];

/**
 * Bilderschatz (ADR 0055, Welle 13): die Dinge der Gemeinde als kleine Zeichnungen – Glasurfarben in zwei, drei Tönen, Licht
 * von links oben. Zeichenfläche 200 × 200, alles steht auf der Unterkante. Keine Menschen, keine Schrift, keine Kaaba: Es sind
 * Gegenstände, keine Aussagen. Rein dekorativ, Server-Komponenten, Farben nur aus den Tokens.
 */
const DINGE = {
  besen: [besen, 'bg-minze'],
  brief: [brief, 'bg-gruen-700'],
  brunnen: [brunnen, 'bg-gruen-700'],
  buch: [buch, 'bg-gruen-950'],
  datteln: [datteln, 'bg-salbei'],
  fahrkarte: [fahrkarte, 'bg-salbei'],
  foto: [foto, 'bg-salbei'],
  gebetskette: [gebetskette, 'bg-minze'],
  gebetsraum: [gebetsraum, 'bg-salbei'],
  handschrift: [handschrift, 'bg-gold'],
  kalender: [kalender, 'bg-gold'],
  kanzel: [kanzel, 'bg-minze'],
  kessel: [kessel, 'bg-salbei'],
  koffer: [koffer, 'bg-salbei'],
  kofferOffen: [kofferOffen, 'bg-minze'],
  kompass: [kompass, 'bg-koralle'],
  laterne: [laterne, 'bg-gruen-700'],
  notizbuch: [notizbuch, 'bg-minze'],
  plan: [plan, 'bg-koralle'],
  regal: [regal, 'bg-minze'],
  sadakastein: [sadakastein, 'bg-koralle'],
  saeulen: [saeulen, 'bg-koralle'],
  schluessel: [schluessel, 'bg-minze'],
  stuhl: [stuhl, 'bg-minze'],
  tafel: [tafel, 'bg-salbei'],
  tee: [tee, 'bg-minze'],
  telefon: [telefon, 'bg-minze'],
  teppich: [teppich, 'bg-minze'],
  tuer: [tuer, 'bg-salbei'],
  uhr: [uhr, 'bg-minze'],
  weg: [weg, 'bg-gold'],
  werkzeug: [werkzeug, 'bg-minze'],
  zelt: [zelt, 'bg-gruen-700'],
} satisfies Record<string, Ding>;
export type DingName = keyof typeof DINGE;
export const DINGNAMEN = Object.keys(DINGE) as DingName[];

/** Formen und Grundfarbe eines Dings für Bilder ohne CSS (Vorschaubilder, `lib/seo/og-bild.tsx`) */
export const dingFormen = (name: DingName): { formen: Zeichnung; grund: string } => ({ formen: DINGE[name][0], grund: DINGE[name][1] });

/** Nur die Zeichnung, freigestellt */
export function Ding({ name, className }: { name: DingName; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className}>
      {DINGE[name][0]}
    </svg>
  );
}

/** Eine Wandnische mit dem Ding darin; die Breite gibt der Aufruf vor */
export function Dingnische({ name, className }: { name: DingName; className?: string }) {
  return (
    <span aria-hidden className={cn('dingnische bogenform', DINGE[name][1], className)}>
      <span className="dingnische-licht" />
      <Ding name={name} className="dingnische-ding" />
    </span>
  );
}

/**
 * Das Ding als Bildfläche statt eines Fotos: eine geflieste Wand mit Bögen und Brett, in einem Bogen steht das Ding. Die Fläche
 * füllt jedes Format – breit rückt der Bogen nach rechts neben das Titelfeld, in kleinen Vorschaubildern bleibt nur das Ding
 * auf seiner Farbe.
 */
export function Dingbild({
  name,
  className,
  morph,
  kopf = false,
  org,
}: {
  name: DingName;
  className?: string;
  /** Markierung für den Seitenwechsel wie bei `Bildplatzhalter` */
  morph?: string;
  /** Im Seitenkopf, wo ein Titelfeld den unteren Rand überdeckt */
  kopf?: boolean;
  /** Termine: Die Wand trägt die Farbe der Organisation */
  org?: string | null;
}) {
  return (
    <div aria-hidden="true" data-morph={morph} data-bildflaeche data-org={org ?? undefined} className={cn('dingbild', className)}>
      <div className="dingbild-wand" data-kopf={kopf || undefined}>
        <Gitter art="acht" groesse={132} winkel={67.5} strich={1.6} className="dingbild-gitter" />
        <span className="dingbild-bogen" />
        <span className="dingbild-leiste bogenform" />
        <span className="dingbild-brett" />
        <Dingnische name={name} />
      </div>
    </div>
  );
}
