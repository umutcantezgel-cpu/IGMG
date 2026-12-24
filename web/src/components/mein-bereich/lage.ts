import 'server-only';
import { cache } from 'react';
import { elternpost } from '@/lib/chat/dienst';
import { funktionAn } from '@/lib/funktionen';
import { kindDarfPush } from '@/lib/push/abo';
import { ladeGruppenKontext, type Konto } from '@/lib/rechte/gemeinde';
import type { BereichFunktion, BereichLage } from './eintraege';

/**
 * Lage für die Navigation: ausgeschaltete Funktionen (ADR 0035), Push-Freigabe eines Kinderkontos (ADR 0034), die eigene
 * Gruppe eines Schülers (Ziel „Meine Gruppe“) und der Elternkanal (Ziel „Nachrichten“). Der Gruppenkontext und die Kanäle
 * sind je Anfrage zwischengespeichert, ebenso das Ergebnis: Rahmen und Handbuch fragen danach.
 */
export const bereichLage = cache(async (konto: Konto): Promise<BereichLage> => {
  const funktionen: BereichFunktion[] = ['lernplattform', 'push', 'ehrenamt', 'hatim'];
  const an = await Promise.all(funktionen.map((f) => funktionAn(f)));
  const aus = funktionen.filter((_, i) => !an[i]);
  const hat = (r: Konto['gemeindeRollen'][number]) => konto.gemeindeRollen.includes(r) && !aus.includes('lernplattform');
  const [kindPush, kontext, kanal] = await Promise.all([
    konto.istKind ? kindDarfPush(konto.benutzerId) : Promise.resolve(false),
    hat('schueler') ? ladeGruppenKontext(konto.benutzerId) : null,
    hat('eltern') && (await funktionAn('chat')) ? ladeGruppenKontext(konto.benutzerId).then(elternpost) : [],
  ]);
  const eigene = kontext ? [...kontext.eigeneGruppen][0] : undefined;
  return {
    aus,
    kindPush,
    gruppe: kontext ? (eigene ? { pathname: '/mein-bereich/gruppen/[id]', params: { id: eigene } } : null) : undefined,
    post: kanal[0] && { pathname: '/mein-bereich/gruppen/[id]/chat', params: { id: kanal[0].gruppeId }, query: { kanal: 'eltern' } },
  };
});
