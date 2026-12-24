import { ArrowRight, MessagesSquare, Users } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { Abschnitt } from '@/components/mein-bereich/Abschnitt';
import { KNOPF_PRIMAER, KNOPF_SEKUNDAER, Pille } from '@/components/mein-bereich/Bausteine';
import type { BereichSchluessel } from '@/components/mein-bereich/eintraege';
import { Klassentafel } from '@/components/mein-bereich/Klassentafel';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum, uhrzeitBerlin } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { kanaeleFuer, localeFuer, wochentageText, zeitspanne } from '@/lib/lernen/ansicht';
import { tagPlus, wochentag } from '@/lib/lernen/termine';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { gruppeAnsicht } from '@/server/queries/mein-bereich/gruppe';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('gruppe') };
}

/**
 * Meine Gruppe (AUFTRAG 3.5): die Klassentafel mit nächstem Unterricht, Ort und Terminen danach, Leitung (Vorname + Initial, S-14) und der Weg in den Chat –
 * Gruppenkanal für Schüler und Leitung, Elternkanal für Eltern und Leitung (S-01). Sichtbar für Mitglieder, Eltern eines
 * Mitglieds und die Leitung (`gruppe.sehen`), sonst 404. Kinder werden geduzt.
 */
export default async function GruppenSeite({ params }: PageProps<'/[locale]/mein-bereich/gruppen/[id]'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache);
  const { id } = await params;
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const heute = berlinerDatum(new Date());
  const [g, chatAn, t, tu] = await Promise.all([
    gruppeAnsicht(id, kontext, heute, uhrzeitBerlin(new Date())),
    funktionAn('chat'),
    getTranslations('gruppenSeite'),
    getTranslations('unterricht'),
  ]);
  if (!g) notFound();
  const name = text(g.name, sprache);
  const leitung = kontext.leitung.has(g.id);
  const schueler = kontext.eigeneGruppen.has(g.id);
  const eigeneKinder = [...kontext.kinder.entries()].filter(([, gruppen]) => gruppen.has(g.id)).map(([kind]) => kind);
  const duzen = schueler && !leitung && !eigeneKinder.length;
  const anrede = duzen ? 'du' : 'sie';
  const aktuell: BereichSchluessel = leitung && k.gemeindeRollen.includes('lehrkraft') ? 'unterricht' : schueler ? 'gruppe' : 'kinder';
  const kanaele = chatAn ? kanaeleFuer(kontext, g.id) : [];
  const tage = wochentageText(g.wochentage, sprache);
  const uhrzeit = zeitspanne(g.uhrzeitVon, g.uhrzeitBis);
  const zeiten = [tage, uhrzeit].filter(Boolean).join(' · ');
  const naechster = g.termine.find((x) => !x.ausgefallen);
  // Weicht der nächste Unterricht von der Serie ab, stehen die üblichen Zeiten dabei
  const anders = naechster && !(g.wochentage.includes(wochentag(naechster.datum)) && naechster.beginn === g.uhrzeitVon);
  const mittag = (tag: string) => new Date(`${tag}T12:00:00Z`);
  const tagesname = new Intl.DateTimeFormat(localeFuer(sprache), { weekday: 'long', timeZone: 'UTC' });
  const monatstag = new Intl.DateTimeFormat(localeFuer(sprache), { day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell={aktuell}
      titel={name}
      untertitel={zeiten || undefined}
      sprachZiel={{ pathname: '/mein-bereich/gruppen/[id]', params: { id: g.id } }}
    >
      <Klassentafel
        titel={t('tafelTitel')}
        danachTitel={t('danach')}
        ausgefallen={t('ausgefallen')}
        wo={t('wo')}
        leer={t(`${anrede}.termineLeer`)}
        sonst={anders && zeiten ? t('sonst', { zeiten }) : undefined}
        ort={g.ort}
        termine={g.termine.map((x) => ({
          id: x.id,
          tag: x.datum === heute ? t('heute') : x.datum === tagPlus(heute, 1) ? t('morgen') : tagesname.format(mittag(x.datum)),
          datum: monatstag.format(mittag(x.datum)),
          ziffer: String(Number(x.datum.slice(8, 10))),
          iso: x.datum,
          zeit: zeitspanne(x.beginn, x.ende),
          ausgefallen: x.ausgefallen,
        }))}
      >
        {leitung && k.gemeindeRollen.includes('lehrkraft') ? (
          <Link
            href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: g.id } }}
            prefetch={false}
            className="mt-auto inline-flex min-h-12 items-center gap-2 self-start font-bold text-weiss underline decoration-gold decoration-2 underline-offset-6 outline-weiss hover:text-gold"
          >
            {tu('titel')}: {name}
            <ArrowRight aria-hidden className="size-5 shrink-0" />
          </Link>
        ) : null}
      </Klassentafel>

      <div className="grid gap-x-10 gap-y-8 xl:grid-cols-5">
        {chatAn && kanaele.length ? (
          <div className="min-w-0 xl:col-span-3">
            <Abschnitt
              id="chat"
              Icon={MessagesSquare}
              titel={t('chatTitel')}
              text={g.chatModus === 'aus' ? t(`${anrede}.chatAus`) : t(`${anrede}.chatText`)}
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-3">
                  {kanaele.map((kanal, i) => (
                    <Link
                      key={kanal}
                      href={{
                        pathname: '/mein-bereich/gruppen/[id]/chat',
                        params: { id: g.id },
                        ...(kanal === 'eltern' ? { query: { kanal } } : {}),
                      }}
                      prefetch={false}
                      className={i === 0 ? KNOPF_PRIMAER : KNOPF_SEKUNDAER}
                    >
                      <MessagesSquare aria-hidden className="size-5" />
                      {duzen ? t('du.chatOeffnen') : t('sie.chatOeffnen', { kanal: t(`kanal.${kanal}`) })}
                    </Link>
                  ))}
                </div>
                {g.chatModus !== 'aus' ? (
                  <p className="text-16 text-tinte-2">{t('oeffnungszeiten', { von: g.chatVon, bis: g.chatBis })}</p>
                ) : null}
                <p className="text-16 text-tinte-2">{t(`${anrede}.datenschutz`)}</p>
              </div>
            </Abschnitt>
          </div>
        ) : null}
        <div className="min-w-0 xl:col-span-2">
          <Abschnitt id="leitung" Icon={Users} titel={t('leitungTitel')}>
            <ul className="flex flex-col gap-4">
              {g.leitung.map((l, i) => (
                <li key={`${l.name}-${i}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-20">
                  <Sternmarke name={l.name} />
                  <span className="font-bold">{l.name}</span>
                  <Pille>{t(`rolle.${l.rolle}`)}</Pille>
                </li>
              ))}
            </ul>
          </Abschnitt>
        </div>
      </div>
    </MeinBereichRahmen>
  );
}
