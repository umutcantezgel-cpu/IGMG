import '@/app/gestaltung/formular.css';
import { ArrowDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';
import { cn } from '@/lib/utils';

const FELDER = [
  { schluessel: 'gemeinschaft', feld: 'bg-zypresse' },
  { schluessel: 'bildung', feld: 'bg-gruen-950' },
  { schluessel: 'programme', feld: 'bg-salbei' },
  { schluessel: 'wachstum', feld: 'bg-gruen-950' },
] as const;

/** Öllampe an der Kette, wie sie in gewebten Nischen hängt; `an` = der freie Platz */
function Ampel({ an }: { an?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 60 116"
      className={cn('saf-lampe mx-auto w-auto overflow-visible', an ? 'saf-ampel text-koralle' : 'text-gold')}
    >
      <path d="M30 0V38M30 38L15 62M30 38L45 62M30 38V60" fill="none" stroke="currentColor" strokeWidth="2" />
      {an ? <circle cx="30" cy="88" r="40" className="saf-schein" /> : null}
      <path d="M13 60H47L40 76C53 82 53 98 38 106H22C7 98 7 82 20 76Z" fill="currentColor" />
      <path d="M22 106H38L43 114H17Z" fill="currentColor" />
      <path d={stern(8, 9, 6.6)} transform="translate(30 90)" className={an ? 'fill-lampe' : 'fill-koralle'} />
    </svg>
  );
}

function Nische({ feld, an, children }: { feld: string; an?: boolean; children: ReactNode }) {
  return (
    <div className="saf-nische @container h-full bg-gold tor-stufen p-1.5 pb-0">
      <div className={cn('saf-feld flex h-full flex-col gap-3 tor-stufen px-6 pt-4 pb-8 md:px-5', feld)}>
        <Ampel an={an} />
        {children}
      </div>
    </div>
  );
}

/**
 * Was die Gemeinde bietet, als Reihenteppich (Saf, ADR 0055 Welle 9 und 15): Osmanische Moscheen legten Teppiche mit Nischen
 * Seite an Seite, für jeden Platz in der Reihe eine. In einer brennt die Ampel: Der Platz ist frei und führt zum Formular
 * (`ziel`), daneben tragen vier Nischen die vier Angebote. Beim Laden rollt sich der Teppich einmal aus (`saf-fenster` und die
 * Rolle an seiner Kante); schmaler als 64rem läuft die Reihe nach rechts weiter und endet beim freien Platz.
 */
export async function Safteppich({ titelId, ziel }: { titelId: string; ziel: string }) {
  const t = await getTranslations('mitglied');
  return (
    <div className="haus-wisch-rahmen">
      <div className="saf-boden">
        <div className="saf-fenster">
          <div className="saf-liegt">
            <div className="saf">
              <div className="saf-borte" aria-hidden />
              <ul aria-labelledby={titelId} className="saf-reihe haus-wisch grid gap-3 [--karte:68vw] lg:grid-cols-5">
                {FELDER.map(({ schluessel, feld }) => (
                  <li key={schluessel}>
                    <Nische feld={cn(feld, 'text-weiss')}>
                      <h3 className="text-24 leading-tight font-bold hyphens-auto lg:max-xl:text-20">
                        {t(`vorteile.${schluessel}.titel`)}
                      </h3>
                      <p className="text-18 leading-normal text-pretty">{t(`vorteile.${schluessel}.text`)}</p>
                    </Nische>
                  </li>
                ))}
                <li className="relative lg:order-first">
                  <Nische feld="bg-lampe text-tinte" an>
                    <h3 className="text-30 leading-tight font-bold">{t('vorteile.platz.titel')}</h3>
                    <a
                      href={ziel}
                      className="mt-auto inline-flex min-h-12 items-end justify-between gap-3 border-t-2 border-tinte pt-3 text-20 leading-tight font-bold text-tinte no-underline after:absolute after:inset-0 hover:text-koralle"
                    >
                      {t('formularTitel')}
                      <ArrowDown aria-hidden className="size-6 shrink-0" />
                    </a>
                  </Nische>
                </li>
              </ul>
              <div className="saf-borte" aria-hidden />
            </div>
          </div>
        </div>
        <div aria-hidden className="saf-bahn">
          <span className="saf-rolle" />
        </div>
      </div>
      <div aria-hidden className="wisch-schnur mx-4 [--perle:var(--color-gold)] [--schnur:var(--color-tinte)]" />
    </div>
  );
}
