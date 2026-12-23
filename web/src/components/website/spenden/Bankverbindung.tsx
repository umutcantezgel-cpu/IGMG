import { Copy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Gitter } from '@/components/website/ornament/Gitter';
import type { SpendenAnsicht } from '@/lib/spenden/ansicht';
import { GiroCode } from './GiroCode';
import { KopierKnopf } from './KopierKnopf';

/**
 * Bankverbindung als große Geste der Spendenseite (ADR 0055): die IBAN so groß, dass man sie vom Tisch aus abschreiben
 * kann, darunter kopieren, daneben der GiroCode des ersten Zwecks auf Weiß. Kein Zahlungsdienst (`keinDienst`).
 */
export async function Bankverbindung({ ansicht, zweckTitel }: { ansicht: SpendenAnsicht; zweckTitel: string }) {
  const t = await getTranslations('spenden');
  return (
    <section aria-labelledby="spenden-bank" className="relative isolate overflow-clip bg-salbei text-weiss">
      <Gitter
        art="acht"
        groesse={260}
        winkel={67.5}
        strich={1}
        className="absolute inset-y-0 right-0 -z-10 h-full w-full text-minze opacity-20 lg:w-1/2"
      />
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-12 px-4 py-abschnitt md:px-8 lg:gap-16">
        <div className="@container flex flex-col gap-5">
          <h2 id="spenden-bank" className="scroll-mt-12 text-24 leading-tight font-bold md:text-30">
            {t('bank.titel')}
          </h2>
          <dl>
            <dt className="text-20">{t('bank.iban')}</dt>
            <dd className="flex flex-col items-start gap-6">
              {/* Schmal bricht sie an den Vierergruppen in zwei Zeilen; breit steht sie in einer */}
              <span
                data-iban
                translate="no"
                className="zeit text-[clamp(1.75rem,12cqi,2.75rem)] leading-tight font-bold text-balance select-all lg:text-[clamp(2.75rem,6.5cqi,5.25rem)]"
              >
                {ansicht.ibanAnzeige}
              </span>
              <KopierKnopf
                gross
                text={ansicht.iban}
                kinder={
                  <>
                    <Copy aria-hidden className="size-5" />
                    <span>{t('bank.kopieren')}</span>
                  </>
                }
                texte={{ kopiert: t('bank.kopiert'), fehler: t('bank.kopierenFehler') }}
              />
            </dd>
          </dl>
        </div>
        <div className="grid items-start gap-x-16 gap-y-10 border-t-2 border-current pt-8 lg:grid-cols-2">
          <div className="flex flex-col gap-8">
            <dl className="flex flex-col gap-5">
              <div>
                <dt className="text-20">{t('bank.empfaenger')}</dt>
                <dd className="font-display text-30 leading-tight font-bold wrap-anywhere md:text-36">{ansicht.empfaenger}</dd>
              </div>
              {ansicht.bic ? (
                <div>
                  <dt className="text-20">{t('bank.bic')}</dt>
                  <dd className="zeit text-30 leading-tight font-bold md:text-36">{ansicht.bic}</dd>
                </div>
              ) : null}
            </dl>
            <p className="max-w-text text-18">{t('keinDienst')}</p>
          </div>
          <figure className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <div className="w-64 max-w-full shrink-0 rounded-lg bg-weiss p-2">
              <GiroCode
                nutzlast={ansicht.zwecke[0].nutzlast}
                titel={t('girocode.label', { zweck: zweckTitel })}
                className="block size-full"
              />
            </div>
            <figcaption className="flex max-w-text flex-col gap-2">
              <span className="font-display text-24 leading-tight font-bold">
                {t('girocode.titel')} · {zweckTitel}
              </span>
              <span className="text-18">{t('girocode.text')}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
