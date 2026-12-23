import { BookOpen, GraduationCap, Heart, Monitor, Palette, Pencil, Target, Users, type LucideIcon } from 'lucide-react';
import type { FliesenTon } from '@/components/website/ornament/Fliese';
import { LOGOS } from '@/components/website/navigation';
import type { OrganisationSlug } from '@/i18n/routing';
import type { AktivitaetSymbol } from '@/lib/validierung/seiteninhalte/organisation';

/** Die vier Organisationen (Kürzel des Datenmodells, organisationEnum). */
export type Kuerzel = 'at' | 'kt' | 'gt' | 'kgt';

/** Reihenfolge der Organisationen (Abschnitt „Organisationen“). */
export const KUERZEL_ALLE: readonly Kuerzel[] = ['at', 'kt', 'gt', 'kgt'];

/** Feste Kennung je Organisation (Badge, D Z.96/104/112/120; in allen Sprachen gleich, nicht übersetzt). */
export const KENNUNG: Record<Kuerzel, string> = { at: 'AT', kt: 'KT', gt: 'GT', kgt: 'KGT' };

/** Adressteil je Organisation (routing.ts, ORGANISATIONEN; K-03). */
export const SLUG: Record<Kuerzel, OrganisationSlug> = {
  at: 'ana-teskilati',
  kt: 'kadin-teskilati',
  gt: 'genclik-teskilati',
  kgt: 'kadin-genclik-teskilati',
};

/**
 * Farben nur über Tokens aus globals.css (org-<k>, org-<k>-text, org-<k>-toenung). Die Klassen stehen hier
 * vollständig ausgeschrieben, damit Tailwind sie beim Bau findet. `voll` ist die satte Fläche mit weißer Schrift; für GT
 * und AT der tiefere Ton: Weiß auf `org-gt` erreicht nur 4:1, Gold auf `org-at` nur 2,6:1. `ton` wählt die Fliese der Organisation.
 */
export const STIL: Record<
  Kuerzel,
  { akzent: string; voll: string; tint: string; ink: string; vollTelefon: string; ton: FliesenTon; logo: string }
> = {
  at: {
    akzent: 'border-org-at',
    voll: 'bg-org-at-text text-weiss',
    tint: 'bg-org-at-toenung',
    ink: 'text-org-at-text',
    vollTelefon: 'max-md:bg-org-at-text max-md:text-weiss',
    ton: 'gruen',
    logo: LOGOS.at,
  },
  kt: {
    akzent: 'border-org-kt',
    voll: 'bg-org-kt text-weiss',
    tint: 'bg-org-kt-toenung',
    ink: 'text-org-kt-text',
    vollTelefon: 'max-md:bg-org-kt max-md:text-weiss',
    ton: 'kt',
    logo: LOGOS.kt,
  },
  gt: {
    akzent: 'border-org-gt-text',
    voll: 'bg-org-gt-text text-weiss',
    tint: 'bg-org-gt-toenung',
    ink: 'text-org-gt-text',
    vollTelefon: 'max-md:bg-org-gt-text max-md:text-weiss',
    ton: 'gt',
    logo: LOGOS.gt,
  },
  kgt: {
    akzent: 'border-org-kgt',
    voll: 'bg-org-kgt text-weiss',
    tint: 'bg-org-kgt-toenung',
    ink: 'text-org-kgt-text',
    vollTelefon: 'max-md:bg-org-kgt max-md:text-weiss',
    ton: 'kgt',
    logo: LOGOS.kgt,
  },
};

/** Textlink unter Listen („Alle Veranstaltungen anzeigen“); Farbe von der Fläche, Klickziel 48 px (K-11). */
export const MEHR_LINK =
  'inline-flex min-h-12 items-center gap-2 self-start text-20 font-bold text-current underline decoration-2 underline-offset-6 outline-current hover:text-current hover:decoration-4';

/** Lucide-Symbole der Aktivitätskarten (Symbolnamen aus dem Seiteninhalt). */
export const SYMBOL: Record<AktivitaetSymbol, LucideIcon> = {
  heart: Heart,
  'book-open': BookOpen,
  users: Users,
  'graduation-cap': GraduationCap,
  pencil: Pencil,
  target: Target,
  monitor: Monitor,
  // Kein Fünfzack neben dem Achtstern-Formsystem (H-B13): „Kultur & Kunst“ als Palette
  star: Palette,
};
