/* Bühne des Films (`film.mjs`), läuft im Browser: baut die Szenen aus Teilen der Website und zeigt sie zur Zeit t (Sekunden). */
window.baueFilm = ({ himmel, licht, raum, hoch, texte }) => {
  const [B, H] = hoch ? [1080, 1920] : [1920, 1080];
  const farbe = (n) => `var(--color-${n})`;
  const NACHT = '#081f17';
  // Zeitrechnung
  const klemme = (x) => Math.min(1, Math.max(0, x));
  const von = (t, a, b) => klemme((t - a) / (b - a));
  const aus = (x) => 1 - (1 - x) ** 3;
  const sanft = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const feder = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
  const misch = (a, b, x) => a + (b - a) * x;

  const baue = (html, eltern) => {
    const v = document.createElement('template');
    v.innerHTML = html.trim();
    const e = v.content.firstElementChild;
    eltern.append(e);
    return e;
  };
  const stern = (r, innen, dreh = -90) =>
    `M${Array.from({ length: 16 }, (_, i) => {
      const w = ((dreh + i * 22.5) * Math.PI) / 180;
      const l = i % 2 ? innen : r;
      return `${(l * Math.cos(w)).toFixed(2)} ${(l * Math.sin(w)).toFixed(2)}`;
    }).join('L')}Z`;

  document.body.style.cssText = `margin:0;overflow:hidden;background:${NACHT}`;
  const film = baue(`<div style="position:fixed;inset:0;overflow:hidden;background:${NACHT};contain:strict"></div>`, document.body);
  const szene = (stil = '') => baue(`<div style="position:absolute;inset:0;overflow:hidden;visibility:hidden;${stil}"></div>`, film);
  const sichtbar = (e, ja) => (e.style.visibility = ja ? 'visible' : 'hidden');

  // 1 · Ein Kreis, vier Linien, zwei Quadrate, ein Stern – dann eine Wand
  const wand = szene();
  const Z = 60; // halbe Zelle: die Sterne berühren sich an den Spitzen
  const R1 = hoch ? 400 : 330;
  const ort = hoch ? [0, -210] : [400, 0];
  const FARBEN = ['gold', 'tuerkis-hell', 'papier', 'tuerkis'];
  const KERNE = ['kobalt', 'papier', 'koralle', 'gold'];
  const [spalten, zeilen] = [Math.ceil(B / 2 / 120 / 0.86), Math.ceil(H / 2 / 120 / 0.86)];
  const plaetze = [];
  for (let i = -spalten; i <= spalten; i++)
    for (let j = -zeilen; j <= zeilen; j++) {
      const [a, b] = [Math.abs(i), Math.abs(j)];
      plaetze.push({ x: i * 120, y: j * 120, weite: Math.hypot(i, j), art: (Math.max(a, b) + Math.min(a, b)) % 4 });
    }
  const eck = (n, dreh) =>
    `M${Array.from({ length: n }, (_, i) => {
      const w = ((dreh + (360 / n) * i) * Math.PI) / 180;
      return `${(Z * Math.cos(w)).toFixed(2)} ${(Z * Math.sin(w)).toFixed(2)}`;
    }).join('L')}Z`;
  const strich = `pathLength="1" stroke-dasharray="1 1" fill="none" vector-effect="none"`;
  const zeichnung = baue(
    `<svg viewBox="${-B / 2} ${-H / 2} ${B} ${H}" style="position:absolute;inset:0;width:100%;height:100%">
      <g data-kamera><circle data-grund r="1" fill="${farbe('kobalt')}"/>
      <g data-riss stroke="${farbe('gold')}" stroke-linejoin="round">
        <circle r="${Z}" ${strich} stroke-width=".7" transform="rotate(-90)"/>
        ${[0, 45, 90, 135].map((w) => `<path d="M${-Z * 1.12} 0H${Z * 1.12}" transform="rotate(${w})" ${strich} stroke-width=".45" stroke-opacity=".7"/>`).join('')}
        <path d="${eck(4, 45)}" ${strich} stroke-width="1"/><path d="${eck(4, 0)}" ${strich} stroke-width="1"/>
      </g>
      ${plaetze.map((p) => `<g data-stern><path d="${stern(Z, Z * 0.7654)}" fill="${farbe(FARBEN[p.art])}"/><path d="${stern(Z * 0.52, Z * 0.36)}" fill="${farbe(KERNE[p.art])}"/></g>`).join('')}
      </g></svg>`,
    wand,
  );
  const kamera = zeichnung.querySelector('[data-kamera]');
  const grund = zeichnung.querySelector('[data-grund]');
  const riss = zeichnung.querySelector('[data-riss]');
  const risse = [...riss.children];
  const sterne = [...zeichnung.querySelectorAll('[data-stern]')].map((g, i) => ({ g, kern: g.lastElementChild, ...plaetze[i] }));
  const zeigeWand = (t) => {
    sichtbar(wand, t < 9.2);
    if (t >= 9.2) return;
    const zug = sanft(von(t, 3, 6.6));
    const s = misch(R1 / Z, 1.02, zug) * misch(1, 0.94, von(t, 6.6, 9.2));
    kamera.setAttribute(
      'transform',
      `translate(${ort[0] * (1 - zug)} ${ort[1] * (1 - zug)}) rotate(${misch(0, -6, sanft(von(t, 3, 9.2)))}) scale(${s})`,
    );
    const linie = (e, a, b) => (e.style.strokeDashoffset = 1 - sanft(von(t, a, b)));
    linie(risse[0], 0.25, 1.15);
    for (let i = 1; i < 5; i++) linie(risse[i], 0.8 + i * 0.12, 1.4 + i * 0.12);
    linie(risse[5], 1.5, 2.2);
    linie(risse[6], 1.75, 2.45);
    riss.style.opacity = 1 - von(t, 2.7, 3.3);
    grund.setAttribute('r', String(sanft(von(t, 3.3, 5.8)) * 1500));
    for (const p of sterne) {
      const an = p.weite === 0 ? 2.35 : 3.5 + p.weite * 0.2;
      const x = feder(von(t, an, an + 0.6));
      const k = feder(von(t, an + 0.18, an + 0.7));
      p.g.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(1 - x) * 45}) scale(${x.toFixed(4)})`);
      p.kern.setAttribute('transform', `rotate(${(1 - k) * -45}) scale(${k.toFixed(4)})`);
    }
  };

  // 2 · Sechs Himmel, der Abend bleibt
  const tag = szene();
  const streifen = himmel.map((h) => {
    const li = baue(h, tag);
    li.style.cssText += ';position:absolute;margin:0;list-style:none;overflow:hidden;min-height:0';
    const wort = li.querySelector('span');
    wort.style.cssText = `font-size:${hoch ? 64 : 50}px;line-height:1`;
    wort.nextElementSibling?.remove();
    wort.parentElement.style.cssText = `padding:${hoch ? '40px 56px' : '56px 34px'}`;
    return li;
  });
  const zeigeTag = (t) => {
    const ja = t > 8 && t < 14.4;
    sichtbar(tag, ja);
    if (!ja) return;
    const auf = sanft(von(t, 12, 13.1));
    streifen.forEach((li, i) => {
      const herein = aus(von(t, 8 + i * 0.13, 8.9 + i * 0.13));
      // Der Abend (Nr. 4) wächst über die ganze Fläche
      const grenze = (k) => (k <= 4 ? misch(k / 6, 0, auf) : misch(k / 6, 1, auf));
      const [a, b] = [grenze(i), grenze(i + 1)];
      const st = li.style;
      if (hoch) {
        Object.assign(st, { left: 0, right: 0, top: `${a * H}px`, height: `${(b - a) * H + 1}px` });
        st.transform = `translateX(${(1 - herein) * (i % 2 ? 100 : -100)}%)`;
      } else {
        Object.assign(st, { top: 0, bottom: 0, left: `${a * B}px`, width: `${(b - a) * B + 1}px` });
        st.transform = `translateY(${(1 - herein) * 100}%)`;
      }
      li.querySelector('span').style.opacity = 1 - von(t, 12, 12.4);
    });
  };

  // 3 · Durch den Hof in den Gebetsraum
  const haus = szene();
  const zimmer = baue(
    `<div class="raum" style="position:absolute;inset:0"><div class="raum-buehne" style="position:absolute;inset:0;aspect-ratio:auto;max-height:none;min-height:0;transform-origin:0 0">${raum}</div></div>`,
    haus,
  );
  const bild = zimmer.querySelector('svg');
  const HOEHE = H * 1.02;
  bild.removeAttribute('class');
  bild.style.cssText = `position:absolute;left:0;top:0;width:${HOEHE * 2.4}px;height:${HOEHE}px;max-width:none;transform:none;transform-origin:0 0;transition:none`;
  const im = (k) => [...bild.querySelectorAll(k)];
  im('*').forEach((e) => e.style?.setProperty('transition', 'none'));
  const lampen = im('.raum-glas');
  const zeigeHaus = (t) => {
    const ja = t > 12.6 && t < 19.8;
    sichtbar(haus, ja);
    if (!ja) return;
    haus.style.opacity = von(t, 12.8, 13.7);
    const weg = sanft(von(t, 13, 17.6));
    const nah = sanft(von(t, 16.4, 19.8));
    const s = misch(hoch ? 1.02 : 1.16, 1.35, weg) * misch(1, 1.9, nah);
    // Blickpunkt in der Zeichnung (2400 × 1000): vom Hof zur Gebetsnische
    const [x, y] = [misch(hoch ? 300 : 765, 1480, weg), misch(500, misch(420, 560, nah), weg)].map((v) => (v / 1000) * HOEHE);
    bild.style.transform = `translate(${B / 2 - x * s}px, ${H / 2 - y * s}px) scale(${s})`;
    const setze = (k, o) => im(k).forEach((e) => (e.style.opacity = o));
    setze('.raum-nacht', misch(0.85, 0.55, von(t, 15.4, 17)));
    setze('.raum-tuerlicht', von(t, 13.4, 14));
    setze('.raum-kerzenlicht', von(t, 15.2, 15.7));
    setze('.raum-lichthof', von(t, 15.9, 17));
    setze('.raum-nischenlicht', von(t, 17, 17.7));
    setze('.raum-nischenlampe', 1);
    im('.raum-nischenlampe').forEach((e) => (e.style.fill = t > 17 ? 'var(--color-lampe)' : ''));
    lampen.forEach((e, i) => (e.style.fill = t > 15.6 + (i / lampen.length) * 1.1 ? 'var(--color-lampe)' : ''));
  };

  // 4 · Die Bildschirme als Wand
  const schau = szene(`background:${farbe('gruen-950')};perspective:${hoch ? 2600 : 2400}px`);
  const QUER = [
    'start',
    'koran',
    'kurse',
    'zeiten',
    'hadsch',
    'elifbe',
    'ramadan',
    'projekte',
    'werkstatt',
    'lernapp',
    'jahr',
    'kalender',
    'muster',
    'kontakt',
    'astrolabium',
  ];
  const HOCH = [
    'start',
    'kurse',
    'zeiten',
    'elifbe',
    'lernapp',
    'werkstatt',
    'kontakt',
    'kalender',
    'astrolabium',
    'koran',
    'ramadan',
    'jahr',
  ];
  const [bb, bh, luft, sp] = hoch ? [390, 780, 34, 3] : [800, 500, 40, 3];
  const namen = hoch ? HOCH : QUER;
  const jeSpalte = Math.floor(namen.length / sp);
  const flaeche = baue(
    `<div style="position:absolute;left:50%;top:50%;width:${sp * bb + (sp - 1) * luft}px;height:0;transform-style:preserve-3d"></div>`,
    schau,
  );
  const saeulen = Array.from({ length: sp }, (_, k) => {
    const liste = namen.slice(k * jeSpalte, (k + 1) * jeSpalte);
    return baue(
      `<div style="position:absolute;top:0;left:${k * (bb + luft)}px;width:${bb}px">${[...liste, ...liste]
        .map(
          (n) =>
            `<img src="/__film/${hoch ? 'hoch' : 'quer'}-${n}.jpg" alt="" style="display:block;width:${bb}px;height:${bh}px;margin-bottom:${luft}px;border-radius:${hoch ? 30 : 16}px;max-width:none">`,
        )
        .join('')}</div>`,
      flaeche,
    );
  });
  const zeigeSchau = (t) => {
    const ja = t > 19 && t < 26;
    sichtbar(schau, ja);
    if (!ja) return;
    const an = aus(von(t, 19.1, 20.8));
    const s = misch(hoch ? 1.5 : 1.45, hoch ? 0.98 : 0.94, an);
    flaeche.style.transform = `translate(-50%,0) rotateX(${misch(38, 22, an)}deg) rotateZ(${hoch ? -9 : -12}deg) scale(${s})`;
    const lauf = (t - 19) * (hoch ? 105 : 95);
    saeulen.forEach(
      (e, k) => (e.style.transform = `translateY(${-(bh + luft) * jeSpalte + (k % 2 ? lauf : -lauf) + (k % 2 ? -bh * 0.9 : bh * 0.4)}px)`),
    );
  };
  const blitz = szene();
  baue(
    '<div style="position:absolute;inset:-40%;background:radial-gradient(circle,var(--color-weiss),var(--color-lampe) 38%,var(--color-gold) 74%)"></div>',
    blitz,
  );
  const zeigeBlitz = (t) => {
    const o = t < 19.45 ? sanft(von(t, 18.7, 19.4)) : 1 - aus(von(t, 19.45, 20.5));
    sichtbar(blitz, t > 18.6 && t < 20.6);
    blitz.style.opacity = o;
  };

  // 5 · Lichterschrift und Name
  const ende = szene();
  const nacht = baue(licht, ende);
  nacht.style.cssText += ';position:absolute;inset:0;padding:0;margin:0';
  nacht.lastElementChild.remove();
  const schriften = [...nacht.querySelectorAll('svg')].filter((s) => s.querySelector('.lampe'));
  schriften[hoch ? 0 : 1]?.remove();
  const mahya = schriften[hoch ? 1 : 0];
  mahya.removeAttribute('class');
  mahya.style.cssText = `position:absolute;left:0;top:${hoch ? 210 : 40}px;width:100%;height:auto;display:block`;
  const fries = nacht.firstElementChild;
  fries.style.cssText += `;position:absolute;left:0;right:0;bottom:-70px;height:${hoch ? 620 : 420}px;top:auto`;
  const birnen = [...mahya.querySelectorAll('.lampe')].map((g) => ({ g, nr: Number(g.style.getPropertyValue('--nr')) }));
  birnen.forEach(({ g }) => (g.style.animation = 'none'));
  const letzte = Math.max(...birnen.map((b) => b.nr), 1);
  const zeile = (text, groesse, stil = '') =>
    `<div style="overflow:hidden;font-size:${groesse}px;padding:.24em 0 .14em;margin-top:-.18em"><div data-zeile style="font-family:var(--font-display);font-weight:800;font-size:${groesse}px;line-height:1;white-space:nowrap;${stil}">${text}</div></div>`;
  const name = baue(
    `<div style="position:absolute;left:${hoch ? 64 : 110}px;bottom:${hoch ? 560 : 210}px;color:var(--color-weiss)">${hoch ? zeile('IGMG', 222) + zeile('Wetzlar', 222) : zeile('IGMG Wetzlar', 236)}${zeile(texte.moschee[hoch ? 0 : 1], hoch ? 76 : 64, 'color:var(--color-gold)')}</div>`,
    ende,
  );
  const namenszeilen = [...name.querySelectorAll('[data-zeile]')];
  const zeigeEnde = (t) => {
    sichtbar(ende, t > 25);
    if (t <= 25) return;
    const auf = sanft(von(t, 25, 26.1));
    ende.style.clipPath = `inset(${(1 - auf) * 100}% 0 0 0)`;
    birnen.forEach(({ g, nr }) => (g.style.opacity = von(t, 26 + (nr / letzte) * 1.3, 26.2 + (nr / letzte) * 1.3)));
    namenszeilen.forEach((e, i) => (e.style.transform = `translateY(${(1 - aus(von(t, 27.1 + i * 0.16, 27.9 + i * 0.16))) * 120}%)`));
  };

  // Schild unten links: der Satz zur Szene; Breite und Höhe gehen mit
  const G = hoch ? 90 : 104;
  const satz = (zeilen, farbton) =>
    `<div style="position:absolute;left:0;bottom:0;padding:${hoch ? '44px 56px 50px 64px' : '44px 64px 48px 110px'};color:${farbton}">${zeilen
      .map(
        (z) =>
          `<div style="overflow:hidden;font-size:${G}px;padding:.24em 0 .16em;margin:-.2em 0 -.06em"><div data-zeile style="font-family:var(--font-display);font-weight:800;font-size:${G}px;line-height:1;white-space:nowrap">${z}</div></div>`,
      )
      .join('')}</div>`;
  const ersatz = baue(`<div style="position:absolute;left:0;bottom:${hoch ? 330 : 90}px">${satz(texte.stern, farbe('weiss'))}</div>`, film);
  const ersteZeile = ersatz.querySelector('[data-zeile]');
  ersteZeile.style.fontSize = `${G * 1.35}px`;
  const schild = baue(
    `<div style="position:absolute;left:0;bottom:${hoch ? 300 : 0}px;overflow:hidden;background:${farbe('gold')}"></div>`,
    film,
  );
  const ZEITEN = [
    [4.3, 6.2],
    [6.4, 8.6],
    [8.9, 13.3],
    [13.7, 18.8],
    [19.6, 22.5],
    [22.7, 25],
  ];
  const saetze = texte.schilder.map((z) => {
    const e = baue(satz(z, farbe('tinte')), schild);
    return { zeilen: [...e.querySelectorAll('[data-zeile]')], b: e.offsetWidth, h: e.offsetHeight };
  });
  const zeigeText = (t) => {
    sichtbar(ersatz, t < 3.6);
    ersteZeile.style.transform = `translateY(${(1 - aus(von(t, 1.6, 2.3)) - sanft(von(t, 3, 3.5))) * 130}%)`;
    const da = t > 4 && t < 25.6;
    sichtbar(schild, da);
    if (!da) return;
    let [b, h] = [saetze[0].b, saetze[0].h];
    saetze.forEach((s, i) => {
      const x = i ? sanft(von(t, ZEITEN[i][0] - 0.35, ZEITEN[i][0] + 0.35)) : 1;
      b = misch(b, s.b, x);
      h = misch(h, s.h, x);
      s.zeilen.forEach((e, k) => {
        const rein = aus(von(t, ZEITEN[i][0] + k * 0.1, ZEITEN[i][0] + 0.6 + k * 0.1));
        const raus = sanft(von(t, ZEITEN[i][1] - 0.35, ZEITEN[i][1]));
        e.style.transform = `translateY(${(1 - rein - raus) * 125}%)`;
        e.parentElement.parentElement.style.visibility = t > ZEITEN[i][0] - 0.1 && t < ZEITEN[i][1] + 0.05 ? 'inherit' : 'hidden';
      });
    });
    schild.style.width = `${b}px`;
    schild.style.height = `${h}px`;
    const auf = aus(von(t, 4, 4.6)) - sanft(von(t, 24.9, 25.5));
    schild.style.transform = hoch ? `translateX(${(auf - 1) * 101}%)` : `translateY(${(1 - auf) * 101}%)`;
  };

  // Reihenfolge der Ebenen: Text über den Szenen, Schluss über allem
  film.append(wand, haus, tag, schau, blitz, ersatz, schild, ende);
  tag.after(haus);
  window.zeige = (t) => {
    zeigeWand(t);
    zeigeTag(t);
    zeigeHaus(t);
    zeigeSchau(t);
    zeigeBlitz(t);
    zeigeEnde(t);
    zeigeText(t);
  };
  window.zeige(0);
  return 30;
};
