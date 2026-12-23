import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { MODULE } from '@/components/verwaltung/shell/module';
import { Kennzahlen } from '@/components/verwaltung/uebersicht/Kennzahlen';
import { Startwand } from '@/components/verwaltung/uebersicht/Startwand';
import { Listen } from '@/components/verwaltung/uebersicht/Listen';
import { sichtbareKacheln } from '@/components/verwaltung/uebersicht/sichtbarkeit';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';
import { funktionAn } from '@/lib/funktionen';
import { darf, verlangeSeitenRecht, verlangeSitzung } from '@/lib/rechte/pruefe';
import { ladeUebersicht } from '@/server/queries/verwaltung/uebersicht';

/**
 * Verwaltung › Übersicht (Blatt V01, Paket C01): Begrüßung, Kennzahlen je freigegebenem Modul und zwei Kurzlisten.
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
  const [daten, lernplattform] = await Promise.all([
    ladeUebersicht(a, new Set(sichtbar.map((k) => k.schluessel))),
    funktionAn('lernplattform'),
  ]);
  const kacheln = sichtbar.map((k) => ({
    schluessel: k.schluessel,
    pfad: k.pfad,
    label: tv(`module.${k.schluessel}`),
    wert: daten.kennzahlen[k.schluessel] ?? 0,
    hinweis: t(`hinweis.${k.schluessel}`),
  }));
  const leer = kacheln.length === 0 && daten.kommend === null && daten.neuigkeiten === null;
  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tv('titel')} einleitung={t('willkommen', { name: a.name })} />
      <Startwand rollen={a.rollen} lernplattform={lernplattform} naechste={daten.kommend?.[0] ?? null} jetzt={new Date()} />
      {kacheln.length ? <Kennzahlen kacheln={kacheln} titel={t('kennzahlen')} /> : null}
      <Listen
        neuigkeiten={daten.neuigkeiten}
        kommend={daten.kommend}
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
        <div className="flex flex-col items-center gap-4 px-6 py-12 text-center flaeche">
          <Zustandsgrafik art="leer" />
          <p className="text-tinte-2">{t('leer')}</p>
        </div>
      ) : null}
    </>
  );
}
