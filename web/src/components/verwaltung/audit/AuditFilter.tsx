import { ChevronDown, Eye, X } from 'lucide-react';
import NextLink from 'next/link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Feld } from '@/components/verwaltung/Feld';
import { Klappe } from '@/components/verwaltung/Klappe';
import { ansichtAktiv, ansichtInaktiv, ansichtLink } from '@/components/verwaltung/lernen/stil';
import { menueZeile } from '@/components/verwaltung/register/menuezeile';
import { cn } from '@/lib/utils';

/** Auswahlfeld wie im Veranstaltungsformular (48 px, Rand #8C857C über Tokens). */
const eingabe =
  'min-h-12 w-full rounded-md border border-rand bg-weiss px-3.5 text-18 text-tinte placeholder:text-tinte-3 aria-invalid:border-2 aria-invalid:border-fehler disabled:bg-sand';

export type Auswahl = { wert: string; label: string };

export type FilterWerte = { von: string; bis: string; aktion: string; zielTyp: string; benutzer: string };

export type FilterTexte = {
  von: string;
  bis: string;
  aktion: string;
  zielTyp: string;
  benutzer: string;
  alle: string;
  absenden: string;
  zuruecksetzen: string;
  weitere: string;
  /** Stand in der Klappe, z. B. „2 aktiv“ */
  aktiv?: string;
};

/** Schnellweg: ein Tipp setzt genau diesen Filter, ein zweiter nimmt ihn zurück. */
export type Schnellweg = { label: string; href: string; aktiv: boolean };
export type Schnellgruppe = { id: string; titel: string; wege: Schnellweg[]; blatt?: { knopf: string; schliessen: string } };

/**
 * Filterleiste des Audit-Logs als GET-Formular: ohne Script nutzbar, die Adresse trägt die Filter. Mit Absendeknopf
 * statt Sofortfilter, weil eine Auswahl die Seite nicht von selbst wechseln soll (WCAG 3.2.2). Die häufigen Fragen stehen
 * als Schnellwege davor, die Felder liegen in einer Klappe – so beginnt das Protokoll auch am Telefon im ersten Bild.
 */
export function AuditFilter({
  werte,
  fehler,
  aktionen,
  ziele,
  benutzer,
  schnell,
  offen,
  texte,
}: {
  werte: FilterWerte;
  fehler: { von?: string; bis?: string };
  aktionen: Auswahl[];
  ziele: Auswahl[];
  benutzer: Auswahl[];
  schnell: Schnellgruppe[];
  /** Klappe offen: bei Fehlern und bei Filtern, die kein Schnellweg zeigt */
  offen: boolean;
  texte: FilterTexte;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-x-2 gap-y-2 max-menu:-mb-2 menu:gap-x-10">
        {schnell.map((g) => {
          const aktiv = g.wege.find((w) => w.aktiv);
          return (
            <div key={g.id} role="group" aria-labelledby={`audit-schnell-${g.id}`} className="flex min-w-0 flex-col gap-2">
              <p id={`audit-schnell-${g.id}`} className="text-16 text-tinte-2 max-menu:sr-only">
                {g.titel}
              </p>
              {/* Lange Reihe: am Telefon und Tablet ein Knopf mit Blatt von unten, am Rechner stehen alle Wege da */}
              {g.blatt ? (
                <div key={aktiv?.label} className="menu:hidden">
                  {aktiv ? <Weg weg={{ ...aktiv, label: `${g.blatt.knopf}: ${aktiv.label}` }} /> : <Wegeblatt gruppe={g} blatt={g.blatt} />}
                </div>
              ) : null}
              <div className={cn('flex flex-wrap gap-2', g.blatt && 'max-menu:hidden')}>
                {g.wege.map((w) => (
                  <Weg key={w.label} weg={w} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <Klappe key={String(offen)} open={offen} titel={texte.weitere} stand={texte.aktiv} className="border-y border-linie">
        {/* Neuer Schlüssel je Filter: Die Felder zeigen immer, was gerade gilt */}
        <Felder key={JSON.stringify(werte)} {...{ werte, fehler, aktionen, ziele, benutzer, texte }} />
      </Klappe>
    </>
  );
}

function Weg({ weg }: { weg: Schnellweg }) {
  return (
    <NextLink
      href={weg.aktiv ? '/verwaltung/audit' : weg.href}
      scroll={false}
      aria-current={weg.aktiv ? 'true' : undefined}
      className={cn(ansichtLink, 'gap-2 max-sm:px-3', weg.aktiv ? ansichtAktiv : ansichtInaktiv)}
    >
      {weg.label}
      {weg.aktiv ? <X aria-hidden className="size-4" /> : null}
    </NextLink>
  );
}

function Wegeblatt({ gruppe, blatt }: { gruppe: Schnellgruppe; blatt: NonNullable<Schnellgruppe['blatt']> }) {
  const id = `audit-blatt-${gruppe.id}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        className={cn(ansichtLink, ansichtInaktiv, 'cursor-pointer gap-1 max-sm:px-3')}
      >
        {blatt.knopf}
        <ChevronDown aria-hidden className="size-5 text-gruen-700" />
      </button>
      <div id={id} popover="auto" role="dialog" aria-label={gruppe.titel} className="zeilenmenue">
        <div className="flex items-start justify-between gap-3 border-b-2 border-tinte pb-3">
          <p className="min-w-0 self-center text-20 leading-tight font-bold">{gruppe.titel}</p>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            className="-mt-1 -mr-2 grid size-12 shrink-0 cursor-pointer place-items-center rounded-pill hover:bg-gruen-50"
          >
            <X aria-hidden className="size-6" />
            <span className="sr-only">{blatt.schliessen}</span>
          </button>
        </div>
        <div className="flex flex-col pt-2">
          {gruppe.wege.map((w) => (
            <NextLink key={w.label} href={w.href} scroll={false} className={menueZeile}>
              <Eye aria-hidden />
              {w.label}
            </NextLink>
          ))}
        </div>
      </div>
    </>
  );
}

function Felder({
  werte,
  fehler,
  aktionen,
  ziele,
  benutzer,
  texte,
}: {
  werte: FilterWerte;
  fehler: { von?: string; bis?: string };
  aktionen: Auswahl[];
  ziele: Auswahl[];
  benutzer: Auswahl[];
  texte: FilterTexte;
}) {
  return (
    <form method="get" action="/verwaltung/audit" className="flex flex-col gap-4 pt-2 pb-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Feld id="audit-von" name="von" type="date" label={texte.von} defaultValue={werte.von} fehler={fehler.von} />
        <Feld id="audit-bis" name="bis" type="date" label={texte.bis} defaultValue={werte.bis} fehler={fehler.bis} />
        <AuswahlFeld id="audit-aktion" name="aktion" label={texte.aktion} optionen={aktionen} wert={werte.aktion} alle={texte.alle} />
        <AuswahlFeld id="audit-ziel" name="zielTyp" label={texte.zielTyp} optionen={ziele} wert={werte.zielTyp} alle={texte.alle} />
        <AuswahlFeld
          id="audit-benutzer"
          name="benutzer"
          label={texte.benutzer}
          optionen={benutzer}
          wert={werte.benutzer}
          alle={texte.alle}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{texte.absenden}</Button>
        <Button asChild variant="outline">
          <NextLink href="/verwaltung/audit">{texte.zuruecksetzen}</NextLink>
        </Button>
      </div>
    </form>
  );
}

function AuswahlFeld({
  id,
  name,
  label,
  optionen,
  wert,
  alle,
}: {
  id: string;
  name: string;
  label: string;
  optionen: Auswahl[];
  wert: string;
  alle: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} name={name} defaultValue={wert} className={eingabe}>
        <option value="">{alle}</option>
        {optionen.map((o) => (
          <option key={o.wert} value={o.wert}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
