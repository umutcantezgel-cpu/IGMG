import type { CSSProperties, ReactNode } from 'react';
import { Handwerk } from '@/components/website/organisation/handwerk/Handwerk';
import type { Kuerzel } from '@/components/website/organisation/stil';
import { Dingnische, type DingName } from '@/components/website/ornament/Dinge';
import { Gitter } from '@/components/website/ornament/Gitter';
import { mitStrich } from '@/components/website/umbruch';
import { cn } from '@/lib/utils';

/** Fläche des Abrisses in der Farbe der Organisation (weiße Schrift ≥ 5:1), wie die Felder im Wochenteppich */
const GLASUR: Record<Kuerzel, string> = { at: 'bg-org-at-text', kt: 'bg-org-kt', gt: 'bg-org-gt-text', kgt: 'bg-org-kgt' };

/**
 * Kopf eines Termins als Eintrittskarte (ADR 0055): Links die Karte mit Titel und Ort auf Papier, rechts der Abriss in der
 * Farbe der Organisation mit Tag und Uhrzeit, riesig; dazwischen die gelochte Naht. Sie liegt auf dem Handwerk der
 * Organisation (Holztür, Papierschnitt, Kilim, Ebru) oder auf dem Foto des Termins. Ohne Foto steht die Zeichnung des Termins in
 * ihrer Nische auf der Linie der Karte, am Telefon sitzt sie auf der Oberkante. Telefon: Der Abriss hängt unten dran.
 */
export function Eintrittskarte({
  oben,
  org,
  bild,
  ding,
  bildStil,
  kennung,
  titel,
  titelLang,
  titelStil,
  angaben,
  abriss,
  knoepfe,
}: {
  /** Rückweg zur Liste */
  oben: ReactNode;
  org: Kuerzel | null;
  /** Foto des Termins; ohne Foto trägt das Handwerk die Wand */
  bild?: ReactNode;
  /** Zeichnung des Termins (`bildwahl.ts`), nur ohne Foto */
  ding?: DingName | null;
  /** Übergangsname: Das Bild wandert aus der Liste in die Nische, ohne Zeichnung auf die ganze Wand */
  bildStil?: CSSProperties;
  kennung: ReactNode;
  titel: string;
  titelLang?: string;
  titelStil?: CSSProperties;
  /** Ort und Zielgruppe (`dl`) */
  angaben: ReactNode;
  /** Tag und Uhrzeit (`dl`) */
  abriss: ReactNode;
  knoepfe: ReactNode;
}) {
  const nische = bild ? null : ding;
  return (
    <section aria-labelledby="ev-titel" className="relative isolate overflow-clip bg-papier">
      <div className="bg-licht-1 text-licht-text">
        <div className="mx-auto flex max-w-(--container-inhalt) px-4 py-2 md:px-8 md:py-3">{oben}</div>
      </div>
      <div className="relative">
        <div
          aria-hidden={bild ? undefined : true}
          style={nische ? undefined : bildStil}
          className="absolute inset-x-0 top-0 -z-10 h-3/5 overflow-clip bg-gruen-950 lg:h-3/4"
        >
          {bild ??
            (org ? (
              <Handwerk org={org} id="karte" wand sofort />
            ) : (
              <Gitter art="acht" groesse={190} winkel={67.5} strich={2} className="size-full text-gold" />
            ))}
        </div>
        <div className={cn('mx-auto max-w-(--container-inhalt) px-4 pb-10 md:px-8 md:pt-20 md:pb-14', nische ? 'pt-32' : 'pt-16')}>
          <div className="detail-karte relative grid lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            {nische ? (
              <div style={bildStil} className="absolute end-6 top-0 z-1 w-24 -translate-y-full bg-weiss bogenform p-1 pb-0 md:hidden">
                <Dingnische name={nische} />
              </div>
            ) : null}
            <div className="karte-haupt flex min-w-0 flex-col bg-weiss p-6 pb-10 text-tinte md:p-12 lg:min-h-108">
              <div className="flex flex-1 items-end gap-x-8">
                <div className="flex min-w-0 flex-1 flex-col gap-6 self-stretch pb-6 md:gap-8 md:pb-10">
                  {kennung}
                  <h1
                    id="ev-titel"
                    lang={titelLang}
                    style={titelStil}
                    className={cn(
                      'min-w-0 font-bold text-balance wrap-break-word hyphens-auto',
                      nische ? 'text-[clamp(2.5rem,1.6rem+3vw,4.75rem)]' : 'text-[clamp(2.5rem,1.6rem+4vw,5.5rem)]',
                      'leading-none',
                    )}
                  >
                    {mitStrich(titel)}
                  </h1>
                </div>
                {/* Die Nische steht auf der Linie wie auf einem Brett */}
                {nische ? (
                  <div style={bildStil} className="w-40 shrink-0 max-md:hidden xl:w-52">
                    <Dingnische name={nische} />
                  </div>
                ) : null}
              </div>
              <div className="border-t-4 border-tinte pt-5 md:pt-6">{angaben}</div>
            </div>
            <div
              className={cn(
                'karte-abriss flex min-w-0 flex-col justify-center border-10 border-t-0 border-weiss p-4 pt-9 text-weiss md:p-10 lg:border-t-10 lg:border-l-0',
                org ? GLASUR[org] : 'bg-gruen-800',
              )}
            >
              {abriss}
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3 md:mt-12">{knoepfe}</div>
        </div>
      </div>
    </section>
  );
}
