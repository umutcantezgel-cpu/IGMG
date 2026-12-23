import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Werkstatt, type WerkstattTexte } from '@/components/verwaltung/aushang/Werkstatt';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { type Angaben, type BlattSprache, type Glasur, SPRACHEN, tagUndMonat } from '@/lib/aushang/angaben';
import { datumKurz, zeitspanne } from '@/lib/i18n/format';
import { ohnePlatzhalter } from '@/lib/inhalt/platzhalter';
import { organisationsFilter, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { lokalesDatum, naechstesVorkommen, wiederholungsart } from '@/lib/termine';
import { oeffentlicheAdresse } from '@/lib/umgebung';
import { ladeVeranstaltungFuerVerwaltung, ladeVerwaltungsListe } from '@/server/queries/verwaltung/veranstaltungen';

const LEER: Angaben = {
  format: 'aushang',
  vorlage: 'kante',
  glasur: 'zypresse',
  sprache: 'de',
  kennung: 'igmg-wetzlar',
  datum: '',
  pfad: '',
  titel: '',
  zweit: '',
  tagzeile: '',
  zeit: '',
  ort: '',
  zusatz: '',
};
const GLASUR_JE_ORGANISATION: Record<string, Glasur> = { gt: 'salbei', kgt: 'koralle', kt: 'nacht', at: 'nacht' };

/**
 * Verwaltung › Aushänge & Bilder (ADR 0055): Aus einem Termin wird ein A4-Aushang, ein Beitrag oder ein Story-Bild in der
 * Gestaltung der Website. Gespeichert wird nichts; Platzhalter der Gemeinde „[…]“ kommen nicht aufs Blatt.
 */
export default async function AushangSeite({ searchParams }: PageProps<'/[locale]/verwaltung/aushang'>) {
  const k = await verlangeSeitenRecht('veranstaltung.lesen');
  const [{ termin }, t, tg, ts] = await Promise.all([
    searchParams,
    getTranslations('verwaltung.aushang'),
    getTranslations('verwaltung.shell'),
    getTranslations('verwaltung.aushang.jedeWoche'),
  ]);
  const filter = organisationsFilter(k.rollen, 'veranstaltung.lesen');
  const termine = (await ladeVerwaltungsListe(false, filter)).filter((z) => !z.vergangen && z.status === 'veroeffentlicht');
  const wahl = termin === 'frei' ? undefined : (termine.find((z) => z.id === termin) ?? termine[0]);
  const z = wahl ? await ladeVeranstaltungFuerVerwaltung(wahl.id) : null;

  let start = LEER;
  const jeSprache: Partial<Record<BlattSprache, Partial<Angaben>>> = {};
  if (z) {
    const regel = { beginn: z.beginn, ende: z.ende, wiederholung: z.wiederholung, ausnahmen: z.ausnahmen };
    const n = naechstesVorkommen(regel, new Date()) ?? { beginn: z.beginn, ende: z.ende };
    const datum = lokalesDatum(n.beginn);
    const art = wiederholungsart(regel);
    const woechentlich = art.art === 'woechentlich' && art.wochentage.length === 1 && art.intervall === 1;
    for (const s of SPRACHEN) {
      const titel = ohnePlatzhalter(z.titel[s] ?? z.titel.de);
      const andere = s === 'de' ? z.titel.tr : z.titel.de;
      jeSprache[s] = {
        titel,
        zweit: andere && andere !== titel ? ohnePlatzhalter(andere) : '',
        tagzeile: woechentlich ? ts(s, { tag: tagUndMonat(datum, s)?.wochentag ?? '' }) : '',
        zeit: z.ganztaegig ? '' : zeitspanne(n.beginn, n.ende, s),
        ort: ohnePlatzhalter(z.ort?.[s] ?? z.ort?.de),
      };
    }
    start = {
      ...LEER,
      ...jeSprache.de,
      kennung: z.slug,
      glasur: GLASUR_JE_ORGANISATION[z.organisation ?? ''] ?? 'zypresse',
      datum: woechentlich ? '' : datum,
      pfad: `/veranstaltungen/${z.slug}`,
    };
  }

  const texte = Object.fromEntries(
    (
      [
        'format',
        'vorlage',
        'glasur',
        'sprache',
        'fliesen',
        'texte',
        'tagzeileHinweis',
        'qr',
        'drucken',
        'speichern',
        'teilen',
        'laeuft',
        'fehler',
        'beispielTitel',
      ] as const
    ).map((s) => [s, t(s)]),
  );
  return (
    <div className="flex flex-col gap-8">
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('einleitung')} />
      <form method="get" className="flex flex-wrap items-end gap-3 border-t-2 border-tinte pt-5">
        <div className="flex min-w-0 grow flex-col gap-1.5 sm:max-w-120">
          <label htmlFor="aushang-termin" className="font-bold">
            {t('termin')}
          </label>
          <select
            id="aushang-termin"
            name="termin"
            defaultValue={z?.id ?? 'frei'}
            className="min-h-12 w-full min-w-0 rounded-md border-2 border-rand bg-weiss px-4 text-18"
          >
            {termine.map((x) => (
              <option key={x.id} value={x.id}>
                {`${datumKurz(x.beginn, 'de')} · ${x.titel}`}
              </option>
            ))}
            <option value="frei">{t('terminFrei')}</option>
          </select>
        </div>
        <Button type="submit">{t('uebernehmen')}</Button>
      </form>
      <Werkstatt
        key={z?.id ?? 'frei'}
        start={start}
        titelJeSprache={jeSprache}
        adresse={oeffentlicheAdresse(process.env)}
        texte={
          {
            ...texte,
            vorschau: t.raw('vorschau') as string,
            formate: t.raw('formate') as WerkstattTexte['formate'],
            vorlagen: t.raw('vorlagen') as WerkstattTexte['vorlagen'],
            glasuren: t.raw('glasuren') as WerkstattTexte['glasuren'],
            sprachen: t.raw('sprachen') as WerkstattTexte['sprachen'],
            feld: t.raw('feld') as WerkstattTexte['feld'],
          } as WerkstattTexte
        }
      />
    </div>
  );
}
