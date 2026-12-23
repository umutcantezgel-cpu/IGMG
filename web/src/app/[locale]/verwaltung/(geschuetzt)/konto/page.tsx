import { getTranslations } from 'next-intl/server';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { ErsatzcodesFormular, PasswortFormular } from '@/components/verwaltung/benutzer/KontoFormulare';
import { Registerabschnitt } from '@/components/verwaltung/register/Registerabschnitt';
import { Meldung } from '@/components/verwaltung/Meldung';
import { verlangeSitzung } from '@/lib/rechte/pruefe';

/** Verwaltung › Mein Konto (C12, Blatt V12): eigene Angaben, Rollen, Passwort, Ersatzcodes. */
export default async function MeinKonto({ searchParams }: PageProps<'/[locale]/verwaltung/konto'>) {
  const a = await verlangeSitzung();
  const [t, tr, sp] = await Promise.all([getTranslations('verwaltung.benutzer'), getTranslations('verwaltung.rollen'), searchParams]);
  const tg = await getTranslations('verwaltung.shell');
  return (
    <>
      <VerwaltungsKopf titel={t('konto.titel')} kennung={tg('konto')} einleitung={t('konto.untertitel')} />
      {sp.passwort === 'geaendert' ? <Meldung art="erfolg">{t('konto.passwortGeaendert')}</Meldung> : null}
      <Registerabschnitt id="konto-angaben" titel={t('konto.angaben')}>
        <dl className="grid gap-x-4 gap-y-2 sm:raster-stammdaten-kurz">
          <dt className="font-bold">{t('formular.name')}</dt>
          <dd>{a.name}</dd>
          <dt className="font-bold">{t('formular.email')}</dt>
          <dd className="break-words">{a.email}</dd>
          <dt className="font-bold">{t('konto.rollen')}</dt>
          <dd>
            {a.rollen.map((r) => (r.organisation ? `${tr(r.rolle)} (${t(`organisationen.${r.organisation}`)})` : tr(r.rolle))).join(', ')}
          </dd>
          <dt className="font-bold">{t('konto.zweiFaktor')}</dt>
          <dd>{t('konto.zweiFaktorAktiv')}</dd>
        </dl>
        <p className="text-16 text-tinte-2">{t('konto.aenderungHinweis')}</p>
      </Registerabschnitt>
      <Registerabschnitt
        id="konto-passwort"
        titel={t('konto.passwortTitel')}
        einleitung={<p className="text-16 text-tinte-2">{t('konto.passwortText')}</p>}
      >
        <PasswortFormular />
      </Registerabschnitt>
      <Registerabschnitt
        id="konto-ersatz"
        titel={t('konto.ersatzTitel')}
        einleitung={<p className="text-16 text-tinte-2">{t('konto.ersatzText')}</p>}
      >
        <ErsatzcodesFormular />
      </Registerabschnitt>
    </>
  );
}
