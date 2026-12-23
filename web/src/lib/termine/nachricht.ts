import { falte, liesTermin, type Kontext, type Lesung, type Wahl } from './lesen';

/**
 * Macht aus einer Chatnachricht einen Entwurf für das Terminformular (Welle 19, D4): Titel, Ort und Beschreibung stehen wörtlich in der
 * Nachricht, nichts wird dazugeschrieben. Tag und Uhrzeit liest `liesTermin`. Telefonnummern, E-Mail-Adressen und IBAN bleiben draußen:
 * Der Text landet auf der Website, und der Chat ist kein Ort, aus dem man sie übernimmt.
 */
export type Nachricht = {
  /** Sprache des Textes; steht beides darin, ist es Deutsch und Türkisch getrennt */
  sprachen: ('de' | 'tr')[];
  titel: { de: string; tr: string };
  beschreibung: { de: string; tr: string };
  ort: string;
  zeit: Lesung;
  weggelassen: { telefon: number; email: number; iban: number };
};

const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g;
const IBAN = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b/g;
/** Trennzeichen in einer Nummer; nie ein Zeilenumbruch, sonst verschwände die Uhrzeit der nächsten Zeile mit */
const LUECKE = ' \\t\\u00a0\\u202f/().-';
/** Ab sieben Ziffern; Datum, Uhrzeit und Jahreszahl haben weniger oder einen Doppelpunkt */
const TELEFON = new RegExp(
  [
    // WhatsApp-Verweise tragen die Nummer in der Adresse
    '(?:https?://)?(?:wa\\.me|(?:api|web)\\.whatsapp\\.com/send)[^\\s<>]*[\\w/=]',
    `(?<![\\d.:])(?:\\+|00)\\d{1,3}[\\d${LUECKE}]{6,16}\\d`,
    `(?<![\\d:/]|\\d\\.)\\(?0\\d{2,5}\\)?[${LUECKE}]{0,3}\\d[\\d${LUECKE}]{4,12}\\d(?![\\d:])`,
    // „0 532 000 00 00“
    `(?<![\\d:/]|\\d[. ])0[ \\u00a0]\\d{2,3}(?:[${LUECKE}]{1,3}\\d{2,4}){2,5}(?![\\d:])`,
    // Ohne Null davor: „Tel: 176 …“ und zehn Ziffern am Stück
    `(?<=\\b(?:tel(?:efon)?|handy|mobil|cep|whats\\s?app)\\b[ .:]{0,4})\\d[\\d${LUECKE}]{5,16}\\d(?![\\d:])`,
    '(?<![\\d/=.-])\\d{10,13}(?!\\d)',
  ].join('|'),
  'giu',
);
const VOR_KONTAKT =
  /(?:\b(?:tel(?:efon)?|handy|mobil|whats\s?app|iletişim|irtibat|kontakt|e-?mail|mail|iban|konto)\b\.?\s*(?:nr\.?|no\.?|nummer)?\s*[:.]?|📞|☎️?|📱|✉️?|📧)\s*(?=\u0003)/giu;
/** „Anmeldung bei Ahmet 0176 …“: Mit der Nummer geht auch der Name dazu; „bei der Küche“ bleibt stehen */
const NAME_VOR_NUMMER = /,?\s*\b(?:[Bb]ei|[Aa]n)\s+\p{Lu}[\p{L}'-]+(?:\s+\p{Lu}[\p{L}'-]+)?(?=\s*[,:(–-]?\s*\u0003)/gu;
/** Kopfzeilen aus WhatsApp: „[23.12.26, 14:05] Name:“ oder „23.12.26, 14:05 - Name:“ */
const KOPF = /^\s*\u200e?\[?(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4}),?\s+\d{1,2}:\d\d(?::\d\d)?\]?\s*(?:-\s*)?(?:~\s*)?[^:\n]{1,40}:\s?/;

const ORT_LABEL = /^\s*(?:📍\s*)?(?:ort|wo|treffpunkt|adresse|veranstaltungsort|yer|yeri|nerede|adres|mekan)\s*[:\-–]\s*(.+)$/iu;
const ORT_ZEICHEN = /^\s*(?:📍|🕌|🏠|🗺️?)\s*(?:(?:ort|wo|yer|adres)\s*:\s*)?(.+)$/iu;
const TITEL_LABEL = /^\s*(?:titel|thema|veranstaltung|konu|başlık|etkinlik|program)\s*:\s*(.+)$/iu;
const ZEIT_LABEL = /^\s*(?:datum|tag|wann|uhrzeit|zeit|beginn|ende|tarih|gün|saat|ne\szaman)\s*:/iu;
const GRUSS =
  /^(?:es-?\s?)?(?:selam[üu]n?\s?ale[yi]k[üu]m|esselam[üu]n?\s?ale[yi]k[üu]m|ve\s?ale[yi]k[üu]m|as-?salam|assalam|salam|selam|hallo|liebe[rs]?|sehr\sgeehrte|guten\s(?:morgen|tag|abend)|merhaba|de[ğg]erli|sevgili|k[ıi]ymetli|hay[ıi]rl[ıi]|ves?selam|bismillah|hi\b|hey\b)/iu;
const SATZANFANG =
  /^(?:wir|ich|bitte|am|an|um|es|ihr|sie|kommt|bringt|meldet|denkt|anmeld|heute|morgen|diese[nrs]?|n[äa]chste[nr]?|biz|bu|l[üu]tfen|yar[ıi]n|bug[üu]n|t[üu]m|hepiniz|kay[ıi]t)\b/iu;

/** Wörter, die eine Veranstaltung nennen; das ganze Wort aus der Nachricht wird zum Titel („Jugendturnier“, „Kadınlar kahvaltısı“) */
const ANLASS_DE =
  'kermes|iftar|vortrag|ausflug|turnier|fr[üu]hst[üu]ck|grillfest|sommerfest|herbstfest|kinderfest|treffen|versammlung|elternabend|workshop|seminar|basar|flohmarkt|spendenlauf|aufr[äa]umaktion|putzaktion|blutspende|lesung|ausstellung';
const ANLASS_TR =
  'kermes|iftar|mevlid|mevlit|sohbet|seminer|konferans|gezi|kahvalt[ıi]|toplant[ıi]|piknik|turnuva|hatim|yemek|kurs|yar[ıi][şs]ma|sergi|kampanya';

const FUER_WEN_TR = 'gençlik|gençler|kadınlar|hanımlar|çocuk|çocuklar|aile|veli|erkekler';
/** So klingt ein Satz, kein Titel */
const SATZ =
  /(?<!\p{L})(?:findet|laden|treffen\swir|treffen\suns|haben\swir|gibt\ses|fällt|davetlisiniz|bekliyoruz|yapacağız|düzenliyoruz|olacak|var)(?!\p{L})/iu;

const woerter = (r: string, s: string) => (s.match(new RegExp(r, 'giu')) ?? []).length;
function sprache(s: string): 'de' | 'tr' {
  const f = ` ${falte(s)} `;
  const tr =
    woerter(
      '\\b(?:ve|bir|icin|saat|gunu|namazi\\w*|davetlisiniz|kardes\\w*|bekliyoruz|olacak\\w*|cami\\w*|tum|lutfen|ile|var|yarin|bugun|cumartesi|pazar|cuma|sonra|hep|birlikte|bizim|sizi|olarak)\\b',
      f,
    ) + (/[ığşİĞŞ]/u.test(s) ? 2 : 0);
  const de = woerter(
    '\\b(?:und|der|die|das|am|um|uhr|wir|ist|fur|euch|alle|im|in|laden|mit|von|bitte|nach|dem|ein|eine|unser\\w*|findet|statt|bringt|jeder|zum|zur)\\b',
    f,
  );
  return tr > de ? 'tr' : 'de';
}

/** Chat-Auszeichnung und Bildzeichen heraus: *fett*, _kursiv_, ~durch~ */
const ohneZeichen = (s: string) =>
  s
    .replace(/(^|[\s(])([*_~])(?=\S)(.+?)\2(?=$|[\s).,:;!?])/gu, '$1$3')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}]/gu, '')
    .replace(/[^\S\n]{2,}/g, ' ')
    .trim();

const gross = (s: string, sprache: 'de' | 'tr' = 'de') => s.replace(/^\p{Ll}/u, (z) => z.toLocaleUpperCase(sprache));
/** `kermes|iftar` → `[Kk]ermes|[Iİi]ftar`: groß und klein nur am Anfang, sonst fände das Muster Teile anderer Wörter */
const beideAnfaenge = (liste: string) =>
  liste
    .split('|')
    .map((w) => `[${w[0]!.toUpperCase()}${w[0] === 'i' ? 'İ' : ''}${w[0]}]${w.slice(1)}`)
    .join('|');

/** Tag und Uhrzeit aus einer Titelzeile nehmen, samt „am“, „um“ und Satzzeichen, die dann ins Leere zeigen */
function titelOhneZeit(zeile: string, k: Kontext): string {
  const { stellen } = liesTermin(zeile, k);
  const n = zeile.normalize('NFC');
  let aus = '';
  let i = 0;
  for (const [von, bis] of stellen) {
    if (von > i) aus += n.slice(i, von);
    aus += ' \u0001 ';
    i = Math.max(i, bis);
  }
  aus += n.slice(i);
  for (let vorher = ''; vorher !== aus;) {
    vorher = aus;
    aus = aus
      .replace(/(?:^|\s)(?:am|um|ab|an|den|dem|der|vom|von|bis|zum|im|saat|günü|gunu|tarihinde|uhr|,|-|–|\||:|\()\s*\u0001/giu, ' \u0001')
      .replace(/\u0001\s*(?:uhr|statt|günü|saat|,|-|–|\||:|\)|\.)(?=\s|$|\u0001)/giu, '\u0001 ');
  }
  return aus
    .replace(/\s*\u0001\s*/g, ' ')
    .replace(/^[\s,.:;|–-]+|[\s,.:;|/–!-]+$/g, '')
    .replace(/\s{2,}/g, ' ');
}

const brauchbar = (s: string) =>
  s.length >= 3 && s.length <= 80 && /\p{L}{3}/u.test(s) && !GRUSS.test(s) && !SATZANFANG.test(s) && !/[.!?]\s+\p{Lu}/u.test(s);

/** Titel: erst was so heißt, dann die fette Zeile, dann eine kurze erste Zeile, zuletzt das Wort für den Anlass im Text. Sonst leer. */
function findeTitel(zeilen: { roh: string; rein: string }[], tr: boolean, k: Kontext): { titel: string; zeile: number } {
  const ab = (i: number, s: string) => ({ titel: gross(titelOhneZeit(s, k), tr ? 'tr' : 'de'), zeile: i });
  for (const [i, z] of zeilen.entries()) {
    const m = TITEL_LABEL.exec(z.rein);
    if (m) return ab(i, m[1]!);
  }
  for (const [i, z] of zeilen.entries())
    if (/^\P{L}*\*[^*]+\*\P{L}*$/u.test(z.roh)) {
      const t = titelOhneZeit(z.rein, k);
      if (brauchbar(t)) return ab(i, z.rein);
    }
  const erste = zeilen.findIndex((z) => z.rein && !GRUSS.test(z.rein));
  const zeile = zeilen[erste]?.rein ?? '';
  if (zeile && !ORT_LABEL.test(zeile) && !ZEIT_LABEL.test(zeile)) {
    const t = titelOhneZeit(zeile, k);
    if (zeile.length <= 90 && !/[.,]$/.test(zeile) && brauchbar(t) && !SATZ.test(zeile)) return ab(erste, zeile);
    // „Fußballturnier der Jugend, Sa 16.1., Beginn 10 Uhr …“: was vor dem Tag steht
    const vor = zeile.slice(0, liesTermin(zeile, k).stellen[0]?.[0] ?? 0);
    const kopf = titelOhneZeit(vor.replace(/\s(?:am|um|ab)\s$/iu, ''), k);
    if (vor && brauchbar(kopf) && kopf.length <= 60 && !SATZ.test(vor)) return { titel: gross(kopf), zeile: -1 };
  }
  const text = zeilen.map((z) => z.rein).join('\n');
  if (!tr) {
    // Am großen Anfangsbuchstaben hängt das Hauptwort („Jugendturnier“, nicht „treffen“)
    const m = new RegExp(`(?<!\\p{L})(?=\\p{Lu})(?:\\p{L}+-)?\\p{L}*(?:${beideAnfaenge(ANLASS_DE)})(?!\\p{L}{3})(?:s|es|en|e)?`, 'u').exec(
      text,
    );
    return { titel: m?.[0] ?? '', zeile: -1 };
  }
  const m = new RegExp(
    `(?:(${beideAnfaenge(FUER_WEN_TR)})\\s)?(?<!\\p{L})(${beideAnfaenge(ANLASS_TR)})(\\p{L}*)(\\s(?:program|etkinli[ğg])[ıi])?`,
    'u',
  ).exec(text);
  if (!m) return { titel: '', zeile: -1 };
  // „gençlik sohbetimiz“ → „Gençlik sohbeti“, „Kermesimize“ → „Kermes“: Endungen des Satzes gehören nicht in einen Titel
  const [, wen, was, endung, programm] = m;
  const vokal = /[aeıiouöüu]$/.test(was!);
  const besitz = /[aıou][^aeıiouöü]*$/.test(was!)
    ? /[ou][^aeıiouöü]*$/.test(was!)
      ? 'u'
      : 'ı'
    : /[öü][^aeıiouöü]*$/.test(was!)
      ? 'ü'
      : 'i';
  const wort = programm ? `${was}${endung}${programm}` : wen ? `${was}${vokal ? 's' : ''}${besitz}` : was!;
  return { titel: gross([wen, wort].filter(Boolean).join(' '), 'tr'), zeile: -1 };
}

const ORTE_DE =
  /\b(?:im|in\s(?:der|dem|unserer|unserem|den)|auf\s(?:dem|der))\s((?:\p{Lu}\p{L}+\s)?\p{Lu}?\p{L}*(?:saal|raum|r[äa]ume[n]?|haus|garten|hof|platz|halle|moschee|lokal|k[üu]che|zentrum|zelt|schule|park|wiese))(?!\p{L})/iu;
const ORTE_TR: [RegExp, string][] = [
  [/\bcami(?:mizde|mizin|de|sinde|miz)\b/iu, 'Moschee'],
  [/\b(?:salonumuzda|salonda|salonunda)\b/iu, 'Saal'],
  [/\b(?:bahçemizde|bahçede|bahçesinde)\b/iu, 'Garten'],
  [/\b(?:gençlik\s)?lokal(?:imizde|inde|de)\b/iu, 'Lokal'],
];
function findeOrt(zeilen: { rein: string; roh: string }[], tr: boolean): { ort: string; zeile: number } {
  const kuerze = (s: string) =>
    ohneZeichen(s)
      .replace(/[\s.,;!]+$/g, '')
      .slice(0, 160);
  for (const [i, z] of zeilen.entries()) {
    const m = ORT_LABEL.exec(z.roh.replace(/[*_]/g, '')) ?? ORT_ZEICHEN.exec(z.roh.replace(/[*_]/g, ''));
    if (m && kuerze(m[1]!)) return { ort: kuerze(m[1]!), zeile: i };
  }
  const text = zeilen.map((z) => z.rein).join('\n');
  const de = ORTE_DE.exec(text);
  if (de && /^\p{Lu}/u.test(de[1]!)) return { ort: de[1]!, zeile: -1 };
  return { ort: tr ? (ORTE_TR.find(([r]) => r.test(text))?.[1] ?? '') : '', zeile: -1 };
}

export function liesNachricht(eingabe: string, k: Kontext, wahl: Wahl = {}): Nachricht {
  let geschrieben: string | undefined;
  const weggelassen = { telefon: 0, email: 0, iban: 0 };
  const ersetze = (s: string, r: RegExp, art: keyof typeof weggelassen) =>
    s.replace(r, (t) => {
      if (art === 'telefon' && !/wa\.me|whatsapp/i.test(t) && t.replace(/\D/g, '').length < 7) return t;
      weggelassen[art]++;
      return '\u0003';
    });
  const zeilenRoh = eingabe
    .normalize('NFC')
    .slice(0, 6000)
    .split(/\r?\n/)
    .map((z) => {
      const kopf = KOPF.exec(z);
      if (!kopf) return z;
      const [, t, m, j] = kopf;
      geschrieben = `${j!.length === 2 ? `20${j}` : j}-${m!.padStart(2, '0')}-${t!.padStart(2, '0')}`;
      return z.slice(kopf[0].length);
    });
  let text = zeilenRoh.join('\n');
  text = ersetze(text, IBAN, 'iban');
  text = ersetze(text, EMAIL, 'email');
  text = ersetze(text, TELEFON, 'telefon');
  text = text
    .split('\n')
    .map((zeile) => {
      if (!zeile.includes('\u0003')) return zeile;
      const ohne = zeile
        .replace(VOR_KONTAKT, '')
        .replace(NAME_VOR_NUMMER, '')
        .replace(/(?:,?\s*(?:unter|bei|an|auf|per|über|oder|und|veya|ve))?\s*\(?\u0003\)?/giu, '\u0003')
        .replace(/(?:(?<=^|[.!?]\s*)\p{L}+\s*:)?\s*\u0003+/gu, '')
        .replace(/[,;:]\s*(?=[.!?]|$)/g, '');
      // Bleibt nur „Anmeldung“ oder „Kontakt“ stehen, sagt die Zeile nichts mehr
      return (ohne.match(/\p{L}{2,}/gu) ?? []).length < 3 ? '' : ohne;
    })
    .join('\n');

  const kontext: Kontext = { ...k, nachricht: { geschrieben: geschrieben && geschrieben <= k.heute ? geschrieben : undefined } };
  const zeilen = text.split('\n').map((roh) => ({ roh: roh.trim(), rein: ohneZeichen(roh) }));
  const zeit = liesTermin(zeilen.map((z) => z.rein).join('\n'), kontext, wahl);

  // Absätze nach Sprache trennen: Viele Nachrichten stehen erst auf Türkisch, dann auf Deutsch da
  const absaetze: (typeof zeilen)[] = [[]];
  for (const z of zeilen) {
    if (z.rein) absaetze.at(-1)!.push(z);
    else if (absaetze.at(-1)!.length) absaetze.push([]);
  }
  const ganz = sprache(text);
  const teile: Record<'de' | 'tr', (typeof zeilen)[]> = { de: [], tr: [] };
  for (const a of absaetze) {
    const t = a.map((z) => z.rein).join(' ');
    if (a.length) teile[t.length < 25 ? ganz : sprache(t)].push(a);
  }
  // Eine einzelne kurze Zeile in der anderen Sprache ist ein Gruß oder ein Name, keine zweite Fassung
  const lang = (s: 'de' | 'tr') => teile[s].flat().reduce((n, z) => n + z.rein.length, 0);
  const andere = ganz === 'de' ? 'tr' : 'de';
  if (lang(andere) < 60) {
    teile[ganz] = absaetze.filter((a) => a.length);
    teile[andere] = [];
  }

  const titel = { de: '', tr: '' };
  const beschreibung = { de: '', tr: '' };
  let ort = '';
  for (const s of ['de', 'tr'] as const) {
    if (!teile[s].length) continue;
    const alle = teile[s].flat();
    const t = findeTitel(alle, s === 'tr', kontext);
    const o = findeOrt(alle, s === 'tr');
    titel[s] = t.titel.slice(0, 160);
    if (o.ort && !ort) ort = o.ort;
    let n = -1;
    beschreibung[s] = teile[s]
      .map((a) =>
        a
          .filter((z) => {
            n++;
            if (n === t.zeile || n === o.zeile) return false;
            if (GRUSS.test(z.rein) && z.rein.length < 60 && !/[.!?]\s+\p{Lu}/u.test(z.rein)) return false;
            // „Datum: …“ und „Uhrzeit: …“ stehen schon in den Feldern
            return !ZEIT_LABEL.test(z.rein) && z.rein.replace(/[\s\p{P}]/gu, '').length > 2;
          })
          .map((z, i) => (i ? z.rein : gross(z.rein, s)))
          .join('\n'),
      )
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 10_000);
  }
  const sprachen = (['de', 'tr'] as const).filter((s) => teile[s].length);
  return { sprachen, titel, beschreibung, ort, zeit, weggelassen };
}
