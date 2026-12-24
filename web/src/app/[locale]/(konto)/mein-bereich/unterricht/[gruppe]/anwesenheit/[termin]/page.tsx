import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { LeerHinweis } from '@/components/mein-bereich/Bausteine';
import { MeinBereichRahmen } from '@/components/mein-bereich/MeinBereichRahmen';
import { AnwesenheitErfassen, type AnwesenheitsTexte } from '@/components/unterricht/AnwesenheitErfassen';
import { Meldung } from '@/components/verwaltung/Meldung';
import { Link } from '@/i18n/link';
import type { Locale } from '@/i18n/routing';
import { funktionAn } from '@/lib/funktionen';
import { berlinerDatum } from '@/lib/gebetszeiten/naechstes';
import { text } from '@/lib/i18n/inhalt';
import { verlangeMeinBereich } from '@/lib/konto/zugang';
import { datumText, zeitspanne } from '@/lib/lernen/ansicht';
import { anwesenheitsListe, KeinGruppenRecht } from '@/lib/lernen/dienst';
import { ladeGruppenKontext } from '@/lib/rechte/gemeinde';
import { gruppeFuerLeitung, terminDerGruppe } from '@/server/queries/mein-bereich/unterricht';

/** Je Anfrage gerendert, wartet auf die Sitzung (siehe Layout). */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unterricht.meta');
  return { title: t('anwesenheit') };
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Lehrkraft › Anwesenheit (B-23): ein Bildschirm mit einem Stern je Kind; Abmeldungen der Eltern sind als
 * „entschuldigt“ vorbelegt (`anwesenheitsListe`). Nur Leitung der Gruppe; Termin und Gruppe der Adresse müssen
 * zusammengehören, sonst 404.
 */
export default async function AnwesenheitSeite({ params }: PageProps<'/[locale]/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]'>) {
  // Zeit und Sitzung je Anfrage (Cache Components: `new Date()` erst nach `connection()`)
  await connection();
  if (!(await funktionAn('lernplattform'))) notFound();
  const sprache = (await getLocale()) as Locale;
  const k = await verlangeMeinBereich(sprache, ['lehrkraft']);
  const { gruppe: gruppeId, termin: terminId } = await params;
  if (!UUID.test(gruppeId) || !UUID.test(terminId)) notFound();
  const kontext = await ladeGruppenKontext(k.benutzerId);
  const [g, termin, t] = await Promise.all([
    gruppeFuerLeitung(gruppeId, kontext, berlinerDatum(new Date())),
    terminDerGruppe(gruppeId, terminId),
    getTranslations('unterricht'),
  ]);
  if (!g || !termin) notFound();
  const liste = await anwesenheitsListe(terminId, kontext).catch((e: unknown) => {
    if (e instanceof KeinGruppenRecht) return null;
    throw e;
  });
  if (!liste) notFound();
  const name = text(g.name, sprache);
  const datum = [datumText(termin.datum, sprache, 'tag'), zeitspanne(termin.beginn, termin.ende)].filter(Boolean).join(', ');
  const ta = (s: string) => t(`anwesenheit.erfassen.${s}`);
  const texte: AnwesenheitsTexte = {
    titel: ta('titel'),
    antippen: ta('antippen'),
    alleZeigen: ta('alleZeigen'),
    status: {
      anwesend: ta('status.anwesend'),
      verspaetet: ta('status.verspaetet'),
      entschuldigt: ta('status.entschuldigt'),
      fehlt: ta('status.fehlt'),
    },
    fehlmeldung: ta('fehlmeldung'),
    speichern: ta('speichern'),
    gespeichert: ta('gespeichert'),
    fehler: ta('fehler'),
    alleAnwesend: ta('alleAnwesend'),
    // Platzhalter füllt die Insel selbst
    zaehler: t.raw('anwesenheit.erfassen.zaehler') as string,
    eingetragen: t.raw('anwesenheit.erfassen.eingetragen') as string,
  };

  return (
    <MeinBereichRahmen
      konto={k}
      aktuell="unterricht"
      titel={t('anwesenheit.titel')}
      untertitel={t('anwesenheit.untertitel', { gruppe: name, datum })}
      sprachZiel={{ pathname: '/mein-bereich/unterricht/[gruppe]/anwesenheit/[termin]', params: { gruppe: gruppeId, termin: terminId } }}
      // Ein kurzes Zwischenglied: Brotkrumen stehen auf dem Telefon in einer Zeile, nur das Endglied kürzt sich
      zwischen={[{ label: t('meta.gruppe'), ziel: { pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: gruppeId } } }]}
    >
      {termin.ausgefallen ? <Meldung art="info">{t('anwesenheit.ausgefallen')}</Meldung> : null}
      {liste.zeilen.length ? (
        <AnwesenheitErfassen
          terminId={terminId}
          zeilen={liste.zeilen.map(({ lernendeId, name: n, status, erfasst, fehlmeldung }) => ({
            lernendeId,
            name: n,
            status,
            erfasst,
            fehlmeldung,
          }))}
          texte={texte}
          weiter={
            <Link
              // Zum Abschluss der Stunde: Dort steht gleich das neue Häkchen und was noch fehlt
              href={{ pathname: '/mein-bereich/unterricht/[gruppe]', params: { gruppe: gruppeId }, hash: 'abschluss' }}
              className="inline-flex min-h-14 items-center gap-2 text-18 font-bold text-gruen-800 underline decoration-minze decoration-2 underline-offset-6"
            >
              {t('anwesenheit.zurueck')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          }
        />
      ) : (
        <LeerHinweis text={t('anwesenheit.leer')} rahmen />
      )}
    </MeinBereichRahmen>
  );
}
