import 'server-only';
import { connection } from 'next/server';
import { type Locale, routing } from '@/i18n/routing';
import { datenbankVerfuegbar } from '@/lib/db/verfuegbar';
import { funktionAn } from '@/lib/funktionen';
import { hatZugang } from '@/lib/konto/zugang';
import { type Konto, ladeKonto } from '@/lib/rechte/gemeinde';

export const KOPF = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

/**
 * Wer fragt nach dem Handbuch von „Mein Bereich“, und in welcher Sprache (`?sprache=`)? Ein Layout schützt keine Routen: Schalter,
 * Sitzung und Kontoart prüfen sie hier selbst. Der zweite Faktor fehlt mit Absicht: Wer ihn gerade einrichtet, braucht die Anleitung
 * dazu, und in den Bänden steht nichts über Personen. Ohne Zugang kommt die fertige Antwort zurück.
 */
export async function hilfeAbruf(anfrage: Request): Promise<{ konto: Konto; sprache: Locale; p: URLSearchParams } | Response> {
  await connection();
  if (!datenbankVerfuegbar() || !(await funktionAn('konten'))) return new Response(null, { status: 404, headers: KOPF });
  const konto = await ladeKonto();
  if (!konto || !hatZugang(konto)) return new Response(null, { status: 401, headers: KOPF });
  const p = new URL(anfrage.url).searchParams;
  const gewuenscht = p.get('sprache');
  return { konto, sprache: routing.locales.find((l) => l === gewuenscht) ?? routing.defaultLocale, p };
}
