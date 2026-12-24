import { getTranslations } from 'next-intl/server';
import type { TerminWahl } from '@/components/verwaltung/ehrenamt/DienstFormular';
import { SYMBOLE, type DienstSymbol } from '@/lib/ehrenamt/symbole';
import { datumKurz } from '@/lib/i18n/format';
import type { Angemeldet } from '@/lib/rechte/pruefe';
import { ladeKommendeVeranstaltungen } from '@/server/queries/verwaltung/uebersicht';

/** Was das Formular „Dienst“ außer seinen Werten braucht: die Wörter zu den Bildern und die Termine zur Auswahl */
export async function formularAngaben(a: Angemeldet, jetzt: Date) {
  const [t, termine] = await Promise.all([getTranslations('ehrenamt.symbol'), ladeKommendeVeranstaltungen(a, jetzt)]);
  return {
    worte: Object.fromEntries(SYMBOLE.map((s) => [s, t(s)])) as Record<DienstSymbol, string>,
    veranstaltungen: termine ?? [],
    termine: (termine ?? []).map((v): TerminWahl => ({ wert: v.id, label: `${datumKurz(v.beginn, 'de')}: ${v.titel}` })),
  };
}
