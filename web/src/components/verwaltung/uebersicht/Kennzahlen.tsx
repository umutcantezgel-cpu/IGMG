import { CalendarDays, Inbox, Mail, Megaphone, Newspaper, Ticket } from 'lucide-react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { HANDLUNGS_MODULE } from '@/components/verwaltung/shell/module';
import { cn } from '@/lib/utils';
import type { KennzahlModul } from './sichtbarkeit';

const ICONS: Record<KennzahlModul, typeof Ticket> = {
  neuigkeiten: Newspaper,
  veranstaltungen: CalendarDays,
  ankuendigungen: Megaphone,
  eingaenge: Inbox,
  postfach: Mail,
  tickets: Ticket,
};

export type KennzahlKachel = { schluessel: KennzahlModul; pfad: string; label: string; wert: number; hinweis: string };

/**
 * Kennzahlen der Übersicht (Blatt V01, ADR 0055): je Modul ein Link mit Bezeichnung, großer Zahl und kurzem Hinweis, durch
 * kräftige Striche getrennt statt gerahmt. Wo Arbeit wartet (Handlungsmodul mit Zahl > 0), ist die ganze Fläche tiefgrün –
 * das sieht man, bevor man liest; ohne Wert steht grau „keine“. Zahlen in der Titelschrift (glatte Null, X-6). Auf dem
 * Telefon Zeilen: Bezeichnung links, Zahl rechts.
 */
export async function Kennzahlen({ kacheln, titel }: { kacheln: KennzahlKachel[]; titel: string }) {
  const t = await getTranslations('verwaltung.uebersicht');
  return (
    <section aria-label={titel}>
      <ul className="grid border-b-2 border-tinte md:grid-cols-3 md:gap-x-6">
        {kacheln.map((k) => {
          const Icon = ICONS[k.schluessel];
          const offen = (HANDLUNGS_MODULE as readonly string[]).includes(k.schluessel) && k.wert > 0;
          return (
            <li key={k.schluessel} className="border-t-2 border-tinte">
              <NextLink
                href={k.pfad}
                className={cn(
                  'group grid h-full min-h-14 druck grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-3 no-underline -outline-offset-4 transition duration-(--dauer-rueckmeldung) md:flex md:min-h-52 md:flex-col md:items-start md:gap-1 md:p-5',
                  offen ? 'bg-gruen-950 text-weiss outline-weiss hover:text-weiss' : 'text-tinte hover:bg-weiss hover:text-tinte',
                )}
              >
                <span className="flex items-center gap-2 text-18 font-bold">
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {k.label}
                </span>
                <strong
                  className={cn(
                    'zeit max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 md:mt-auto',
                    k.wert > 0 ? 'text-48 leading-none md:text-anzeige-96' : 'text-24 leading-none text-tinte-3 md:text-36',
                    offen && 'text-gold',
                  )}
                >
                  {k.wert > 0 ? k.wert : t('keine')}
                </strong>
                <span className={cn('text-16', offen ? 'text-gruen-100' : 'text-tinte-2')}>{k.hinweis}</span>
              </NextLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
