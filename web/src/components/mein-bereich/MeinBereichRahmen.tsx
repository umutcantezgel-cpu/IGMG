import {
  ArrowRight,
  Bell,
  BookMarked,
  HandHelping,
  House,
  LibraryBig,
  type LucideIcon,
  Mail,
  PanelsTopLeft,
  Presentation,
  Route,
  UserCog,
  Users,
  UsersRound,
} from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { AbmeldenKnopf } from '@/components/konto/AbmeldenKnopf';
import { KontoHuelle } from '@/components/konto/KontoHuelle';
import type { PfadEintrag } from '@/components/website/Breadcrumbs';
import { pfadFuer, type Ziel } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { elternpost } from '@/lib/chat/dienst';
import { funktionAn } from '@/lib/funktionen';
import { kindDarfPush } from '@/lib/push/abo';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import {
  bereicheFuer,
  leistenFaecher,
  type BereichEintrag,
  type BereichFunktion,
  type BereichLage,
  type BereichSchluessel,
} from './eintraege';
import { TEXTLINK } from './Bausteine';
import { BereichLeiste } from './BereichLeiste';
import { Bereichskopf, Kopfnische } from './Bereichskopf';
import { MerkeLernweg } from './Lernwegrueckweg';
import { Sternmarke } from './Sternmarke';
import { NeuesHinweis } from './NeuesHinweis';

const BEREICH_ICON: Record<BereichSchluessel, LucideIcon> = {
  start: House,
  kinder: Users,
  nachrichten: Mail,
  unterricht: Presentation,
  lernweg: Route,
  gruppe: UsersRound,
  hatim: LibraryBig,
  ehrenamt: HandHelping,
  lesezeichen: BookMarked,
  benachrichtigungen: Bell,
  konto: UserCog,
};

/**
 * Lage für die Navigation: ausgeschaltete Funktionen (ADR 0035), Push-Freigabe eines Kinderkontos (ADR 0034), die eigene
 * Gruppe eines Schülers (Ziel „Meine Gruppe“) und der Elternkanal (Ziel „Nachrichten“). Der Gruppenkontext und die Kanäle
 * sind je Anfrage zwischengespeichert.
 */
async function bereichLage(konto: Konto): Promise<BereichLage> {
  const funktionen: BereichFunktion[] = ['lernplattform', 'push', 'ehrenamt', 'hatim'];
  const an = await Promise.all(funktionen.map((f) => funktionAn(f)));
  const aus = funktionen.filter((_, i) => !an[i]);
  const hat = (r: Konto['gemeindeRollen'][number]) => konto.gemeindeRollen.includes(r) && !aus.includes('lernplattform');
  const [kindPush, kontext, kanal] = await Promise.all([
    konto.istKind ? kindDarfPush(konto.benutzerId) : Promise.resolve(false),
    hat('schueler') ? ladeGruppenKontext(konto.benutzerId) : null,
    hat('eltern') && (await funktionAn('chat')) ? ladeGruppenKontext(konto.benutzerId).then(elternpost) : [],
  ]);
  const eigene = kontext ? [...kontext.eigeneGruppen][0] : undefined;
  return {
    aus,
    kindPush,
    gruppe: kontext ? (eigene ? { pathname: '/mein-bereich/gruppen/[id]', params: { id: eigene } } : null) : undefined,
    post: kanal[0] && { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: kanal[0].gruppeId }, query: { kanal: 'eltern' } },
  };
}

/** Ziel der Gruppen-Hinweise (F-38): Unterricht (Lehrkraft), Kinder (Eltern), eigene Gruppe (Schüler), sonst die Übersicht. */
function gruppenZiel(eintraege: BereichEintrag[], sprache: Locale): string {
  const e = (['unterricht', 'kinder', 'gruppe'] as const)
    .map((s) => eintraege.find((x) => x.schluessel === s && x.gebaut && x.ziel))
    .find(Boolean);
  return pfadFuer(e?.ziel ?? '/mein-bereich', sprache);
}

/**
 * Hülle von „Mein Bereich“ (ADR 0026): Kopf und Fuß der Website, Bereichskopf mit dem einen Rückweg und dem Gegenstand des
 * Bereichs, die Navigation je Kontoart (`BereichLeiste`: ab 1024 px Seitenleiste mit Kontokarte, darunter feste Leiste am unteren
 * Rand mit höchstens fünf Fächern) und der Inhalt. Brotkrumen gibt es hier nicht: Der Rückweg genügt. Noch nicht gebaute
 * Bereiche stehen in der Seitenleiste als „bald verfügbar“ (ohne Link). Der Kopf zeigt das angemeldete Konto statt „Anmelden“.
 */
export async function MeinBereichRahmen({
  konto,
  aktuell,
  titel,
  untertitel,
  sprachZiel,
  zwischen = [],
  ohneKanal,
  kopf,
  marke,
  children,
}: {
  konto: Konto;
  aktuell: BereichSchluessel;
  titel: string;
  untertitel?: string;
  sprachZiel: Ziel;
  /** Seiten zwischen „Mein Bereich“ und dieser (z. B. Unterricht › Gruppe): Die letzte ist der Rückweg im Bereichskopf. */
  zwischen?: PfadEintrag[];
  /** Chat-Seite: Kanal, den die Person gerade liest – der Hinweis „Neues“ zählt ihn nicht mit (F-38). */
  ohneKanal?: string;
  /** Eigene Bühne mit der h1 (`titel`) statt des Bereichskopfs. */
  kopf?: ReactNode;
  /** Zeichen im Bereichskopf statt der Nische, z. B. die Sternmarke eines Kindes. */
  marke?: ReactNode;
  children: ReactNode;
}) {
  const sprache = (await getLocale()) as Locale;
  const [t, lage] = await Promise.all([getTranslations('meinBereich'), bereichLage(konto)]);
  const eintraege = bereicheFuer(konto.gemeindeRollen, konto.istKind, lage);
  const zurueck = zwischen.findLast((z) => z.ziel);
  const inLeiste = leistenFaecher(eintraege, aktuell);
  // Wer einen Lernweg hat, kommt von jeder Seite dorthin zurück
  const lernweg = eintraege.some((e) => e.schluessel === 'lernweg');
  // Telefon: was in der Leiste keinen Platz hat, steht unten auf der Übersicht
  const uebrige =
    aktuell === 'start'
      ? [
          ...eintraege.flatMap((e) =>
            e.gebaut && e.ziel && !inLeiste.has(e.schluessel) ? [{ name: t(`nav.${e.schluessel}`), href: pfadFuer(e.ziel, sprache) }] : [],
          ),
          ...(konto.verwaltungsRollen.length ? [{ name: t('nav.verwaltung'), href: '/verwaltung' }] : []),
        ]
      : [];
  const kontoarten = [
    ...konto.gemeindeRollen.map((r) => t(`kontoart.${r}`)),
    ...(konto.verwaltungsRollen.length ? [t('kontoart.verwaltung')] : []),
  ];
  const tn = await getTranslations('meinBereich.neues');
  const gruppen = gruppenZiel(eintraege, sprache);
  // Neues im Chat führt Eltern gleich in den Kanal
  const chat = !konto.gemeindeRollen.includes('lehrkraft') && lage.post ? pfadFuer(lage.post, sprache) : gruppen;
  const zeile = (thema: 'chat' | 'unterricht' | 'ankuendigung') => ({ eins: tn(`${thema}.eins`), mehr: tn.raw(`${thema}.mehr`) as string });

  return (
    <KontoHuelle seite="mein-bereich" sprachZiel={sprachZiel} konto={konto}>
      {kopf ?? (
        <Bereichskopf
          titel={titel}
          untertitel={untertitel}
          zurueck={{ label: zurueck?.label ?? t(lernweg ? 'zumLernweg' : 'kennung'), ziel: zurueck?.ziel ?? '/mein-bereich' }}
          marke={marke ?? <Kopfnische schluessel={aktuell} />}
        />
      )}
      <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-6 pb-abschnitt md:gap-8 md:px-8 md:pt-10 lg:raster-seitenleiste lg:gap-12 print:block">
        <aside className="max-lg:contents lg:sticky lg:top-6 lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:self-start print:hidden">
          <div className="hidden items-center gap-3 pb-2 lg:flex">
            <Sternmarke name={konto.anzeigename} className="size-16 text-24" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-bold">{konto.anzeigename}</span>
              <span className="text-16 text-tinte-2">{kontoarten.join(' · ')}</span>
            </span>
          </div>
          <BereichLeiste label={t('nav.label')}>
            <ul>
              {eintraege.map((e) => {
                const Icon = BEREICH_ICON[e.schluessel];
                const hier = e.schluessel === aktuell;
                if (!e.gebaut || !e.ziel) {
                  return (
                    <li key={e.schluessel} className="max-lg:hidden">
                      <span className="flex min-h-12 items-center gap-3 rounded-pill px-4 text-18 text-tinte-3">
                        <Icon aria-hidden className="size-5 shrink-0" />
                        <span className="flex-1">{t(`nav.${e.schluessel}`)}</span>
                        <span className="rounded-pill bg-sand px-2 py-0.5 text-16 text-tinte-2">{t('nav.bald')}</span>
                      </span>
                    </li>
                  );
                }
                const kurz = t(`nav.kurz.${e.schluessel}`);
                return (
                  <li key={e.schluessel} className={inLeiste.has(e.schluessel) ? undefined : 'max-lg:hidden'}>
                    <NextLink
                      href={pfadFuer(e.ziel, sprache)}
                      prefetch={false}
                      aria-current={hier ? 'page' : undefined}
                      className="leistenfach druck"
                    >
                      <span aria-hidden className="leistenzeichen max-lg:sternform">
                        <Icon />
                      </span>
                      <span className="max-lg:hidden">{t(`nav.${e.schluessel}`)}</span>
                      <span className="lg:hidden">{kurz}</span>
                    </NextLink>
                  </li>
                );
              })}
              {konto.verwaltungsRollen.length ? (
                <li className="mt-2 border-t-2 border-tinte pt-2 max-lg:hidden">
                  <NextLink href="/verwaltung" prefetch={false} className="leistenfach druck">
                    <span aria-hidden className="leistenzeichen max-lg:sternform">
                      <PanelsTopLeft />
                    </span>
                    {t('nav.verwaltung')}
                  </NextLink>
                </li>
              ) : null}
            </ul>
          </BereichLeiste>
          <div className="hidden border-t-2 border-tinte pt-2 lg:block">
            <AbmeldenKnopf sprache={sprache} text={t('nav.abmelden')} variante="zeile" />
          </div>
        </aside>
        <div data-mein-inhalt="" className="flex min-w-0 flex-col gap-10 md:gap-12">
          {children}
          <div className="flex flex-col items-start gap-4 lg:hidden print:hidden">
            {uebrige.length ? (
              <ul className="flex flex-wrap gap-x-8">
                {uebrige.map(({ name, href }) => (
                  <li key={href}>
                    <NextLink href={href} prefetch={false} className={TEXTLINK}>
                      {name}
                      <ArrowRight aria-hidden className="size-5 shrink-0" />
                    </NextLink>
                  </li>
                ))}
              </ul>
            ) : null}
            <AbmeldenKnopf sprache={sprache} text={t('nav.abmelden')} />
          </div>
        </div>
      </div>
      <MerkeLernweg an={lernweg} />
      {/* Rückfall für Benachrichtigungen (ADR 0034 Nr. 6): Hinweis „Neues“, solange die Seite sichtbar ist */}
      <NeuesHinweis
        texte={{
          titel: konto.istKind ? tn('titelKind') : tn('titel'),
          schliessen: tn('schliessen'),
          chat: zeile('chat'),
          unterricht: zeile('unterricht'),
          ankuendigung: zeile('ankuendigung'),
        }}
        ziele={{ chat, unterricht: gruppen, ankuendigung: pfadFuer('/nachrichten', sprache) }}
        sprache={sprache}
        ohneKanal={ohneKanal}
      />
    </KontoHuelle>
  );
}
