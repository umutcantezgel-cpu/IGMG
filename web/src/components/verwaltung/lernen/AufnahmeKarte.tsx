import '@/app/gestaltung/kartei.css';
import { ArrowRight, Check, UserCheck } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Fliese } from '@/components/website/ornament/Fliese';
import { anzeigenameAus } from '@/lib/konto/regeln';
import { wochentageText } from '@/lib/lernen/ansicht';
import { gruppeFuerKurs } from '@/lib/lernen/verwaltung';
import { cn } from '@/lib/utils';
import { aufnehmen } from '@/server/actions/lernende';
import { ladeGruppenAuswahl, type GruppenWahl } from '@/server/queries/verwaltung/gruppen';
import type { ladeAufnahme } from '@/server/queries/verwaltung/lernende';
import { gruppenTon } from './gruppenton';
import { karte } from './stil';

const MELDUNGEN = ['angelegt', 'vorhanden', 'keineVoranmeldung', 'datenFehlen', 'gruppeUnbekannt', 'nichtGefunden'] as const;

const REITER = '[clip-path:polygon(0.75rem_0,calc(100%-0.75rem)_0,100%_100%,0_100%)]';

/**
 * „Aufnehmen“ bei einer Voranmeldung (O-L01): legt die Lernende an, ordnet sie optional einer Gruppe zu und lädt die
 * Eltern ein. Nach der Aufnahme zeigt die Karte den Stand (ohne doppeltes Anlegen). Die Seite prüft Recht und Schalter.
 * Kam die Voranmeldung über „Für diesen Kurs voranmelden“ (F-44), nennt die Karte den Kurs und belegt die erste aktive
 * Gruppe dieses Kurses vor; ohne passende Gruppe bleibt „Später zuordnen“ mit einem Hinweis.
 *
 * Gewählt wird im Karteikasten (Welle 28): je Gruppe ein Fach in ihrer Farbe mit Tag und Uhrzeit, im gewählten steckt die Karte des
 * Kindes. Nach der Aufnahme liegt die fertige Karteikarte da, mit derselben Fliese wie auf der Seite des Kindes.
 */
export async function AufnahmeKarte({
  eingangId,
  stand,
  daten,
  meldung,
  einladungen,
  kontenAn,
  lernendeSehen,
  kurs = null,
}: {
  eingangId: string;
  /** Schon aufgenommen: Name, Einladungen und Elternkonten (`ladeAufnahme`), sonst `null` */
  stand: Awaited<ReturnType<typeof ladeAufnahme>>;
  /** Gewünschter Kurs der Voranmeldung (`eingang.bezug_id`), falls es ihn gibt. */
  kurs?: { id: string; titel: string } | null;
  daten: Record<string, unknown>;
  meldung?: string;
  einladungen?: string;
  kontenAn: boolean;
  lernendeSehen: boolean;
}) {
  const t = await getTranslations('verwaltung.aufnahme');
  const gruppen = await ladeGruppenAuswahl();
  const m = MELDUNGEN.find((x) => x === meldung);
  const anzahl = Number(einladungen ?? 0) || 0;
  const eltern = ([1, 2] as const)
    .map((n) => ({ n, name: String(daten[`eltern${n}Name`] ?? '').trim(), email: String(daten[`eltern${n}Email`] ?? '').trim() }))
    .filter((e) => e.name && e.email);
  const vorbelegt = gruppeFuerKurs(gruppen, kurs?.id) ?? '';
  const zeit = (g: GruppenWahl) => {
    const uhr = [g.uhrzeitVon, g.uhrzeitBis].filter(Boolean).join('–');
    return [wochentageText(g.wochentage, 'de'), uhr && t('uhr', { zeit: uhr })].filter(Boolean).join(' · ');
  };
  // Passende Fächer zuerst; die Farbe hängt am Platz in der Reihe aller Gruppen, nicht am Platz im Kasten
  const passt = (g: GruppenWahl) => kurs !== null && g.kursId === kurs.id;
  const faecher = [
    ...[...gruppen]
      .sort((x, y) => Number(passt(y)) - Number(passt(x)))
      .map((g) => ({ id: g.id, name: g.name, zeile: [zeit(g), passt(g) && t('wunschkurs')].filter(Boolean).join(' · ') })),
    { id: '', name: t('spaeterZuordnen'), zeile: '' },
  ];
  const kind = anzeigenameAus([daten.vorname, daten.nachname].map((x) => String(x ?? '').trim()).join(' '));
  return (
    <section id="aufnahme" aria-labelledby="aufnahme-titel" className={karte}>
      <h2 id="aufnahme-titel" className="text-24">
        {t('titel')}
      </h2>
      {m === 'angelegt' ? (
        <Meldung art="erfolg">{t('meldung.angelegt', { anzahl })}</Meldung>
      ) : m === 'vorhanden' ? (
        <Meldung art="info">{t('meldung.vorhanden')}</Meldung>
      ) : m ? (
        <Meldung art="fehler">{t(`meldung.${m}`)}</Meldung>
      ) : null}
      {kurs && !stand ? <p className="font-bold">{t('kurs', { titel: kurs.titel })}</p> : null}
      {stand ? (
        <>
          <div data-neu={m === 'angelegt' || undefined} className="kartei-karte">
            <ul className="flex flex-wrap items-end gap-x-1">
              {(stand.gruppen.length ? stand.gruppen : [{ id: '', name: t('spaeterZuordnen') }]).map((g) => (
                <li
                  key={g.id}
                  className={cn('flex min-h-11 items-center px-5 text-18 leading-tight font-bold', REITER, gruppenTon(gruppen, g.id))}
                >
                  {g.name}
                </li>
              ))}
            </ul>
            <div className={cn('h-2.5', gruppenTon(gruppen, stand.gruppen[0]?.id))} />
            <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] bg-weiss shadow-s2">
              <span aria-hidden className="relative overflow-clip">
                <Fliese kennung={`konto-${stand.lernendeId}`} className="absolute inset-0 size-full" />
              </span>
              <div className="flex min-w-0 flex-col gap-1.5 p-4">
                <p className="font-display text-24 leading-tight font-bold wrap-anywhere">
                  {t('aufgenommenAls', { name: stand.anzeigename })}
                </p>
                {(['offen', 'angenommen', 'abgelaufen'] as const).map((s) => {
                  const anzahl = stand.einladungen.filter((x) => x.stand === s).length;
                  return anzahl ? <p key={s}>{t(`einladung.${s}`, { anzahl })}</p> : null;
                })}
                <p>{t('standEltern', { anzahl: stand.elternKonten })}</p>
              </div>
            </div>
          </div>
          {lernendeSehen ? (
            <NextLink
              href={`/verwaltung/lernende/${stand.lernendeId}`}
              className="inline-flex min-h-12 items-center gap-2 self-start text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
            >
              {t('zurLernenden')}
              <ArrowRight aria-hidden className="size-5" />
            </NextLink>
          ) : null}
        </>
      ) : (
        <form action={aufnehmen} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={eingangId} />
          <p className="text-16 text-tinte-2">{t('text')}</p>
          <fieldset className="min-w-0" aria-describedby={kurs && !vorbelegt ? 'aufnahme-gruppe-hinweis' : undefined}>
            <legend className="mb-2 font-bold">{t('gruppe')}</legend>
            <div className={cn('px-2', faecher.length > 9 && 'max-h-112 overflow-y-auto')}>
              {faecher.map((f, i) => (
                <label
                  key={f.id}
                  className="kartei-fach group relative block cursor-pointer"
                  style={{ marginInline: `${Math.min(faecher.length - 1 - i, 6) * 0.1875}rem` }}
                >
                  <span aria-hidden className="kartei-zettel mx-5">
                    <span className="min-h-0 overflow-clip">
                      <span className="flex min-h-12 items-center bg-weiss px-4 pb-1 font-display text-20 font-bold shadow-s1">{kind}</span>
                    </span>
                  </span>
                  <span
                    className={cn(
                      'kartei-reiter relative grid min-h-14 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-3 py-2 pr-4 pl-6 text-18 leading-tight font-bold wrap-anywhere',
                      gruppenTon(gruppen, f.id),
                    )}
                  >
                    {f.name}
                    {f.zeile ? <span className="col-start-1 text-16 font-normal tabular-nums">{f.zeile}</span> : null}
                    <input
                      type="radio"
                      name="gruppeId"
                      value={f.id}
                      defaultChecked={f.id === vorbelegt}
                      className="absolute inset-0 size-full cursor-pointer opacity-0"
                    />
                    <span
                      aria-hidden
                      className="col-start-2 row-span-2 row-start-1 grid size-7 place-items-center rounded-pill border-2 border-current"
                    >
                      <Check strokeWidth={3} className="size-5 opacity-0 group-has-checked:opacity-100" />
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <div aria-hidden className="h-6 rounded-b-md bg-gruen-950" />
          </fieldset>
          {kurs && !vorbelegt ? (
            <p id="aufnahme-gruppe-hinweis" className="text-16 text-tinte-2">
              {t('keineGruppeZumKurs')}
            </p>
          ) : null}
          {kontenAn ? (
            eltern.length ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 font-bold">{t('elternEinladen')}</legend>
                {eltern.map((e) => (
                  <label key={e.n} className="grid min-h-12 cursor-pointer raster-symbol content-start gap-x-3">
                    <input
                      type="checkbox"
                      name={`eltern${e.n}`}
                      value="ja"
                      defaultChecked={e.n === 1}
                      className="row-span-2 mt-1 size-5 accent-gruen-700"
                    />
                    <span className="font-bold">{e.name}</span>
                    <span className="text-16 break-all text-tinte-2">{e.email}</span>
                  </label>
                ))}
                <p className="text-16 text-tinte-2">{t('elternHinweis')}</p>
              </fieldset>
            ) : (
              <p className="text-16 text-tinte-2">{t('keineElternAdresse')}</p>
            )
          ) : (
            <Meldung art="info">{t('kontenAus')}</Meldung>
          )}
          <Button type="submit" className="self-start">
            <UserCheck aria-hidden />
            {t('aufnehmen')}
          </Button>
        </form>
      )}
    </section>
  );
}
