// Handbuch lesen (Welle 29): macht aus `docs/handbuch/*.md` Bände für die Verwaltung und „Mein Bereich“. Bewusst ein kleiner Parser für genau das
// Markdown, das im Vertrag steht (`_lauf/redesign/WELLE-29.md`). Alles andere ist ein Fehler mit Datei und Zeile, damit nichts still verschwindet.

/** Bleiben Unterlagen für Betrieb und Vortrag und kommen nicht ins Regal */
export const NICHT_IM_REGAL = ['server', 'praesentation'];
const KOPF = ['band', 'bereich', 'fuer', 'kurz', 'stand'];
/** Nur Übersetzungen: `entwurf: ja`, solange niemand aus der Gemeinde sie gelesen hat */
const KOPF_DARF = [...KOPF, 'entwurf'];
const BEREICHE = ['verwaltung', 'mein-bereich', 'beide'];
const ANKER = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** `**fett**`, `` `Taste` ``, `[Text](Ziel)`; der Rest ist Text. */
export function leseZeile(text, melde) {
  const teile = [];
  let roh = '';
  const ablegen = () => {
    if (roh) teile.push(roh);
    roh = '';
  };
  for (let i = 0; i < text.length;) {
    const rest = text.slice(i);
    if (rest[0] === '\\' && /[\\`*[\]|_]/.test(rest[1] ?? '')) {
      roh += rest[1];
      i += 2;
      continue;
    }
    const code = rest.match(/^`([^`]+)`/);
    const fett = rest.match(/^\*\*(.+?)\*\*(?!\*)/s);
    const link = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/);
    if (code) {
      ablegen();
      teile.push({ taste: code[1] });
      i += code[0].length;
    } else if (fett) {
      ablegen();
      teile.push({ fett: leseZeile(fett[1], melde) });
      i += fett[0].length;
    } else if (link) {
      ablegen();
      if (!/^(\/|#|https:\/\/|mailto:|tel:)/.test(link[2])) melde(`Link „${link[2]}“: nur /Seite, #Anker, https://, mailto: oder tel:`);
      teile.push({ ziel: link[2], text: leseZeile(link[1], melde) });
      i += link[0].length;
    } else {
      if (rest[0] === '*' || rest[0] === '`') melde(`Zeichen „${rest[0]}“ ohne Gegenstück: ${rest.slice(0, 40)}`);
      if (rest.startsWith('![')) melde('Ein Bild braucht eine eigene Zeile: ![Alternativtext](bild:kennung)');
      roh += rest[0];
      i += 1;
    }
  }
  ablegen();
  return teile;
}

const zellen = (zeile) =>
  zeile
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((z) => z.trim());

/**
 * Marken (Ziffern im Bild und „Zeig es mir“ auf der Seite) haben zwei Formen: `role=<rolle>[name="…"]` oder CSS, das auch der Browser versteht.
 * Playwright kennt mehr; das würde die Seite nicht finden.
 */
export const MARKE_ROLLE = /^role=([a-z]+)\[name="([^"]+)"\]$/;
export const markeErlaubt = (m) => MARKE_ROLLE.test(m) || !/^role=|:has-text|:text|>>|^text=|^xpath=|:visible|internal:/.test(m);

/** Gerüst eines Bands (Anker und Bilder der Reihe nach): Eine Übersetzung muss dasselbe haben. */
export const geruest = (band) =>
  band.kapitel
    .flatMap((k) => [k, ...k.abschnitte])
    .map((a) => `#${a.anker} ${a.bloecke.flatMap((b) => (b.art === 'bild' ? [b.bild] : [])).join(' ')}`.trim());

/** Liest einen Band. `fehler` sammelt Meldungen; ohne Kopf ist die Datei noch nicht umgestellt und ergibt `null`. */
export function leseBand(quelle, datei, fehler, bilder = null) {
  const zeilen = quelle.replace(/\r/g, '').split('\n');
  const melde = (nr, text) => fehler.push(`${datei}:${nr + 1} ${text}`);
  if (zeilen[0] !== '---') return null;
  const kopfEnde = zeilen.indexOf('---', 1);
  const kopf = {};
  for (let i = 1; i < kopfEnde; i++) {
    const [, k, w] = zeilen[i].match(/^([a-z]+): *(.+)$/) ?? [];
    if (!k || !KOPF_DARF.includes(k)) melde(i, `Kopf: nur ${KOPF_DARF.join(', ')}`);
    else kopf[k] = w.replace(/^(['"])(.*)\1$/, '$2').trim();
  }
  for (const k of KOPF) if (!kopf[k]) melde(0, `Kopf: „${k}“ fehlt`);
  if (kopf.bereich && !BEREICHE.includes(kopf.bereich)) melde(0, `Kopf: bereich ist ${BEREICHE.join(', ')}`);
  if (kopf.stand && !/^\d{4}-\d{2}-\d{2}$/.test(kopf.stand)) melde(0, 'Kopf: stand als JJJJ-MM-TT');
  if ((kopf.kurz ?? '').length > 90) melde(0, `Kopf: kurz hat ${kopf.kurz.length} Zeichen, höchstens 90`);

  const band = {
    band: kopf.band,
    bereich: kopf.bereich,
    fuer: (kopf.fuer ?? '')
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean),
    kurz: kopf.kurz,
    stand: kopf.stand,
    ...(kopf.entwurf === 'ja' ? { entwurf: true } : {}),
    titel: '',
    vorspann: [],
    kapitel: [],
  };
  const anker = new Set();
  let ziel = band.vorspann;
  let kapitel = null;
  let intern = false;

  const ueberschrift = (nr, roh) => {
    const m = roh.match(/^(?:\d+(?:\.\d+)*\.? )?(.+?) \{#([^}]+)\}$/);
    if (!m) {
      melde(nr, `Überschrift ohne festen Anker {#…}: ${roh}`);
      return { titel: roh, anker: '' };
    }
    if (!ANKER.test(m[2])) melde(nr, `Anker „${m[2]}“: nur a–z, 0–9 und Bindestrich`);
    if (anker.has(m[2])) melde(nr, `Anker „${m[2]}“ gibt es in diesem Band schon`);
    anker.add(m[2]);
    return { titel: m[1], anker: m[2] };
  };

  /** Liste ab Zeile i mit Einzug `tief`; eine Ebene darunter ist erlaubt */
  const liste = (i, tief) => {
    const muster = new RegExp(`^ {${tief}}(-|\\d+\\.) +(.*)$`);
    const nummern = /\d/.test(zeilen[i].match(muster)[1]);
    const punkte = [];
    const beginn = nummern ? Number.parseInt(zeilen[i].match(muster)[1], 10) : undefined;
    while (i < zeilen.length) {
      const m = zeilen[i].match(muster);
      if (!m || /\d/.test(m[1]) !== nummern) break;
      const einzug = tief + m[1].length + 1;
      const nr = i;
      let text = m[2];
      let unter;
      i += 1;
      while (i < zeilen.length) {
        const z = zeilen[i];
        if (!z.trim()) {
          // Eine Leerzeile gehört nur dazu, wenn die Liste danach weitergeht
          const naechste = zeilen[i + 1] ?? '';
          if (naechste.match(muster) || (naechste.startsWith(' '.repeat(einzug)) && naechste.trim())) {
            i += 1;
            continue;
          }
          break;
        }
        if (!z.startsWith(' '.repeat(einzug))) break;
        if (/^ *(-|\d+\.) /.test(z)) {
          if (tief) melde(i, 'Listen nur eine Ebene tief schachteln');
          [unter, i] = liste(i, z.length - z.trimStart().length);
        } else {
          if (unter) melde(i, 'Nach einer Unterliste geht der Punkt nicht weiter');
          text += ` ${z.trim()}`;
          i += 1;
        }
      }
      punkte.push({ text: leseZeile(text, (t) => melde(nr, t)), ...(unter ? { unter } : {}) });
    }
    return [{ art: 'liste', nummern, ...(beginn && beginn > 1 ? { beginn } : {}), punkte }, i];
  };

  for (let i = kopfEnde + 1; i < zeilen.length;) {
    const z = zeilen[i];
    if (z.trim() === '<!-- intern -->') intern = true;
    else if (z.trim() === '<!-- /intern -->') intern = false;
    else if (intern || !z.trim()) {
      // nichts
    } else if (/^# /.test(z)) {
      if (band.titel) melde(i, 'Nur ein Titel je Band');
      band.titel = z.slice(2).trim();
    } else if (/^## /.test(z)) {
      kapitel = { ...ueberschrift(i, z.slice(3).trim()), bloecke: [], abschnitte: [] };
      band.kapitel.push(kapitel);
      ziel = kapitel.bloecke;
    } else if (/^### /.test(z)) {
      if (!kapitel) melde(i, 'Abschnitt ohne Kapitel');
      const abschnitt = { ...ueberschrift(i, z.slice(4).trim()), bloecke: [] };
      kapitel?.abschnitte.push(abschnitt);
      ziel = abschnitt.bloecke;
    } else if (/^!\[/.test(z)) {
      const m = z.trim().match(/^!\[([^\]]+)\]\(bild:([a-z0-9-]+)\)$/);
      if (!m) melde(i, 'Bild als ![Was zu sehen ist](bild:kennung)');
      else {
        if (bilder && !bilder.has(m[2])) melde(i, `Bild „${m[2]}“ steht in keiner Bilderliste (scripts/handbuch/bilder)`);
        ziel.push({ art: 'bild', bild: m[2], alt: m[1] });
      }
    } else if (/^\|/.test(z)) {
      const reihen = [];
      const beginn = i;
      while (i < zeilen.length && /^\|/.test(zeilen[i])) reihen.push(zellen(zeilen[i++]));
      if (!/^:?-+:?$/.test(reihen[1]?.[0] ?? '')) melde(beginn, 'Tabelle ohne Kopfzeile');
      const lies = (r) => r.map((c) => leseZeile(c, (t) => melde(beginn, t)));
      ziel.push({ art: 'tabelle', kopf: lies(reihen[0]), zeilen: reihen.slice(2).map(lies) });
      continue;
    } else if (/^(-|\d+\.) /.test(z)) {
      const [block, weiter] = liste(i, 0);
      ziel.push(block);
      i = weiter;
      continue;
    } else if (/^( |\t)/.test(z)) melde(i, 'Unerwarteter Einzug');
    else {
      const hinweis = /^> ?/.test(z);
      const beginn = i;
      const text = [];
      while (i < zeilen.length && zeilen[i].trim() && !/^(#|\||!\[|<!--)/.test(zeilen[i])) {
        if (i > beginn && (/^> ?/.test(zeilen[i]) !== hinweis || /^(-|\d+\.) /.test(zeilen[i]))) break;
        text.push(zeilen[i].replace(/^> ?/, '').trim());
        i += 1;
      }
      if (/^<|^```|^---/.test(text[0] ?? '')) melde(beginn, `Nicht vorgesehen: ${text[0].slice(0, 30)}`);
      if (text.length) ziel.push({ art: hinweis ? 'hinweis' : 'absatz', text: leseZeile(text.join(' '), (t) => melde(beginn, t)) });
      if (i > beginn) continue;
      melde(i, `Nicht vorgesehen: ${z.slice(0, 40)}`);
    }
    i += 1;
  }
  if (intern) melde(zeilen.length - 1, '<!-- intern --> ist nicht geschlossen');
  if (!band.titel) melde(kopfEnde, 'Titel fehlt');
  // Sprünge im Band
  const pruefe = (o) => {
    if (Array.isArray(o)) o.forEach(pruefe);
    else if (o && typeof o === 'object') {
      if (typeof o.ziel === 'string' && o.ziel.startsWith('#') && !anker.has(o.ziel.slice(1)))
        fehler.push(`${datei} Sprung „${o.ziel}“ hat kein Kapitel`);
      Object.values(o).forEach(pruefe);
    }
  };
  pruefe(band);
  return band;
}
