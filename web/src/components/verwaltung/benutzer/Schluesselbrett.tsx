import { getTranslations } from 'next-intl/server';
import { Sternmarke } from '@/components/mein-bereich/Sternmarke';
import { stern } from '@/lib/ornament/geometrie';
import { ROLLEN, type Rolle } from '@/lib/rechte/matrix';
import { cn } from '@/lib/utils';

const FARBE = ['fill-koralle', 'fill-kobalt', 'fill-tuerkis', 'fill-gruen-700', 'fill-gold'];

/** Schlüssel am Haken: Der Griff ist ein Stern in der Farbe der Rolle. Ohne Person hängt nur der leere Haken. */
function Schluessel({ farbe, haengt }: { farbe: string; haengt: boolean }) {
  return (
    <svg viewBox="0 0 60 110" aria-hidden className="h-24 w-13 shrink-0">
      <path d="M30 2v10a7 7 0 1 0 7 7" className="fill-none stroke-tinte" strokeWidth="4" strokeLinecap="round" />
      {haengt ? (
        <g className={farbe}>
          <path d={stern(8, 25, 19.1)} transform="translate(30 45)" />
          <circle cx="30" cy="35" r="6" className="fill-lampe" />
          <path d="M26 66h8v42h-8zM34 84h13v7H34zM34 96h10v7H34z" />
        </g>
      ) : null}
    </svg>
  );
}

/**
 * Schlüsselbrett über der Kontenliste (ADR 0055): je Rolle ein Haken. So sieht man ohne Tabelle, wer welchen Bereich
 * aufschließen kann – und welche Rolle noch niemand hat.
 */
export async function Schluesselbrett({ konten }: { konten: { id: string; name: string; rollen: { rolle: Rolle }[] }[] }) {
  const [t, tr] = await Promise.all([getTranslations('verwaltung.benutzer'), getTranslations('verwaltung.rollen')]);
  return (
    <section aria-labelledby="benutzer-brett" className="flex flex-col gap-5 border-8 border-gold bg-lampe p-5 md:p-8">
      <h2 id="benutzer-brett" className="text-24 font-bold md:text-36">
        {t('brett.titel')}
      </h2>
      <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
        {ROLLEN.map((rolle, i) => {
          const personen = konten.filter((k) => k.rollen.some((r) => r.rolle === rolle));
          return (
            <li key={rolle} className="flex gap-3">
              <Schluessel farbe={FARBE[i % FARBE.length] ?? 'fill-gold'} haengt={personen.length > 0} />
              <div className="flex min-w-0 flex-col gap-1 pt-3">
                <h3 className={cn('text-20 leading-tight font-bold', !personen.length && 'text-tinte-2')}>{tr(rolle)}</h3>
                <p className="text-16 text-tinte-2">{t(`rollenBeschreibung.${rolle}` as never)}</p>
                {personen.length ? (
                  <p className="mt-1 flex items-center gap-2 text-16 font-bold">
                    <span aria-hidden className="flex">
                      {personen.slice(0, 4).map((p) => (
                        <Sternmarke key={p.id} name={p.name} className="-mr-1.5 size-9 text-16" />
                      ))}
                    </span>
                    <span className="ml-2">{t('brett.personen', { anzahl: personen.length })}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-16 font-bold text-tinte-2">{t('brett.niemand')}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
