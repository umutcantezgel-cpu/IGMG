import { ArrowUp } from 'lucide-react';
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
 * Was die Gemeinde bietet, als Reihenteppich (Saf, ADR 0055 Welle 9): Osmanische Moscheen legten Teppiche mit Nischen Seite an
 * Seite, für jeden Platz in der Reihe eine. Vier Nischen tragen die vier Angebote, in der fünften brennt die Ampel: der Platz ist
 * frei und führt zum Formular (`ziel`). Am Telefon läuft die Reihe nach rechts weiter (`haus-wisch`).
 */
export async function Safteppich({ titelId, ziel }: { titelId: string; ziel: string }) {
  const t = await getTranslations('mitglied');
  return (
    <div className="haus-wisch-rahmen">
      <div className="saf">
        <div className="saf-borte" aria-hidden />
        <ul aria-labelledby={titelId} className="saf-reihe haus-wisch grid gap-3 [--karte:70vw] md:grid-cols-2 lg:grid-cols-5">
          {FELDER.map(({ schluessel, feld }) => (
            <li key={schluessel}>
              <Nische feld={cn(feld, 'text-weiss')}>
                <h3 className="text-24 leading-tight font-bold hyphens-auto">{t(`vorteile.${schluessel}.titel`)}</h3>
                <p className="text-18 leading-normal text-pretty">{t(`vorteile.${schluessel}.text`)}</p>
              </Nische>
            </li>
          ))}
          <li className="relative md:max-lg:col-span-2 md:max-lg:mx-auto md:max-lg:w-[calc(50%-0.375rem)]">
            <Nische feld="bg-lampe text-tinte" an>
              <h3 className="text-30 leading-tight font-bold">{t('vorteile.platz.titel')}</h3>
              <a
                href={ziel}
                className="mt-auto inline-flex min-h-12 items-end justify-between gap-3 border-t-2 border-tinte pt-3 text-20 leading-tight font-bold text-tinte no-underline after:absolute after:inset-0 hover:text-koralle"
              >
                {t('formularTitel')}
                <ArrowUp aria-hidden className="size-6 shrink-0" />
              </a>
            </Nische>
          </li>
        </ul>
        <div className="saf-borte" aria-hidden />
      </div>
      <div aria-hidden className="wisch-schnur mx-4 [--perle:var(--color-gold)] [--schnur:var(--color-weiss)]" />
    </div>
  );
}

/** Zierde im Kopf: derselbe Teppich, für die nächste Person ausgerollt (Zeichenfläche wie in `Zierden.tsx`) */
export function Teppichrolle() {
  return (
    <svg aria-hidden viewBox="0 0 280 240" className="h-auto w-full overflow-visible">
      <path d="M52 52H236V246H52Z" className="packliste-schatten fill-tinte/30" />
      <path d="M48 44H232V232H48Z" className="fill-koralle" />
      <path d="M58 44H222V222H58Z" fill="none" strokeWidth="3" className="stroke-gold" />
      {/* Nische in Stufen, darin die Ampel */}
      <path d="M82 214V122H94V108H106V94H118V80H130V66H150V80H162V94H174V108H186V122H198V214Z" className="fill-zypresse" />
      <path
        d="M82 214V122H94V108H106V94H118V80H130V66H150V80H162V94H174V108H186V122H198V214"
        fill="none"
        strokeWidth="5"
        className="stroke-gold"
      />
      <path d="M140 68V108M140 108L126 130M140 108L154 130" fill="none" strokeWidth="2.5" className="stroke-gold" />
      <path d="M124 128H156L149 143C161 149 161 164 147 171H133C119 164 119 149 131 143Z" className="fill-gold" />
      <path d={stern(8, 8, 5.9)} transform="translate(140 157)" className="fill-koralle" />
      {/* Fransen */}
      <path
        d={Array.from({ length: 24 }, (_, i) => `M${52 + i * 7.65} 232V244`).join('')}
        strokeWidth="3.5"
        strokeLinecap="round"
        className="stroke-gold"
      />
      {/* Die Rolle, von der er abläuft */}
      <rect x="40" y="10" width="200" height="46" rx="23" className="fill-koralle" />
      <path d="M62 10H218V56H62Z" style={{ fill: 'color-mix(in oklab, var(--color-koralle) 82%, var(--color-tinte))' }} />
      <path d="M62 24H218M62 42H218" strokeWidth="3" className="stroke-gold" />
      <circle cx="240" cy="33" r="23" className="fill-gold" />
      <path
        d="M240 33C240 28 246 28 246 34C246 42 233 42 233 32C233 20 253 20 253 35C253 50 226 50 226 32"
        fill="none"
        strokeWidth="3.5"
        className="stroke-koralle"
      />
    </svg>
  );
}
