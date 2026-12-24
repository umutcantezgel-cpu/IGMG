import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/website/PageHeader';
import { Seitenrahmen } from '@/components/website/Seitenrahmen';
import { DachverbandAbschnitt } from '@/components/website/dachverband/DachverbandAbschnitt';
import { Ankuendigungen } from '@/components/website/nachrichten/Ankuendigungen';
import { NachrichtBuehne, Nachrichtenwand } from '@/components/website/nachrichten/Aufmacher';
import { NachrichtenRegister } from '@/components/website/nachrichten/NachrichtenRegister';
import { NachrichtenFilter } from '@/components/website/nachrichten/NachrichtenFilter';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { metadatenFuer } from '@/lib/seo/metadaten';
import { heuteBerlin } from '@/lib/zeit/heute';
import { ladeNachrichten, nurFrische } from '@/server/queries/nachrichten';

export const ensureStatic = 'navigation';

/** Filter-Kategorien in Design-Reihenfolge (News.dc.html CATS). Die Schlüssel sind die Werte des Enums nachricht_kategorie. */
const KATEGORIEN = ['ankuendigung', 'gemeinde', 'veranstaltung', 'bildung', 'religioes', 'soziales'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('seo.nachrichten');
  return metadatenFuer({ pfad: '/nachrichten', titel: t('titel'), beschreibung: t('beschreibung') });
}

/**
 * Nachrichten (ADR 0055): Ankündigungen, der neueste Beitrag randlos direkt unter dem Himmel, drei weitere als Fliesenwand, solange
 * sie frisch sind (Welle 22, C6); danach der Kategoriefilter und das Register mit haftender Jahreszahl, in dem alles andere steht;
 * zum Schluss „Aus dem Dachverband“ (Marktstart P3, nur Links zur IGMG).
 */
export default async function NachrichtenSeite() {
  const sprache = (await getLocale()) as Locale;
  const t = await getTranslations('nachrichten');
  const tp = await getTranslations('kopf');
  const tn = await getTranslations('nachricht');
  const [liste, heute] = await Promise.all([ladeNachrichten(), heuteBerlin()]);
  const zaehler: Record<string, number> = { alle: liste.length };
  for (const n of liste) zaehler[n.kategorie] = (zaehler[n.kategorie] ?? 0) + 1;
  const chips = [{ schluessel: 'alle', label: t('alle') }, ...KATEGORIEN.map((k) => ({ schluessel: k, label: t(`kategorien.${k}`) }))].map(
    (c) => {
      const anzahl = zaehler[c.schluessel] ?? 0;
      return { ...c, anzahl, zaehl: t('anzahl', { anzahl }) };
    },
  );
  const [erste, ...uebrige] = liste;
  // Fliesenwand nur mit drei frischen Beiträgen; sonst stehen alle übrigen im Register (die Liste ist nach Datum sortiert)
  const frisch = nurFrische(uebrige, heute.datum);
  const kacheln = frisch.length >= 3 ? frisch.slice(0, 3) : [];
  const register = uebrige.filter((n) => !kacheln.includes(n));
  return (
    <Seitenrahmen bereich="moschee" seite="nachrichten" sprachZiel="/nachrichten" pfad={[{ label: t('titel') }]}>
      <PageHeader seite="nachrichten" kennung={tp('moschee')} titel={t('titel')} untertitel={t('untertitel')} />
      <Ankuendigungen sprache={sprache} />
      {erste ? (
        <div className="flex flex-col gap-12 md:gap-16">
          <NachrichtBuehne n={erste} sprache={sprache} />
          {kacheln.length ? <Nachrichtenwand liste={kacheln} sprache={sprache} /> : null}
        </div>
      ) : null}
      <div className="py-abschnitt">
        <NachrichtenFilter
          kategorien={chips}
          texte={{
            gruppe: t('gruppe'),
            alle: t('alle'),
            leerTitel: t('leerTitel'),
          }}
          leerSchritt={
            <Link
              href="/"
              className="inline-flex min-h-14 druck items-center gap-2 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
            >
              {tn('zurueck')}
            </Link>
          }
          kinder={register.length ? <NachrichtenRegister liste={register} sprache={sprache} /> : null}
          kinderGefiltert={Object.fromEntries(
            KATEGORIEN.filter((k) => zaehler[k]).map((k) => [
              k,
              <NachrichtenRegister key={k} liste={liste.filter((n) => n.kategorie === k)} sprache={sprache} />,
            ]),
          )}
        />
      </div>
      <div className="bg-sand">
        <div className="mx-auto max-w-(--container-inhalt) px-4 pt-abschnitt pb-8 md:px-8">
          <DachverbandAbschnitt variante="nachrichten" sprache={sprache} />
        </div>
      </div>
    </Seitenrahmen>
  );
}
