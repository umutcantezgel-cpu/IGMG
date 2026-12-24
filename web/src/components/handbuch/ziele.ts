/**
 * Findet auf der offenen Seite, was ein Bild des Handbuchs mit Ziffern markiert. Zwei Formen: einfaches CSS (`#titelDe`,
 * `main button[type=submit]`) und `role=button[name="Speichern"]`. Der Name vergleicht wie Playwright, mit dem die Bilder
 * entstehen: Teilwort, Groß und Klein egal.
 */
const ELEMENTE: Record<string, string> = {
  button: 'button, summary, input:is([type="submit"], [type="button"], [type="reset"])',
  link: 'a[href]',
  textbox: 'textarea, [contenteditable="true"], input:is(:not([type]), [type="text"], [type="email"], [type="tel"], [type="url"])',
  searchbox: 'input[type="search"]',
  spinbutton: 'input[type="number"]',
  checkbox: 'input[type="checkbox"]',
  radio: 'input[type="radio"]',
  combobox: 'select',
  heading: 'h1, h2, h3, h4, h5, h6',
  group: 'fieldset, details',
  navigation: 'nav',
  region: 'section[aria-label], section[aria-labelledby]',
  form: 'form[aria-label], form[aria-labelledby]',
  list: 'ul, ol',
  listitem: 'li',
  table: 'table',
  row: 'tr',
  cell: 'td',
  img: 'img, svg[aria-label]',
  dialog: 'dialog',
};

const glatt = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** Sichtbarer Text ohne das, was für Hilfstechnik verborgen ist (Symbole, Zähler neben ihrem vorgelesenen Satz) */
function textVon(e: Element): string {
  let aus = '';
  for (const k of e.childNodes) {
    if (k instanceof Text) aus += k.data;
    else if (k instanceof HTMLImageElement) aus += ` ${k.alt} `;
    else if (k instanceof Element && k.getAttribute('aria-hidden') !== 'true') aus += ` ${k.getAttribute('aria-label') ?? textVon(k)} `;
  }
  return aus;
}

/** Name, unter dem Hilfstechnik das Element nennt */
export function nameVon(e: Element): string {
  const von = e.getAttribute('aria-labelledby');
  if (von) {
    const text = glatt(
      von
        .split(/\s+/)
        .flatMap((id) => document.getElementById(id) ?? [])
        .map(textVon)
        .join(' '),
    );
    if (text) return text;
  }
  const eigener = glatt(e.getAttribute('aria-label'));
  if (eigener) return eigener;
  if (e instanceof HTMLInputElement || e instanceof HTMLSelectElement || e instanceof HTMLTextAreaElement) {
    const beschriftung = glatt([...(e.labels ?? [])].map(textVon).join(' '));
    if (beschriftung) return beschriftung;
    if (e instanceof HTMLInputElement && /^(?:submit|button|reset)$/.test(e.type)) return glatt(e.value);
    return glatt(e.title || e.getAttribute('placeholder'));
  }
  if (e instanceof HTMLFieldSetElement) return glatt(e.querySelector(':scope > legend')?.textContent);
  return glatt(e instanceof HTMLImageElement ? e.alt : textVon(e)) || glatt(e.getAttribute('title'));
}

const zuSehen = (e: Element) => {
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && e.checkVisibility({ visibilityProperty: true });
};

/** Das erste sichtbare Element zu einer Marke. Das Blatt selbst zählt nicht mit; ohne Treffer fehlt der Stern einfach. */
export function findeZiel(marke: string): HTMLElement | undefined {
  const rolle = /^role=([a-z]+)\[name="([^"]+)"\]$/.exec(marke);
  const gesucht = rolle?.[2]!.toLocaleLowerCase('de');
  const auswahl = rolle ? `[role="${rolle[1]}"]${ELEMENTE[rolle[1]!] ? `, ${ELEMENTE[rolle[1]!]}` : ''}` : marke;
  let kandidaten: HTMLElement[];
  try {
    kandidaten = [...document.querySelectorAll<HTMLElement>(auswahl)];
  } catch {
    // Eine Marke, die der Browser nicht versteht, darf die Hilfe nicht abbrechen
    return undefined;
  }
  return kandidaten.find((e) => {
    if (e.closest('#hilfeblatt') || !zuSehen(e)) return false;
    if (!rolle) return true;
    const eigene = e.getAttribute('role');
    return (!eigene || eigene === rolle[1]) && nameVon(e).toLocaleLowerCase('de').includes(gesucht!);
  });
}
