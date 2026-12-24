import { buchstabeFuer, zeichen } from '@/lib/elifbe/alphabet';
import type { Urteil } from '@/lib/lernapp/abgleich/vergleichsform';
import type { Aufgabe } from '@/lib/lernapp/aufgaben/schema';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import type { Paket } from '@/lib/lernapp/paket/typen';

/** Gerade gespielte Aufgaben mit dem Urteil im ersten Versuch und den Einträgen ihres Pakets */
export type Gespielt = {
  aufgaben: readonly Aufgabe[];
  urteile: readonly (Urteil | null)[];
  eintraege: Paket['eintraege'];
  ziel: Oberflaeche;
  ausgang: Oberflaeche;
  /** Namen der arabischen Buchstaben (`aufgaben2.schriftAr.namen`) */
  namen: Readonly<Record<string, string>>;
};

export type Schild = {
  id: string;
  text: string;
  artikel?: string;
  /** Übersetzung oder Name des Buchstabens */
  sagt?: string;
  /** Sprache von `sagt`; ohne: die der Oberfläche */
  sagtSprache?: Oberflaeche;
  buchstabe?: boolean;
};

const ZEICHENSETZUNG = /[\s.!?…]+/gu;
/** Ein Satz aus einem oder zwei Wörtern ohne Anrede ist auch Wortschatz: „Hoşça kal!“, nicht „Merhaba, Elif!“ */
const kurzerSatz = (text: string) => !/[,،]/.test(text) && text.trim().split(/\s+/).length <= 2;

/**
 * Wörter der Lektion für die Schilder am Ende (Welle 23, D2), jedes einmal: Karten der Aufgaben mit ihrer Übersetzung aus dem
 * Paket, deutsche Nomen mit Artikel, im Schrift-Vorkurs die Buchstaben mit Namen. Was im ersten Versuch falsch war, steht zuerst –
 * mehr wird dazu nirgends gesagt. Dann Buchstaben, Wörter, kurze Sätze in der Reihenfolge der Lektion. Leer im Wissenskurs.
 */
export function lektionsSchilder({ aufgaben, urteile, eintraege, ziel, ausgang, namen }: Gespielt): Schild[] {
  const alle = new Map<string, Schild & { offen: boolean; rang: number }>();
  const nimm = (schild: Schild, rang: number, offen: boolean) => {
    const kennung = `${schild.artikel ?? ''}${schild.text.toLocaleLowerCase(ziel).replace(ZEICHENSETZUNG, ' ').trim()}`;
    const da = alle.get(kennung);
    if (da) da.offen ||= offen;
    else alle.set(kennung, { ...schild, rang, offen });
  };
  aufgaben.forEach((a, i) => {
    const offen = urteile[i] === 'falsch';
    if (a.typ === 'schrift_ar') {
      const b = buchstabeFuer(a.ziel);
      if (b) nimm({ id: a.ziel, text: zeichen(b), sagt: namen[a.ziel], buchstabe: true }, 0, offen);
    }
    if ((a.typ === 'schrift_tr' || a.typ === 'schrift_latein') && a.anweisung === 'waehleBuchstabe') {
      const text = a.optionen[a.richtig]?.text;
      if (text) nimm({ id: text, text, buchstabe: true }, 0, offen);
    }
    const karten = a.typ === 'paare' ? a.paare.map((p) => p.karte) : 'karten' in a ? (a.karten ?? []) : [];
    for (const karte of karten) {
      const id = karte?.slice(karte.indexOf(':') + 1);
      const [wort, sagt] = id ? [eintraege[id], eintraege[`${id}@${ausgang}`]] : [];
      if (!id || !wort || !sagt) continue;
      const satz = /\.s\d{3,}$/.test(id);
      if (satz && !kurzerSatz(wort.text)) continue;
      const { text, artikel } = wort;
      nimm(
        { id, text, ...(artikel && !text.startsWith(`${artikel} `) ? { artikel } : {}), sagt: sagt.text, sagtSprache: ausgang },
        satz ? 2 : 1,
        offen,
      );
    }
  });
  return [...alle.values()]
    .sort((p, q) => Number(q.offen) - Number(p.offen) || p.rang - q.rang)
    .map(({ offen: _offen, rang: _rang, ...schild }) => schild);
}
