import { routing } from '@/i18n/routing';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { umgebungsSchalter } from '@/lib/funktionen-regeln';

/**
 * Konto-Seiten sicher aus (ADR 0026, ADR 0035), entschieden allein aus der Umgebung: ohne Laufzeit-Datenbank
 * (Beispielmodus, ADR 0019) oder mit `FUNKTION_KONTEN=aus` (die Umgebung schlägt jede Einstellung). Dann antwortet der
 * Proxy mit echtem 404. Grund (Endprüfung Stufe C, Soft-404): Die Konto-Seiten sind mit Cache Components teilweise
 * vorgerendert (leere statische Hülle, `x-nextjs-postponed`); die Antwort beginnt mit Status 200 aus dem Vorrendern, das
 * `notFound()` im Layout (`verlangeKontenSeite`) kommt erst im Datenstrom an – nur noch als Inhalt mit `noindex`. Ein
 * Status lässt sich nur vor dem Rendern setzen (Next-Doku notFound: „before streaming starts“, Proxy).
 *
 * Grenze (Soft-404 bleibt): Mit Datenbank und ohne `FUNKTION_KONTEN` in der Umgebung entscheidet die Einstellung bzw.
 * der Standard – und der gilt in der Produktion als „aus“, bis Menschen freigeben (`standardFuer`). Dann antworten alle
 * Konto-Seiten (`KONTO_SEGMENTE`, z. B. /anmelden, /registrieren, /mein-bereich, alle Sprachen) weiter mit 200,
 * Nicht-gefunden-Inhalt und `noindex`; ebenso, wenn der Schalter nur in der Einstellung aus ist. Der Proxy liest keine
 * Datenbank, und die Einstellung (`'use cache: remote'`) liegt nicht in der statischen Hülle. Betriebsweg bis zur
 * Freigabe: `FUNKTION_KONTEN=aus` in der Umgebung setzen (GO-LIVE G4) – das ergibt echtes 404. Eine echte Lösung
 * (Schalter beim Vorrendern oder gecachte Abfrage im Proxy) braucht eine eigene Entscheidung.
 */
export function kontenSicherAus(env: Record<string, string | undefined> = process.env): boolean {
  return !datenbankVerfuegbar() || umgebungsSchalter('konten', env) === false;
}

/** Ziel der 404-Antwort: die Fangroute der Sprache mit ihrem Platzhalter `_` – vorgerendert als „Seite nicht gefunden“. */
export function nichtGefundenZiel(pfad: string): string {
  const sprache = /^\/(tr|en)(?:\/|$)/.exec(pfad)?.[1] ?? routing.defaultLocale;
  return `/${sprache}/_`;
}

/** Alle Muster der Website in allen Sprachen als Ausdruck („/hesabim/cocuklarim/[id]“ → `[id]` steht für einen Pfadteil). */
const MUSTER = Object.values(routing.pathnames)
  .flatMap((m) => (typeof m === 'string' ? [m] : Object.values(m)))
  .map((m) => new RegExp(`^${m.replace(/\[[^\]]+\]/g, '[^/]+')}$`));

/**
 * Gibt es diese Konto-Adresse (gleich in welcher Sprache geschrieben)? Unbekannte landen in der statischen Fangroute. Ihre
 * Skripte tragen keine Nonce, die CSP der Konto-Seiten sperrte sie, und das Fenster bliebe leer: Dann antwortet der Proxy
 * mit der fertigen 404-Seite und deren CSP.
 */
export function kontoPfadBekannt(pfad: string): boolean {
  const ohneSprache = pfad.replace(/^\/(?:de|tr|en)(?=\/|$)/, '').replace(/\/$/, '') || '/';
  return MUSTER.some((m) => m.test(ohneSprache));
}
