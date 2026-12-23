/*
 * Service Worker (D-P1, PWA, K-08): Gebetszeiten und die Moschee-Anzeige laufen offline weiter, sonst die Offline-Seite.
 * - Seiten: Netz zuerst; gelungene Antworten der Gebetszeiten-Seiten (alle Sprachen, Anzeige), von Tesbih und Kalender werden
 *   vorgehalten; ohne Netz die vorgehaltene Fassung, sonst /offline bzw. /<sprache>/offline.
 * - Die Moschee in der Tasche (Welle 20): Schon der erste Besuch legt Gebetszeiten, Tesbih und Kalender in der Sprache des
 *   Besuchs samt Programmteilen ab (`TASCHE`, nicht im Datensparmodus), ohne Cookies geholt. Bei Besuchen mit Netz kommen sie
 *   höchstens zweimal am Tag neu. Jede Seite trägt Zeiten für 45 Tage: Ist sie älter, kommt statt ihrer die Offline-Seite.
 * - /_next/static/** (unveränderlich, Inhalts-Hash): Vorrat zuerst.
 * - Nie vorgehalten: Verwaltung, Mein Bereich, Formulare, API, Medien-Uploads, Server Actions (POST) – keine Personendaten im
 *   Speicher.
 * - Offline-Koran (H-O01, B-27): Was die Person im Leser ausdrücklich speichert, liegt im Vorrat `igmg-koran-v1`
 *   (Seite, Wort- und Übersetzungsdaten, Schriften und Programmteile, auf Wunsch Rezitation). Er überlebt neue
 *   Versionen dieses Workers; nur die Person entfernt ihn. Koran-Daten und Audio: Netz zuerst, ohne Netz der Vorrat –
 *   Audio auch mit Bereichsanfragen (206), damit Vor- und Zurückspulen offline geht.
 * - Lern-App (ADR 0037 Nr. 8, Fortschreibung S1 Nr. 6): Ihre Vorräte `igmg-lernapp-*` gehören dem eigenen Worker
 *   `/lern-app/sw.js` (Scope `/lern-app/`) und überleben neue Versionen dieses Workers. Anfragen unter `/lern-app` lässt
 *   dieser Worker ganz durch – auch beim allerersten Besuch ohne Netz erscheint dort nie die Offline-Seite der Website.
 */
const VERSION = 'igmg-v1';
const SEITEN = `${VERSION}-seiten`;
const DATEIEN = `${VERSION}-dateien`;
const OFFLINE = ['/offline', '/tr/offline', '/en/offline'];
/** Liegt schon nach dem ersten Besuch da, in jeder Sprache */
const FEST = [...OFFLINE, '/gebetszeiten', '/gebetszeiten/anzeige'];
const KORAN = 'igmg-koran-v1';
const LERNAPP = 'igmg-lernapp-';
const TASCHE = {
  de: ['/gebetszeiten', '/tesbih', '/kalender'],
  tr: ['/tr/namaz-vakitleri', '/tr/tesbih', '/tr/takvim'],
  en: ['/en/prayer-times', '/en/tesbih', '/en/calendar'],
};
const VORHALTEN = [
  /^\/(tr\/|en\/)?(gebetszeiten|namaz-vakitleri|prayer-times)(\/(anzeige|ekran|display))?\/?$/,
  /^\/(tr|en)?\/?$/,
  ...Object.values(TASCHE)
    .flat()
    .map((pfad) => new RegExp(`^${pfad}/?$`)),
];
const TAG = 86_400_000;
/** Das Logo im Kopf gehört zur vollständigen Seite, andere Bilder nicht */
const LOGO = /image\?url=%2Fbilder%2Flogos%2F[\w%.-]+&amp;w=\d+&amp;q=\d+/g;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(SEITEN)
      .then((c) => c.addAll(FEST).then(() => Promise.all(FEST.map((pfad) => c.match(pfad).then((r) => (r ? r.text() : ''))))))
      .then((html) => programmteile(html.join(' ')).catch(() => undefined))
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then((fenster) => Promise.all([...new Set(fenster.map((f) => sprache(new URL(f.url).pathname)))].map(packe)))
      .then(() => self.skipWaiting()),
  );
});

function sprache(pfad) {
  return /^\/tr(\/|$)/.test(pfad) ? 'tr' : /^\/en(\/|$)/.test(pfad) ? 'en' : 'de';
}

/** Wie lange die vorgehaltene Antwort her ist */
function alter(antwort) {
  return Date.now() - (Date.parse(antwort.headers.get('date') || '') || Date.now());
}

/**
 * Vorgehaltene Seiten kommen vollständig: Stile, Schriften, Logo und Programmteile, auch die nur ihrer eigenen Knöpfe. Fehlte ein
 * Teil, bliebe das Menü ohne Netz tot, oder statt der Seite stünde die Fehleransicht da.
 */
function programmteile(html) {
  const teile = new Set([
    ...(html.match(/static\/(?:chunks|css|media)\/[\w./~%-]+\.(?:js|css|woff2)/g) || []),
    ...(html.match(LOGO) || []).map((t) => t.replaceAll('&amp;', '&')),
  ]);
  return caches.open(DATEIEN).then((c) =>
    Promise.all(
      [...teile].map((t) => {
        const adresse = `/_next/${t}`;
        return c.match(adresse).then((da) => da || fetch(adresse).then((r) => (r.ok ? c.put(adresse, r) : undefined)));
      }),
    ),
  );
}

/** Erst die Programmteile, dann die Seite: Reißt das Netz dazwischen ab, bleibt die alte, ganze Fassung im Vorrat */
function lege(pfad, antwort) {
  if (!antwort.ok || antwort.redirected) return undefined;
  const seite = antwort.clone();
  return antwort
    .text()
    .then(programmteile)
    .then(() => caches.open(SEITEN))
    .then((c) => c.put(pfad, seite));
}

/** Offline-Seite und Tasche einer Sprache auf den Stand von heute bringen; was nicht gelingt, bleibt, wie es war */
function packe(s) {
  const sparen = self.navigator.connection && self.navigator.connection.saveData;
  return caches.open(SEITEN).then((c) =>
    Promise.all(
      [s === 'de' ? '/offline' : `/${s}/offline`, ...(sparen ? [] : TASCHE[s])].map((pfad) =>
        c
          .match(pfad)
          .then((da) => (da && alter(da) < TAG / 2 ? undefined : fetch(pfad, { credentials: 'omit' }).then((r) => lege(pfad, r))))
          .catch(() => undefined),
      ),
    ),
  );
}

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) =>
        Promise.all(namen.filter((n) => !n.startsWith(VERSION) && n !== KORAN && !n.startsWith(LERNAPP)).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

function offlineSeite(pfad) {
  const s = sprache(pfad);
  return caches.match(s === 'de' ? '/offline' : `/${s}/offline`).then((r) => r || caches.match('/offline'));
}

self.addEventListener('fetch', (e) => {
  const anfrage = e.request;
  if (anfrage.method !== 'GET') return;
  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;
  const pfad = url.pathname;
  // Lern-App: eigener Worker, eigene Vorräte – hier nichts beantworten und nichts vorhalten
  if (pfad === '/lern-app' || pfad.startsWith('/lern-app/')) return;
  // Gespeicherte Koran-Daten: Netz zuerst (gespeicherte Fassung dabei auffrischen), ohne Netz der Vorrat
  if (pfad.startsWith('/api/quran/')) {
    e.respondWith(
      fetch(anfrage)
        .then((antwort) => {
          if (antwort.ok) {
            const kopie = antwort.clone();
            caches.open(KORAN).then((c) => c.match(anfrage).then((alt) => (alt ? c.put(anfrage, kopie) : undefined)));
          }
          return antwort;
        })
        .catch(() => caches.match(anfrage).then((vorrat) => vorrat || Response.error())),
    );
    return;
  }
  if (pfad.startsWith('/audio/')) {
    e.respondWith(fetch(anfrage).catch(() => ausAudioVorrat(anfrage)));
    return;
  }
  if (pfad.startsWith('/verwaltung') || pfad.startsWith('/api/') || pfad.startsWith('/medien/') || /^\/(tr|en)\/verwaltung/.test(pfad))
    return;

  // Logo im Kopf: Netz zuerst (die Adresse trägt keinen Inhalts-Hash), ohne Netz der Vorrat
  if (pfad === '/_next/image' && (url.searchParams.get('url') || '').startsWith('/bilder/logos/')) {
    e.respondWith(
      fetch(anfrage)
        .then((antwort) => {
          if (antwort.ok) {
            const kopie = antwort.clone();
            caches.open(DATEIEN).then((c) => c.put(anfrage, kopie));
          }
          return antwort;
        })
        .catch(() => caches.match(anfrage, { ignoreVary: true }).then((vorrat) => vorrat || Response.error())),
    );
    return;
  }

  if (pfad.startsWith('/_next/static/')) {
    // Vorrat zuerst – auch der Offline-Koran, der die Programmteile einer gespeicherten Seite mitnimmt
    e.respondWith(
      caches.match(anfrage).then(
        (vorrat) =>
          vorrat ||
          fetch(anfrage).then((antwort) => {
            if (antwort.ok) {
              const kopie = antwort.clone();
              caches.open(DATEIEN).then((c) => c.put(anfrage, kopie));
            }
            return antwort;
          }),
      ),
    );
    return;
  }

  if (anfrage.mode === 'navigate') {
    const vorhalten = VORHALTEN.some((r) => r.test(pfad)) || OFFLINE.includes(pfad);
    // Offline gespeicherte Koranseite: bei jedem Besuch mit Netz auffrischen
    const koran = /^\/(tr\/|en\/)?(quran|kuran)\//.test(pfad);
    const netz = fetch(anfrage).then((antwort) => ({ antwort, kopie: antwort.ok && (vorhalten || koran) ? antwort.clone() : null }));
    e.waitUntil(
      netz
        .then(({ kopie }) => {
          if (!kopie) return undefined;
          return koran
            ? caches.open(KORAN).then((c) => c.match(pfad).then((alt) => (alt ? c.put(pfad, kopie) : undefined)))
            : lege(pfad, kopie);
        })
        .then(() => packe(sprache(pfad)))
        .catch(() => undefined),
    );
    e.respondWith(
      netz
        .then(({ antwort }) => antwort)
        .catch(() =>
          caches.match(pfad).then((vorrat) => (vorrat && !(vorhalten && alter(vorrat) > 45 * TAG) ? vorrat : offlineSeite(pfad))),
        ),
    );
  }
});

/** Gespeicherte Rezitation ohne Netz; eine Bereichsanfrage („bytes=a-b“) bekommt den passenden Ausschnitt (206). */
function ausAudioVorrat(anfrage) {
  return caches.open(KORAN).then((c) =>
    c.match(anfrage.url, { ignoreSearch: true }).then((vorrat) => {
      if (!vorrat) return Response.error();
      const bereich = /^bytes=(\d*)-(\d*)$/.exec(anfrage.headers.get('range') || '');
      if (!bereich) return vorrat;
      return vorrat.blob().then((daten) => {
        const groesse = daten.size;
        const anfang = bereich[1] ? Number(bereich[1]) : Math.max(0, groesse - Number(bereich[2] || 0));
        const ende = bereich[1] && bereich[2] ? Math.min(Number(bereich[2]), groesse - 1) : groesse - 1;
        if (anfang >= groesse || anfang > ende)
          return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${groesse}` } });
        return new Response(daten.slice(anfang, ende + 1), {
          status: 206,
          headers: {
            'Content-Type': vorrat.headers.get('Content-Type') || 'audio/mpeg',
            'Content-Range': `bytes ${anfang}-${ende}/${groesse}`,
            'Content-Length': String(ende - anfang + 1),
            'Accept-Ranges': 'bytes',
          },
        });
      });
    }),
  );
}

/*
 * Web Push (ADR 0034): Die Nachricht trägt nur Art, Gebet und Uhrzeit – nie Namen oder Inhalte (S-16). Den Wortlaut
 * holt der Worker aus /api/push/texte/<sprache> (statisch, vorgehalten). Ein Tipp öffnet die passende Seite.
 */
const TEXTE = `${VERSION}-push-texte`;
const ZIELE = { gebet: { de: '/gebetszeiten', tr: '/tr/namaz-vakitleri', en: '/en/prayer-times' } };

function sprachePruefen(s) {
  return s === 'tr' || s === 'en' ? s : 'de';
}

function texteLaden(sprache) {
  const adresse = `/api/push/texte/${sprache}`;
  return caches.open(TEXTE).then((c) =>
    fetch(adresse)
      .then((antwort) => {
        if (antwort.ok) c.put(adresse, antwort.clone());
        return antwort.json();
      })
      .catch(() => c.match(adresse).then((vorrat) => (vorrat ? vorrat.json() : null))),
  );
}

function fuelle(vorlage, werte) {
  return String(vorlage).replace(/\{(\w+)\}/g, (_, k) => (k in werte ? String(werte[k]) : ''));
}

self.addEventListener('push', (e) => {
  let daten = {};
  try {
    daten = e.data ? e.data.json() : {};
  } catch {
    daten = {};
  }
  const sprache = sprachePruefen(daten.sprache);
  e.waitUntil(
    texteLaden(sprache).then((t) => {
      t = t || {};
      let titel = t.probe || 'IGMG Wetzlar';
      let text = t.probeText || '';
      let ziel = ZIELE.gebet[sprache];
      if (daten.art === 'gebet') {
        const name = (t.gebete && t.gebete[daten.gebet]) || daten.gebet;
        titel = daten.minuten > 0 ? fuelle(t.gebetVorher, { gebet: name, minuten: daten.minuten }) : fuelle(t.gebetJetzt, { gebet: name });
        text = fuelle(t.gebetText, { gebet: name, zeit: daten.zeit });
      } else if (daten.art === 'ankuendigung' || daten.art === 'chat' || daten.art === 'unterricht') {
        titel = t[daten.art] || titel;
        text = t[`${daten.art}Text`] || '';
        if (typeof daten.pfad === 'string' && daten.pfad.startsWith('/') && !daten.pfad.startsWith('//') && !daten.pfad.includes('\\'))
          ziel = daten.pfad;
      }
      return self.registration.showNotification(titel, {
        body: text,
        icon: '/symbole/symbol-192.png',
        badge: '/symbole/symbol-192.png',
        tag: daten.art === 'gebet' ? `gebet-${daten.gebet}` : daten.art || 'igmg',
        lang: sprache,
        data: { ziel },
      });
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const ziel = (e.notification.data && e.notification.data.ziel) || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenster) => {
      for (const f of fenster) {
        if (new URL(f.url).pathname === ziel && 'focus' in f) return f.focus();
      }
      return self.clients.openWindow(ziel);
    }),
  );
});
