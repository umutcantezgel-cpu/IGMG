import { CalendarRange, Plus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Kursarten } from '@/components/verwaltung/lernen/Kursarten';
import { feldKlein } from '@/components/verwaltung/lernen/stil';
import { Stufenliste } from '@/components/verwaltung/lernen/Stufenliste';
import { Einstieg } from '@/components/verwaltung/register/Einstieg';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { funktionAn } from '@/lib/funktionen';
import { KURSARTEN } from '@/lib/lernen/verwaltung';
import { darf, verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { stufeAnlegen, stufeUmbenennen } from '@/server/actions/lehrplan';
import { ladeLehrplan } from '@/server/queries/verwaltung/lehrplan';

const MELDUNGEN = ['angelegt', 'umbenannt', 'verschoben'] as const;

/**
 * Verwaltung › Lehrplan (H-L03): Stufen je Kursart (Elifbe, Koran, Tecvid, İlmihal, Hifz) ansehen, anlegen, sortieren
 * und umbenennen (Titel de/tr), eine Kursart je Reiter. Inhalte bleiben Platzhalter in eckigen Klammern, bis Lehrkräfte sie verfassen
 * (religiöse Texte nur mit Freigabe, ADR 0030). Umbenennen ohne Skript über `<details>`. Oben der Einstieg in den
 * Lehrplan-Planer (ADR 0054).
 */
export default async function LehrplanVerwalten({ searchParams }: PageProps<'/[locale]/verwaltung/lehrplan'>) {
  const a = await verlangeSeitenRecht('gruppe.lesen');
  if (!(await funktionAn('lernplattform'))) notFound();
  const sp = await searchParams;
  const [t, tl, tg, tp, plan] = await Promise.all([
    getTranslations('verwaltung.lehrplan'),
    getTranslations('verwaltung.lernen'),
    getTranslations('verwaltung.shell'),
    getTranslations('verwaltung.planer'),
    ladeLehrplan(),
  ]);
  const bearbeiten = darf(a.rollen, 'lehrplan.bearbeiten');
  const meldung = MELDUNGEN.find((m) => m === sp.meldung);
  const markiert = typeof sp.stufe === 'string' ? sp.stufe : null;
  const fehlerKursart = sp.fehler === 'titel' && typeof sp.kursart === 'string' ? sp.kursart : null;

  const umbenennen = (s: (typeof plan)[(typeof KURSARTEN)[number]][number]) => (
    <details className="group min-w-0 md:open:w-96">
      <summary className="inline-flex min-h-12 cursor-pointer list-none items-center rounded-pill border border-rand bg-weiss px-4 font-bold hover:bg-gruen-50">
        {t('umbenennen')}
        <span className="sr-only">: {s.titel.de}</span>
      </summary>
      <form action={stufeUmbenennen} className="mt-3 flex flex-col gap-3 rounded-md border border-linie bg-papier p-4">
        <input type="hidden" name="id" value={s.id} />
        <label className="flex min-w-0 flex-col gap-1 font-bold">
          {t('titelDe')}
          <input name="titelDe" required minLength={2} maxLength={120} defaultValue={s.titel.de} className={feldKlein} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 font-bold">
          {t('titelTr')}
          <input name="titelTr" lang="tr" maxLength={120} defaultValue={s.titel.tr ?? ''} className={feldKlein} />
        </label>
        <Button type="submit" variant="secondary" className="self-start">
          {t('speichern')}
        </Button>
      </form>
    </details>
  );
  /** Inhalt unter einem Reiter: Überschrift, Stufen, neue Stufe */
  const inhalt = (k: (typeof KURSARTEN)[number]) => (
    <>
      <header className="flex flex-col gap-1">
        <h2 id={`kursart-${k}-titel`} className="text-30 leading-tight font-bold">
          {tl(`kursart.${k}`)}
        </h2>
        <span className="text-16 text-tinte-2">{t('anzahl', { anzahl: plan[k].length })}</span>
      </header>
      <div className="flex flex-col gap-4">
        {plan[k].length ? (
          <Stufenliste
            stufen={plan[k].map((s) => ({
              id: s.id,
              titel: { de: s.titel.de, tr: s.titel.tr },
              fortschritte: s.fortschritte,
              umbenennen: umbenennen(s),
            }))}
            bearbeiten={bearbeiten}
            neu={meldung === 'angelegt' && markiert ? markiert : undefined}
          />
        ) : (
          <p>{t('leer')}</p>
        )}
        {bearbeiten ? (
          <form action={stufeAnlegen} className="flex flex-col gap-3 border-t border-linie pt-4">
            <input type="hidden" name="kursart" value={k} />
            <h3 className="font-text text-20 font-bold tracking-normal">{t('neueStufe')}</h3>
            {fehlerKursart === k ? <p className="font-bold text-fehler">{t('fehler.titel')}</p> : null}
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex min-w-0 flex-col gap-1 font-bold">
                {t('titelDe')}
                <input name="titelDe" required minLength={2} maxLength={120} placeholder={t('platzhalterDe')} className={feldKlein} />
              </label>
              <label className="flex min-w-0 flex-col gap-1 font-bold">
                {t('titelTr')}
                <input name="titelTr" lang="tr" maxLength={120} placeholder={t('platzhalterTr')} className={feldKlein} />
              </label>
            </div>
            <p className="text-16 text-tinte-2">{t('hinweisInhalt')}</p>
            <Button type="submit" variant="secondary" className="self-start">
              <Plus aria-hidden />
              {t('anlegen', { kursart: tl(`kursart.${k}`) })}
            </Button>
          </form>
        ) : null}
      </div>
    </>
  );

  return (
    <>
      <VerwaltungsKopf titel={t('titel')} kennung={tg('gruppe.inhalte')} einleitung={t('einleitung')} />
      {meldung ? <Meldung art="erfolg">{t(`meldung.${meldung}`)}</Meldung> : null}
      {sp.fehler === 'titel' ? <Meldung art="fehler">{t('fehler.titel')}</Meldung> : null}
      {!bearbeiten ? <Meldung art="info">{t('nurLesen')}</Meldung> : null}
      {/* Einstieg in den Lehrplan-Planer (ADR 0054): Stufen auf die Termine einer Gruppe ziehen */}
      <Einstieg
        id="planer-einstieg"
        titel={tp('einstieg.titel')}
        text={tp('einstieg.text')}
        href="/verwaltung/lehrplan/planer"
        knopf={tp('einstieg.oeffnen')}
        symbol={CalendarRange}
      />
      <Kursarten
        name={t('kursarten')}
        vorgabe={fehlerKursart ?? KURSARTEN.find((k) => plan[k].some((s) => s.id === markiert))}
        reiter={KURSARTEN.map((k) => ({ schluessel: k, name: tl(`kursart.${k}`), anzahl: plan[k].length, inhalt: inhalt(k) }))}
      />
      <p className="text-16 text-tinte-2">
        {t('fortschrittHinweis')}{' '}
        <NextLink href="/verwaltung/gruppen" className="font-bold underline underline-offset-4">
          {t('zuGruppen')}
        </NextLink>
      </p>
    </>
  );
}
