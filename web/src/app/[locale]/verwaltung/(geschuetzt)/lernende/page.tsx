import { KeyRound, UsersRound } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { DarstellungWahl } from '@/components/verwaltung/lernen/DarstellungWahl';
import { gruppenTon } from '@/components/verwaltung/lernen/gruppenton';
import { LernendeKartei, type Kinderkarte } from '@/components/verwaltung/lernen/LernendeKartei';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Fliese } from '@/components/website/ornament/Fliese';
import { alterAus } from '@/lib/chat/regeln';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeGruppenAuswahl } from '@/server/queries/verwaltung/gruppen';
import { ladeLernendeListe, lernendeFilterSchema } from '@/server/queries/verwaltung/lernende';

/** Ein Register ist nur eines, wenn Ç, Ö, Ş und İ an ihrem Platz stehen */
const nachNamen = new Intl.Collator('tr', { sensitivity: 'base', numeric: true });
/** In der Zeile ohne den Vermerk „[Beispielgruppe]“: Er steht schon auf dem Reiter der Gruppe */
const kurz = (name: string) => name.replace(/^\[[^\]]*\]\s*/, '') || name;
const STATUS = ['aktiv', 'pausiert', 'beendet', 'alle'] as const;

/**
 * Verwaltung › Lernende (H-L02): datensparsames Namensregister im Karteikasten – Vorname mit Initial, Alter, Gruppe. Personendaten nur in der
 * Detailansicht (entschlüsselt, protokolliert). Lernende entstehen über „Aufnehmen“ bei einer Voranmeldung.
 */
export default async function LernendeVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/lernende'>) {
  await verlangeSeitenRecht('lernende.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const sp = await searchParams;
  const filter = lernendeFilterSchema.parse({ status: sp.status, gruppe: sp.gruppe });
  const [t, tg, ungeordnet, gruppen] = await Promise.all([
    getTranslations('verwaltung.lernende'),
    getTranslations('verwaltung.shell'),
    ladeLernendeListe({ ...filter, gruppe: undefined }),
    ladeGruppenAuswahl(),
  ]);
  const liste = ungeordnet.toSorted((a, b) => nachNamen.compare(a.anzeigename, b.anzeigename));
  const heute = berlinerDatum(new Date());
  const inReihe = new Set(liste.flatMap((z) => z.gruppen.map((g) => g.id)));
  const reiter = [
    { id: '', name: t('alleGruppen'), ton: 'bg-gruen-950 text-weiss' },
    ...gruppen.filter((g) => inReihe.has(g.id)).map((g) => ({ id: g.id, name: g.name, ton: gruppenTon(gruppen, g.id) })),
  ];
  const karten: Kinderkarte[] = liste.map((z) => ({
    id: z.id,
    name: z.anzeigename,
    alter: z.sechzehnAm ? t('alter', { alter: alterAus(z.sechzehnAm, heute) }) : t('alterUnbekannt'),
    gruppen: z.gruppen.map((g) => g.id),
    gruppenText: z.gruppen.length ? z.gruppen.map((g) => kurz(g.name)).join(', ') : t('keineGruppe'),
    ton: gruppenTon(gruppen, z.gruppen[0]?.id),
    fliese: <Fliese kennung={`konto-${z.id}`} className="absolute inset-0 size-full" />,
    stand: filter.status === 'alle' && z.status !== 'aktiv' ? t(`status.${z.status}`) : undefined,
    zeichen:
      z.eltern || z.konto ? (
        <span className="flex flex-none items-center gap-2 pl-2 text-gruen-800">
          {z.eltern ? <UsersRound role="img" aria-label={t('elternVerbunden')} className="size-5" /> : null}
          {z.konto ? <KeyRound role="img" aria-label={t('kinderzugangJa')} className="size-5" /> : null}
        </span>
      ) : null,
  }));
  const zeichen = liste.some((z) => z.eltern || z.konto);
  const href = (status: string) => {
    const q = new URLSearchParams();
    if (status !== 'aktiv') q.set('status', status);
    return `/verwaltung/lernende${q.size ? `?${q}` : ''}`;
  };

  return (
    <>
      <VerwaltungsKopf
        titel={t('titel')}
        kennung={tg('gruppe.inhalte')}
        aktion={
          <div className="max-md:hidden">
            <DarstellungWahl aktiv="liste" />
          </div>
        }
      />
      {/* Am Telefon enger: Acht Namen stehen im ersten Bild */}
      <div className="max-md:-my-5">
        <StandReiter
          titel={t('ansichten')}
          reiter={STATUS.map((x) => ({ schluessel: x, label: t(`statusFilter.${x}`), href: href(x), aktiv: filter.status === x }))}
        />
      </div>
      {liste.length === 0 ? (
        <ListenLeer
          text={t('leer')}
          aktion={
            <Button asChild variant="outline">
              <NextLink href="/verwaltung/eingaenge?art=voranmeldung">{t('zuVoranmeldungen')}</NextLink>
            </Button>
          }
        />
      ) : (
        <LernendeKartei
          key={filter.status}
          karten={karten}
          reiter={reiter}
          start={filter.gruppe && inReihe.has(filter.gruppe) ? filter.gruppe : ''}
          texte={{
            reiter: t('gruppeFilter'),
            alle: t('alleGruppen'),
            suche: t('suche'),
            leeren: t('sucheLeeren'),
            nichts: t('sucheLeer'),
            anzahl: Object.fromEntries(Array.from({ length: karten.length + 1 }, (_, i) => [i, t('anzahl', { anzahl: i })])),
          }}
        />
      )}
      <div className="flex flex-col gap-4 text-16 text-tinte-2">
        {zeichen ? (
          <ul aria-hidden className="flex flex-wrap gap-x-6 gap-y-1">
            <li className="flex items-center gap-2">
              <UsersRound className="size-5 text-gruen-800" />
              {t('elternVerbunden')}
            </li>
            <li className="flex items-center gap-2">
              <KeyRound className="size-5 text-gruen-800" />
              {t('kinderzugangJa')}
            </li>
          </ul>
        ) : null}
        <p className="max-w-lese">{t('einleitung')}</p>
        {/* Am Telefon zuerst die Namen: Der Weg zur Tabelle steht hier statt im Kopf */}
        <div className="md:hidden">
          <DarstellungWahl aktiv="liste" />
        </div>
      </div>
    </>
  );
}
