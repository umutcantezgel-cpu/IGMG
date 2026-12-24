import '@/app/gestaltung/dienstwand.css';
import { ArrowLeft, CalendarCheck, CalendarX, Eye, EyeOff, Trash2, UserMinus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Geraetereihe } from '@/components/ehrenamt/Geraete';
import { Geraetevorrat } from '@/components/ehrenamt/Geraetevorrat';
import { Button } from '@/components/ui/button';
import { DienstFormular } from '@/components/verwaltung/ehrenamt/DienstFormular';
import { Rueckfrage } from '@/components/verwaltung/lernen/Rueckfrage';
import { Meldung } from '@/components/verwaltung/Meldung';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import type { Umfang } from '@/lib/ehrenamt/dienst';
import { SYMBOLE } from '@/lib/ehrenamt/symbole';
import { funktionAn } from '@/lib/funktionen';
import { datumLang, datumOhneWochentag, zeitspanne } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { dienstWerte } from '@/lib/validierung/ehrenamt';
import { vorfuehrung } from '@/lib/vorfuehrung/modus';
import { loescheDienst, setzeAusfall, speichereDienst, trageAus } from '@/server/actions/ehrenamt';
import { ladeDienstFuerVerwaltung, ladeDienstNamen, ladeTerminDerSpeise, ladeTerminTitel } from '@/server/queries/verwaltung/ehrenamt';
import { formularAngaben } from '../formular-angaben';

/**
 * Verwaltung › Dienst: zuerst der Stand an der Wand, dann wer kommt, dann ändern und ausfallen lassen. Namen nur auf ausdrücklichen
 * Klick (`?namen=1`), jeder Abruf steht im Audit-Log.
 */
export default async function DienstBearbeiten({ params, searchParams }: PageProps<'/[locale]/verwaltung/ehrenamt/[id]'>) {
  const a = await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const [{ id }, suche] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await ladeDienstFuerVerwaltung(id);
  if (!d) {
    // Eine Speise hat keine eigene Seite, sie steht auf ihrer Tafel
    const termin = await ladeTerminDerSpeise(id);
    if (termin) redirect(`/verwaltung/ehrenamt/tafel/${termin}`);
    notFound();
  }
  const jetzt = new Date();
  const mitNamen = suche.namen === '1' && d.zusagen > 0;
  const terminId = d.datensatz.veranstaltungId;
  const [t, tg, angaben, namen, terminTitel] = await Promise.all([
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('verwaltung.shell'),
    formularAngaben(a, jetzt),
    mitNamen ? ladeDienstNamen(id, a) : null,
    terminId ? ladeTerminTitel(terminId) : null,
  ]);
  // Ein Termin, der schon vorbei ist, fehlt in der Auswahl der kommenden; beim Speichern soll er trotzdem bleiben
  const termine =
    terminId && !angaben.termine.some((x) => x.wert === terminId)
      ? [{ wert: terminId, label: terminTitel ?? d.termin?.titel ?? '' }, ...angaben.termine]
      : angaben.termine;
  const offen = d.plaetze - d.belegt;
  const kommt = d.beginn > jetzt;
  const bescheid = typeof suche.bescheid === 'string' && /^\d{1,3}$/.test(suche.bescheid) ? Number(suche.bescheid) : 0;

  const frage = (
    art: 'ausfall' | 'loeschen',
    umfang: Umfang,
    texte: { ausloeser: string; titel: string; text: string; bestaetigen: string },
  ) => (
    <Rueckfrage
      aktion={art === 'ausfall' ? setzeAusfall : loescheDienst}
      felder={{ id: d.id, umfang, ...(art === 'ausfall' ? { stand: 'aus' } : {}) }}
      texte={{ ...texte, abbrechen: t('abbrechen') }}
      icon={art === 'ausfall' ? <CalendarX aria-hidden /> : <Trash2 aria-hidden />}
      gefaehrlich
      danach={art === 'ausfall' ? 'dienst-stand' : undefined}
    />
  );
  const doch = (umfang: Umfang, text: string) => (
    <form action={setzeAusfall}>
      <input type="hidden" name="id" value={d.id} />
      <input type="hidden" name="umfang" value={umfang} />
      <input type="hidden" name="stand" value="an" />
      <Button type="submit" variant={umfang === 'einer' ? 'default' : 'outline'}>
        <CalendarCheck aria-hidden />
        {text}
      </Button>
    </form>
  );

  return (
    <>
      <NextLink
        href="/verwaltung/ehrenamt"
        className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('zurueck')}
      </NextLink>
      <Geraetevorrat symbole={SYMBOLE} />
      <VerwaltungsKopf
        titel={d.titel}
        kennung={tg('gruppe.betrieb')}
        einleitung={
          <>
            {datumLang(d.beginn, 'de')}, <span className="whitespace-nowrap">{zeitspanne(d.beginn, d.ende, 'de')}</span>
          </>
        }
      />
      {bescheid ? <Meldung art="erfolg">{t(vorfuehrung() ? 'bescheidVorfuehrung' : 'bescheid', { n: bescheid })}</Meldung> : null}

      <section aria-labelledby="dienst-stand" className="dienst-wand flex max-w-5xl flex-col gap-5 p-5 md:p-8">
        <h2 id="dienst-stand" tabIndex={-1} aria-live="polite" className="text-30 leading-tight font-bold md:text-36">
          {d.abgesagt ? t('faelltAus') : kommt ? t('nochOffen', { n: offen }) : t('standKurz', { belegt: d.belegt, plaetze: d.plaetze })}
        </h2>
        <Geraetereihe symbol={d.symbol} plaetze={d.plaetze} vergeben={d.belegt} />
        {d.entwurf ? <p className="text-18 font-bold">{t('entwurfText')}</p> : null}
      </section>

      <section aria-labelledby="dienst-wer" className="flex max-w-5xl flex-col gap-4 border-t-2 border-tinte pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="dienst-wer" tabIndex={-1} className="text-24 font-bold">
              {t('wer.titel')}
            </h2>
            <p className="text-18">
              {d.zusagen || d.ohneKonto
                ? [d.zusagen ? t('wer.mitKonto', { n: d.zusagen }) : '', d.ohneKonto ? t('wer.ohneKonto', { n: d.ohneKonto }) : '']
                    .filter(Boolean)
                    .join(', ')
                : t('wer.niemand')}
            </p>
          </div>
          {d.zusagen ? (
            <Button asChild variant="outline">
              <NextLink
                href={mitNamen ? `/verwaltung/ehrenamt/${d.id}` : `/verwaltung/ehrenamt/${d.id}?namen=1`}
                prefetch={false}
                scroll={false}
              >
                {mitNamen ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                {mitNamen ? t('wer.verbergen') : t('wer.zeigen')}
              </NextLink>
            </Button>
          ) : null}
        </div>
        {namen ? (
          <>
            <p className="text-16 text-tinte-2">{t('wer.hinweis')}</p>
            <ul className="border-b border-linie">
              {namen.map((n) => (
                <li key={n.benutzerId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-linie py-3">
                  <span className="flex min-w-0 flex-col">
                    <span className="text-20 font-bold wrap-anywhere">{n.name}</span>
                    <span className="text-16 text-tinte-2">{t('wer.seit', { tag: datumOhneWochentag(n.seit, 'de') })}</span>
                  </span>
                  <Rueckfrage
                    aktion={trageAus}
                    felder={{ id: d.id, benutzerId: n.benutzerId }}
                    texte={{
                      ausloeser: t('wer.austragen'),
                      titel: t('wer.austragenFrage', { name: n.name }),
                      text: t('wer.austragenText'),
                      bestaetigen: t('wer.austragen'),
                      abbrechen: t('abbrechen'),
                    }}
                    icon={<UserMinus aria-hidden />}
                    danach="dienst-wer"
                  />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <DienstFormular
        key={d.id}
        aktion={speichereDienst}
        modus="bearbeiten"
        worte={angaben.worte}
        termine={termine}
        folgende={d.folgende}
        startwerte={{ ...dienstWerte(d.datensatz), id: d.id }}
      />

      {kommt && !d.entwurf ? (
        <section
          aria-labelledby="dienst-ausfall"
          className="flex max-w-5xl flex-col items-start gap-4 border-t-2 border-tinte pt-5 print:hidden"
        >
          <h2 id="dienst-ausfall" className="text-24 font-bold">
            {d.abgesagt ? t('ausfall.titelDoch') : t('ausfall.titel')}
          </h2>
          <p className="max-w-text text-18">{d.abgesagt ? t('ausfall.textDoch') : t('ausfall.text')}</p>
          <div className="flex flex-wrap gap-3">
            {d.abgesagt ? (
              <>
                {doch('einer', t('ausfall.doch'))}
                {d.folgende ? doch('folgende', t('ausfall.dochAlle')) : null}
              </>
            ) : (
              <>
                {frage('ausfall', 'einer', {
                  ausloeser: t('ausfall.aus'),
                  titel: t('ausfall.frage'),
                  text: t('ausfall.frageText', { n: d.zusagen }),
                  bestaetigen: t('ausfall.ja'),
                })}
                {d.folgende
                  ? frage('ausfall', 'folgende', {
                      ausloeser: t('ausfall.ausAlle'),
                      titel: t('ausfall.frageAlle'),
                      text: t('ausfall.frageAlleText', { n: d.folgende + 1 }),
                      bestaetigen: t('ausfall.ja'),
                    })
                  : null}
              </>
            )}
          </div>
        </section>
      ) : null}
      {d.entwurf && !d.zusagen ? (
        <section
          aria-labelledby="dienst-loeschen"
          className="flex max-w-5xl flex-col items-start gap-4 border-t-2 border-tinte pt-5 print:hidden"
        >
          <h2 id="dienst-loeschen" className="text-24 font-bold">
            {t('loeschen.titel')}
          </h2>
          <div className="flex flex-wrap gap-3">
            {frage('loeschen', 'einer', {
              ausloeser: t('loeschen.einer'),
              titel: t('loeschen.frage'),
              text: t('loeschen.text'),
              bestaetigen: t('loeschen.ja'),
            })}
            {d.folgende
              ? frage('loeschen', 'folgende', {
                  ausloeser: t('loeschen.alle'),
                  titel: t('loeschen.frageAlle'),
                  text: t('loeschen.text'),
                  bestaetigen: t('loeschen.ja'),
                })
              : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
