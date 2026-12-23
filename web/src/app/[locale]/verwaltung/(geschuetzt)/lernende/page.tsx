import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { StandReiter } from '@/components/verwaltung/brief/Faecherwand';
import { DarstellungWahl } from '@/components/verwaltung/lernen/DarstellungWahl';
import { gruppenTon } from '@/components/verwaltung/lernen/gruppenton';
import { LernendeKartei, type Kinderkarte } from '@/components/verwaltung/lernen/LernendeKartei';
import { Statusstern } from '@/components/verwaltung/register/Statusstern';
import { ListenLeer } from '@/components/verwaltung/TabellenRahmen';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { Fliese } from '@/components/website/ornament/Fliese';
import { alterAus } from '@/lib/chat/regeln';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { ladeGruppenAuswahl } from '@/server/queries/verwaltung/gruppen';
import { ladeLernendeListe, lernendeFilterSchema } from '@/server/queries/verwaltung/lernende';

const STATUS = ['aktiv', 'pausiert', 'beendet', 'alle'] as const;

/**
 * Verwaltung › Lernende (H-L02): datensparsamer Karteikasten – Vorname mit Initial, Gruppe, Alter. Personendaten nur in der
 * Detailansicht (entschlüsselt, protokolliert). Lernende entstehen über „Aufnehmen“ bei einer Voranmeldung.
 */
export default async function LernendeVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/lernende'>) {
  await verlangeSeitenRecht('lernende.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const sp = await searchParams;
  const filter = lernendeFilterSchema.parse({ status: sp.status, gruppe: sp.gruppe });
  const [t, tg, liste, gruppen] = await Promise.all([
    getTranslations('verwaltung.lernende'),
    getTranslations('verwaltung.shell'),
    ladeLernendeListe({ ...filter, gruppe: undefined }),
    ladeGruppenAuswahl(),
  ]);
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
    gruppenText: z.gruppen.length ? z.gruppen.map((g) => g.name).join(', ') : t('keineGruppe'),
    ton: gruppenTon(gruppen, z.gruppen[0]?.id),
    fliese: <Fliese kennung={`konto-${z.id}`} className="absolute inset-0 size-full" />,
    zeichen:
      z.eltern || z.konto || z.status !== 'aktiv' ? (
        <span className="mt-1.5 flex flex-col gap-0.5 text-16 leading-snug">
          {z.status === 'aktiv' ? null : (
            <Statusstern ton={z.status === 'pausiert' ? 'warnung' : 'offen'}>{t(`status.${z.status}`)}</Statusstern>
          )}
          {z.eltern ? <Statusstern ton="gut">{t('elternVerbunden')}</Statusstern> : null}
          {z.konto ? <Statusstern ton="gut">{t('kinderzugangJa')}</Statusstern> : null}
        </span>
      ) : null,
  }));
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
        einleitung={t('einleitung')}
        aktion={<DarstellungWahl aktiv="liste" />}
      />
      <StandReiter
        titel={t('ansichten')}
        reiter={STATUS.map((x) => ({ schluessel: x, label: t(`statusFilter.${x}`), href: href(x), aktiv: filter.status === x }))}
      />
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
    </>
  );
}
