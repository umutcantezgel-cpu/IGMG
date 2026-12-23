import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { MODULE } from '@/components/verwaltung/shell/module';
import { istVorgang, Kennzahlen } from '@/components/verwaltung/uebersicht/Kennzahlen';
import { Startwand } from '@/components/verwaltung/uebersicht/Startwand';
import { Listen } from '@/components/verwaltung/uebersicht/Listen';
import { sichtbareKacheln } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { Tagesbuehne } from '@/components/verwaltung/uebersicht/Tagesbuehne';
import { LeerBild } from '@/components/verwaltung/leer/LeerBild';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { darf, verlangeSeitenRecht, verlangeSitzung } from '@/lib/rechte/pruefe';
import { ladeGebetszeitenFenster } from '@/server/queries/gebetszeiten';
import { ladeUebersicht } from '@/server/queries/verwaltung/uebersicht';

/**
 * Verwaltung › Übersicht (Blatt V01, Paket C01, ADR 0055): der heutige Tag, was wartet, die häufigsten Handgriffe, die
 * nächsten Termine und die letzten Neuigkeiten.
 * Nur lesen. Die Kacheln folgen `MODULE` (gebaut und Leserecht), damit später freigeschaltete Module ohne Änderung
 * hier erscheinen.
 */
export default async function Uebersicht() {
  // Datum des Tages je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  // Die Rolle „Sprachprüfung“ hat keine Übersicht: ihr Einstieg ist die Prüfoberfläche (ADR 0041, Fortschreibung S-L1)
  const sitzung = await verlangeSitzung();
  if (!darf(sitzung.rollen, 'uebersicht.lesen') && darf(sitzung.rollen, 'lernapp.sprache.pruefen') && (await funktionAn('lernapp')))
    redirect('/verwaltung/lernapp/sprachpruefung');
  const a = await verlangeSeitenRecht('uebersicht.lesen');
  const [t, tv] = await Promise.all([getTranslations('verwaltung.uebersicht'), getTranslations('verwaltung')]);
  const sichtbar = sichtbareKacheln(MODULE, a.rollen);
  const jetzt = new Date();
  const [daten, lernplattform, fenster] = await Promise.all([
    ladeUebersicht(a, new Set(sichtbar.map((k) => k.schluessel))),
    funktionAn('lernplattform'),
    ladeGebetszeitenFenster(),
  ]);
  const kacheln = sichtbar.map((k) => ({
    schluessel: k.schluessel,
    pfad: k.pfad,
    label: tv(`module.${k.schluessel}`),
    wert: daten.kennzahlen[k.schluessel] ?? 0,
    hinweis: t(`hinweis.${k.schluessel}`),
  }));
  const vorgaenge = kacheln.filter(istVorgang);
  const leer = kacheln.length === 0 && daten.kommend === null && daten.neuigkeiten === null;
  return (
    <>
      <Tagesbuehne
        name={a.name}
        wartet={vorgaenge.length ? vorgaenge.reduce((summe, k) => summe + k.wert, 0) : null}
        jetzt={jetzt}
        zeiten={fenster.tage.find((tag) => tag.datum === berlinerDatum(jetzt)) ?? null}
      />
      {kacheln.length ? <Kennzahlen kacheln={kacheln} titel={t('kennzahlen')} /> : null}
      <Startwand rollen={a.rollen} lernplattform={lernplattform} />
      <Listen
        neuigkeiten={daten.neuigkeiten}
        kommend={daten.kommend}
        jetzt={jetzt}
        texte={{
          neuigkeiten: t('neuigkeiten'),
          neuigkeitenLeer: t('neuigkeitenLeer'),
          veranstaltungen: t('veranstaltungen'),
          veranstaltungenLeer: t('veranstaltungenLeer'),
          ganztaegig: t('ganztaegig'),
          status: { entwurf: t('status.entwurf'), veroeffentlicht: t('status.veroeffentlicht') },
        }}
      />
      {leer ? (
        <div className="flex flex-wrap items-center gap-8 border-t-2 border-tinte pt-8">
          <LeerBild />
          <p className="text-20 text-tinte-2">{t('leer')}</p>
        </div>
      ) : null}
    </>
  );
}
