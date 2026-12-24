import '@/app/gestaltung/trauer.css';
import { ChevronDown, Printer } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { DruckKnopf } from '@/components/website/gebetszeiten/DruckKnopf';
import { TeilenKnopf } from '@/components/website/veranstaltungen/TeilenKnopf';

/**
 * Gesetzestexte, gelesen am 24.12.2026. Das hessische Gesetz lag im amtlichen Portal nicht erreichbar vor; verlinkt ist die
 * Fassung vom 1.5.2026 (zuletzt geändert am 16.12.2025, GVBl. Nr. 101), aus der die Angaben stammen.
 */
const FBG = 'https://www.aeternitas.de/fileadmin/user_upload/Bestattungsgesetze/Hessen/Bestattungsgesetz_Hessen.pdf';
const GESETZ = {
  arzt: FBG,
  anzeige: 'https://www.gesetze-im-internet.de/pstg/__28.html',
  frist: FBG,
  sarg: FBG,
  unterlagen: FBG,
} as const;

const BLAETTER = [
  { blatt: 'jetzt', punkte: ['arzt', 'zweifel', 'mensch'] },
  { blatt: 'tage', punkte: ['anzeige', 'frist', 'sarg', 'unterlagen', 'imam'] },
  { blatt: 'spaeter', punkte: ['urkunden', 'bescheid', 'vertraege'] },
] as const;
const NOTIZEN = ['familie', 'bestattung', 'standesamt', 'friedhof', 'imam'] as const;

const nummer = (tel: string) =>
  function Nummer(kind: React.ReactNode) {
    return (
      <a
        href={`tel:${tel}`}
        className="zeit font-bold whitespace-nowrap text-gruen-800 underline decoration-minze decoration-2 underline-offset-4"
      >
        {kind}
      </a>
    );
  };

/**
 * Drei Blätter: Jetzt, in den nächsten Tagen, später. Nur das erste ist offen, ohne Skript lassen sich alle aufschlagen; im
 * Druck stehen alle drei offen auf einem Blatt A4, darunter Zeilen für die eigenen Nummern (`trauer.css`).
 */
export async function Blaetter() {
  const t = await getTranslations('todesfall');
  return (
    <div className="flex flex-col">
      {BLAETTER.map(({ blatt, punkte }) => (
        <details
          key={blatt}
          name="trauer"
          open={blatt === 'jetzt'}
          className="trauer-blatt border-t-2 border-tinte last-of-type:border-b-2"
        >
          <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 py-3 hover:bg-gruen-100 [&::-webkit-details-marker]:hidden">
            <h2 className="text-24 leading-tight font-bold text-balance md:text-36">{t(`blaetter.${blatt}.titel`)}</h2>
            <ChevronDown aria-hidden className="trauer-pfeil size-7 shrink-0" strokeWidth={2.25} />
          </summary>
          <ul className="flex flex-col gap-7 pt-2 pb-9">
            {(punkte as readonly string[]).map((p) => {
              const gesetz = p in GESETZ ? (p as keyof typeof GESETZ) : null;
              return (
                <li key={p} className="flex max-w-text flex-col gap-1.5">
                  <h3 className="text-20 leading-tight font-bold">{t(`blaetter.${blatt}.${p}.titel` as 'blaetter.jetzt.arzt.titel')}</h3>
                  <p className="text-18 leading-normal text-pretty">
                    {t.rich(`blaetter.${blatt}.${p}.text` as 'blaetter.jetzt.arzt.text', { t116: nummer('116117'), t112: nummer('112') })}
                  </p>
                  {gesetz ? (
                    <a
                      href={GESETZ[gesetz]}
                      hrefLang="de"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="trauer-gesetz inline-flex min-h-6 self-start text-16 text-tinte-2 underline underline-offset-4 hover:text-tinte"
                    >
                      {t(`gesetz.${gesetz}`)}
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </details>
      ))}
      <div className="flex flex-wrap items-center gap-4 pt-8 print:hidden">
        <TeilenKnopf titel={t('titel')} texte={{ teilen: t('teilen'), kopiert: t('kopiert'), fehler: t('teilenFehler') }} />
        <DruckKnopf>
          <Printer aria-hidden className="size-5" />
          {t('drucken')}
        </DruckKnopf>
      </div>
      <p className="trauer-stand max-w-text pt-8 text-16 leading-normal text-pretty text-tinte-2">
        <strong className="text-tinte">{t('entwurf')}.</strong> {t('entwurfText')}
      </p>
      {/* Nur auf dem Papier: Platz für Namen und Nummern */}
      <section aria-hidden className="trauer-notizen hidden">
        <p>{t('notizen.titel')}</p>
        <ul>
          {NOTIZEN.map((n) => (
            <li key={n}>{t(`notizen.${n}`)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
