import 'server-only';
import { and, count, gte, inArray, isNull, lte, max, ne, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { MAX_VERSUCHE } from '@/lib/mail/ausgang';
import { darf, type Angemeldet } from '@/lib/rechte/pruefe';
import { gebetszeitenEinstellung } from '@/lib/validierung/einstellungen';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { sichtbarkeit, zaehleNeueEingaenge } from './eingaenge';

/**
 * Lage im laufenden Betrieb für die Übersicht („Alles im Lot“, `uebersicht/ImLot.tsx`): wenige billige Fragen, die man sonst erst
 * stellt, wenn jemand anruft. Die gründliche Prüfung bleibt Startklar (`lib/startklar`); Recht wie dort (`einstellung.bearbeiten`).
 * `geprueft` nennt nur, was hier wirklich beantwortet wurde. In der Vorführung gibt es weder Mailversand noch jemanden, der
 * Eingänge bearbeitet, dort zählen nur Gebetszeiten und Termine.
 */
export const LAGE_PRUEFUNGEN = ['gebetszeiten', 'termine', 'post', 'eingaenge', 'sicherung'] as const;
export type LagePruefung = (typeof LAGE_PRUEFUNGEN)[number];
export type Klemme =
  | { art: 'gebetszeitenFehlen'; pfad: string }
  | { art: 'gebetszeitenEnde' | 'gebetszeitenVorbei'; pfad: string; bis: string }
  | { art: 'termine'; pfad: string }
  | { art: 'post' | 'eingaenge'; pfad: string; anzahl: number }
  | { art: 'sicherung'; pfad: string; am: Date };
export type Betriebslage = { geprueft: LagePruefung[]; klemmt: Klemme[] };

const TAG_MS = 86_400_000;
/** So früh meldet sich das Ende der Tabelle: Bis dahin ist der nächste Monat eingefügt */
const VORLAUF_TAGE = 14;
/** Der Mail-Ausgang läuft mindestens täglich; was länger liegt, geht nicht von selbst hinaus */
const POST_STUNDEN = 26;
const EINGANG_TAGE = 3;
const SICHERUNG_TAGE = 3;

export async function ladeBetriebslage(
  a: Angemeldet,
  { heute, jetzt, zeitenHeute, termine }: { heute: string; jetzt: Date; zeitenHeute: boolean; termine: number | null },
): Promise<Betriebslage | null> {
  if (!darf(a.rollen, 'einstellung.bearbeiten')) return null;
  const vor = (ms: number) => new Date(jetzt.getTime() - ms);
  const echt = !vorfuehrung();
  const { einstellung, gebetszeitTag: g, mailAusgang: m } = schema;
  const [werte, [tabelle], [post], alteEingaenge] = await Promise.all([
    db
      .select({ schluessel: einstellung.schluessel, wert: einstellung.wert })
      .from(einstellung)
      .where(inArray(einstellung.schluessel, ['gebetszeiten', 'lokaler_server'])),
    db
      .select({ ende: max(g.datum) })
      .from(g)
      .where(ne(g.quelle, 'berechnet')),
    db
      .select({ anzahl: count() })
      .from(m)
      .where(
        and(
          isNull(m.gesendetAm),
          gte(m.erstelltAm, vor(14 * TAG_MS)),
          or(gte(m.versuche, MAX_VERSUCHE), lte(m.erstelltAm, vor((POST_STUNDEN / 24) * TAG_MS))),
        ),
      ),
    echt ? zaehleNeueEingaenge(a, vor(EINGANG_TAGE * TAG_MS)) : 0,
  ]);
  const wert = (schluessel: string) => werte.find((z) => z.schluessel === schluessel)?.wert;

  const geprueft: LagePruefung[] = ['gebetszeiten'];
  const klemmt: Klemme[] = [];
  const zeiten = '/verwaltung/gebetszeiten';
  const gelesen = gebetszeitenEinstellung.safeParse(wert('gebetszeiten') ?? {});
  const ausTabelle = gelesen.success && gelesen.data.aktiveQuelle !== 'berechnung';
  const ende = tabelle?.ende;
  if (!zeitenHeute) klemmt.push({ art: 'gebetszeitenFehlen', pfad: zeiten });
  else if (ausTabelle && ende) {
    const rest = (Date.parse(ende) - Date.parse(heute)) / TAG_MS;
    if (rest < VORLAUF_TAGE) klemmt.push({ art: rest < 0 ? 'gebetszeitenVorbei' : 'gebetszeitenEnde', pfad: zeiten, bis: ende });
  }
  if (termine !== null) {
    geprueft.push('termine');
    if (!termine) klemmt.push({ art: 'termine', pfad: '/verwaltung/veranstaltungen/neu' });
  }
  if (echt) {
    geprueft.push('post');
    if (post?.anzahl) klemmt.push({ art: 'post', pfad: '/verwaltung/startklar', anzahl: post.anzahl });
    // Nur, wer Eingänge auch sieht, bekommt sie hier genannt
    if (sichtbarkeit(a).arten.length) {
      geprueft.push('eingaenge');
      if (alteEingaenge) klemmt.push({ art: 'eingaenge', pfad: '/verwaltung/eingaenge', anzahl: alteEingaenge });
    }
    const sicherung = (wert('lokaler_server') as { sicherung?: { ok?: boolean; zeit?: string } } | undefined)?.sicherung;
    if (sicherung?.zeit) {
      geprueft.push('sicherung');
      const am = new Date(sicherung.zeit);
      if (!sicherung.ok || am < vor(SICHERUNG_TAGE * TAG_MS)) klemmt.push({ art: 'sicherung', pfad: '/verwaltung/startklar', am });
    }
  }
  return { geprueft, klemmt };
}
