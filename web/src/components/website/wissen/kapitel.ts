import type { JSONContent } from '@tiptap/core';

/** Ein Kapitel eines Erklärtextes: ab einer Überschrift bis zur nächsten. `titel` fehlt beim Vorspann. */
export type Kapitel = { id: string; titel: string | null; doc: JSONContent };

function klartext(knoten: JSONContent): string {
  return knoten.text ?? (knoten.content ?? []).map(klartext).join('');
}

/** Teilt den gepflegten Text (Tiptap-JSON) an seinen Überschriften; Reihenfolge und Knoten bleiben unverändert. */
export function kapitelAus(doc: JSONContent | null | undefined): Kapitel[] {
  const kapitel: { titel: string | null; knoten: JSONContent[] }[] = [];
  for (const knoten of doc?.content ?? []) {
    const letztes = kapitel.at(-1);
    if (knoten.type === 'heading') kapitel.push({ titel: klartext(knoten).trim(), knoten: [knoten] });
    else if (letztes) letztes.knoten.push(knoten);
    else kapitel.push({ titel: null, knoten: [knoten] });
  }
  return kapitel.map((k, i) => ({ id: `kapitel-${i}`, titel: k.titel, doc: { type: 'doc', content: k.knoten } }));
}
