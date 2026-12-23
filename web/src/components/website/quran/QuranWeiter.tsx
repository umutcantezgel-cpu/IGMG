import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Ziel } from '@/components/website/navigation';
import { Link } from '@/i18n/link';
import { klassen } from '@/lib/klassen';

type Nachbar = {
  ziel: Ziel;
  text: string;
  name: string;
  /** Sprache des Namens, wenn sie von der Seite abweicht (Buchtitel der Hadith-Quelle) */
  lang?: string;
};

/**
 * Blättern am Ende der Leseseiten (Sure, Cüz, Hadith-Buch; ADR 0055, Reddâde wie `WeiterMit`): die ganze Breite in Zypresse
 * gehört dem nächsten Abschnitt, rechts sein Zeichen (arabischer Name oder Stern mit Nummer, reine Zierde), darunter eine
 * Zeile zurück. Fehlt der nächste (letzter Abschnitt), bleibt nur die Zeile auf Tiefgrün, darunter
 * übernimmt `WeiterMit`. Beim Blättern (`data-blatt`) schiebt sich die nächste Seite deckend herein, Name und Zeichen wandern in ihren Kopf (`morph`). Ohne Vorabruf:
 * Suren sind groß.
 */
export function QuranWeiter({
  label,
  vorher,
  naechste,
}: {
  label: string;
  vorher: Nachbar | null;
  /** `morph`: Name der Morph-Paare auf der Zielseite (`<morph>-titel`, `<morph>-<zeichenArt>`; morph.ts) */
  naechste: (Nachbar & { zeichen?: ReactNode; zeichenArt?: 'bild' | 'name'; morph?: string }) | null;
}) {
  if (!vorher && !naechste) return null;
  // Lange Wörter (Buchtitel der Quelle) stehen am Telefon eine Stufe kleiner, statt mitten im Wort zu brechen
  const langesWort = naechste?.name.split(/\s/).some((w) => w.length > 11);
  return (
    <nav aria-label={label} data-blatt="" className={klassen('text-weiss print:hidden', naechste ? 'bg-zypresse' : 'bg-gruen-950')}>
      {naechste ? (
        <Link
          href={naechste.ziel}
          rel="next"
          prefetch={false}
          data-morph-karte={naechste.morph}
          className="group block text-weiss no-underline -outline-offset-6 outline-weiss hover:text-weiss"
        >
          <span className="mx-auto flex max-w-(--container-inhalt) flex-wrap items-center justify-between gap-x-10 gap-y-8 px-4 py-14 md:min-h-[min(44svh,26rem)] md:px-8 md:py-16">
            <span className="flex min-w-0 flex-1 basis-80 flex-col gap-3">
              <span className="text-20 font-bold">{naechste.text}</span>
              <span className="flex items-center gap-5">
                <span
                  lang={naechste.lang}
                  data-morph="titel"
                  className={klassen(
                    'min-w-0 font-display text-display-1 font-bold tracking-titel text-balance break-words',
                    langesWort && 'max-md:text-display-2',
                  )}
                >
                  {naechste.name}
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-9 shrink-0 motion-safe:transition motion-safe:duration-(--dauer-geste) motion-safe:ease-feder motion-safe:group-hover:translate-x-2 md:size-14"
                />
              </span>
            </span>
            {naechste.zeichen ? (
              <span aria-hidden data-morph={naechste.zeichenArt ?? 'bild'} className="max-md:ms-auto">
                {naechste.zeichen}
              </span>
            ) : null}
          </span>
        </Link>
      ) : null}
      {vorher ? (
        <div className={naechste ? 'border-t-2 border-weiss/30' : undefined}>
          <div className="mx-auto max-w-(--container-inhalt) px-4 md:px-8">
            <Link
              href={vorher.ziel}
              rel="prev"
              prefetch={false}
              className="flex min-h-18 flex-wrap items-center gap-x-3 py-3 text-18 text-weiss no-underline outline-weiss hover:text-weiss hover:underline md:text-20"
            >
              <ArrowLeft aria-hidden className="size-6 shrink-0" />
              <span>{vorher.text}</span>
              <span lang={vorher.lang} className="font-display font-bold">
                {vorher.name}
              </span>
            </Link>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
