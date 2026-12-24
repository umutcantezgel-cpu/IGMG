import '@/app/gestaltung/spende.css';
import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { stern } from '@/lib/ornament/stern';
import { BriefLink } from './BriefLink';
import { spendenbrief } from './brief';

/** Offener Umschlag, aus dem ein Briefbogen kommt; das Siegel ist ein Achtstern */
function Briefbild() {
  return (
    <svg
      aria-hidden="true"
      data-taglicht=""
      viewBox="0 0 440 380"
      className="mx-auto h-auto w-full max-w-md overflow-visible max-md:hidden"
    >
      <path d="M30 176 220 40l190 136v180H30Z" className="fill-gruen-800" />
      <g className="gabe-brief">
        <path d="M72 40h296v280H72Z" className="gabe-putz stroke-gold" strokeWidth="4" />
        <path
          d="M108 94h150M108 128h224M108 162h196M108 196h224"
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          className="stroke-minze"
        />
        <path d={stern(8, 25, 19)} transform="translate(314 84)" className="fill-gold" />
      </g>
      <path d="M30 176 220 296 410 176V356H30Z" className="fill-salbei" />
      <path d="M30 356 188 252 220 276 252 252 410 356Z" className="fill-gruen-700" />
      <path d={stern(8, 36, 27.5)} transform="translate(220 276)" className="fill-koralle stroke-gold" strokeWidth="4" />
      <path d={stern(8, 15, 11.5)} transform="translate(220 276)" className="fill-lampe" />
    </svg>
  );
}

/**
 * Ohne gültige IBAN: Die Gemeinde nennt die Bankverbindung gern, der Weg dorthin ist der Brief auf der Kontaktseite – keine
 * Bankdaten, kein QR-Code, keine Platzhalter „[…]“.
 */
export async function AufAnfrage() {
  const [t, zurGemeinde] = await Promise.all([getTranslations('spenden'), spendenbrief()]);
  return (
    <section
      aria-labelledby="spenden-platzhalter"
      data-spenden="platzhalter"
      className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 gap-y-10 px-4 py-abschnitt md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:px-8"
    >
      <div className="flex flex-col items-start gap-5 md:gap-6">
        <h2 id="spenden-platzhalter" className="text-display-2 font-bold text-balance">
          {t('platzhalter.titel')}
        </h2>
        <p className="max-w-text text-20 leading-einleitung text-pretty md:text-24 md:leading-snug">{t('platzhalter.text')}</p>
        <BriefLink
          {...zurGemeinde}
          className="mt-2 inline-flex min-h-14 druck items-center gap-3 rounded-pill bg-gruen-950 px-7 text-20 font-bold text-weiss no-underline transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 hover:text-weiss"
        >
          {t('platzhalter.kontaktLink')}
          <ArrowRight aria-hidden className="size-5" />
        </BriefLink>
      </div>
      <Briefbild />
    </section>
  );
}
