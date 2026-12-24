import '@/app/gestaltung/tafel.css';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Printer, UserMinus } from 'lucide-react';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Speisenvorrat } from '@/components/ehrenamt/Speisen';
import { Teller } from '@/components/ehrenamt/Tafelteile';
import { Button } from '@/components/ui/button';
import { Tafelausfall } from '@/components/verwaltung/ehrenamt/Tafelausfall';
import { Tafelformular } from '@/components/verwaltung/ehrenamt/Tafelformular';
import { Tischliste } from '@/components/verwaltung/ehrenamt/Tischliste';
import { Rueckfrage } from '@/components/verwaltung/lernen/Rueckfrage';
import { VerwaltungsKopf } from '@/components/verwaltung/VerwaltungsKopf';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { type Speise, SPEISEN } from '@/lib/ehrenamt/symbole';
import { funktionAn } from '@/lib/funktionen';
import { datumLang, datumOhneWochentag, zeitspanne } from '@/lib/i18n/format';
import { verlangeSeitenRecht } from '@/lib/rechte/pruefe';
import { trageAus } from '@/server/actions/ehrenamt';
import { ladeTafelFuerVerwaltung, ladeTafelNamen, zaehleTafelPersonen } from '@/server/queries/verwaltung/ehrenamt';

/**
 * Verwaltung › Tafel decken (Welle 30): der Tisch der nächsten gemeinsamen Mahlzeit eines Termins, darunter wer was mitbringt und
 * ob sie ausfällt; gedruckt wird nur die Tischliste. Namen nur auf ausdrücklichen Klick (`?namen=1`), jeder Abruf steht im Audit-Log.
 */
export default async function TafelDecken({ params, searchParams }: PageProps<'/[locale]/verwaltung/ehrenamt/tafel/[termin]'>) {
  const a = await verlangeSeitenRecht('ehrenamt.bearbeiten');
  if (!(await funktionAn('ehrenamt'))) notFound();
  const [{ termin }, suche] = await Promise.all([params, searchParams]);
  const tafel = /^[0-9a-f-]{36}$/i.test(termin) ? await ladeTafelFuerVerwaltung(termin, new Date()) : null;
  if (!tafel) notFound();
  const zusagen = tafel.gedecke.reduce((n, g) => n + g.zusagen, 0);
  const muendlich = tafel.gedecke.reduce((n, g) => n + g.ohneKonto, 0);
  const mitNamen = suche.namen === '1' && zusagen > 0;
  const [t, te, ts, tg, namen, personen] = await Promise.all([
    getTranslations('verwaltung.tafel'),
    getTranslations('verwaltung.ehrenamt'),
    getTranslations('tafel.speise'),
    getTranslations('verwaltung.shell'),
    mitNamen ? ladeTafelNamen(tafel, a) : null,
    zaehleTafelPersonen(tafel),
  ]);
  const worte = Object.fromEntries(SPEISEN.map((s) => [s, ts(s)])) as Record<Speise, string>;
  const gedeckt = tafel.gedecke.length > 0;
  const tag = datumLang(tafel.beginn, 'de');
  const pfad = `/verwaltung/ehrenamt/tafel/${tafel.termin.id}`;
  return (
    <>
      <div className="flex min-w-0 flex-col gap-8 print:hidden">
        <NextLink
          href="/verwaltung/ehrenamt"
          className="inline-flex min-h-12 items-center gap-2 self-start font-bold underline underline-offset-4"
        >
          <ArrowLeft aria-hidden className="size-5" />
          {te('zurueck')}
        </NextLink>
        <Speisenvorrat speisen={SPEISEN} />
        <VerwaltungsKopf
          titel={tafel.termin.titel.de}
          kennung={tg('gruppe.betrieb')}
          einleitung={
            <>
              {tafel.termin.ganztaegig ? t('wann', { tag }) : t('wannMitZeit', { tag, zeit: zeitspanne(tafel.beginn, tafel.bis, 'de') })}
              {tafel.termin.serie ? <span className="block">{t('serie')}</span> : null}
            </>
          }
          aktion={
            gedeckt ? (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <NextLink
                  href={`/veranstaltungen/${tafel.termin.slug}`}
                  prefetch={false}
                  className="inline-flex min-h-12 items-center gap-2 font-bold underline underline-offset-4"
                >
                  {t('ansehen')}
                  <ArrowRight aria-hidden className="size-4" />
                </NextLink>
                <DruckKnopf>
                  <Printer aria-hidden className="size-5" />
                  {t('drucken')}
                </DruckKnopf>
              </div>
            ) : null
          }
        />
        <Tafelformular
          key={tafel.datum}
          veranstaltungId={tafel.termin.id}
          gedecke={tafel.gedecke}
          hinweis={tafel.hinweis}
          faelltAus={tafel.abgesagt}
          worte={worte}
        />

        {gedeckt ? (
          <section aria-labelledby="tafel-wer" className="flex flex-col gap-4 border-t-2 border-tinte pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 id="tafel-wer" tabIndex={-1} className="text-24 font-bold">
                  {t('wer.titel')}
                </h2>
                <p className="text-18">
                  {zusagen + muendlich ? t('wer.stand', { n: zusagen + muendlich, mund: muendlich }) : t('wer.niemand')}
                </p>
              </div>
              {zusagen ? (
                <Button asChild variant="outline" className="gross:shrink gross:whitespace-normal">
                  <NextLink href={mitNamen ? pfad : `${pfad}?namen=1`} prefetch={false} scroll={false}>
                    {mitNamen ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    {te(mitNamen ? 'wer.verbergen' : 'wer.zeigen')}
                  </NextLink>
                </Button>
              ) : null}
            </div>
            {namen ? (
              <>
                <p className="text-16 text-tinte-2">{te('wer.hinweis')}</p>
                <div className="border-b border-linie">
                  {tafel.gedecke
                    .filter((g) => g.zusagen || g.ohneKonto)
                    .map((g) => (
                      <section key={g.id} aria-labelledby={`wer-${g.speise}`} className="flex gap-4 border-t border-linie py-4 md:gap-6">
                        <span aria-hidden className="w-12 shrink-0 md:w-16">
                          <Teller speise={g.speise} stand="voll" />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <h3 id={`wer-${g.speise}`} className="text-20 font-bold">
                            {worte[g.speise]}
                          </h3>
                          <ul>
                            {namen
                              .filter((n) => n.dienstId === g.id)
                              .map((n) => (
                                <li key={n.benutzerId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-1">
                                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                                    <span className="text-20 wrap-anywhere">{n.name}</span>
                                    <span className="text-16 text-tinte-2">
                                      {te('wer.seit', { tag: datumOhneWochentag(n.seit, 'de') })}
                                    </span>
                                  </span>
                                  <Rueckfrage
                                    aktion={trageAus}
                                    felder={{ id: g.id, benutzerId: n.benutzerId }}
                                    texte={{
                                      ausloeser: te('wer.austragen'),
                                      titel: te('wer.austragenFrage', { name: n.name }),
                                      text: t('wer.austragenText'),
                                      bestaetigen: te('wer.austragen'),
                                      abbrechen: te('abbrechen'),
                                    }}
                                    icon={<UserMinus aria-hidden />}
                                    danach="tafel-wer"
                                  />
                                </li>
                              ))}
                            {g.ohneKonto ? (
                              <li className="flex min-h-12 items-center text-18 text-tinte-2">{t('wer.muendlich', { n: g.ohneKonto })}</li>
                            ) : null}
                          </ul>
                        </div>
                      </section>
                    ))}
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {gedeckt ? (
          <Tafelausfall veranstaltungId={tafel.termin.id} faelltAus={tafel.abgesagt} personen={personen} muendlich={muendlich} />
        ) : null}
      </div>
      {gedeckt ? <Tischliste tafel={tafel} worte={worte} /> : null}
    </>
  );
}
