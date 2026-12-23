import { ChevronDown, Eye, KeyRound, Pencil, Trash2 } from 'lucide-react';
import { uhrzeit, zeitspanne } from '@/lib/i18n/format';
import { cn } from '@/lib/utils';
import { nachTagen, type AktionsArt } from './anzeige';
import type { AnzeigeZeile, TabellenTexte } from './AuditTabelle';

/** Zeichen je Art. Gold heißt: Hier hat jemand Personendaten angesehen. */
const ZEICHEN = {
  einsicht: { Bild: Eye, farbe: 'bg-gold text-tinte' },
  zugang: { Bild: KeyRound, farbe: 'bg-minze text-gruen-950' },
  aenderung: { Bild: Pencil, farbe: 'bg-salbei text-weiss' },
  entfernt: { Bild: Trash2, farbe: 'bg-gruen-950 text-weiss' },
} as const satisfies Record<AktionsArt, unknown>;

/**
 * Protokoll am Telefon und Tablet: je Tag eine Reihe, gleiche Vorgänge derselben Person als eine Zeile mit ihrer Zahl. Die
 * Zeile klappt auf und zeigt jeden Eintrag einzeln (Uhrzeit, E-Mail-Adresse, Ziel, Details) – es fehlt nichts aus der Tabelle.
 */
export function Protokolltage({ zeilen, texte }: { zeilen: AnzeigeZeile[]; texte: TabellenTexte }) {
  const s = texte.spalten;
  return nachTagen(zeilen).map((t) => (
    <section key={t.tag} className="flex flex-col gap-3 not-first:mt-5">
      <h3 className="text-20 font-bold">{t.tag}</h3>
      <ol className="listenreihe">
        {t.buendel.map((b) => {
          const [erste] = b;
          const { Bild, farbe } = ZEICHEN[erste.art];
          const letzte = b[b.length - 1];
          const bis = letzte.uhr === erste.uhr ? null : new Date(erste.iso);
          return (
            <li key={erste.id} className="protokollzeile">
              <details>
                <summary className="listenzeile">
                  <span className={cn('listenzeile-bild grid place-items-center', farbe)}>
                    <Bild aria-hidden className="size-6" />
                  </span>
                  <span className="listenzeile-text">
                    <span className="text-20 leading-tight font-bold break-words hyphens-auto">{erste.aktion}</span>
                    <span className="flex flex-col text-16 text-tinte-2">
                      <span className="tabular-nums">
                        {zeitspanne(new Date(letzte.iso), bis, 'de')}
                        {b.length === 1 && erste.ziel ? ` · ${erste.ziel.typ}` : null}
                      </span>
                      <span>{erste.benutzer.haupt}</span>
                    </span>
                  </span>
                  {b.length > 1 ? (
                    <span className="grid size-12 shrink-0 place-items-center self-center bg-gruen-100 font-display text-18 font-bold text-gruen-950 sternform">
                      <span aria-hidden>{b.length}</span>
                      <span className="sr-only">{texte.mal(b.length)}</span>
                    </span>
                  ) : null}
                  <ChevronDown aria-hidden className="protokollzeile-pfeil" />
                </summary>
                <ol className="protokolleintraege">
                  {b.map((z) => (
                    <li key={z.id}>
                      <time dateTime={z.iso} className="font-bold tabular-nums">
                        {uhrzeit(new Date(z.iso), 'de')}
                      </time>
                      <dl>
                        {z.benutzer.zweit ? <Angabe name={s.benutzer} wert={[z.benutzer.zweit]} /> : null}
                        <Angabe name={s.ziel} wert={[z.ziel ? [z.ziel.typ, z.ziel.kurz].filter(Boolean).join(' ') : texte.keinWert]} />
                        <Angabe name={s.details} wert={z.details.length ? z.details : [texte.keinWert]} />
                      </dl>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  ));
}

function Angabe({ name, wert }: { name: string; wert: string[] }) {
  return (
    <div>
      <dt>{name}</dt>
      {wert.map((w) => (
        <dd key={w}>{w}</dd>
      ))}
    </div>
  );
}
